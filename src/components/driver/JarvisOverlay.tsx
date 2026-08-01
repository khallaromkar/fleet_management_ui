"use client";



import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Bot, Mic, MicOff, Send, Sparkles, X } from "lucide-react";
import { streamSmartChat, type JarvisPipeline } from "@/lib/jarvis";
import { elevenLabsKeyReady, speakWithElevenLabs } from "@/lib/elevenlabs";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const WAKE_WORDS              = ["hey jarvis", "hi jarvis", "hello jarvis"] as const;
const SILENCE_GAP_MS          = 3000;  // ms of complete silence (no finals AND no interim) before sending
const SILENCE_GRACE_PERIOD_MS = 300;   // short debounce guard on the silence timer path
const LANG                    = "en-IN";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type WakeState =
  | "idle"        // wake listener running silently
  | "activated"   // wake word heard, capturing query
  | "processing"  // query sent to backend
  | "speaking"    // TTS playing
  | "unsupported" // browser has no Speech API
  | "mic-blocked" // mic permission denied by user
  | "muted";

interface Message {
  id: string;
  role: "driver" | "assistant";
  text: string;
  createdAt: string;
  pipeline?: JarvisPipeline; // "car" = from manual, "data" = from your data
}

// ---------------------------------------------------------------------------
// Web Speech API shims (same as existing assistant page)
// ---------------------------------------------------------------------------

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
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror:  ((e: SpeechRecognitionErrorLike) => void) | null;
  onend:    (() => void) | null;
  start: () => void;
  abort: () => void;
}
interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
function makeTimestamp() { return new Date().toISOString(); }

function containsWakeWord(t: string) {
  const l = t.toLowerCase();
  return WAKE_WORDS.some((p) => l.includes(p));
}
function stripWakeWord(t: string) {
  let s = t.toLowerCase().trim();
  [...WAKE_WORDS].sort((a, b) => b.length - a.length).forEach((p) => {
    s = s.replace(p, "");
  });
  return s.trim();
}

