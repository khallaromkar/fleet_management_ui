/**
 * Jarvis API client
 * Base URL: http://localhost:7860
 *
 * Covers:
 *   POST /api/chat/stream  — SSE streaming chat (primary)
 *   POST /api/chat/history/clear — clear conversation memory
 *   GET  /api/kg/status    — knowledge graph availability
 *   GET  /api/stats        — ingested document stats
 */

export const JARVIS_BASE_URL = process.env.NEXT_PUBLIC_JARVIS_BASE_URL || "http://localhost:7860";

// ---------------------------------------------------------------------------
// Request headers helper
// ---------------------------------------------------------------------------

/**
 * Returns base headers for all Jarvis API requests.
 * The ngrok-skip-browser-warning header bypasses the ngrok free-tier
 * interstitial page that would otherwise intercept requests when the
 * app is accessed via an ngrok tunnel URL.
 */
function jarvisHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
  };
}

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

/** Strategy reported in the "done" event */
export type JarvisStrategy = "rag" | "kg" | "kg_miss" | "kg_error" | "user_data";

/** Which pipeline the smart router chose */
export type JarvisPipeline = "car" | "data";

// ---------------------------------------------------------------------------
// SSE event shapes
// ---------------------------------------------------------------------------

export interface JarvisStatusEvent {
  type: "status";
  state: "thinking" | "kg" | "routed";
  /** Present only when state === "kg" */
  entities?: string[];
  /** Present only when state === "routed" */
  pipeline?: JarvisPipeline;
}

export interface JarvisTokenEvent {
  type: "token";
  text: string;
}

export interface JarvisDoneEvent {
  type: "done";
  strategy: JarvisStrategy;
  entities: string[];
  neighbors_count: number;
  analysis: boolean;
}

export interface JarvisErrorEvent {
  type: "error";
  message: string;
}

export type JarvisStreamEvent =
  | JarvisStatusEvent
  | JarvisTokenEvent
  | JarvisDoneEvent
  | JarvisErrorEvent;

// ---------------------------------------------------------------------------
// KG status
// ---------------------------------------------------------------------------

