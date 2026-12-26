import { z } from "zod";

/**
 * The body of POST /api/chat, validated at runtime.
 *
 * The route used to read this with a TypeScript cast, which checks nothing:
 * the client sends the whole conversation on every turn, so whatever a signed
 * in client put there went to the model as written — any role, any length, any
 * number of turns. The blast radius was the caller's own account and their own
 * LLM key, but "typed" is not "validated" and this is the one route that
 * forwards its input to a paid API.
 *
 * The caps are far above what the composer produces and exist to bound a
 * request, not to shape a conversation.
 */
export const MAX_CHAT_MESSAGES = 400;
export const MAX_MESSAGE_CHARS = 100_000;
export const MAX_TOTAL_CHARS = 1_000_000;

const partSchema = z.looseObject({
  type: z.string(),
  text: z.string().optional(),
});

const messageSchema = z.looseObject({
  role: z.string(),
  content: z.string().optional(),
  parts: z.array(partSchema).optional(),
});

const bodySchema = z.looseObject({
  messages: z.array(messageSchema).min(1).max(MAX_CHAT_MESSAGES),
  // nullish, not optional: the composer sends `threadId: null` until the
  // first response hands it a thread.
  threadId: z.uuid().nullish(),
  mode: z.enum(["quick", "deep"]).nullish(),
  ephemeral: z.boolean().nullish(),
});

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export type ParsedChatRequest =
  | {
      ok: true;
      messages: ChatTurn[];
      threadId?: string;
      mode?: "quick" | "deep";
      ephemeral: boolean;
    }
  | { ok: false; error: string };

/**
 * Normalises both wire formats (AI SDK v7 `parts[]`, older `content`) to plain
 * turns, and keeps only the two roles a conversation has. A `system` or `tool`
 * turn from the client is dropped rather than forwarded: the system prompt is
 * built on the server, and nothing the composer sends carries another role.
 */
export function parseChatRequest(body: unknown): ParsedChatRequest {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue.path.join(".");
    return {
      ok: false,
      error: where ? `${where}: ${issue.message}` : issue.message,
    };
  }

  const messages: ChatTurn[] = [];
  let total = 0;
  for (const m of parsed.data.messages) {
    if (m.role !== "user" && m.role !== "assistant") continue;
    const content =
      m.content ??
      m.parts
        ?.filter((p) => p.type === "text")
        .map((p) => p.text ?? "")
        .join("") ??
      "";
    if (content.length > MAX_MESSAGE_CHARS) {
      return { ok: false, error: "A message is too long." };
    }
    total += content.length;
    messages.push({ role: m.role, content });
  }

  if (messages.length === 0) {
    return { ok: false, error: "messages required" };
  }
  if (total > MAX_TOTAL_CHARS) {
    return { ok: false, error: "The conversation is too long." };
  }

  return {
    ok: true,
    messages,
    threadId: parsed.data.threadId ?? undefined,
    mode: parsed.data.mode ?? undefined,
    ephemeral: parsed.data.ephemeral === true,
  };
}
