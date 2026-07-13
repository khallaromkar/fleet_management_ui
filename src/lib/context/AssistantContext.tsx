"use client";

/**
 * AssistantContext.tsx
 *
 * Generic React Context for the Jarvis assistant system.
 *
 * Each page registers a data getter function keyed by page name.
 * The assistant calls getContextData() to retrieve the current page's
 * data snapshot before sending it to the backend.
 *
 * Design notes:
 *  - Getters are stored in a useRef Map so registering never causes a re-render.
 *  - This context does NOT import any JSON file or know any field names —
 *    it is purely a registry/router.
 */

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A function that returns a plain-object snapshot of the current page's data. */
type DataGetter = () => Record<string, unknown>;

interface AssistantContextValue {
  /** Identifier of the page currently mounted (e.g. "driver-trips"). */
  currentPage: string;
  /** Update the current page identifier. */
  setCurrentPage: (page: string) => void;
  /**
   * Register a data getter for a named page.
   * Stored in a ref — calling this never triggers a re-render.
   * Safe to call from useEffect or component body.
   */
  registerDataGetter: (page: string, getter: DataGetter) => void;
  /**
   * Retrieve the current page's data snapshot.
   * Returns {} if no getter is registered for the current page.
   */
  getContextData: () => Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AssistantContext = createContext<AssistantContextValue | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [currentPage, setCurrentPageState] = useState<string>("");

  // Both the page name and getters live in refs so getContextData is
  // a stable function that always reads live values — no stale closure issues.
  const currentPageRef = useRef<string>("");
  const getterMap      = useRef<Map<string, DataGetter>>(new Map());

  const setCurrentPage = useCallback((page: string) => {
    currentPageRef.current = page;
    setCurrentPageState(page); // keep state in sync for any UI that reads it
  }, []);

  const registerDataGetter = useCallback(
    (page: string, getter: DataGetter) => {
      getterMap.current.set(page, getter);
    },
    [],
  );

  // Stable function — reads from refs, never goes stale.
  const getContextData = useCallback((): Record<string, unknown> => {
    const getter = getterMap.current.get(currentPageRef.current);
    if (!getter) return {};
    try {
      return getter();
    } catch {
      return {};
    }
  }, []); // no deps — refs are always current

  return (
    <AssistantContext.Provider
      value={{ currentPage, setCurrentPage, registerDataGetter, getContextData }}
    >
      {children}
    </AssistantContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAssistant(): AssistantContextValue {
  const ctx = useContext(AssistantContext);
  if (!ctx) {
    throw new Error("useAssistant must be used inside <AssistantProvider>");
  }
  return ctx;
}
