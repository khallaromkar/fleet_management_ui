/**
 * askJarvis.ts
 *
 * Sends a driver query to the local FastAPI + Ollama backend for dev testing.
 *
 * Target server: http://localhost:8000  (FastAPI)
 * Ollama itself runs on http://localhost:11434 — we NEVER call it directly.
 *
 * POST /api/assistant
 * Body: { query, page, contextData }
 * Response: { answer: string }
 *
 * Error handling:
 *  - Network failure (backend not running)  → fallback message
 *  - Non-200 HTTP status                    → log + fallback message
 *  - 15-second timeout via AbortController  → timeout message
 */

const BACKEND_BASE_URL = "http://localhost:8000";
const TIMEOUT_MS = 15_000;

// ---------------------------------------------------------------------------
// Loading state — module-level flag + subscriber list
// (no Redux/Zustand in this project; matches the existing repository.ts pattern)
// ---------------------------------------------------------------------------

type IsAskingSubscriber = (isAsking: boolean) => void;

let _isAsking = false;
const _subscribers = new Set<IsAskingSubscriber>();

function setIsAsking(value: boolean): void {
  _isAsking = value;
  _subscribers.forEach((fn) => fn(value));
}

/** Returns the current loading state synchronously. */
export function getIsAsking(): boolean {
  return _isAsking;
}

/**
 * Subscribe to loading-state changes.
 * Returns an unsubscribe function — call it in useEffect cleanup.
 */
export function subscribeIsAsking(fn: IsAskingSubscriber): () => void {
  _subscribers.add(fn);
  // Immediately emit the current state so the subscriber is in sync.
  fn(_isAsking);
  return () => _subscribers.delete(fn);
}

// ---------------------------------------------------------------------------
// Response type
// ---------------------------------------------------------------------------

export interface JarvisResponse {
  answer: string;
}

// ---------------------------------------------------------------------------
// Fallback messages
// ---------------------------------------------------------------------------

const FALLBACK_UNREACHABLE = "Sorry, I can't reach the assistant right now.";
const FALLBACK_TIMEOUT = "That's taking too long, try again.";

// ---------------------------------------------------------------------------
// Main function
// ---------------------------------------------------------------------------

/**
 * Sends a voice/text query to the FastAPI assistant backend.
 *
 * @param query        The driver's question (text, after STT).
 * @param currentPage  Page identifier, e.g. "driver-trips". Helps the backend
 *                     route the query to the right context prompt.
 * @param contextData  Serialisable snapshot of the page's current data,
 *                     scoped to the signed-in driver (trips, vehicle, etc.).
 *
 * @returns { answer } on success, or a user-friendly fallback string on error.
 */
export async function askJarvis(
  query: string,
  currentPage: string,
  contextData: object,
): Promise<JarvisResponse> {
  if (_isAsking) {
    // Guard against concurrent calls — surface the same loading state.
    return { answer: FALLBACK_UNREACHABLE };
  }

  setIsAsking(true);

  // AbortController drives the 15-second timeout.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort("timeout"), TIMEOUT_MS);

  try {
    let response: Response;

    try {
      response = await fetch(`${BACKEND_BASE_URL}/api/assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, page: currentPage, contextData }),
        signal: controller.signal,
      });
    } catch (err) {
      const error = err as Error;

      if (error.name === "AbortError") {
        return { answer: FALLBACK_TIMEOUT };
      }

      // Network error — backend not running or unreachable.
      console.error("[askJarvis] Network error:", error.message);
      return { answer: FALLBACK_UNREACHABLE };
    }

    if (!response.ok) {
      console.error(
        `[askJarvis] Non-200 response: HTTP ${response.status} ${response.statusText}`,
      );
      return { answer: FALLBACK_UNREACHABLE };
    }

    const data = (await response.json()) as JarvisResponse;
    return data;
  } finally {
    clearTimeout(timeoutId);
    setIsAsking(false);
  }
}
