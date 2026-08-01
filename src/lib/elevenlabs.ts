// ---------------------------------------------------------------------------
// Config — read at call time so Vercel runtime values are always current
// ---------------------------------------------------------------------------

const FALLBACK_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"; // George

export function getElevenLabsApiKey(): string {
  return (
    typeof process !== "undefined"
      ? (process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY ?? "")
      : ""
  );
}

export function getElevenLabsVoiceId(): string {
  const raw =
    typeof process !== "undefined"
      ? (process.env.NEXT_PUBLIC_ELEVENLABS_VOICE_ID ?? "")
      : "";

  // Guard: if the env var is empty, missing, or accidentally set to a URL,
  // fall back to the default voice ID.
  if (!raw || raw.startsWith("http") || raw.length < 5) {
    return FALLBACK_VOICE_ID;
  }
  return raw;
}

// Keep these as module-level exports for backwards compat with existing imports
export const ELEVENLABS_API_KEY: string = getElevenLabsApiKey();
export const ELEVENLABS_VOICE_ID: string = getElevenLabsVoiceId();

const TTS_BASE = "https://api.elevenlabs.io/v1/text-to-speech";

// ---------------------------------------------------------------------------
// Guard
// ---------------------------------------------------------------------------

export function elevenLabsKeyReady(): boolean {
  const key = getElevenLabsApiKey();
  return Boolean(
    key &&
    !key.startsWith("your_") &&
    !key.startsWith("http") &&
    key.length > 10,
  );
}

// ---------------------------------------------------------------------------
// TTS
// ---------------------------------------------------------------------------

/**
 * Speaks `text` using ElevenLabs eleven_turbo_v2_5 via HTTP stream.
 * Falls back to window.speechSynthesis if the key is not set.
 *
 * @param text     Text for Jarvis to speak.
 * @param onStart  Called just before audio starts playing.
 * @param onEnd    Called when playback finishes or on any error.
 * @returns        cancel() — stops playback immediately.
 */
export function speakWithElevenLabs(
  text: string,
  onStart: () => void,
  onEnd: () => void,
): () => void {
  // ── Fallback: browser speechSynthesis ────────────────────────────────────
  if (!elevenLabsKeyReady()) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      onEnd();
      return () => {};
    }
    window.speechSynthesis.cancel();
    const utt   = new SpeechSynthesisUtterance(text);
    utt.lang    = "en-IN";
    utt.rate    = 1.05;
    utt.onstart = onStart;
    utt.onend   = onEnd;
    utt.onerror = onEnd;
    window.speechSynthesis.speak(utt);
    return () => window.speechSynthesis.cancel();
  }

  // ── ElevenLabs HTTP stream ────────────────────────────────────────────────
  let cancelled  = false;
  let source: AudioBufferSourceNode | null = null;
  let ctx: AudioContext | null = null;

  // Read fresh at call time — Vercel injects NEXT_PUBLIC_ vars at build time
  // so module-level constants and runtime reads are the same, but this also
  // protects against any edge case where the module was loaded before hydration.
  const apiKey  = getElevenLabsApiKey();
  const voiceId = getElevenLabsVoiceId();

  void (async () => {
    try {
      const res = await fetch(
        `${TTS_BASE}/${voiceId}/stream?output_format=mp3_44100_128`,
        {
          method:  "POST",
          headers: {
            "Content-Type": "application/json",
            "xi-api-key":   apiKey,
          },
          body: JSON.stringify({
            text,
            model_id: "eleven_turbo_v2_5",
            voice_settings: {
              stability:         0.45,
              similarity_boost:  0.80,
              style:             0.10,
              use_speaker_boost: true,
            },
          }),
        },
      );

      if (!res.ok || !res.body) {
        console.error(`[ElevenLabs TTS] HTTP ${res.status}`);
        onEnd(); return;
      }

      const reader = res.body.getReader();
      const parts: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (cancelled) { reader.releaseLock(); onEnd(); return; }
        parts.push(value);
      }
      reader.releaseLock();
      if (cancelled) { onEnd(); return; }

      const len = parts.reduce((n, p) => n + p.length, 0);
      const buf = new Uint8Array(len);
      let off = 0;
      for (const p of parts) { buf.set(p, off); off += p.length; }

      ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(buf.buffer.slice(0));
      if (cancelled) { void ctx.close(); onEnd(); return; }

      source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(ctx.destination);
      source.onended = () => {
        if (ctx && ctx.state !== "closed") void ctx.close();
        onEnd();
      };
      onStart();
      source.start(0);
    } catch (err) {
      if (!cancelled) console.error("[ElevenLabs TTS]", (err as Error).message);
      onEnd();
    }
  })();

  return () => {
    cancelled = true;
    try { source?.stop(); } catch { /* ignore */ }
    if (ctx && ctx.state !== "closed") void ctx.close();
  };
}
