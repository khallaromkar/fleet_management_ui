"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Clock,
  Mic,
  MicOff,
  PlusCircle,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { suggestedAssistantQuestions } from "@/lib/assistant";
import { clearJarvisHistory, streamSmartChat, type JarvisStrategy, type JarvisPipeline } from "@/lib/jarvis";
import { clearAssistantMessages, createAssistantMessage, subscribeToDemoState } from "@/lib/data/repository";
import type { AssistantMessage, AssistantMessageStrategy, LetzRydDemoState } from "@/lib/data/types";
import { formatDateTime } from "@/lib/format";
import {
  type ChatMessage,
  type ChatSession,
  createChatSession,
  deleteChatSession,
  formatSessionDate,
  listChatSessions,
  loadChatSession,
  saveChatSession,
} from "@/lib/chatSessions";

// =============================================================================
// ✏️  WAKE WORD CONFIG — change `phrases` to whatever you want
// =============================================================================
export const WAKE_WORD_CONFIG = {
  phrases: ["hey jarvis", "hi jarvis", "hello jarvis"],
  silenceGapMs: 1500,
  restartDebounceMs: 400,
  lang: "en-IN",
} as const;
// =============================================================================

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type StreamingStatus = "idle" | "thinking" | "streaming" | "error";

/**
 * idle      = mic fully off — default on load, after answer spoken
 * listening = driver tapped the orb, now scanning for wake word (one shot)
 * activated = wake word heard, capturing the question
 * processing = question sent to Jarvis
 * speaking  = TTS playing the answer
 * muted     = driver explicitly muted — orb stays dark until unmuted
 */