export interface JarvisKgStatus {
  available: boolean;
  entities: number;
  relationships: number;
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

export interface JarvisSource {
  source: string;
  chunk_count: number;
  file_type: string;
}

export interface JarvisStats {
  total_chunks: number;
  total_sources: number;
  sources: JarvisSource[];
}

// ---------------------------------------------------------------------------
// Stream chat — primary function used by the UI
// ---------------------------------------------------------------------------

export interface StreamChatCallbacks {
  /** Called once when the "thinking" status arrives — show loading indicator */
  onThinking: () => void;
  /** Called once when the "kg" status arrives (only when use_kg=true) */
  onKgEntities?: (entities: string[]) => void;
  /** Called when the smart router reveals which pipeline answered */
  onRouted?: (pipeline: JarvisPipeline) => void;
  /** Called for every token — append to streaming buffer */
  onToken: (text: string) => void;
  /** Called when the stream closes successfully */
  onDone: (event: JarvisDoneEvent) => void;
  /** Called on any error (network or Jarvis-side) */
  onError: (message: string) => void;
}

/**
 * Opens a streaming SSE connection to POST /api/chat/stream.
 * Returns an AbortController so the caller can cancel mid-stream.
 */
export function streamChat(
  message: string,
  useKg: boolean,
  callbacks: StreamChatCallbacks,
): AbortController {
  const controller = new AbortController();

  void (async () => {
    let response: Response;

    try {
      response = await fetch(`${JARVIS_BASE_URL}/api/chat/stream`, {
        method: "POST",
        headers: jarvisHeaders(),
        body: JSON.stringify({ message, use_kg: useKg }),
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      callbacks.onError("Could not reach the Jarvis assistant. Make sure the server is running on port 7860.");
      return;
    }

    if (!response.ok) {
      callbacks.onError(`Jarvis returned HTTP ${response.status}. Check that the server is healthy.`);
      return;
    }

    await consumeSseStream(response, callbacks);
  })();

  return controller;
}

// ---------------------------------------------------------------------------
// Stream chat with page context — used by floating Jarvis overlays
// ---------------------------------------------------------------------------

/**
 * Opens a streaming SSE connection to POST /api/chat/data/stream.
 *
 * This endpoint accepts a page name + contextData snapshot alongside the
 * message, so the LLM answers from live page data rather than ingested docs.
 *
 * Body: { message, page, contextData }
 * Stream format: identical SSE event shape to /api/chat/stream.
 *
 * Returns an AbortController so the caller can cancel mid-stream.
 */
export function streamChatWithData(
  message: string,
  page: string,
  contextData: object,
  callbacks: StreamChatCallbacks,
): AbortController {
  const controller = new AbortController();

  void (async () => {
    let response: Response;

    try {
      response = await fetch(`${JARVIS_BASE_URL}/api/chat/data/stream`, {
        method: "POST",
        headers: jarvisHeaders(),
        body: JSON.stringify({ message, page, contextData }),
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      callbacks.onError("Could not reach the Jarvis assistant. Make sure the server is running on port 7860.");
      return;
    }

    if (!response.ok) {
      callbacks.onError(`Jarvis returned HTTP ${response.status}. Check that the server is healthy.`);
      return;
    }

    await consumeSseStream(response, callbacks);
  })();

  return controller;
}

// ---------------------------------------------------------------------------
// Shared SSE parser — used by all stream functions
// ---------------------------------------------------------------------------

function parseSseLine(
  raw: string,
  callbacks: StreamChatCallbacks,
): void {
  let event: JarvisStreamEvent;
  try {
    event = JSON.parse(raw) as JarvisStreamEvent;
  } catch {
    return; // malformed line — skip
  }

  if (event.type === "status") {
    if (event.state === "thinking") {
      callbacks.onThinking();
    } else if (event.state === "kg" && callbacks.onKgEntities) {
      callbacks.onKgEntities(event.entities ?? []);
    } else if (event.state === "routed" && callbacks.onRouted && event.pipeline) {
      callbacks.onRouted(event.pipeline);
    }
  } else if (event.type === "token") {
    callbacks.onToken(event.text);
  } else if (event.type === "done") {
    callbacks.onDone(event);
  } else if (event.type === "error") {
    callbacks.onError(event.message);
  }
}

async function consumeSseStream(
  response: Response,
  callbacks: StreamChatCallbacks,
): Promise<void> {
  if (!response.body) {
    callbacks.onError("Jarvis response body is empty.");
    return;
  }

  const reader  = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer    = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data: ")) continue;
        const raw = trimmed.slice(6);
        if (!raw) continue;
        parseSseLine(raw, callbacks);
      }
    }
  } catch (err) {
    if ((err as Error).name !== "AbortError") {
      callbacks.onError("Stream read error. The connection may have dropped.");
    }
  } finally {
    reader.releaseLock();
  }
}

// ---------------------------------------------------------------------------
// Smart stream — primary endpoint for all Jarvis overlays
// ---------------------------------------------------------------------------

/**
 * POST /api/chat/smart/stream
 *
 * The smart router inspects the question and routes to either:
 *   "car"  pipeline → RAG over ingested vehicle manuals
 *   "data" pipeline → Ollama answering from contextData
 *
 * use_kg is always sent as true so the knowledge graph is available
 * for car/manual questions when the KG has been built.
 *
 * Body: { message, page, contextData, use_kg: true }
 *
 * SSE events:
 *   { type: "status", state: "thinking" }
 *   { type: "status", state: "routed", pipeline: "car" | "data" }
 *   { type: "token",  text: "..." }
 *   { type: "done",   strategy: "rag" | "user_data" | ... }
 *   { type: "error",  message: "..." }
 */
export function streamSmartChat(
  message: string,
  page: string,
  contextData: object,
  callbacks: StreamChatCallbacks,
): AbortController {
  const controller = new AbortController();

  void (async () => {
    let response: Response;
    try {
      response = await fetch(`${JARVIS_BASE_URL}/api/chat/smart/stream`, {
        method: "POST",
        headers: jarvisHeaders(),
        body: JSON.stringify({
          message,
          page,
          contextData,
          use_kg: true,
        }),
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      callbacks.onError("Could not reach Jarvis. Make sure the server is running on port 7860.");
      return;
    }

    if (!response.ok) {
      callbacks.onError(`Jarvis returned HTTP ${response.status}. Check the server is healthy.`);
      return;
    }

    await consumeSseStream(response, callbacks);
  })();

  return controller;
}

// ---------------------------------------------------------------------------
// Clear conversation history
// ---------------------------------------------------------------------------

/**
 * Clears Jarvis server-side conversation memory.
 * Call when the driver starts a new conversation.
 */
export async function clearJarvisHistory(): Promise<void> {
  try {
    await fetch(`${JARVIS_BASE_URL}/api/chat/history/clear`, {
      method: "POST",
      headers: jarvisHeaders(),
    });
  } catch {
    // Non-fatal — UI can proceed even if clear fails
  }
}

// ---------------------------------------------------------------------------
// KG status — call once on mount to decide whether to show the KG toggle
// ---------------------------------------------------------------------------

export async function fetchKgStatus(): Promise<JarvisKgStatus> {
  const response = await fetch(`${JARVIS_BASE_URL}/api/kg/status`, {
    headers: jarvisHeaders(),
  });
  if (!response.ok) throw new Error("KG status unavailable");
  return response.json() as Promise<JarvisKgStatus>;
}

// ---------------------------------------------------------------------------
// Stats — ingested documents
// ---------------------------------------------------------------------------

export async function fetchJarvisStats(): Promise<JarvisStats> {
  const response = await fetch(`${JARVIS_BASE_URL}/api/stats`, {
    headers: jarvisHeaders(),
  });
  if (!response.ok) throw new Error("Stats unavailable");
  return response.json() as Promise<JarvisStats>;
}
