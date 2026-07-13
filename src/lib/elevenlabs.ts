/**
 * elevenlabs.ts
 *
 * ElevenLabs TTS (Text-to-Speech) client for Jarvis.
 *
 * Only TTS is handled here. STT (mic → text) uses the browser's
 * built-in Web Speech API — it handles mic permissions natively,
 * works without a paid plan, and is what the existing assistant
 * page already uses successfully.
 *
 * TTS endpoint:
 *   POST https://api.elevenlabs.io/v1/text-to-speech/{voiceId}/stream
 *   Auth: xi-api-key header
 *   Returns: MP3 audio stream → played via Web Audio API
 *
 * Key: NEXT_PUBLIC_ELEVENLABS_API_KEY in .env / .env.local
 */

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export const ELEVENLABS_API_KEY: string =
  typeof process !== "undefined"
    ? (process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY ?? "")
    : "";

export const ELEVENLABS_VOICE_ID: string =
  typeof process !== "undefined"
    ? (process.env.NEXT_PUBLIC_ELEVENLABS_VOICE_ID ?? "JBFqnCBsd6RMkjVDRZzb")
    : "JBFqnCBsd6RMkjVDRZzb";

const TTS_BASE = "https://api.elevenlabs.io/v1/text-to-speech";

// ---------------------------------------------------------------------------
// Guard
// ---------------------------------------------------------------------------

export function elevenLabsKeyReady(): boolean {
  return Boolean(
    ELEVENLABS_API_KEY &&
    !ELEVENLABS_API_KEY.startsWith("your_") &&
    ELEVENLABS_API_KEY.length > 10,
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

  void (async () => {
    try {
      const res = await fetch(
        `${TTS_BASE}/${ELEVENLABS_VOICE_ID}/stream?output_format=mp3_44100_128`,
        {
          method:  "POST",
          headers: {
            "Content-Type": "application/json",
            "xi-api-key":   ELEVENLABS_API_KEY,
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
      source.onended = () => { void ctx?.close(); onEnd(); };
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
    void ctx?.close();
  };
}
