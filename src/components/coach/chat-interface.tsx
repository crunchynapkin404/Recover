"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Ghost,
  History,
  Mic,
  MicOff,
  Send,
  Sparkles,
  SquarePen,
} from "lucide-react";
import { ArtifactCard } from "./artifact-card";
import { HistoryPanel, type HistoryThread } from "./history-panel";
import { useDictation } from "@/lib/use-dictation";
import { InlineMarkdown } from "@/components/ui/inline-markdown";
import { EmptyState } from "@/components/ui/empty-state";
import type { ChartSpec } from "@/lib/tools/render-chart";
import type { InboxItem } from "@/lib/coach-inbox";

interface Props {
  configured: boolean;
  defaultMode: "quick" | "deep";
  initialThreadId?: string | null;
  /** Non-ephemeral + ghost chat threads (kind === "chat" only — system
   * threads are read through `inboxItems` instead). */
  threads: HistoryThread[];
  inboxItems: InboxItem[];
  unread: number;
  /** Pinned coach language (code from SUPPORTED_COACH_LANGUAGES); "auto"
   * or unset localizes suggestion chips to English, matching the same
   * fallback coach-persona.ts uses for an unrecognized code. */
  language?: string;
}

/** Suggestion chip text per pinned coach language. "auto" has no single
 * language to localize to (it varies per message), so it — and any
 * unrecognized code — falls back to English, same as the prompt's own
 * LANGUAGE RULE fallback in coach-persona.ts. */
const SUGGESTIONS_BY_LANGUAGE: Record<
  string,
  readonly [string, string, string]
> = {
  auto: ["How should I train today?", "Why is my HRV low?", "Analyze my week"],
  en: ["How should I train today?", "Why is my HRV low?", "Analyze my week"],
  nl: [
    "Hoe moet ik vandaag trainen?",
    "Waarom is mijn HRV laag?",
    "Analyseer mijn week",
  ],
  de: [
    "Wie sollte ich heute trainieren?",
    "Warum ist meine HRV niedrig?",
    "Analysiere meine Woche",
  ],
  fr: [
    "Comment devrais-je m'entraîner aujourd'hui ?",
    "Pourquoi mon HRV est-il bas ?",
    "Analyse ma semaine",
  ],
  es: [
    "¿Cómo debería entrenar hoy?",
    "¿Por qué mi HRV está bajo?",
    "Analiza mi semana",
  ],
  it: [
    "Come dovrei allenarmi oggi?",
    "Perché il mio HRV è basso?",
    "Analizza la mia settimana",
  ],
  pt: [
    "Como devo treinar hoje?",
    "Por que meu HRV está baixo?",
    "Analise minha semana",
  ],
  pl: [
    "Jak powinienem dziś trenować?",
    "Dlaczego mój HRV jest niski?",
    "Przeanalizuj mój tydzień",
  ],
  sv: [
    "Hur ska jag träna idag?",
    "Varför är min HRV låg?",
    "Analysera min vecka",
  ],
  no: [
    "Hvordan bør jeg trene i dag?",
    "Hvorfor er HRV-en min lav?",
    "Analyser uken min",
  ],
  da: [
    "Hvordan bør jeg træne i dag?",
    "Hvorfor er min HRV lav?",
    "Analyser min uge",
  ],
  fi: [
    "Miten minun pitäisi harjoitella tänään?",
    "Miksi HRV:ni on matala?",
    "Analysoi viikkoni",
  ],
  tr: [
    "Bugün nasıl antrenman yapmalıyım?",
    "HRV'm neden düşük?",
    "Haftamı analiz et",
  ],
  ru: [
    "Как мне сегодня тренироваться?",
    "Почему у меня низкий HRV?",
    "Проанализируй мою неделю",
  ],
  uk: [
    "Як мені сьогодні тренуватися?",
    "Чому мій HRV низький?",
    "Проаналізуй мій тиждень",
  ],
  ja: [
    "今日はどうトレーニングすべきですか?",
    "なぜHRVが低いのですか?",
    "今週を分析して",
  ],
  ko: [
    "오늘 어떻게 훈련해야 하나요?",
    "왜 제 HRV가 낮은가요?",
    "이번 주를 분석해줘",
  ],
  zh: ["我今天应该怎么训练?", "为什么我的HRV偏低?", "分析我这一周"],
  ar: ["كيف يجب أن أتدرب اليوم؟", "لماذا معدل HRV لدي منخفض؟", "حلل أسبوعي"],
  hi: [
    "आज मुझे कैसे ट्रेनिंग करनी चाहिए?",
    "मेरा HRV कम क्यों है?",
    "मेरे सप्ताह का विश्लेषण करें",
  ],
};

