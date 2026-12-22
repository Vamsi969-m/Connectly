import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  Globe,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  Navigation,
  Share2,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import {
  cancelEvent,
  getEventById,
  leaveEvent,
} from "../services/eventService";
import {
  cancelJoinRequest,
  createJoinRequest,
  getMyJoinRequests,
} from "../services/joinRequestService";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import type { EventItem, JoinRequestItem, UserSummary } from "../types";
import EventMap from "../components/events/EventMap";
import Avatar from "../components/common/Avatar";
import ErrorBanner from "../components/common/ErrorBanner";
import ConfirmModal from "../components/common/ConfirmModal";
import { SkeletonLoader } from "../components/common/Skeleton";
import { useSavedEvents } from "../context/SavedEventsContext";
import { useAppLocation } from "../context/LocationContext";
import {
  formatDistanceKm,
  formatEventDate,
  formatTime24to12,
} from "../utils/dateUtils";
import { distanceKm } from "../utils/distance";
import { downloadEventIcs } from "../utils/calendarUtils";

function EventDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { isSaved, toggleSaved } = useSavedEvents();
  const { coordinates: userCoordinates, locationLabel } = useAppLocation();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [myRequest, setMyRequest] = useState<JoinRequestItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [joinMessage, setJoinMessage] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);
  const [confirmType, setConfirmType] = useState<
    "cancelEvent" | "leaveEvent" | "cancelRequest" | null
  >(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [eventRes, requestsRes] = await Promise.all([
        getEventById(id),
        getMyJoinRequests(),
      ]);

      setEvent(eventRes.event);

      const matchingRequest = (requestsRes.requests || []).find((req) => {
        const reqEventId =
          typeof req.event === "string" ? req.event : req.event?._id;
        return reqEventId === id;
      });
      setMyRequest(matchingRequest || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load event details."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setSubmittingAction(true);
      setActionError(null);
      setActionSuccess(null);
      const response = await createJoinRequest(id, joinMessage.trim());
      setMyRequest(response.joinRequest);
      setJoinMessage("");
      setActionSuccess("Join request sent! The organizer will review it.");
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Unable to send join request.")
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleConfirmedAction = async () => {
    if (!id || !confirmType) return;
    try {
      setSubmittingAction(true);
      setActionError(null);
      setActionSuccess(null);

      if (confirmType === "cancelEvent") {
        await cancelEvent(id);
        setActionSuccess("Event has been cancelled and participants notified.");
        await loadDetails();
      } else if (confirmType === "leaveEvent") {
        await leaveEvent(id);
        setActionSuccess("You have left this event.");
        await loadDetails();
      } else if (confirmType === "cancelRequest" && myRequest) {
        const res = await cancelJoinRequest(myRequest._id);
        setMyRequest(res.joinRequest);
        setActionSuccess("Join request cancelled.");
      }

      setConfirmType(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Action failed. Please try again."));
      setConfirmType(null);
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonLoader className="h-4 w-40" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
              <SkeletonLoader className="h-64 w-full rounded-none sm:h-80" />
              <div className="space-y-4 p-6 sm:p-7">
                <div className="flex gap-2">
                  <SkeletonLoader className="h-6 w-20 rounded-full" />
                  <SkeletonLoader className="h-6 w-24 rounded-full" />
                  <SkeletonLoader className="h-6 w-20 rounded-full" />
                </div>
                <SkeletonLoader className="h-8 w-3/4" />
                <SkeletonLoader className="h-4 w-1/2" />
                <SkeletonLoader className="h-24 w-full" />
              </div>
            </div>
            <SkeletonLoader className="h-64 w-full rounded-3xl" />
          </div>
          <div className="space-y-5">
            <SkeletonLoader className="h-72 w-full rounded-3xl" />
            <SkeletonLoader className="h-36 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={error || "Event not found."}
          onRetry={loadDetails}
        />
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Nearby Events
        </Link>
      </div>
    );
  }

  const organizer: UserSummary | null =
    typeof event.organizer === "object" ? event.organizer : null;
  const organizerId =
    typeof event.organizer === "string" ? event.organizer : event.organizer?._id;
  const isOrganizer = Boolean(user?._id && organizerId === user._id);

  const participantsList: UserSummary[] = Array.isArray(event.participants)
    ? event.participants.filter(
        (p): p is UserSummary => typeof p === "object" && p !== null
      )
    : [];

  const isParticipant = Boolean(
    user?._id &&
      event.participants.some((p) =>
        typeof p === "string" ? p === user._id : p._id === user._id
      )
  );

  const filledSlots = event.participants.length;
  const availableSlots = Math.max(0, event.maxParticipants - filledSlots);
  const isEventClosed =
    event.status !== "upcoming" || new Date(event.date) < new Date();
  const coords = event.location?.coordinates?.coordinates;
  const mapCenter: [number, number] =
    Array.isArray(coords) && coords.length === 2
      ? [coords[1], coords[0]]
      : [20.5937, 78.9629];
  const distanceFromUser =
    userCoordinates && Array.isArray(coords) && coords.length === 2
      ? distanceKm(
          userCoordinates.latitude,
          userCoordinates.longitude,
          coords[1],
          coords[0]
        )
      : null;
  const saved = isSaved(event._id);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/events/${event._id}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: event.title,
          text: `Join me at ${event.title} on Connectly!`,
          url: shareUrl,
        });
        setActionSuccess("Event shared.");
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setActionSuccess("Event link copied to clipboard.");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(shareUrl);
        setActionSuccess("Event link copied to clipboard.");
      } catch {
        setActionError("Unable to share this event on your device.");
      }
    }
  };

  const handleAddToCalendar = () => {
    setActionError(null);
    const downloaded = downloadEventIcs(event);
    if (downloaded) {
      setActionSuccess(
        "Calendar invitation downloaded. Open the .ics file to add the event."
      );
    } else {
      setActionError("Unable to create a calendar invitation for this event.");
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Nearby Events
      </Link>

      {actionError && <ErrorBanner message={actionError} />}
      {actionSuccess && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{actionSuccess}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
            <div className="relative">
              {event.image ? (
                <img
                  src={event.image}
                  alt={event.title}
                  className="h-64 w-full object-cover sm:h-80"
                />
              ) : (
                <div className="brand-gradient flex h-48 w-full items-center justify-center text-white/90 sm:h-64">
                  <Calendar className="h-12 w-12" />
                </div>
              )}

              <button
                type="button"
                onClick={() => toggleSaved(event)}
                aria-label={saved ? "Remove from saved events" : "Save event"}
                aria-pressed={saved}
                className={`absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/95 px-3.5 py-2 text-xs font-bold shadow-sm backdrop-blur transition hover:scale-[1.02] ${
                  saved
                    ? "text-orange-600"
                    : "text-slate-700 hover:text-orange-600"
                }`}
              >
                {saved ? (
                  <BookmarkCheck className="h-4 w-4 fill-orange-500 text-orange-500" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
                {saved ? "Saved" : "Save event"}
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800">
                  {event.category}
                </span>
                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Free Event
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
                  {event.isPrivate ? (
                    <>
                      <Lock className="h-3 w-3" /> Private
                    </>
                  ) : (
                    <>
                      <Globe className="h-3 w-3" /> Public
                    </>
                  )}
                </span>
                {event.status === "cancelled" && (
                  <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                    Cancelled
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[32px]">
                {event.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                >
                  <Share2 className="h-3.5 w-3.5 text-orange-500" />
                  Share event
                </button>
                <button
                  type="button"
                  onClick={handleAddToCalendar}
                  className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  Add to Calendar
                </button>
              </div>

              <div className="mt-5 grid gap-3 border-y border-slate-100 py-4 text-sm text-slate-700 sm:grid-cols-2">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 shrink-0 text-orange-600" />
                  <span>{formatEventDate(event.date)}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-orange-600" />
                  <span>
                    {formatTime24to12(event.startTime)} –{" "}
                    {formatTime24to12(event.endTime)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 sm:col-span-2">
                  <MapPin className="h-4 w-4 shrink-0 text-orange-600" />
                  <span>{event.location?.address}</span>
                </div>
                {distanceFromUser !== null && (
                  <div className="flex items-center gap-2.5 sm:col-span-2">
                    <Navigation className="h-4 w-4 shrink-0 text-orange-600" />
                    <span>
                      {formatDistanceKm(distanceFromUser)} from your location
                      {locationLabel ? ` · ${locationLabel}` : ""}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-5">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  About this event
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {event.description}
                </p>
              </div>
            </div>
          </div>

          {/* Map */}
          <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-slate-900">
                Event Location
              </h2>
              {distanceFromUser !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatDistanceKm(distanceFromUser)} away
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600">{event.location?.address}</p>
            <EventMap
              center={mapCenter}
              events={[event]}
              heightClassName="h-64"
              zoom={14}
            />
          </div>

          {/* Accepted Participants (Organizer & Accepted Participants only) */}
          {(isOrganizer || isParticipant) && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">
                  Participants ({filledSlots}/{event.maxParticipants})
                </h2>
              </div>

              {participantsList.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No participants have been accepted yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {participantsList.map((participant) => (
                    <div
                      key={participant._id}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                    >
                      <Avatar
                        name={participant.name}
                        src={participant.profilePicture}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {participant.name}
                        </p>
                        <p className="text-xs text-slate-500">Participant</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-5 lg:sticky lg:top-[92px] lg:self-start">
          {/* Participant preview */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                Who's going
              </h2>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700">
                {filledSlots} / {event.maxParticipants}
              </span>
            </div>
            {participantsList.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No accepted participants yet. Be the first to join.
              </p>
            ) : (
              <div className="mt-3.5 flex items-center gap-3">
                <div className="flex -space-x-2.5">
                  {participantsList.slice(0, 5).map((participant) => (
                    <Avatar
                      key={participant._id}
                      name={participant.name}
                      src={participant.profilePicture}
                      size="md"
                    />
                  ))}
                  {participantsList.length > 5 && (
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 text-[11px] font-extrabold text-orange-700 ring-2 ring-white">
                      +{participantsList.length - 5}
                    </span>
                  )}
                </div>
                <p className="min-w-0 text-xs leading-relaxed text-slate-500">
                  <span className="font-semibold text-slate-800">
                    {participantsList
                      .slice(0, 2)
                      .map((p) => p.name.split(" ")[0])
                      .join(", ")}
                  </span>
                  {participantsList.length > 2
                    ? ` and ${participantsList.length - 2} more are going`
                    : " going"}
                </p>
              </div>
            )}
          </div>

          {/* Capacity & Action Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">
                Capacity
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <Users className="h-4 w-4 text-slate-400" />
                {filledSlots} / {event.maxParticipants}
              </span>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-orange-500 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((filledSlots / event.maxParticipants) * 100)
                  )}%`,
                }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {availableSlots > 0
                ? `${availableSlots} ${availableSlots === 1 ? "spot" : "spots"} remaining`
                : "Event is currently full"}
            </p>

            <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
              {isOrganizer ? (
                <>
                  <Link
                    to={`/events/${event._id}/requests`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                  >
                    <UserCheck className="h-4 w-4" />
                    Manage Join Requests
                  </Link>
                  <Link
                    to={`/messages?eventId=${event._id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50"
                  >
                    <MessageSquare className="h-4 w-4 text-orange-500" />
                    Open Group Chat
                  </Link>
                  {event.status !== "cancelled" && (
                    <>
                      <Link
                        to={`/events/${event._id}/edit`}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <Edit3 className="h-4 w-4" />
                        Edit Event
                      </Link>
                      <button
                        type="button"
                        onClick={() => setConfirmType("cancelEvent")}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Cancel Event
                      </button>
                    </>
                  )}
                </>
              ) : isParticipant ? (
                <>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-800">
                    You are an accepted participant
                  </div>
                  <Link
                    to={`/messages?eventId=${event._id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Open Group Chat
                  </Link>
                  <button
                    type="button"
                    onClick={() => setConfirmType("leaveEvent")}
                    className="w-full rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Leave Event
                  </button>
                </>
              ) : myRequest?.status === "pending" ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-center text-xs font-semibold text-amber-800">
                    Join request pending organizer approval
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmType("cancelRequest")}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Cancel Join Request
                  </button>
                </div>
              ) : isEventClosed ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-xs font-medium text-slate-600">
                  This event is no longer accepting requests.
                </p>
              ) : availableSlots === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-xs font-medium text-slate-600">
                  This event has reached its participant limit.
                </p>
              ) : (
                <form onSubmit={handleJoinSubmit} className="space-y-3">
                  {myRequest?.status === "rejected" && (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      Your previous request was declined. You can send a new
                      request below.
                    </p>
                  )}
                  <div>
                    <label
                      htmlFor="joinMessage"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Intro note for organizer{" "}
                      <span className="font-normal text-slate-400">
                        (optional)
                      </span>
                    </label>
                    <textarea
                      id="joinMessage"
                      rows={3}
                      maxLength={300}
                      value={joinMessage}
                      onChange={(e) => setJoinMessage(e.target.value)}
                      placeholder="Say hello or share why you'd like to join..."
                      className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingAction}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
                  >
                    {submittingAction && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Request to Join
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Organizer Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              Organized by
            </h2>
            <div className="mt-3 flex items-center gap-3">
              <Avatar
                name={organizer?.name || "Organizer"}
                src={organizer?.profilePicture}
                size="lg"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {organizer?.name || "Organizer"}
                </p>
                {organizer?.bio && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                    {organizer.bio}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmType)}
        title={
          confirmType === "cancelEvent"
            ? "Cancel this event?"
            : confirmType === "leaveEvent"
              ? "Leave this event?"
              : "Cancel join request?"
        }
        description={
          confirmType === "cancelEvent"
            ? "This will cancel the event, reject pending requests, and notify all accepted participants."
            : confirmType === "leaveEvent"
              ? "If you leave, your spot opens up and you will lose access to the event group chat."
              : "You can send another request later if spots remain available."
        }
        confirmLabel={
          confirmType === "cancelEvent"
            ? "Cancel event"
            : confirmType === "leaveEvent"
              ? "Leave event"
              : "Cancel request"
        }
        variant="danger"
        loading={submittingAction}
        onConfirm={handleConfirmedAction}
        onCancel={() => setConfirmType(null)}
      />
    </div>
  );
}

export default EventDetails;