function buildRec(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const win = window as SpeechWindow;
  const RC = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  if (!RC) return null;
  const r = new RC();
  r.lang = LANG;
  r.continuous = false;
  r.interimResults = true;
  return r;
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("en-IN", {
      hour: "2-digit", minute: "2-digit",
    });
  } catch { return ""; }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Bubble({ message }: { message: Message }) {
  const isAssistant = message.role === "assistant";

  const pipelineLabel =
    message.pipeline === "car"  ? "from manual" :
    message.pipeline === "data" ? "from your data" :
    null;

  return (
    <article className={`flex gap-2 ${isAssistant ? "items-start" : "items-start justify-end"}`}>
      {isAssistant && (
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-service-assistant/15 text-service-assistant">
          <Bot className="size-3.5" />
        </span>
      )}
      <div className="max-w-[82%] space-y-1">
        <div className={`rounded-2xl px-3 py-2 text-sm leading-5 ${
          isAssistant
            ? "rounded-tl-sm bg-white text-ink-800 shadow-sm ring-1 ring-ink-100"
            : "rounded-tr-sm bg-service-assistant/80 text-white"
        }`}>
          {message.text}
        </div>
        <div className={`flex items-center gap-2 px-1 ${isAssistant ? "" : "justify-end"}`}>
          <span className="text-[10px] text-ink-400">{formatTime(message.createdAt)}</span>
          {pipelineLabel && (
            <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
              message.pipeline === "car"
                ? "bg-emerald-50 text-emerald-600"
                : "bg-brand-50 text-brand-600"
            }`}>
              {pipelineLabel}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function StreamingBubble({ text, isThinking, thinkingLabel }: {
  text: string;
  isThinking: boolean;
  thinkingLabel: string;
}) {
  return (
    <article className="flex items-start gap-2">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-service-assistant/15 text-service-assistant">
        <Bot className="size-3.5" />
      </span>
      <div className="max-w-[82%] rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-sm leading-5 text-ink-800 shadow-sm ring-1 ring-ink-100">
        {isThinking && !text ? (
          <span className="flex items-center gap-1.5 text-ink-400">
            <Sparkles className="size-3 animate-pulse text-service-assistant" />
            {thinkingLabel}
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
// Props
// ---------------------------------------------------------------------------

export interface JarvisOverlayProps {
  activeDriverId: string;
  pageId: string;
  getContextData: () => Record<string, unknown>;
  thinkingLabel?: string;
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function JarvisOverlay({
  activeDriverId,
  pageId,
  getContextData,
  thinkingLabel = "Searching your data…",
}: JarvisOverlayProps) {
  const getContextDataRef = useRef(getContextData);
  useEffect(() => { getContextDataRef.current = getContextData; }, [getContextData]);

  // ── State ─────────────────────────────────────────────────────────────────
  const [isOpen,         setIsOpen]         = useState(false);
  const [messages,       setMessages]       = useState<Message[]>([]);
  const [question,       setQuestion]       = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [wakeState,      setWakeState]      = useState<WakeState>("idle");
  const [isProcessing,   setIsProcessing]   = useState(false);
  const [streamingText,  setStreamingText]  = useState("");
  const [isThinking,     setIsThinking]     = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [ttsReady,       setTtsReady]       = useState(false);
  // Tracks which pipeline answered the last query — shown as a label on the bubble
  const [activePipeline, setActivePipeline] = useState<JarvisPipeline | undefined>(undefined);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const wakeStateRef   = useRef<WakeState>("idle");
  const recRef         = useRef<SpeechRecognitionLike | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const cancelTTSRef   = useRef<(() => void) | null>(null);
  const accumulatedRef    = useRef("");
  const silenceRef        = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Grace-period debounce: fires SILENCE_GRACE_PERIOD_MS after VAD/onend signals
  // end-of-speech. Cancelled if new speech arrives before it fires.
  const silenceGraceRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bottomRef         = useRef<HTMLDivElement | null>(null);
  const inputRef       = useRef<HTMLTextAreaElement | null>(null);
  // Ref so the onDone closure always reads the latest pipeline without re-creating submitQuery
  const activePipelineRef = useRef<JarvisPipeline | undefined>(undefined);
  // Tracks whether mic permission has been granted — needed for ngrok/non-localhost origins
  const micPermissionRef = useRef<boolean>(false);

  useEffect(() => { wakeStateRef.current = wakeState; }, [wakeState]);
  useEffect(() => { activePipelineRef.current = activePipeline; }, [activePipeline]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isProcessing, streamingText]);

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 150);
  }, [isOpen]);

  // ── Low-level rec helpers ─────────────────────────────────────────────────

  function clearTimers() {
    if (silenceRef.current)      { clearTimeout(silenceRef.current);      silenceRef.current      = null; }
    if (silenceGraceRef.current) { clearTimeout(silenceGraceRef.current); silenceGraceRef.current = null; }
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

  function stopTTS() {
    cancelTTSRef.current?.();
    cancelTTSRef.current = null;
  }

  /**
   * Debounced submit: waits SILENCE_GRACE_PERIOD_MS before firing submitQuery.
   * If called again before the timer fires (user resumed talking), the previous
   * timer is cancelled and rescheduled — preventing a stale/duplicate request.
   * Pass `cancel=true` to just cancel any pending send without scheduling a new one.
   */
  function scheduleSend(query: string, cancel = false) {
    if (silenceGraceRef.current) {
      clearTimeout(silenceGraceRef.current);
      silenceGraceRef.current = null;
    }
    if (cancel || !query) return;
    silenceGraceRef.current = setTimeout(() => {
      silenceGraceRef.current = null;
      void submitQuery(query);
    }, SILENCE_GRACE_PERIOD_MS);
  }

  function goIdle() {
    clearTimers();
    abortRec();
    stopTTS();
    wakeStateRef.current = "idle";
    setWakeState("idle");
    accumulatedRef.current = "";
    setLiveTranscript("");
    // restart wake listener after short gap
    setTimeout(() => {
      if (wakeStateRef.current === "idle") startWakeListener();
    }, 400);
  }

  // ── TTS — ElevenLabs or browser fallback ──────────────────────────────────

  /**
   * Runs a one-shot wake-word listener WHILE TTS is playing.
   * If the user says "hey jarvis" (or any wake phrase), TTS is cut immediately
   * and Jarvis goes straight to query-capture mode.
   * Restarts itself automatically if the browser session times out before TTS ends.
   */
  function startInterruptListener() {
    // Only run during the speaking state — bail out otherwise.
    if (wakeStateRef.current !== "speaking") return;

    const rec = buildRec();
    if (!rec) return;

    rec.onresult = (e) => {
      if (wakeStateRef.current !== "speaking") {
        try { rec.abort(); } catch { /* ignore */ }
        return;
      }
      let full = "";
      for (let i = 0; i < e.results.length; i++) {
        full += e.results[i][0]?.transcript ?? "";
      }
      if (containsWakeWord(full)) {
        // Wake word detected mid-TTS — stop speaking and start listening
        rec.onresult = null; rec.onerror = null; rec.onend = null;
        try { rec.abort(); } catch { /* ignore */ }
        stopTTS();                          // cut the audio immediately
        clearTimers();
        accumulatedRef.current = "";
        setLiveTranscript("");
        setIsOpen(true);
        wakeStateRef.current = "activated";
        setWakeState("activated");
        startQueryListener();
      }
    };

    rec.onerror = (e) => {
      if ((e.error ?? "") === "aborted") return;
      if (wakeStateRef.current !== "speaking") return;
      // Restart silently — keep listening for the interrupt while TTS plays
      setTimeout(() => {
        if (wakeStateRef.current === "speaking") startInterruptListener();
      }, 400);
    };

    rec.onend = () => {
      if (wakeStateRef.current !== "speaking") return;
      // Browser session timed out — restart so we keep listening
      setTimeout(() => {
        if (wakeStateRef.current === "speaking") startInterruptListener();
      }, 200);
    };

    try {
      rec.start();
    } catch {
      // If mic can't start, just skip — TTS will finish naturally
    }
  }

  function speakAnswer(text: string) {
    wakeStateRef.current = "speaking";
    setWakeState("speaking");
    // Start interrupt listener immediately — even while TTS is still
    // downloading. This way "hey jarvis" works during the network delay too.
    startInterruptListener();
    const cancel = speakWithElevenLabs(
      text,
      () => { /* onStart — interrupt listener already running */ },
      () => goIdle(),
    );
    cancelTTSRef.current = cancel;
  }

  // ── Backend query ─────────────────────────────────────────────────────────

  const submitQuery = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isProcessing) return;

    clearTimers();
    abortRec();
    streamAbortRef.current?.abort();
    accumulatedRef.current = "";
    setLiveTranscript("");
    setQuestion("");
    wakeStateRef.current = "processing";
    setWakeState("processing");
    setIsProcessing(true);
    setStreamingText("");
    setIsThinking(true);
    setIsOpen(true);

    setMessages((prev) => [...prev, {
      id: makeId(), role: "driver", text: trimmed, createdAt: makeTimestamp(),
    }]);

    const contextData = getContextDataRef.current();
    let buf = "";
    setActivePipeline(undefined); // reset before each new query

    const ctrl = streamSmartChat(trimmed, pageId, { ...contextData, activeDriverId }, {
      onThinking: () => setIsThinking(true),
      onRouted: (pipeline) => setActivePipeline(pipeline),
      onToken: (token) => {
        buf += token;
        setStreamingText(buf);
        setIsThinking(false);
      },
      onDone: () => {
        const answer = buf || "No answer returned.";
        setMessages((prev) => [...prev, {
          id: makeId(), role: "assistant", text: answer,
          createdAt: makeTimestamp(), pipeline: activePipelineRef.current,
        }]);
        setStreamingText("");
        setIsThinking(false);
        setIsProcessing(false);
        speakAnswer(answer);
      },
      onError: (msg) => {
        const errorText = msg.includes("7860")
          ? "Can't reach Jarvis — make sure the server is running on port 7860."
          : msg;
        setMessages((prev) => [...prev, {
          id: makeId(), role: "assistant", text: errorText, createdAt: makeTimestamp(),
        }]);
        setStreamingText("");
        setIsThinking(false);
        setIsProcessing(false);
        goIdle();
      },
    });

    streamAbortRef.current = ctrl;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProcessing, pageId, activeDriverId]);

  // ── Wake word listener ────────────────────────────────────────────────────
  // One-shot recognition session scanning for "hey jarvis".
  // Automatically restarts after each session ends (browser ~7s timeout).

  function startWakeListener() {
    if (wakeStateRef.current !== "idle") return;
    abortRec();
    clearTimers();

    const rec = buildRec();
    if (!rec) return;
    recRef.current = rec;

    rec.onresult = (e) => {
      if (wakeStateRef.current !== "idle") return;
      let full = "";
      for (let i = 0; i < e.results.length; i++) {
        full += e.results[i][0]?.transcript ?? "";
      }
      if (containsWakeWord(full)) {
        rec.onresult = null; rec.onerror = null; rec.onend = null;
        try { rec.abort(); } catch { /* ignore */ }
        recRef.current = null;
        setIsOpen(true);
        wakeStateRef.current = "activated";
        setWakeState("activated");
        accumulatedRef.current = "";
        setLiveTranscript("");
        startQueryListener();
      }
    };

    rec.onerror = (e) => {
      if ((e.error ?? "") === "aborted") return;
      if (wakeStateRef.current !== "idle") return;
      // on error just restart silently
      setTimeout(() => {
        if (wakeStateRef.current === "idle") startWakeListener();
      }, 600);
    };

    rec.onend = () => {
      // session timed out naturally — restart
      setTimeout(() => {
        if (wakeStateRef.current === "idle") startWakeListener();
      }, 300);
    };

    try {
      rec.start();
    } catch (err) {
      const name = (err as Error)?.name ?? "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        wakeStateRef.current = "mic-blocked";
        setWakeState("mic-blocked");
        console.warn("[Jarvis wake] Mic blocked:", (err as Error).message);
      } else {
        console.warn("[Jarvis wake] rec.start() failed:", (err as Error).message);
        setTimeout(() => { if (wakeStateRef.current === "idle") startWakeListener(); }, 800);
      }
    }
  }

  // ── Query listener ────────────────────────────────────────────────────────
  // Captures the actual question after wake word is heard.

  function startQueryListener() {
    abortRec();
    // Do NOT call clearTimers() here — if a silence timer is already running
    // from a previous session (browser restarted mid-pause), we want it to
    // keep counting. Clearing it here is what caused 20-30s delays.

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
          if (stripped) {
            accumulatedRef.current = (accumulatedRef.current + " " + stripped).trim();
          }
        } else {
          interim += seg;
        }
      }

      const display = (accumulatedRef.current + " " + stripWakeWord(interim)).trim();
      setLiveTranscript(display);
      setQuestion(display);

      // Reset the silence timer on ANY speech activity — interim OR final.
      // This prevents firing mid-sentence just because the browser emitted a
      // final segment during a natural phrase break while the user is still talking.
      if (accumulatedRef.current.length > 0 || interim.length > 0) {
        if (silenceRef.current) clearTimeout(silenceRef.current);
        // Cancel any pending grace timer — user just spoke, so reset the clock
        scheduleSend("", true);

        // Only arm the send timer once we have real accumulated text to send
        if (accumulatedRef.current.length > 0) {
          silenceRef.current = setTimeout(() => {
            const q = accumulatedRef.current.trim();
            rec.onresult = null; rec.onerror = null; rec.onend = null;
            try { rec.abort(); } catch { /* ignore */ }
            recRef.current = null;
            if (q) scheduleSend(q);
            else goIdle();
          }, SILENCE_GAP_MS);
        }
      }
    };

    rec.onerror = (e) => {
      if (wakeStateRef.current !== "activated") return;
      if ((e.error ?? "") === "aborted") return;
      // Don't send — the browser errored out mid-speech. Restart the mic
      // and let the existing silence timer decide when the user is truly done.
      recRef.current = null;
      setTimeout(() => {
        if (wakeStateRef.current === "activated") startQueryListener();
      }, 200);
    };

    rec.onend = () => {
      if (wakeStateRef.current !== "activated") return;
      // Browser ended the session (brief pause / ~7s timeout) but the user may
      // still be mid-sentence. Do NOT send here — restart the mic so we keep
      // capturing. The silenceRef timeout is the only thing that actually sends.
      recRef.current = null;
      setTimeout(() => {
        if (wakeStateRef.current === "activated") startQueryListener();
      }, 200);
    };

    try {
      rec.start();
    } catch (err) {
      console.warn("[Jarvis query] rec.start() failed:", (err as Error).message);
      goIdle();
    }
  }

  // ── Orb click ─────────────────────────────────────────────────────────────

  function handleOrbClick() {
    const ws = wakeStateRef.current;

    if (ws === "processing") {
      streamAbortRef.current?.abort();
      return;
    }
    if (ws === "speaking") {
      stopTTS();
      goIdle();
      return;
    }
    if (ws === "activated") {
      goIdle();
      return;
    }

    // If mic was previously blocked, re-request permission on tap
    if (ws === "mic-blocked") {
      void (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((t) => t.stop());
          micPermissionRef.current = true;
          wakeStateRef.current = "idle";
          setWakeState("idle");
          startWakeListener();
        } catch {
          // Still denied — keep showing blocked state
          console.warn("[Jarvis] Mic still blocked after retry.");
        }
      })();
      return;
    }

    if (isOpen) {
      setIsOpen(false);
    } else {
      setIsOpen(true);
      // Tap orb = skip wake word, go straight to query capture
      if (ws === "idle") {
        abortRec();
        wakeStateRef.current = "activated";
        setWakeState("activated");
        accumulatedRef.current = "";
        setLiveTranscript("");
        startQueryListener();
      }
    }
  }

  function handleClose() {
    setIsOpen(false);
    if (wakeStateRef.current === "activated") goIdle();
    else if (wakeStateRef.current === "speaking") { stopTTS(); goIdle(); }
  }

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const t = question.trim();
    if (!t || isProcessing) return;
    void submitQuery(t);
  }

  // ── Mount ─────────────────────────────────────────────────────────────────
  // We explicitly call getUserMedia({ audio: true }) BEFORE rec.start().
  // On localhost Chrome already has permission, so this is instant.
  // On ngrok / any HTTPS non-localhost origin the browser shows the
  // mic permission popup — without this the popup never appears and
  // rec.start() throws a NotAllowedError silently.

  useEffect(() => {
    const t = setTimeout(async () => {
      setTtsReady(elevenLabsKeyReady());

      const win = window as SpeechWindow;
      if (!(win.SpeechRecognition ?? win.webkitSpeechRecognition)) {
        setVoiceSupported(false);
        wakeStateRef.current = "unsupported";
        setWakeState("unsupported");
        return;
      }

      setVoiceSupported(true);

      // ── Warm up mic permission ──────────────────────────────────────────
      // getUserMedia triggers the browser's permission popup on first visit
      // to any HTTPS non-localhost origin (e.g. ngrok).
      // We immediately stop the stream — we only need the permission grant.
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((t) => t.stop()); // stop immediately
          micPermissionRef.current = true;
        } catch (err) {
          const name = (err as Error).name;
          if (name === "NotAllowedError" || name === "PermissionDeniedError") {
            // User denied mic — show blocked state, fall through to type-only mode
            wakeStateRef.current = "mic-blocked";
            setWakeState("mic-blocked");
            console.warn("[Jarvis] Microphone permission denied — voice disabled, typing still works.");
            return;
          }
          // Any other error (NotFoundError etc.) — still try rec.start() and let it handle
          console.warn("[Jarvis] getUserMedia warning:", (err as Error).message);
        }
      }

      startWakeListener();
    }, 400);

    return () => {
      clearTimeout(t);
      clearTimers();
      abortRec();
      stopTTS();
      if (typeof window !== "undefined") {
        window.speechSynthesis?.cancel();
      }
      streamAbortRef.current?.abort();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Derived ───────────────────────────────────────────────────────────────

  const isActive =
    wakeState === "activated" ||
    wakeState === "processing" ||
    wakeState === "speaking";

  const orbBg =
    wakeState === "activated"  ? "bg-service-assistant text-white shadow-[0_0_20px_rgba(147,51,234,0.35)]" :
    wakeState === "processing" ? "bg-amber-500 text-white shadow-[0_0_20px_rgba(245,158,11,0.35)]"         :
    wakeState === "speaking"   ? "bg-brand-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.35)]"          :
                                 "bg-white text-service-assistant shadow-xl";

  const orbRing =
    wakeState === "activated"  ? "ring-service-assistant/40 animate-pulse" :
    wakeState === "processing" ? "ring-amber-400/40 animate-pulse"         :
    wakeState === "speaking"   ? "ring-brand-400/40 animate-pulse"         :
                                 "ring-ink-200/60";

  const statusLabel =
    wakeState === "idle"        ? `Say "${WAKE_WORDS[0]}"` :
    wakeState === "activated"   ? "Hearing you…"           :
    wakeState === "processing"  ? "Thinking…"              :
    wakeState === "speaking"    ? "Speaking…"              :
    wakeState === "mic-blocked" ? "Mic blocked — allow in browser" :
    wakeState === "unsupported" ? "Type to ask"            : "Muted";

  const panelHeaderColor =
    wakeState === "activated"  ? "text-service-assistant" :
    wakeState === "processing" ? "text-amber-500"         :
    wakeState === "speaking"   ? "text-brand-600"         : "text-ink-400";

  const ttsLabel = ttsReady ? "ElevenLabs voice" : "Browser voice";

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Floating chat panel ── */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Jarvis assistant"
          aria-modal="false"
          className="fixed bottom-24 right-6 z-50 flex w-80 flex-col overflow-hidden rounded-2xl bg-surface-page shadow-2xl ring-1 ring-ink-200/60 sm:w-96"
          style={{ maxHeight: "min(520px, calc(100vh - 7rem))" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-ink-100 bg-white px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-7 place-items-center rounded-full bg-service-assistant/10 text-service-assistant">
                <Sparkles className="size-3.5" />
              </span>
              <div>
                <p className="text-sm font-bold leading-none text-ink-950">Jarvis</p>
                <p className={`mt-0.5 text-[11px] font-semibold ${panelHeaderColor}`}>
                  {statusLabel}
                </p>
              </div>
              {isActive && (
                <span className={`size-2 rounded-full ${
                  wakeState === "activated"  ? "bg-service-assistant animate-pulse" :
                  wakeState === "processing" ? "bg-amber-400 animate-pulse" :
                                               "bg-brand-400 animate-pulse"
                }`} />
              )}
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Jarvis"
              className="grid size-7 place-items-center rounded-full text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
            >
              <X className="size-3.5" />
            </button>
          </div>

          {/* Transcript */}
          <div
            aria-live="polite"
            aria-label="Conversation with Jarvis"
            className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
          >
            {messages.length === 0 && !isProcessing && (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <Bot className="mb-3 size-10 text-service-assistant/25" />
                <p className="text-sm font-semibold text-ink-500">
                  Ask me anything about your data
                </p>
                <p className="mt-1 text-xs text-ink-300">
                  {voiceSupported
                    ? `Say "${WAKE_WORDS[0]}" or type below`
                    : "Type your question below"}
                </p>
              </div>
            )}

            {messages.map((msg) => <Bubble key={msg.id} message={msg} />)}

            {isProcessing && (
              <StreamingBubble
                text={streamingText}
                isThinking={isThinking}
                thinkingLabel={
                  activePipeline === "car"  ? "Searching vehicle manual…" :
                  activePipeline === "data" ? "Searching your data…" :
                  thinkingLabel
                }
              />
            )}

            {wakeState === "activated" && liveTranscript && (
              <p className="text-[11px] italic text-ink-400">
                <span className="font-semibold text-service-assistant not-italic">
                  &ldquo;{liveTranscript}&rdquo;
                </span>
                <span className="ml-1 text-ink-300">— submits after pause</span>
              </p>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-ink-100 bg-white px-3 py-3">
            <form
              onSubmit={handleFormSubmit}
              className="flex items-end gap-2"
              aria-label="Ask Jarvis"
            >
              <div className="relative flex-1">
                <textarea
                  ref={inputRef}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      const t = question.trim();
                      if (t && !isProcessing) void submitQuery(t);
                    }
                  }}
                  placeholder={
                    wakeState === "activated"
                      ? "Listening — speak your question…"
                      : "Ask me anything…"
                  }
                  rows={1}
                  disabled={isProcessing}
                  aria-label="Your question for Jarvis"
                  className="w-full resize-none rounded-xl border border-ink-200 bg-ink-50/60 px-3 py-2 text-sm text-ink-900 placeholder-ink-400 outline-none transition focus:border-service-assistant/40 focus:bg-white focus:ring-2 focus:ring-service-assistant/15 disabled:opacity-60"
                  style={{ maxHeight: "6rem", overflowY: "auto" }}
                />
                {wakeState === "activated" && (
                  <span className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-service-assistant/40 animate-pulse" />
                )}
              </div>
              <button
                type="submit"
                disabled={!question.trim() || isProcessing}
                aria-label="Send"
                className="mb-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-service-assistant text-white shadow-sm transition hover:bg-purple-700 disabled:opacity-40"
              >
                {isProcessing
                  ? <Sparkles className="size-3.5 animate-pulse" />
                  : <Send className="size-3.5" />}
              </button>
            </form>
            <p className="mt-1.5 text-[10px] text-ink-300">
              {ttsLabel} · Scoped to your account · Shift+Enter for new line
            </p>
          </div>
        </div>
      )}

      {/* ── Floating orb — always visible ── */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-1.5">
        {!isOpen && (
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
            isActive
              ? "bg-ink-900/80 text-white backdrop-blur"
              : "bg-white/90 text-ink-500 shadow-md ring-1 ring-ink-100 backdrop-blur"
          }`}>
            {statusLabel}
          </span>
        )}
        <button
          type="button"
          onClick={handleOrbClick}
          aria-label={isOpen ? "Close Jarvis" : "Open Jarvis assistant"}
          className={[
            "grid size-14 place-items-center rounded-full border-2 ring-4 transition-all duration-300",
            orbBg,
            orbRing,
          ].join(" ")}
        >
          {wakeState === "processing"
            ? <Sparkles className="size-5 animate-pulse" />
            : wakeState === "speaking"
              ? <Bot className="size-5 animate-pulse" />
              : isActive
                ? <Mic className="size-5 animate-pulse" />
                : (voiceSupported && wakeState !== "mic-blocked")
                  ? <Mic className="size-5" />
                  : <MicOff className="size-5 text-ink-400" />}
        </button>
      </div>
    </>
  );
}