type WakeState = "idle" | "muted" | "listening" | "activated" | "processing" | "speaking";

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: { transcript: string };
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionErrorLike { error?: string }
interface SpeechRecognitionLike {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror:  ((e: SpeechRecognitionErrorLike)  => void) | null;
  onend:    (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}
interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

export interface DriverAssistantChatProps {
  initialState: LetzRydDemoState;
  activeDriverId: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getSortedMessages(state: LetzRydDemoState): AssistantMessage[] {
  return [...state.assistantMessages].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

const STRATEGY_LABEL: Record<JarvisStrategy, string> = {
  rag: "from manual", kg: "KG", kg_miss: "KG miss", kg_error: "KG error",
  user_data: "from your data",
};

const PIPELINE_LABEL: Record<JarvisPipeline, string> = {
  car:  "from manual",
  data: "from your data",
};

function containsWakeWord(t: string): boolean {
  const l = t.toLowerCase();
  return WAKE_WORD_CONFIG.phrases.some((p) => l.includes(p));
}

function stripWakeWord(t: string): string {
  let s = t.toLowerCase().trim();
  const sorted = [...WAKE_WORD_CONFIG.phrases].sort((a, b) => b.length - a.length);
  for (const p of sorted) s = s.replace(p, "");
  return s.trim();
}

function buildRec(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const win = window as SpeechWindow;
  const RC = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  if (!RC) return null;
  const r = new RC();
  r.lang = WAKE_WORD_CONFIG.lang;
  r.continuous = false;
  r.interimResults = true;
  return r;
}

/** Convert repo AssistantMessage → session ChatMessage */
function toSessionMsg(m: AssistantMessage): ChatMessage {
  return {
    id: m.id, role: m.role as "driver" | "assistant",
    text: m.text, source: m.source,
    strategy: m.strategy, createdAt: m.createdAt,
  };
}

// ---------------------------------------------------------------------------
// MicOrb — the big always-visible listening indicator in the composer
// ---------------------------------------------------------------------------

function MicOrb({
  wakeState,
  voiceSupported,
  onOrbClick,
}: {
  wakeState: WakeState;
  voiceSupported: boolean;
  onOrbClick: () => void;
}) {
  if (!voiceSupported) return null;

  const isIdle      = wakeState === "idle";
  const isMuted     = wakeState === "muted";
  const isListening = wakeState === "listening";
  const isActive    = wakeState === "activated";
  const isOff       = isIdle || isMuted;

  const label =
    isMuted     ? "Muted"      :
    isIdle      ? "Tap to activate" :
    isListening ? "Listening"  :
    isActive    ? "Hearing…"   :
    wakeState === "speaking" ? "Speaking" : "Thinking";

  return (
    <div className="relative flex shrink-0 flex-col items-center gap-1">
      {/* Ripple rings — only while actively listening for wake word */}
      {isListening && (
        <>
          <span className="absolute inset-0 m-auto size-10 animate-ping rounded-full bg-emerald-400/25" />
          <span className="absolute inset-0 m-auto size-10 animate-ping rounded-full bg-emerald-400/10 [animation-delay:0.5s]" />
        </>
      )}

      <button
        type="button"
        onClick={onOrbClick}
        aria-label={label}
        aria-pressed={isListening || isActive}
        className={[
          "relative z-10 mb-1 grid size-10 shrink-0 place-items-center rounded-full border-2 transition-all duration-300",
          isOff
            ? "border-ink-200 bg-ink-100 text-ink-400 hover:border-ink-300 hover:bg-ink-200 hover:text-ink-600"
            : isListening
              ? "border-emerald-300 bg-emerald-50 text-emerald-500 shadow-[0_0_0_3px_rgba(52,211,153,0.15)]"
              : isActive
                ? "border-service-assistant bg-service-assistant/10 text-service-assistant shadow-[0_0_0_4px_rgba(147,51,234,0.15)] animate-pulse"
                : "border-amber-300 bg-amber-50 text-amber-500 animate-pulse",
        ].join(" ")}
      >
        {isOff
          ? <MicOff className="size-4" />
          : <Mic className={`size-4 ${isListening ? "" : "animate-pulse"}`} />}
      </button>

      <span className={`text-[10px] font-bold leading-none ${
        isOff       ? "text-ink-400" :
        isListening ? "text-emerald-500" :
        isActive    ? "text-service-assistant" :
                      "text-amber-500"
      }`}>
        {label}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MessageBubble
// ---------------------------------------------------------------------------

function MessageBubble({ message }: { message: AssistantMessage | ChatMessage }) {
  const isAssistant = message.role === "assistant";
  return (
    <article className={`flex gap-3 ${isAssistant ? "items-start" : "items-start justify-end"}`}>
      {isAssistant && (
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-service-assistant/15 text-service-assistant">
          <Bot className="size-4" />
        </span>
      )}
      <div className={`max-w-[78%] space-y-1.5 ${isAssistant ? "" : "items-end"}`}>
        <div className={`rounded-2xl px-4 py-3 text-sm leading-6 ${
          isAssistant
            ? "rounded-tl-sm bg-white text-ink-800 shadow-sm ring-1 ring-ink-100"
            : "rounded-tr-sm bg-brand-600 text-white"
        }`}>
          {message.text}
        </div>
        <div className={`flex flex-wrap items-center gap-2 px-1 ${isAssistant ? "" : "justify-end"}`}>
          <span className="text-[11px] text-ink-400">{formatDateTime(message.createdAt)}</span>
          {message.source === "jarvis" && message.strategy && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              message.strategy === "kg"        ? "bg-emerald-50 text-emerald-600"
              : message.strategy === "rag"     ? "bg-emerald-50 text-emerald-600"
              : message.strategy === "user_data" ? "bg-brand-50 text-brand-600"
              : "bg-amber-50 text-amber-600"
            }`}>
              {STRATEGY_LABEL[message.strategy as JarvisStrategy] ?? message.strategy}
            </span>
          )}
        </div>
      </div>
      {!isAssistant && <span className="mt-0.5 size-8 shrink-0" />}
    </article>
  );
}

// ---------------------------------------------------------------------------
// StreamingBubble
// ---------------------------------------------------------------------------

function StreamingBubble({ text, isThinking }: { text: string; isThinking: boolean }) {
  return (
    <article className="flex items-start gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-service-assistant/15 text-service-assistant">
        <Bot className="size-4" />
      </span>
      <div className="max-w-[78%] rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-sm leading-6 text-ink-800 shadow-sm ring-1 ring-ink-100">
        {isThinking && !text ? (
          <span className="flex items-center gap-2 text-ink-400">
            <Sparkles className="size-3.5 animate-pulse text-service-assistant" />
            Searching knowledge base…
          </span>
        ) : (
          <>
            {text}
            <span className="ml-0.5 inline-block h-3.5 w-0.5 translate-y-0.5 animate-pulse rounded-full bg-service-assistant" />
          </>
        )}
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// HistoryPanel — slide-in drawer
// ---------------------------------------------------------------------------

function HistoryPanel({
  sessions,
  onLoad,
  onDelete,
  onClose,
}: {
  sessions: ChatSession[];
  onLoad: (s: ChatSession) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute inset-y-0 right-0 z-50 flex w-80 flex-col border-l border-ink-100 bg-white shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <Clock className="size-4 text-service-assistant" />
          <span className="text-sm font-bold text-ink-950">Chat history</span>
          <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[10px] font-bold text-ink-500">
            {sessions.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-full hover:bg-ink-100"
          aria-label="Close history"
        >
          <X className="size-3.5 text-ink-500" />
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Clock className="mb-2 size-8 text-ink-200" />
            <p className="text-sm font-semibold text-ink-400">No history yet</p>
            <p className="mt-1 text-xs text-ink-300">
              Start a conversation — it will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-ink-50">
            {sessions.map((s) => (
              <li key={s.id} className="group flex items-start gap-2 px-4 py-3 hover:bg-ink-50/60">
                <button
                  type="button"
                  onClick={() => onLoad(s)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-semibold text-ink-800 group-hover:text-brand-700">
                    {s.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-400">
                    {formatSessionDate(s.updatedAt)} · {s.messages.length} messages
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(s.id)}
                  aria-label="Delete session"
                  className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full opacity-0 transition group-hover:opacity-100 hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function DriverAssistantChat({ initialState, activeDriverId: _ }: DriverAssistantChatProps) {
  const [state, setState]                   = useState(initialState);
  const [question, setQuestion]             = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [error, setError]                   = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting]     = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [streamingStatus, setStreamingStatus] = useState<StreamingStatus>("idle");
  const [streamingText, setStreamingText]   = useState("");
  const [wakeState, setWakeState]           = useState<WakeState>("idle");

  // Session management
  const [currentSession, setCurrentSession] = useState<ChatSession>(() => createChatSession());
  const [sessionMessages, setSessionMessages] = useState<ChatMessage[]>([]);
  const [historySessions, setHistorySessions] = useState<ChatSession[]>([]);
  const [historyOpen, setHistoryOpen]        = useState(false);
  // true = showing a loaded historical session (read-only view)
  const [isViewingHistory, setIsViewingHistory] = useState(false);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const recRef            = useRef<SpeechRecognitionLike | null>(null);
  const streamAbortRef    = useRef<AbortController | null>(null);
  const bottomRef         = useRef<HTMLDivElement | null>(null);
  const restartTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const synthSupportedRef = useRef(false);
  const wakeStateRef      = useRef<WakeState>("idle");
  const accumulatedRef    = useRef("");
  const currentSessionRef = useRef<ChatSession>(currentSession);

  useEffect(() => { wakeStateRef.current = wakeState; }, [wakeState]);
  useEffect(() => { currentSessionRef.current = currentSession; }, [currentSession]);

  const USE_KG = true; // kept for reference — streamSmartChat always sends use_kg: true

  // ── Session helpers ───────────────────────────────────────────────────────

  function refreshHistory() {
    setHistorySessions(listChatSessions());
  }

  /** Appends a message to the current live session */
  function appendToSession(msg: ChatMessage) {
    setCurrentSession((prev) => {
      const updated = { ...prev, messages: [...prev.messages, msg] };
      saveChatSession(updated);
      return updated;
    });
    setSessionMessages((prev) => [...prev, msg]);
  }

  /** Save current session and start a brand new one */
  function startNewSession() {
    const cur = currentSessionRef.current;
    if (cur.messages.length > 0) saveChatSession(cur);
    const fresh = createChatSession();
    setCurrentSession(fresh);
    currentSessionRef.current = fresh;
    setSessionMessages([]);
    setIsViewingHistory(false);
    refreshHistory();
  }

  /** Load a historical session for viewing (read-only) */
  function loadSession(session: ChatSession) {
    setIsViewingHistory(true);
    setHistoryOpen(false);
    setCurrentSession(session);
    setSessionMessages(session.messages);
  }

  // ── Low-level voice helpers ───────────────────────────────────────────────

  function clearTimers() {
    if (restartTimerRef.current) { clearTimeout(restartTimerRef.current); restartTimerRef.current = null; }
    if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
  }

  function abortRec() {
    if (recRef.current) {
      recRef.current.onresult = null;
      recRef.current.onerror  = null;
      recRef.current.onend    = null;
      try { recRef.current.abort(); } catch { /* ignore */ }
      recRef.current = null;
    }
  }

  // ── goIdle — mic fully off, no restart ───────────────────────────────────

  function goIdle() {
    clearTimers();
    abortRec();
    wakeStateRef.current = "idle";
    setWakeState("idle");
    accumulatedRef.current = "";
    setLiveTranscript("");
  }

  // ── Orb click — tap to start listening, tap again to cancel ──────────────

  function handleOrbClick() {
    const ws = wakeStateRef.current;
    if (ws === "processing" || ws === "speaking") {
      streamAbortRef.current?.abort();
      window.speechSynthesis?.cancel();
      goIdle();
      return;
    }
    if (ws === "listening" || ws === "activated") {
      goIdle();
      return;
    }
    // idle → start one wake-word session
    startWakeListener();
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  const submitQuestion = useCallback(async (text: string, source: "typed" | "speech") => {
    const trimmed = text.trim();
    if (!trimmed) return;

    // If viewing history, switch back to live session first
    if (isViewingHistory) {
      startNewSession();
    }

    clearTimers();
    abortRec();
    streamAbortRef.current?.abort();
    setIsSubmitting(true);
    setError(null);
    setStreamingText("");
    setStreamingStatus("thinking");
    setWakeState("processing");
    wakeStateRef.current = "processing";
    setQuestion("");
    setLiveTranscript("");
    accumulatedRef.current = "";

    // Persist driver message
    const driverMsg = await createAssistantMessage({ role: "driver", text: trimmed, source });
    appendToSession(toSessionMsg(driverMsg));

    let buf = "";
    let routedPipeline: JarvisPipeline | undefined = undefined;

    const ctrl = streamSmartChat(trimmed, "driver-assistant", {}, {
      onThinking: () => setStreamingStatus("thinking"),
      onRouted: (pipeline) => { routedPipeline = pipeline; },
      onToken: (t) => {
        buf += t;
        setStreamingText(buf);
        setStreamingStatus("streaming");
      },
      onDone: (done) => {
        const answer = buf || "No answer returned.";
        // Prefer the routed pipeline label, fall back to done.strategy
        const strategyLabel = routedPipeline
          ? PIPELINE_LABEL[routedPipeline]
          : (STRATEGY_LABEL[done.strategy as JarvisStrategy] ?? done.strategy);
        void createAssistantMessage({
          role: "assistant", text: answer, source: "jarvis",
          strategy: done.strategy as AssistantMessageStrategy,
        }).then((saved) => appendToSession(toSessionMsg(saved)));

        setStreamingStatus("idle");
        setStreamingText("");
        setIsSubmitting(false);

        if (synthSupportedRef.current && wakeStateRef.current !== "muted" && wakeStateRef.current !== "idle") {
          speakAnswer(answer);
        } else {
          goIdle();
        }

        // Log the pipeline so developers can see routing in the console
        console.debug(`[Jarvis] pipeline=${routedPipeline ?? "unknown"} strategy=${done.strategy} label="${strategyLabel}"`);
      },
      onError: (msg) => {
        setStreamingStatus("error");
        setStreamingText("");
        setIsSubmitting(false);
        setError(msg);
        goIdle();
      },
    });

    streamAbortRef.current = ctrl;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isViewingHistory]);

  // ── TTS ───────────────────────────────────────────────────────────────────

  function speakAnswer(text: string) {
    window.speechSynthesis.cancel();
    setWakeState("speaking");
    wakeStateRef.current = "speaking";
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = WAKE_WORD_CONFIG.lang;
    utt.rate = 1.05;
    utt.onend   = () => goIdle();
    utt.onerror = () => goIdle();
    window.speechSynthesis.speak(utt);
  }

  // ── Wake listener ─────────────────────────────────────────────────────────

  function startWakeListener() {
    abortRec();
    clearTimers();
    wakeStateRef.current = "listening";
    setWakeState("listening");

    const rec = buildRec();
    if (!rec) { goIdle(); return; }
    recRef.current = rec;

    rec.onresult = (e) => {
      if (wakeStateRef.current !== "listening") return;
      let full = "";
      for (let i = 0; i < e.results.length; i++) full += e.results[i][0]?.transcript ?? "";
      if (containsWakeWord(full)) {
        rec.onresult = null; rec.onerror = null; rec.onend = null;
        try { rec.abort(); } catch { /* ignore */ }
        recRef.current = null;
        wakeStateRef.current = "activated";
        setWakeState("activated");
        accumulatedRef.current = "";
        setLiveTranscript("");
        startQueryListener();
      }
    };

    rec.onerror = (e) => {
      if (wakeStateRef.current !== "listening") return;
      if ((e.error ?? "") === "aborted") return;
      // Session ended without hearing wake word — go idle, user taps again
      goIdle();
    };

    rec.onend = () => {
      if (wakeStateRef.current !== "listening") return;
      // Recognition ended (silence timeout, ~7s) without wake word — go idle
      goIdle();
    };

    try { rec.start(); } catch { goIdle(); }
  }

  // ── Query listener ────────────────────────────────────────────────────────

  function startQueryListener() {
    abortRec();
    clearTimers();

    const rec = buildRec();
    if (!rec) { goIdle(); return; }
    recRef.current = rec;

    rec.onresult = (e) => {
      if (wakeStateRef.current !== "activated") return;
      let interim = "";

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const seg = r[0]?.transcript ?? "";
        if (r.isFinal) {
          const stripped = stripWakeWord(seg);
          if (stripped) accumulatedRef.current = (accumulatedRef.current + " " + stripped).trim();
        } else {
          interim += seg;
        }
      }

      const display = (accumulatedRef.current + " " + stripWakeWord(interim)).trim();
      setLiveTranscript(display);
      setQuestion(display);

      if (accumulatedRef.current.length > 0) {
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          const q = accumulatedRef.current.trim();
          rec.onresult = null; rec.onerror = null; rec.onend = null;
          try { rec.abort(); } catch { /* ignore */ }
          recRef.current = null;
          if (q) void submitQuestion(q, "speech");
          else goIdle();
        }, WAKE_WORD_CONFIG.silenceGapMs);
      }
    };

    rec.onerror = (e) => {
      if (wakeStateRef.current !== "activated") return;
      if ((e.error ?? "") === "aborted") return;
      clearTimers();
      const q = accumulatedRef.current.trim();
      if (q) void submitQuestion(q, "speech");
      else setTimeout(() => { if (wakeStateRef.current === "activated") startQueryListener(); }, 200);
    };

    rec.onend = () => {
      if (wakeStateRef.current !== "activated") return;
      if (silenceTimerRef.current) { clearTimeout(silenceTimerRef.current); silenceTimerRef.current = null; }
      const q = accumulatedRef.current.trim();
      if (q) void submitQuestion(q, "speech");
      else setTimeout(() => { if (wakeStateRef.current === "activated") startQueryListener(); }, 200);
    };

    try { rec.start(); } catch { goIdle(); }
  }

  // ── Mute / unmute ─────────────────────────────────────────────────────────

  function handleMuteToggle() {
    if (wakeStateRef.current === "muted") {
      window.speechSynthesis.cancel();
      wakeStateRef.current = "listening";
      setWakeState("listening");
      restartTimerRef.current = setTimeout(() => startWakeListener(), 200);
    } else {
      clearTimers(); abortRec();
      window.speechSynthesis.cancel();
      streamAbortRef.current?.abort();
      wakeStateRef.current = "muted";
      setWakeState("muted");
      setStreamingStatus("idle"); setStreamingText("");
      setLiveTranscript(""); setIsSubmitting(false);
    }
  }

  // ── Effects ───────────────────────────────────────────────────────────────

  useEffect(() => { return subscribeToDemoState(setState); }, []);

  // On mount: clear previous messages, start fresh session + load history
  useEffect(() => {
    clearAssistantMessages();
    refreshHistory();
    const t = setTimeout(() => {
      synthSupportedRef.current =
        "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance !== "undefined";
      const win = window as SpeechWindow;
      if (win.SpeechRecognition ?? win.webkitSpeechRecognition) {
        setVoiceSupported(true);
        // Mic starts OFF — driver taps the orb to activate
      } else {
        setVoiceSupported(false);
        setWakeState("muted");
        wakeStateRef.current = "muted";
      }
    }, 300);
    return () => {
      clearTimeout(t); clearTimers(); abortRec();
      window.speechSynthesis?.cancel();
      streamAbortRef.current?.abort();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [streamingText, sessionMessages.length]);

  // ── Form submit ───────────────────────────────────────────────────────────

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isStreaming) return;
    void submitQuestion(trimmed, "typed");
  }

  // ── New conversation button ───────────────────────────────────────────────

  async function handleNewConversation() {
    clearTimers(); abortRec();
    streamAbortRef.current?.abort();
    window.speechSynthesis.cancel();
    setStreamingStatus("idle"); setStreamingText("");
    setLiveTranscript(""); setError(""); setQuestion("");
    clearAssistantMessages();
    await clearJarvisHistory();
    startNewSession();
    goIdle();
  }

  // ── History panel actions ─────────────────────────────────────────────────

  function handleDeleteSession(id: string) {
    deleteChatSession(id);
    refreshHistory();
  }

  function handleLoadSession(session: ChatSession) {
    loadSession(session);
  }

  // ── Derived ───────────────────────────────────────────────────────────────

  const repoMessages = useMemo(() => getSortedMessages(state), [state]);
  const isStreaming   = streamingStatus === "thinking" || streamingStatus === "streaming";
  const isMuted       = wakeState === "muted" || wakeState === "idle";

  // When viewing history use session messages; otherwise use live repo messages
  const displayMessages: (AssistantMessage | ChatMessage)[] =
    isViewingHistory ? sessionMessages : repoMessages;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-surface-page">

      {/* ── Top action bar ── */}
      <div className="flex items-center justify-between gap-3 border-b border-ink-100 bg-white/80 px-4 py-2 backdrop-blur">

        {/* Left: status */}
        <div className="flex min-w-0 items-center gap-2">
          {/* Inline status dot */}
          <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors duration-300 ${
            wakeState === "idle"      ? "bg-ink-100 text-ink-400" :
            wakeState === "muted"     ? "bg-ink-100 text-ink-400" :
            wakeState === "listening" ? "bg-emerald-50 text-emerald-600" :
            wakeState === "activated" ? "bg-purple-50 text-service-assistant" :
            wakeState === "speaking"  ? "bg-brand-50 text-brand-600" :
                                        "bg-amber-50 text-amber-600"
          }`}>
            <span className={`size-1.5 rounded-full ${
              wakeState === "idle"      ? "bg-ink-300" :
              wakeState === "muted"     ? "bg-ink-300" :
              wakeState === "listening" ? "bg-emerald-400" :
              wakeState === "activated" ? "bg-service-assistant animate-pulse" :
              wakeState === "speaking"  ? "bg-brand-400 animate-pulse" :
                                          "bg-amber-400 animate-pulse"
            }`} />
            {wakeState === "idle"      ? "Mic off — tap orb to activate" :
             wakeState === "muted"     ? "Muted" :
             wakeState === "listening" ? "Listening for wake word" :
             wakeState === "activated" ? "Hearing you…" :
             wakeState === "speaking"  ? "Speaking answer…" :
                                         "Thinking…"}
          </span>

          {wakeState === "activated" && liveTranscript && (
            <span className="hidden truncate text-xs italic text-ink-400 sm:inline">
              &ldquo;{liveTranscript}&rdquo;
            </span>
          )}
        </div>

        {/* Right: controls */}
        <div className="flex items-center gap-2">
          {wakeState === "listening" && (
            <span className="hidden text-[11px] text-ink-300 sm:inline">
              Say &ldquo;{WAKE_WORD_CONFIG.phrases[0]}&rdquo;
            </span>
          )}
          {wakeState === "idle" && (
            <span className="hidden text-[11px] text-ink-300 sm:inline">
              Tap the mic orb to activate voice
            </span>
          )}

          {/* History button */}
          <button
            type="button"
            onClick={() => { refreshHistory(); setHistoryOpen((o) => !o); }}
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
              historyOpen
                ? "border-brand-300 bg-brand-50 text-brand-600"
                : "border-ink-200 bg-white text-ink-500 hover:border-brand-300 hover:text-brand-600"
            }`}
          >
            <Clock className="size-3" />
            History
            {historySessions.length > 0 && (
              <span className="ml-0.5 rounded-full bg-service-assistant/15 px-1 text-[10px] text-service-assistant">
                {historySessions.length}
              </span>
            )}
          </button>

          {/* New chat */}
          <button
            type="button"
            onClick={() => void handleNewConversation()}
            disabled={isStreaming}
            className="flex items-center gap-1 rounded-full border border-ink-200 bg-white px-2.5 py-1 text-[11px] font-bold text-ink-500 transition hover:border-brand-300 hover:text-brand-600 disabled:opacity-40"
          >
            <PlusCircle className="size-3" />
            New chat
          </button>

          {/* Jarvis connection dot */}
          <span className={`hidden items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold sm:flex ${
            streamingStatus === "error" ? "bg-red-50 text-red-400" : "bg-emerald-50 text-emerald-500"
          }`}>
            {streamingStatus === "error" ? <WifiOff className="size-2.5" /> : <Wifi className="size-2.5" />}
            {streamingStatus === "error" ? "Offline" : "Live"}
          </span>
        </div>
      </div>

      {/* ── History viewing banner ── */}
      {isViewingHistory && (
        <div className="flex items-center justify-between gap-3 border-b border-amber-100 bg-amber-50 px-4 py-2">
          <p className="text-xs font-semibold text-amber-700">
            Viewing past conversation — type or speak to start a new chat
          </p>
          <button
            type="button"
            onClick={() => { startNewSession(); goIdle(); }}
            className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-700 hover:bg-amber-200"
          >
            <PlusCircle className="size-3" />
            New chat
          </button>
        </div>
      )}

      {/* ── Transcript ── */}
      <div
        className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 md:px-16 lg:px-24 xl:px-32"
        aria-live="polite"
        aria-label="Conversation transcript"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-5">

          {displayMessages.length === 0 && !isStreaming && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <span className="mb-4 grid size-16 place-items-center rounded-2xl bg-service-assistant/10 text-service-assistant">
                <Bot className="size-8" />
              </span>
              <p className="text-base font-bold text-ink-800">Ask me anything about your vehicle</p>
              <p className="mt-1 text-sm text-ink-400">
                {voiceSupported
                  ? `Say "${WAKE_WORD_CONFIG.phrases[0]}" or type below`
                  : "Type your question below"}
              </p>
            </div>
          )}

          {displayMessages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}

          {isStreaming && !isViewingHistory && (
            <StreamingBubble text={streamingText} isThinking={streamingStatus === "thinking"} />
          )}

          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              <strong>Connection error:</strong> {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Suggested chips — only on empty new chat ── */}
      {displayMessages.length === 0 && !isStreaming && !isViewingHistory && (
        <div className="border-t border-ink-100 bg-white/60 px-4 py-3 sm:px-8 md:px-16 lg:px-24 xl:px-32">
          <div className="mx-auto max-w-3xl">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">Suggested</p>
            <div className="flex flex-wrap gap-2">
              {suggestedAssistantQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void submitQuestion(q, "typed")}
                  disabled={isStreaming}
                  className="rounded-full border border-service-assistant/20 bg-white px-3 py-1.5 text-xs font-semibold text-service-assistant transition hover:bg-service-assistant/5 disabled:opacity-40"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Composer ── */}
      {!isViewingHistory && (
        <div className="border-t border-ink-100 bg-white px-4 py-3 sm:px-8 md:px-16 lg:px-24 xl:px-32">
          <form
            onSubmit={handleSubmit}
            className="mx-auto flex max-w-3xl items-end gap-3"
            aria-label="Send a question"
          >
            {/* Mic orb — the always-visible listening indicator */}
            <MicOrb
              wakeState={wakeState}
              voiceSupported={voiceSupported}
              onOrbClick={handleOrbClick}
            />

            {/* Textarea */}
            <div className="relative flex-1">
              <textarea
                id="assistant-question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    const t = question.trim();
                    if (t && !isStreaming) void submitQuestion(t, "typed");
                  }
                }}
                placeholder={
                  wakeState === "activated" ? "Listening — speak your question…" :
                  isMuted ? "Voice muted — type your question" :
                  `Ask about your vehicle… (or say "${WAKE_WORD_CONFIG.phrases[0]}")`
                }
                rows={1}
                disabled={isStreaming}
                className="w-full resize-none rounded-2xl border border-ink-200 bg-ink-50/60 px-4 py-2.5 text-sm text-ink-900 placeholder-ink-400 outline-none transition focus:border-service-assistant/40 focus:bg-white focus:ring-2 focus:ring-service-assistant/15 disabled:opacity-60"
                style={{ maxHeight: "8rem", overflowY: "auto" }}
                aria-label="Your question"
              />
              {wakeState === "activated" && (
                <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-service-assistant/40 animate-pulse" />
              )}
            </div>

            {/* Send */}
            <button
              type="submit"
              disabled={!question.trim() || isStreaming}
              className="mb-1 grid size-10 shrink-0 place-items-center rounded-full bg-service-assistant text-white shadow-sm transition hover:bg-purple-700 disabled:opacity-40"
              aria-label="Send question"
            >
              {isStreaming ? <Sparkles className="size-4 animate-pulse" /> : <Send className="size-4" />}
            </button>
          </form>

          {wakeState === "activated" && liveTranscript && (
            <p className="mx-auto mt-1.5 max-w-3xl pl-14 text-xs italic text-ink-400">
              Recognized:{" "}
              <span className="font-semibold text-service-assistant not-italic">{liveTranscript}</span>
              <span className="ml-1 text-ink-300">— submits after pause</span>
            </p>
          )}

          <p className="mx-auto mt-1 max-w-3xl pl-14 text-[11px] text-ink-300">
            Shift+Enter for new line · Enter to send
          </p>
        </div>
      )}

      {/* ── History drawer (slide-in from right) ── */}
      {historyOpen && (
        <>
          {/* Backdrop */}
          <div
            className="absolute inset-0 z-40 bg-ink-950/10 backdrop-blur-sm"
            onClick={() => setHistoryOpen(false)}
          />
          <HistoryPanel
            sessions={historySessions}
            onLoad={handleLoadSession}
            onDelete={handleDeleteSession}
            onClose={() => setHistoryOpen(false)}
          />
        </>
      )}

    </div>
  );
}
