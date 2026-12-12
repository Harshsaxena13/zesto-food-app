import { type FormEvent, type KeyboardEvent, type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { CHAT_MESSAGE_MAX, GUEST_CHAT_MESSAGES } from "@zesto/shared";
import { cx } from "../../lib/cx";
import { firstName } from "../../lib/format";
import { useAuth } from "../auth/authContext";
import { closeAssistant, useAssistantUi } from "./assistantUi";
import ChatCardView from "./cards/ChatCards";
import { type ChatMessage, claimChat, resetChat, resolveCard, retry, sendMessage, setDraft, stopReply, useChatStore } from "./chatStore";
import Markdown from "./Markdown";
import { useSpeech } from "./useSpeech";
import styles from "./AssistantPanel.module.css";

const SUGGESTIONS = ["Healthy lunch under ₹300", "Something spicy", "Track my order", "Surprise me"];
const PHONE = "(max-width: 640px)";
const isPhone = () => window.matchMedia(PHONE).matches;

/** On a phone the panel covers the page: following a link inside it closes it. */
const closeOnPhone = () => {
  if (isPhone()) closeAssistant();
};

/**
 * The Zesto AI chat: a 400×640 panel on larger screens, a full-height sheet on phones. Stays
 * mounted (hidden) once opened, so the draft, scroll position and a reply being written survive
 * closing it and moving between pages.
 */
export default function AssistantPanel({ onClose }: { onClose: () => void }) {
  const open = useAssistantUi((s) => s.open);
  const { status, user } = useAuth();
  const messages = useChatStore((s) => s.messages);
  const streaming = useChatStore((s) => s.streaming);
  const panel = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  // The conversation belongs to whoever had it: another account (or none) starts afresh.
  useEffect(() => {
    if (status === "signedIn") claimChat(user!.id);
    if (status === "signedOut") claimChat(null);
  }, [status, user]);

  // Opening: focus the message box. On a phone, the page behind the sheet doesn't scroll.
  useEffect(() => {
    if (!open) return;
    (input.current ?? panel.current)?.focus();
    if (!isPhone()) return;
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
    };
  }, [open]);

  // Follow the reply as it streams, unless the customer has scrolled up to read.
  useLayoutEffect(() => {
    if (open && stick.current && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, open]);
  const onScroll = () => {
    const el = log.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  };

  const send = (text: string) => {
    if (status === "loading") return;
    stick.current = true;
    void sendMessage(text, user?.id ?? null);
  };
  // Esc closes: from inside the panel, or when focus is nowhere (say the box it was in went away).
  // A dialog on top (such as "Replace cart?") has the focus and handles its own Esc.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const focused = document.activeElement;
      if (!focused || focused === document.body || panel.current?.contains(focused)) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const signedIn = status === "signedIn" && user;
  const guestMessagesLeft = useChatStore((s) => s.guestMessagesLeft);
  // Someone not signed in chats too, until their free messages run out.
  const guest = status === "signedOut";
  const outOfFreeMessages = guest && guestMessagesLeft === 0;
  return (
    <section
      ref={panel}
      id="zesto-ai-panel"
      className={styles.panel}
      role="dialog"
      aria-label="Zesto AI"
      tabIndex={-1}
      hidden={!open}
    >
      <header className={styles.header}>
        <Avatar />
        <div className={styles.heading}>
          <h2 className={styles.title}>Zesto AI</h2>
          <p className={styles.subtitle}>Your food guide</p>
        </div>
        <button type="button" className={styles.iconButton} onClick={resetChat} disabled={messages.length === 0} aria-label="Start a new chat" title="Start a new chat">
          <ResetIcon />
        </button>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Close Zesto AI" title="Close (Esc)">
          <ChevronDownIcon />
        </button>
      </header>

      <div ref={log} className={styles.log} onScroll={onScroll} role="log" aria-label="Conversation">
        {messages.length === 0 ? (
          <Welcome name={signedIn ? firstName(user.name) : null} ready={status !== "loading" && !outOfFreeMessages} onPick={send} />
        ) : (
          messages.map((message) => <Message key={message.id} message={message} userId={user?.id ?? null} canRetry={!outOfFreeMessages} />)
        )}
      </div>

      {outOfFreeMessages ? (
        <SignInPrompt outOfFreeMessages />
      ) : signedIn || guest ? (
        <>
          {guest && <GuestNote left={guestMessagesLeft ?? GUEST_CHAT_MESSAGES} />}
          <Composer inputRef={input} streaming={streaming} onSend={send} />
        </>
      ) : null}
    </section>
  );
}

function Avatar({ large }: { large?: boolean }) {
  return (
    <span className={cx(styles.avatar, large && styles.avatarLarge)} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" fill="currentColor" />
        <path d="M18.5 14l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" fill="currentColor" opacity=".85" />
      </svg>
    </span>
  );
}

function Welcome({ name, ready, onPick }: { name: string | null; ready: boolean; onPick: (text: string) => void }) {
  return (
    <div className={styles.welcome}>
      <Avatar large />
      <h3 className={styles.welcomeTitle}>{name ? `Hi ${name}! I'm Zesto AI` : "Hi! I'm Zesto AI"}</h3>
      <p className={styles.welcomeText}>Your food guide. Ask me for ideas within a budget, something for your diet, offers, or where your order is.</p>
      {ready && (
        <div className={styles.suggestions} role="group" aria-label="Suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" className={styles.suggestion} onClick={() => onPick(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Message({ message, userId, canRetry }: { message: ChatMessage; userId: string | null; canRetry: boolean }) {
  if (message.role === "user") {
    return <p className={cx(styles.bubble, styles.user)}>{message.text}</p>;
  }
  const streaming = message.status === "streaming";
  return (
    <div className={styles.reply} aria-busy={streaming}>
      {(message.text || streaming) && (
        <div className={cx(styles.bubble, styles.assistant)}>
          {message.text && <Markdown text={message.text} onNavigate={closeOnPhone} />}
          {streaming && (!message.text || message.activity) && <Typing label={message.activity} />}
        </div>
      )}
      {message.cards.map((entry) => (
        <ChatCardView key={entry.key} entry={entry} onNavigate={closeOnPhone} onResolve={(resolved) => resolveCard(message.id, entry.key, resolved)} />
      ))}
      {message.status === "stopped" && <p className={styles.note}>Stopped.</p>}
      {message.status === "error" && (
        <p className={cx(styles.note, styles.error)} role="alert">
          {message.error}{" "}
          {canRetry && (
            <button type="button" className={styles.retry} onClick={() => retry(message.id, userId)}>
              Try again
            </button>
          )}
        </p>
      )}
    </div>
  );
}

/** Three bouncing dots, and what the assistant is doing if it's looking something up. */
function Typing({ label }: { label?: string }) {
  return (
    <span className={styles.typing} role="status">
      <span className={styles.dots} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className={label ? styles.activity : styles.visuallyHidden}>{label ?? "Zesto AI is typing"}</span>
    </span>
  );
}

function Composer({ inputRef, streaming, onSend }: { inputRef: RefObject<HTMLTextAreaElement | null>; streaming: boolean; onSend: (text: string) => void }) {
  const draft = useChatStore((s) => s.draft);
  const before = useRef("");
  const speech = useSpeech((heard) => setDraft(`${before.current}${heard}`));

  // Grows with what's typed, up to about five lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [draft, inputRef]);

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (streaming || !draft.trim()) return;
    speech.stop();
    onSend(draft);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends; Shift+Enter is a new line; not while an input method is composing a word.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };
  const toggleMic = () => {
    if (speech.listening) return speech.stop();
    before.current = draft.trim() ? `${draft.trimEnd()} ` : "";
    speech.start();
  };

  return (
    <form className={styles.composer} onSubmit={submit}>
      <label htmlFor="zesto-ai-input" className={styles.visuallyHidden}>
        Message Zesto AI
      </label>
      <textarea
        ref={inputRef}
        id="zesto-ai-input"
        className={styles.input}
        rows={1}
        value={draft}
        maxLength={CHAT_MESSAGE_MAX}
        placeholder={speech.listening ? "Listening…" : "Ask about food, offers or your order…"}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {speech.supported && (
        <button
          type="button"
          className={cx(styles.iconButton, speech.listening && styles.listening)}
          onClick={toggleMic}
          aria-pressed={speech.listening}
          aria-label={speech.listening ? "Stop listening" : "Speak your message"}
        >
          <MicIcon />
        </button>
      )}
      {streaming ? (
        <button type="button" className={styles.send} onClick={stopReply} aria-label="Stop the reply">
          <StopIcon />
        </button>
      ) : (
        <button type="submit" className={styles.send} disabled={!draft.trim()} aria-label="Send">
          <SendIcon />
        </button>
      )}
    </form>
  );
}

/** Not signed in: how many free messages are left. */
function GuestNote({ left }: { left: number }) {
  const { pathname, search } = useLocation();
  return (
    <p className={styles.guestNote}>
      {left} free message{left === 1 ? "" : "s"} left.{" "}
      <Link to="/login" state={{ from: pathname + search }} onClick={closeOnPhone}>
        Sign in
      </Link>{" "}
      to keep chatting and to ask about your orders.
    </p>
  );
}

function SignInPrompt({ outOfFreeMessages = false }: { outOfFreeMessages?: boolean }) {
  const { pathname, search } = useLocation();
  const link = useRef<HTMLAnchorElement>(null);
  // It takes the message box's place: take its focus too.
  useEffect(() => {
    if (outOfFreeMessages && (document.activeElement === document.body || !document.activeElement)) link.current?.focus();
  }, [outOfFreeMessages]);
  return (
    <div className={styles.signIn}>
      <p>
        {outOfFreeMessages
          ? `That's your ${GUEST_CHAT_MESSAGES} free messages. Sign in to keep chatting with Zesto AI.`
          : "Sign in to chat with Zesto AI. It can check your orders and fill your cart."}
      </p>
      <Link ref={link} to="/login" state={{ from: pathname + search }} className={styles.signInLink} onClick={closeOnPhone}>
        Sign in
      </Link>
    </div>
  );
}

const icon = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ResetIcon = () => (
  <svg {...icon}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);
const ChevronDownIcon = () => (
  <svg {...icon}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);
const MicIcon = () => (
  <svg {...icon}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
const SendIcon = () => (
  <svg {...icon}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const StopIcon = () => (
  <svg {...icon} fill="currentColor" stroke="none">
    <rect x="7" y="7" width="10" height="10" rx="2" />
  </svg>
);
