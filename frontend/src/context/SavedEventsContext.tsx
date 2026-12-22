import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { EventItem } from "../types";

const SAVED_EVENTS_STORAGE_KEY = "connectly_saved_events_v1";

interface SavedEventsContextType {
  savedEvents: EventItem[];
  savedCount: number;
  isSaved: (eventId: string) => boolean;
  toggleSaved: (event: EventItem) => boolean;
  removeSaved: (eventId: string) => void;
  clearSaved: () => void;
}

const SavedEventsContext = createContext<SavedEventsContextType | undefined>(
  undefined
);

function readSavedEvents(): EventItem[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(SAVED_EVENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is EventItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as EventItem)._id === "string" &&
        typeof (item as EventItem).title === "string"
    );
  } catch {
    return [];
  }
}

export function SavedEventsProvider({ children }: { children: ReactNode }) {
  const [savedEvents, setSavedEvents] = useState<EventItem[]>(readSavedEvents);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_EVENTS_STORAGE_KEY,
        JSON.stringify(savedEvents)
      );
    } catch {
      // Storage may be unavailable in private browsing; keep in-memory state.
    }
  }, [savedEvents]);

  const isSaved = useCallback(
    (eventId: string) => savedEvents.some((event) => event._id === eventId),
    [savedEvents]
  );

  const toggleSaved = useCallback(
    (event: EventItem) => {
      const exists = savedEvents.some((item) => item._id === event._id);
      setSavedEvents((prev) =>
        exists
          ? prev.filter((item) => item._id !== event._id)
          : [event, ...prev.filter((item) => item._id !== event._id)]
      );
      return !exists;
    },
    [savedEvents]
  );

  const removeSaved = useCallback((eventId: string) => {
    setSavedEvents((prev) => prev.filter((event) => event._id !== eventId));
  }, []);

  const clearSaved = useCallback(() => {
    setSavedEvents([]);
  }, []);

  const value = useMemo(
    () => ({
      savedEvents,
      savedCount: savedEvents.length,
      isSaved,
      toggleSaved,
      removeSaved,
      clearSaved,
    }),
    [savedEvents, isSaved, toggleSaved, removeSaved, clearSaved]
  );

  return (
    <SavedEventsContext.Provider value={value}>
      {children}
    </SavedEventsContext.Provider>
  );
}

export function useSavedEvents(): SavedEventsContextType {
  const context = useContext(SavedEventsContext);
  if (!context) {
    throw new Error("useSavedEvents must be used inside SavedEventsProvider");
  }
  return context;
}
