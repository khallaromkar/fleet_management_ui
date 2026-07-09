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

export const JARVIS_BASE_URL = "http://localhost:7860";

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

/** Strategy reported in the "done" event */
export type JarvisStrategy = "rag" | "kg" | "kg_miss" | "kg_error";

// ---------------------------------------------------------------------------
// SSE event shapes
// ---------------------------------------------------------------------------

export interface JarvisStatusEvent {
  type: "status";
  state: "thinking" | "kg";
  /** Present only when state === "kg" */
  entities?: string[];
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
        headers: { "Content-Type": "application/json" },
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

    if (!response.body) {
      callbacks.onError("Jarvis response body is empty.");
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Process all complete lines in the buffer
        const lines = buffer.split("\n");
        // Keep the last (potentially incomplete) line in the buffer
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data: ")) continue;

          const raw = trimmed.slice(6);
          if (!raw) continue;

          let event: JarvisStreamEvent;
          try {
            event = JSON.parse(raw) as JarvisStreamEvent;
          } catch {
            // Malformed line — skip
            continue;
          }

          if (event.type === "status") {
            if (event.state === "thinking") {
              callbacks.onThinking();
            } else if (event.state === "kg" && callbacks.onKgEntities) {
              callbacks.onKgEntities(event.entities ?? []);
            }
          } else if (event.type === "token") {
            callbacks.onToken(event.text);
          } else if (event.type === "done") {
            callbacks.onDone(event);
          } else if (event.type === "error") {
            callbacks.onError(event.message);
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        callbacks.onError("Stream read error. The connection may have dropped.");
      }
    } finally {
      reader.releaseLock();
    }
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
    });
  } catch {
    // Non-fatal — UI can proceed even if clear fails
  }
}

// ---------------------------------------------------------------------------
// KG status — call once on mount to decide whether to show the KG toggle
// ---------------------------------------------------------------------------

export async function fetchKgStatus(): Promise<JarvisKgStatus> {
  const response = await fetch(`${JARVIS_BASE_URL}/api/kg/status`);
  if (!response.ok) throw new Error("KG status unavailable");
  return response.json() as Promise<JarvisKgStatus>;
}

// ---------------------------------------------------------------------------
// Stats — ingested documents
// ---------------------------------------------------------------------------

export async function fetchJarvisStats(): Promise<JarvisStats> {
  const response = await fetch(`${JARVIS_BASE_URL}/api/stats`);
  if (!response.ok) throw new Error("Stats unavailable");
  return response.json() as Promise<JarvisStats>;
}
