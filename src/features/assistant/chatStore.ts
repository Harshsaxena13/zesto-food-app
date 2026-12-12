import { type ChatCard, ChatCardSchema } from "@zesto/shared";
import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ApiError, apiStream, errorMessage } from "../../api/client";
import { markReplied } from "./assistantUi";
import { readChatEvents } from "./chatStream";

// The Zesto AI conversation: messages as they stream in from POST /ai/chat. Lives outside React,
// so a reply keeps arriving while the panel is closed or the page changes. Kept for this tab
// (sessionStorage), and only for the customer who had it.

export interface CardEntry {
  key: string;
  card: ChatCard;
  /** A cart proposal the customer answered. */
  resolved?: "added" | "dismissed";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  cards: CardEntry[];
  status: "streaming" | "done" | "stopped" | "error";
  error?: string;
  /** What the assistant is busy with ("Searching menus…"), while streaming. */
  activity?: string;
}

/** Whose conversation: a customer's id, or GUEST for someone not signed in. */
export const GUEST = "guest";

interface ChatState {
  sessionId: string | null;
  /** The customer this conversation belongs to (a user id, or GUEST). */
  ownerId: string | null;
  messages: ChatMessage[];
  draft: string;
  streaming: boolean;
  /** Not signed in: free messages left, as the server last said (null until it has). */
  guestMessagesLeft: number | null;
}

const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** What the customer sees while a tool runs. */
const ACTIVITY: Record<string, string> = {
  search_menu: "Searching menus…",
  build_combo: "Planning a combo…",
  get_restaurant: "Looking up the restaurant…",
  list_offers: "Checking offers…",
  get_item_details: "Checking the dish…",
  get_order_status: "Checking your order…",
  get_recent_orders: "Looking at your past orders…",
  propose_cart_add: "Getting your cart ready…",
};

const MessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  text: z.string(),
  cards: z.array(z.object({ key: z.string(), card: ChatCardSchema, resolved: z.enum(["added", "dismissed"]).optional() })),
  status: z.enum(["streaming", "done", "stopped", "error"]),
  error: z.string().optional(),
});
const PersistedSchema = z.object({
  sessionId: z.string().nullable(),
  ownerId: z.string().nullable(),
  messages: z.array(MessageSchema),
  draft: z.string(),
  guestMessagesLeft: z.number().int().min(0).nullable().catch(null),
});

let controller: AbortController | null = null;

export const useChatStore = create<ChatState>()(
  persist((): ChatState => ({ sessionId: null, ownerId: null, messages: [], draft: "", streaming: false, guestMessagesLeft: null }), {
    name: "zesto:assistant",
    storage: createJSONStorage(() => sessionStorage),
    partialize: ({ sessionId, ownerId, messages, draft, guestMessagesLeft }) => ({ sessionId, ownerId, messages, draft, guestMessagesLeft }),
    merge: (persisted, current) => {
      const saved = PersistedSchema.safeParse(persisted);
      if (!saved.success) return current;
      // A reply cut off by a reload can't resume.
      const messages = saved.data.messages.map((m) => (m.status === "streaming" ? { ...m, status: "stopped" as const } : m));
      return { ...current, ...saved.data, messages };
    },
  }),
);

const patch = (id: string, change: Partial<ChatMessage> | ((m: ChatMessage) => Partial<ChatMessage>)) =>
  useChatStore.setState((s) => ({
    messages: s.messages.map((m) => (m.id === id ? { ...m, ...(typeof change === "function" ? change(m) : change) } : m)),
  }));

export const setDraft = (draft: string) => useChatStore.setState({ draft });

/** Starts over: a new conversation on the server too. Stops a reply in progress. */
export function resetChat() {
  controller?.abort();
  controller = null;
  // The guest allowance is the server's to count: a new chat doesn't reset it.
  useChatStore.setState({ sessionId: null, ownerId: null, messages: [], draft: "", streaming: false });
}

