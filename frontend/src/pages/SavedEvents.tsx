import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Compass, Trash2 } from "lucide-react";
import { useSavedEvents } from "../context/SavedEventsContext";
import EventCard from "../components/events/EventCard";
import EmptyState from "../components/common/EmptyState";
import ConfirmModal from "../components/common/ConfirmModal";

function SavedEvents() {
  const { savedEvents, clearSaved } = useSavedEvents();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white px-5 py-5 shadow-card sm:flex-row sm:items-center sm:px-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-orange-500">
              <Bookmark className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              Saved Events
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Your shortlist of events to revisit. Saved on this device.
          </p>
        </div>

        {savedEvents.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all ({savedEvents.length})
          </button>
        )}
      </div>

      {savedEvents.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5 text-orange-500" />}
          title="No saved events yet"
          description="Tap the bookmark icon on any event card to keep it here for later."
          action={
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-orange-600"
            >
              <Compass className="h-4 w-4" />
              Explore Nearby Events
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {savedEvents.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}

      <ConfirmModal
        open={confirmClear}
        title="Clear all saved events?"
        description="This removes every event from your saved list on this device. You can save events again at any time."
        confirmLabel="Clear all"
        variant="danger"
        onConfirm={() => {
          clearSaved();
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}

export default SavedEvents;