export function ChatInterface({
  configured,
  defaultMode,
  initialThreadId,
  threads,
  inboxItems,
  unread,
  language,
}: Props) {
  const suggestions =
    SUGGESTIONS_BY_LANGUAGE[language ?? "auto"] ?? SUGGESTIONS_BY_LANGUAGE.auto;
  const [activeThreadId, setActiveThreadId] = useState<string | null>(
    initialThreadId ?? null
  );
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"quick" | "deep">(defaultMode);
  const [ghost, setGhost] = useState(false);
  const [showThreadMenu, setShowThreadMenu] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Wrap fetch to capture X-Thread-Id from the streaming response and adopt
  // it once, so a new conversation doesn't spawn a fresh thread per message.
  // Closes over activeThreadId directly (transport re-memoizes on it below).
  const wrappedFetch = useCallback(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await fetch(input, init);
      const newThreadId = res.headers.get("X-Thread-Id");
      if (newThreadId && !activeThreadId) {
        setActiveThreadId(newThreadId);
      }
      return res;
    },
    [activeThreadId]
  );

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          threadId: activeThreadId,
          mode,
          ephemeral: ghost && !activeThreadId,
        },
        fetch: wrappedFetch,
      }),
    [activeThreadId, mode, ghost, wrappedFetch]
  );

  const {
    messages,
    sendMessage,
    status,
    setMessages,
    error: chatError,
  } = useChat({ transport });

  const isLoading = status === "streaming" || status === "submitted";

  // Auto-scroll on every message change — new user bubble, streaming growth,
  // and the typing indicator all count as a "message change".
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  const fetchThreadMessages = useCallback(
    async (threadId: string) => {
      try {
        const res = await fetch(`/api/chat/threads?id=${threadId}`);
        if (res.ok) {
          const data = await res.json();
          setMessages(
            data.messages.map(
              (m: { id: string; role: string; content: string }) => ({
                id: m.id,
                role: m.role as "user" | "assistant",
                parts: [{ type: "text" as const, text: m.content }],
              })
            )
          );
        }
      } catch {
        // ignore fetch errors
      }
    },
    [setMessages]
  );

  // Deep link (?thread=…): activeThreadId is seeded from the prop above;
  // fetch its messages once on mount. Switching threads via History always
  // remounts this component (page.tsx keys it by thread id) rather than
  // updating this in place, so a mount-only effect is correct here.
  useEffect(() => {
    if (initialThreadId) void fetchThreadMessages(initialThreadId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendText = useCallback(
    (text: string) => {
      if (!text.trim() || isLoading) return;
      sendMessage({ text });
      setInput("");
      if (taRef.current) taRef.current.style.height = "auto";
    },
    [isLoading, sendMessage]
  );

  const handleSubmit = useCallback(
    (e?: { preventDefault?: () => void }) => {
      e?.preventDefault?.();
      sendText(input);
    },
    [input, sendText]
  );

  const handleTextareaChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setInput(e.target.value);
      const ta = e.target;
      ta.style.height = "auto";
      ta.style.height = `${Math.min(120, ta.scrollHeight)}px`;
    },
    []
  );

  const handleTextareaKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendText(input);
      }
    },
    [input, sendText]
  );

  // ── v0.15 voice input — Web Speech API, dictation only (never auto-sends).
  const [showDictationHint, setShowDictationHint] = useState(false);
  const dictation = useDictation((chunk) =>
    setInput((prev) => (prev ? prev + " " : "") + chunk)
  );

  /** Wraps the shared hook to show the one-time processing hint. */
  const toggleDictation = useCallback(() => {
    if (
      !dictation.dictating &&
      !localStorage.getItem("recover-dictation-hint")
    ) {
      localStorage.setItem("recover-dictation-hint", "1");
      setShowDictationHint(true);
    }
    dictation.toggle();
  }, [dictation]);

  const startNewChat = useCallback(() => {
    setActiveThreadId(null);
    setGhost(false);
    setMessages([]);
  }, [setMessages]);

  // Desktop dropdown: close on Esc or a click outside the button+panel.
  useEffect(() => {
    if (!showThreadMenu) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setShowThreadMenu(false);
    }
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowThreadMenu(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [showThreadMenu]);

  if (!configured) {
    return (
      <div className="flex min-h-[60svh] items-center justify-center px-6">
        <div className="glass mx-auto max-w-sm rounded-[2.5rem] p-8 text-center">
          <p className="mb-4 text-caption text-ink-secondary">
            The AI coach needs an LLM key to work. Add your Anthropic API key or
            configure a local Ollama endpoint in Settings.
          </p>
          <Link
            href="/settings?open=coach#coach"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-6 py-3 font-bold text-accent-foreground transition-colors hover:bg-accent/90"
          >
            Configure AI Coach
          </Link>
        </div>
      </div>
    );
  }

  const activeTitle =
    threads.find((t) => t.id === activeThreadId)?.title ??
    inboxItems.find((i) => i.threadId === activeThreadId)?.title ??
    "New chat";
  const historyHref = `/coach?history=1${activeThreadId ? `&thread=${activeThreadId}` : ""}`;

  return (
    <div className="flex h-svh flex-col">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <header className="relative z-20 shrink-0">
        <div className="mx-auto w-full max-w-3xl px-5 pt-6 lg:pt-7">
          {/* Mobile */}
          <div className="flex items-center justify-between lg:hidden">
            <h1 className="text-title font-bold tracking-[-0.03em]">Coach</h1>
            <div className="flex items-center gap-2">
              {!activeThreadId && (
                <button
                  onClick={() => setGhost((g) => !g)}
                  aria-pressed={ghost}
                  aria-label="Ghost chat — deletes after 24 hours"
                  className={`glass flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95 ${
                    ghost
                      ? "bg-ghost-tint text-ghost-ink"
                      : "text-ink-secondary"
                  }`}
                >
                  <Ghost className="size-[18px]" />
                </button>
              )}
              <Link
                href={historyHref}
                // Contains what the link shows ("History · 3"), WCAG 2.5.3
                // Label in Name, so a speech user can say what they see.
                aria-label={
                  unread > 0
                    ? `History, ${unread} unread, and inbox`
                    : "History and inbox"
                }
                className="glass flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-label font-bold uppercase tracking-wider text-ink-secondary"
              >
                <History className="size-3.5" aria-hidden />
                History
                {unread > 0 && <span className="text-accent">· {unread}</span>}
              </Link>
              <button
                onClick={startNewChat}
                aria-label="Start new chat"
                className="glass flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95"
              >
                <SquarePen aria-hidden className="size-[18px]" />
              </button>
            </div>
          </div>

          {/* Desktop */}
          <div className="hidden items-center justify-between lg:flex">
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setShowThreadMenu((v) => !v)}
                aria-expanded={showThreadMenu}
                aria-haspopup="true"
                className="glass flex max-w-[420px] items-center gap-2 rounded-2xl px-3.5 py-2.5"
              >
                <span className="truncate text-caption font-bold tracking-[-0.02em]">
                  {activeTitle}
                </span>
                {unread > 0 && (
                  <span className="shrink-0 text-label font-bold text-accent">
                    · {unread}
                  </span>
                )}
                <ChevronDown
                  aria-hidden
                  className={`size-3.5 shrink-0 text-ink-muted transition-transform ${
                    showThreadMenu ? "rotate-180" : ""
                  }`}
                />
              </button>
              {showThreadMenu && (
                <div
                  onClickCapture={() => setShowThreadMenu(false)}
                  className="menu-pop absolute left-0 top-[calc(100%+8px)] z-30 max-h-[70vh] w-[400px] overflow-auto rounded-[18px] border border-hairline bg-surface-overlay p-3.5 shadow-2xl backdrop-blur-xl"
                >
                  <HistoryPanel
                    inboxItems={inboxItems}
                    threads={threads}
                    activeThreadId={activeThreadId}
                    unread={unread}
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!activeThreadId && (
                <button
                  onClick={() => setGhost((g) => !g)}
                  aria-pressed={ghost}
                  aria-label="Ghost chat — deletes after 24 hours"
                  className={`glass flex h-[38px] w-[38px] items-center justify-center rounded-full transition-transform active:scale-95 ${
                    ghost
                      ? "bg-ghost-tint text-ghost-ink"
                      : "text-ink-secondary"
                  }`}
                >
                  <Ghost className="size-4" />
                </button>
              )}
              <button
                onClick={startNewChat}
                aria-label="Start new chat"
                className="glass flex h-[38px] w-[38px] items-center justify-center rounded-full transition-transform active:scale-95"
              >
                <SquarePen aria-hidden className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {ghost && !activeThreadId && (
          // tracking-wide, not -widest: at the 12px text-label floor (Task 6
          // lifted this off a sub-floor 9px arbitrary size) the wider tracking pushed
          // this string past 390px, the capture pipeline's real phone
          // viewport (VIEWPORTS.phone in verify-surfaces.ts), wrapping to a
          // second line. Confirmed one line at 390px by measurement
          // (getClientRects() on the text node: 1 rect, 364px wide) — this
          // state isn't reachable through the checked-in capture pipeline
          // (client-only React state behind no URL param), so it was
          // verified with a throwaway script instead. Copy is unchanged:
          // still says it's a ghost chat and that it disappears in 24h.
          <p className="mt-2 text-center text-label font-bold uppercase tracking-wide text-ghost-ink">
            Ghost chat — deletes in 24 h, no memories saved
          </p>
        )}
      </header>

      {/* ── Messages ────────────────────────────────────────────────── */}
      {/* tabIndex so the scrollable transcript is keyboard-reachable (axe
          scrollable-region-focusable) — its children are message text, not
          controls, so nothing inside it is focusable on its own. */}
      <main
        id="main-content"
        ref={scrollRef}
        tabIndex={0}
        className="hide-scrollbar flex-1 overflow-y-auto"
      >
        <div className="mx-auto w-full max-w-3xl px-5 pb-4 pt-2">
          {messages.length === 0 && (
            <div className="flex flex-col items-center gap-5 pt-[8vh] text-center">
              <EmptyState
                icon={Sparkles}
                message="Ask about your readiness, training load, recovery trends — the coach cites your real numbers."
                className="max-w-sm"
              />
              <div className="flex w-full max-w-[300px] flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendText(s)}
                    className="glass rounded-2xl px-4 py-3 text-caption font-medium text-ink-secondary"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => {
            const text =
              m.parts
                ?.filter(
                  (p): p is { type: "text"; text: string } => p.type === "text"
                )
                .map((p) => p.text)
                .join("") ?? "";
            const artifacts = (m.parts ?? []).filter(
              (p) =>
                p.type === "tool-invocation" &&
                "result" in p &&
                typeof p.result === "object" &&
                p.result !== null &&
                (p.result as Record<string, unknown>).artifact === true
            );
            if (!text && artifacts.length === 0) return null;
            const isUser = m.role === "user";
            return (
              <div
                key={m.id}
                className={`mb-6 flex w-full flex-col ${
                  isUser
                    ? "ml-auto max-w-[85%] items-end"
                    : "max-w-[90%] items-start"
                }`}
              >
                {text && (
                  <div
                    className={`rounded-2xl p-4 text-body leading-relaxed text-ink-primary ${
                      isUser ? "chat-bubble-user" : "chat-bubble-ai"
                    }`}
                  >
                    <span className="whitespace-pre-wrap">
                      <InlineMarkdown text={text} />
                    </span>
                  </div>
                )}
                {artifacts.map((p) => {
                  const part = p as unknown as {
                    toolCallId: string;
                    result: { spec: ChartSpec };
                  };
                  return (
                    <ArtifactCard
                      key={part.toolCallId}
                      spec={part.result.spec}
                    />
                  );
                })}
              </div>
            );
          })}
          {isLoading && (
            <div className="mb-6 flex max-w-[85%] flex-col items-start">
              <div className="chat-bubble-ai rounded-2xl p-4 text-caption">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:0.2s]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent [animation-delay:0.4s]" />
                </span>
              </div>
            </div>
          )}
          {chatError && (
            <div className="mb-6 flex max-w-[85%] flex-col items-start">
              <div className="rounded-2xl border border-destructive-ink bg-destructive-tint p-4 text-caption text-destructive-ink">
                Coach error:{" "}
                {chatError.message || "Connection failed. Check LLM settings."}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Composer (in flow — never fixed) ───────────────────────────── */}
      <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+96px)] lg:pb-6">
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-[26px] border border-hairline bg-surface-overlay p-2 shadow-2xl backdrop-blur-xl"
        >
          <div
            role="group"
            aria-label="Thinking mode"
            className="mb-0.5 flex shrink-0 rounded-full bg-surface-raised p-0.5"
          >
            {(["quick", "deep"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className={`rounded-full px-2.5 py-1.5 text-label font-bold uppercase tracking-wider transition-colors ${
                  mode === m
                    ? // A translucent bg-accent/20 tint under solid text-accent
                      // measured 4.1:1 here (desktop only — the label text is
                      // hidden lg:inline, so phone never renders it): the same
                      // own-hue-at-low-opacity trap Task 5 fixed for the inbox
                      // kind tiles, just below the AA floor instead of well
                      // under it. Solid fill + accent-foreground is the
                      // established idiom for accent CTAs elsewhere in this
                      // file (the send button, the configure-AI-coach button)
                      // and clears 4.5:1 with real margin in both themes
                      // (5.48:1 light, 8.28:1 dark) rather than riding the edge.
                      "bg-accent text-accent-foreground"
                    : "text-ink-muted"
                }`}
              >
                {m === "quick" ? "⚡" : "🧠"}
                <span className="hidden lg:inline">
                  {" "}
                  {m === "quick" ? "Quick" : "Deep"}
                </span>
              </button>
            ))}
          </div>
          <textarea
            ref={taRef}
            rows={1}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleTextareaKeyDown}
            placeholder="Message your coach…"
            disabled={isLoading}
            className="max-h-[120px] flex-1 resize-none bg-transparent px-2 py-2 text-body leading-relaxed text-ink-primary outline-none placeholder:text-ink-muted"
          />
          {dictation.supported && (
            <button
              type="button"
              onClick={toggleDictation}
              aria-pressed={dictation.dictating}
              aria-label={
                dictation.dictating ? "Stop dictation" : "Dictate a message"
              }
              className={`mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                dictation.dictating
                  ? "bg-destructive-tint text-destructive-ink"
                  : "bg-surface-raised text-ink-muted"
              }`}
            >
              {dictation.dictating ? (
                <MicOff className="size-4" />
              ) : (
                <Mic className="size-4" />
              )}
            </button>
          )}
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Send message"
            className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-transform active:scale-90 disabled:opacity-40"
          >
            <Send aria-hidden className="size-[18px]" />
          </button>
        </form>
        {showDictationHint && (
          <p className="mt-2 px-2 text-center text-label text-ink-muted">
            Speech is transcribed by your browser and may be processed on its
            vendor&apos;s servers. Recover never sees or stores audio.
          </p>
        )}
      </div>
    </div>
  );
}
