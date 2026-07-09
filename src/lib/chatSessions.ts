/**
 * chatSessions.ts
 *
 * Manages driver assistant chat sessions in localStorage.
 * Each session is a snapshot of the conversation at the time it was saved.
 * Completely independent from the main LetzRydDemoState.
 */

const SESSIONS_KEY = "letzryd.assistant.sessions.v1";
const MAX_SESSIONS = 30; // oldest are dropped beyond this

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ChatMessage {
  id: string;
  role: "driver" | "assistant";
  text: string;
  source: string;
  strategy?: string;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string;          // first driver message, truncated
  createdAt: string;      // ISO — when the session started
  updatedAt: string;      // ISO — last message time
  messages: ChatMessage[];
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function readAll(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed as ChatSession[];
  } catch {
    return [];
  }
}

function writeAll(sessions: ChatSession[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // Storage quota — silently ignore
  }
}

function generateId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeTitle(messages: ChatMessage[]): string {
  const first = messages.find((m) => m.role === "driver");
  if (!first) return "Untitled conversation";
  return first.text.length > 60 ? first.text.slice(0, 57) + "…" : first.text;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Returns all sessions, newest first */
export function listChatSessions(): ChatSession[] {
  return readAll().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

/** Saves (upserts) a session. Trims to MAX_SESSIONS. */
export function saveChatSession(session: ChatSession): void {
  if (session.messages.length === 0) return; // never save empty sessions
  const all = readAll().filter((s) => s.id !== session.id);
  const updated: ChatSession = {
    ...session,
    title: makeTitle(session.messages),
    updatedAt: new Date().toISOString(),
  };
  writeAll([updated, ...all].slice(0, MAX_SESSIONS));
}

/** Loads a single session by id. Returns null if not found. */
export function loadChatSession(id: string): ChatSession | null {
  return readAll().find((s) => s.id === id) ?? null;
}

/** Deletes a session by id. */
export function deleteChatSession(id: string): void {
  writeAll(readAll().filter((s) => s.id !== id));
}

/** Creates a brand-new empty session object (not yet saved). */
export function createChatSession(): ChatSession {
  const now = new Date().toISOString();
  return { id: generateId(), title: "New conversation", createdAt: now, updatedAt: now, messages: [] };
}

/** Formats a session date for display */
export function formatSessionDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1)   return "Just now";
  if (diffMins < 60)  return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7)   return `${diffDays} days ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
