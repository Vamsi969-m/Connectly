import { Link } from "react-router-dom";
import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clock,
  MapPin,
  Users,
} from "lucide-react";
import type { EventItem, UserSummary } from "../../types";
import {
  formatDistanceKm,
  formatEventDate,
  formatTime24to12,
} from "../../utils/dateUtils";
import { useSavedEvents } from "../../context/SavedEventsContext";
import Avatar from "../common/Avatar";

interface EventCardProps {
  event: EventItem;
  compact?: boolean;
}

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  upcoming: {
    label: "Upcoming",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  ongoing: {
    label: "Ongoing",
    className: "bg-orange-50 text-orange-700 border-orange-200",
  },
  completed: {
    label: "Completed",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

function EventCard({ event, compact = false }: EventCardProps) {
  const { isSaved, toggleSaved } = useSavedEvents();
  const saved = isSaved(event._id);

  const organizer: UserSummary | null =
    typeof event.organizer === "object" && event.organizer !== null
      ? event.organizer
      : null;

  const filledCount = Array.isArray(event.participants)
    ? event.participants.length
    : 0;
  const spotsRemaining = Math.max(0, event.maxParticipants - filledCount);
  const isFull = spotsRemaining === 0;
  const statusInfo = STATUS_BADGES[event.status] || STATUS_BADGES.upcoming;

  const saveButton = (
    <button
      type="button"
      onClick={() => toggleSaved(event)}
      aria-label={saved ? "Remove from saved events" : "Save event"}
      aria-pressed={saved}
      title={saved ? "Remove from saved events" : "Save event"}
      className={`flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/95 shadow-sm backdrop-blur transition hover:scale-105 ${
        saved
          ? "text-orange-600"
          : "text-slate-500 hover:text-orange-600"
      }`}
    >
      {saved ? (
        <BookmarkCheck className="h-[18px] w-[18px] fill-orange-500 text-orange-500" />
      ) : (
        <Bookmark className="h-[18px] w-[18px]" />
      )}
    </button>
  );

  if (compact) {
    return (
      <article className="relative flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_10px_28px_-24px_rgba(23,23,23,0.3)] transition hover:border-orange-200 hover:shadow-card">
        <Link
          to={`/events/${event._id}`}
          className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-orange-50 sm:h-[104px] sm:w-32"
        >
          {event.image ? (
            <img
              src={event.image}
              alt={event.title}
              className="h-full w-full object-cover transition duration-300 hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="brand-gradient flex h-full w-full items-center justify-center text-white/90">
              <Calendar className="h-7 w-7" />
            </div>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between pr-8">
          <div>
            <Link
              to={`/events/${event._id}`}
              className="line-clamp-1 text-sm font-bold text-slate-900 hover:text-orange-600"
            >
              {event.title}
            </Link>

            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-orange-500" />
              <span className="truncate">
                {formatEventDate(event.date)} ·{" "}
                {formatTime24to12(event.startTime)}
              </span>
            </p>

            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-500" />
              <span className="truncate">
                {event.distance !== undefined
                  ? `${formatDistanceKm(event.distance)} · `
                  : ""}
                {event.isPrivate ? "Private" : "Public"}
              </span>
            </p>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-600">
              <Avatar
                name={organizer?.name || "Organizer"}
                src={organizer?.profilePicture}
                size="sm"
              />
              <span className="truncate font-semibold">
                {filledCount}/{event.maxParticipants}
              </span>
            </div>

            <Link
              to={`/events/${event._id}`}
              className="shrink-0 rounded-lg bg-orange-500 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-orange-600"
            >
              View Details
            </Link>
          </div>
        </div>

        <div className="absolute right-3 top-3">{saveButton}</div>
      </article>
    );
  }

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_-24px_rgba(23,23,23,0.35)] transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-card">
      {/* Cover Image */}
      <Link
        to={`/events/${event._id}`}
        className="relative block h-44 w-full overflow-hidden bg-orange-50"
      >
        {event.image ? (
          <img
            src={event.image}
            alt={event.title}
            className="h-full w-full object-cover transition duration-500 hover:scale-[1.04]"
            loading="lazy"
          />
        ) : (
          <div className="brand-gradient flex h-full w-full items-center justify-center text-white/90">
            <Calendar className="h-10 w-10" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-white/70 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 backdrop-blur">
            {event.category}
          </span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
            Free
          </span>
        </div>

        {event.distance !== undefined && (
          <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-orange-700 shadow-sm backdrop-blur">
            {formatDistanceKm(event.distance)}
          </span>
        )}
      </Link>

      {/* Bookmark toggle */}
      <div className="absolute right-3 top-3 z-10">{saveButton}</div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.className}`}
          >
            {statusInfo.label}
          </span>
          {event.isPrivate && (
            <span className="text-[11px] font-medium text-slate-500">
              Private event
            </span>
          )}
        </div>

        <Link
          to={`/events/${event._id}`}
          className="mt-2.5 line-clamp-1 text-base font-extrabold text-slate-900 hover:text-orange-600"
        >
          {event.title}
        </Link>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {event.description}
        </p>

        <div className="mt-3.5 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-orange-500" />
            <span>{formatEventDate(event.date)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-orange-500" />
            <span>
              {formatTime24to12(event.startTime)} –{" "}
              {formatTime24to12(event.endTime)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-500" />
            <span className="line-clamp-1">{event.location?.address}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <Avatar
                name={organizer?.name || "Organizer"}
                src={organizer?.profilePicture}
                size="sm"
              />
              <span className="truncate text-xs font-semibold text-slate-700">
                {organizer?.name || "Organizer"}
              </span>
            </div>

            <div className="flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Users className="h-3.5 w-3.5 text-orange-500" />
              <span className={isFull ? "text-amber-700" : ""}>
                {filledCount}/{event.maxParticipants}
              </span>
            </div>
          </div>

          <Link
            to={`/events/${event._id}`}
            className="mt-3 block w-full rounded-xl bg-orange-500 px-3 py-2.5 text-center text-xs font-bold text-white transition hover:bg-orange-600"
          >
            View Details →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default EventCard;