/** Stops the reply being written (the server keeps what was said). */
export const stopReply = () => controller?.abort();

/** The conversation is someone else's (another account signed in, or signed out): drop it. */
export function claimChat(userId: string | null) {
  const { ownerId, messages } = useChatStore.getState();
  if (messages.length > 0 && ownerId !== (userId ?? GUEST)) resetChat();
}

export function resolveCard(messageId: string, key: string, resolved: CardEntry["resolved"]) {
  patch(messageId, (m) => ({ cards: m.cards.map((c) => (c.key === key ? { ...c, resolved } : c)) }));
}

/** Sends a message and streams the reply into the conversation. `userId` null: not signed in. */
export async function sendMessage(text: string, userId: string | null) {
  const message = text.trim();
  const state = useChatStore.getState();
  if (!message || state.streaming) return;

  const reply: ChatMessage = { id: uid(), role: "assistant", text: "", cards: [], status: "streaming" };
  useChatStore.setState({
    ownerId: userId ?? GUEST,
    draft: "",
    streaming: true,
    messages: [...state.messages, { id: uid(), role: "user", text: message, cards: [], status: "done" }, reply],
  });
  const abort = (controller = new AbortController());

  try {
    const response = await apiStream("/ai/chat", { sessionId: state.sessionId ?? undefined, message }, abort.signal);
    for await (const { event, data } of readChatEvents(response.body!)) {
      switch (event) {
        case "token":
          patch(reply.id, (m) => ({ text: m.text + data.text, activity: undefined }));
          break;
        case "tool_call":
          patch(reply.id, { activity: ACTIVITY[data.name] ?? "Looking that up…" });
          break;
        case "card":
          patch(reply.id, (m) => ({ cards: [...m.cards, { key: uid(), card: data }] }));
          break;
        case "done":
          useChatStore.setState({ sessionId: data.sessionId, ...(data.guestMessagesLeft !== undefined && { guestMessagesLeft: data.guestMessagesLeft }) });
          patch(reply.id, { status: "done", activity: undefined });
          break;
        case "error":
          if (data.sessionId) useChatStore.setState({ sessionId: data.sessionId });
          if (data.guestMessagesLeft !== undefined) useChatStore.setState({ guestMessagesLeft: data.guestMessagesLeft });
          patch(reply.id, { status: "error", error: data.message, activity: undefined });
          break;
        case "tool_result":
          break;
      }
    }
    patch(reply.id, (m) => (m.status === "streaming" ? { status: "error", error: "The reply was cut off. Please try again.", activity: undefined } : {}));
  } catch (err) {
    if (abort.signal.aborted) {
      patch(reply.id, (m) => (m.status === "streaming" ? { status: "stopped", activity: undefined } : {}));
    } else {
      // A guest out of free messages hears so (and the box gives way to "Sign in").
      if (!userId && err instanceof ApiError && err.status === 401) useChatStore.setState({ guestMessagesLeft: 0 });
      const text =
        err instanceof ApiError && err.status === 401
          ? userId
            ? "Please sign in again to keep chatting."
            : err.message
          : err instanceof ApiError && err.status === 503
            ? err.message
            : errorMessage(err, "Zesto AI couldn't answer just now. Please try again.");
      patch(reply.id, { status: "error", error: text, activity: undefined });
    }
  } finally {
    if (controller === abort) controller = null;
    // A reset during the reply already cleared everything.
    if (useChatStore.getState().messages.some((m) => m.id === reply.id)) {
      useChatStore.setState({ streaming: false });
      markReplied();
    }
  }
}

/** Sends the message that failed again, in place of the failed attempt. */
export function retry(replyId: string, userId: string | null) {
  const { messages } = useChatStore.getState();
  const at = messages.findIndex((m) => m.id === replyId);
  const question = messages[at - 1];
  if (at < 1 || question?.role !== "user") return;
  useChatStore.setState({ messages: messages.slice(0, at - 1) });
  void sendMessage(question.text, userId);
}
