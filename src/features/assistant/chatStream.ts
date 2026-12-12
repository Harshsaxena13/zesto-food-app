import { CHAT_EVENTS, type ChatEventData, type ChatEventName, ChatEventSchemas } from "@zesto/shared";

export type ChatEvent = { [E in ChatEventName]: { event: E; data: ChatEventData<E> } }[ChatEventName];

const isEventName = (name: string): name is ChatEventName => (CHAT_EVENTS as readonly string[]).includes(name);

/**
 * The events of a Server-Sent Events body, as they arrive. Blocks are separated by a blank line;
 * `event:` names one, `data:` lines carry its JSON, `:` lines are keep-alive comments. Events that
 * aren't Zesto AI's, or don't match their schema, are skipped.
 */
export async function* readChatEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let boundary: RegExpExecArray | null;
      while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
        const block = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const event = parseBlock(block);
        if (event) yield event;
      }
      if (done) break;
    }
    const last = buffer.trim() ? parseBlock(buffer) : null;
    if (last) yield last;
  } finally {
    reader.releaseLock();
  }
}

function parseBlock(block: string): ChatEvent | null {
  let name = "message";
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? "" : line.slice(colon + 1).replace(/^ /, "");
    if (field === "event") name = value;
    else if (field === "data") data.push(value);
  }
  if (data.length === 0 || !isEventName(name)) return null;
  try {
    const parsed = ChatEventSchemas[name].safeParse(JSON.parse(data.join("\n")));
    return parsed.success ? ({ event: name, data: parsed.data } as ChatEvent) : null;
  } catch {
    return null;
  }
}
