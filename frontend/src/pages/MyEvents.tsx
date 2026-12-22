import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  Edit3,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import {
  cancelEvent,
  getMyEvents,
  getMyJoinedEvents,
  leaveEvent,
} from "../services/eventService";
import { getApiErrorMessage } from "../services/api";
import type { EventItem } from "../types";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import ConfirmModal from "../components/common/ConfirmModal";
import Button from "../components/common/Button";
import Badge from "../components/common/Badge";
import Tabs from "../components/common/Tabs";
import { useToast } from "../components/common/Toast";
import { EventCardSkeleton } from "../components/common/Skeleton";
import { formatEventDate, formatTime24to12 } from "../utils/dateUtils";

type EventsTab = "hosting" | "joined";

function MyEvents() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<EventsTab>("hosting");
  const [hostedEvents, setHostedEvents] = useState<EventItem[]>([]);
  const [joinedEvents, setJoinedEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalAction, setModalAction] = useState<{
    type: "cancel" | "leave";
    event: EventItem;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [hostedRes, joinedRes] = await Promise.all([
        getMyEvents(),
        getMyJoinedEvents(),
      ]);
      setHostedEvents(hostedRes.events || []);
      setJoinedEvents(joinedRes.events || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your events."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleConfirm = async () => {
    if (!modalAction) return;
    try {
      setActionLoading(true);
      if (modalAction.type === "cancel") {
        await cancelEvent(modalAction.event._id);
        setHostedEvents((prev) =>
          prev.map((item) =>
            item._id === modalAction.event._id
              ? { ...item, status: "cancelled" }
              : item
          )
        );
        toast({
          tone: "success",
          title: "Event cancelled",
          description: `"${modalAction.event.title}" was cancelled and participants were notified.`,
        });
      } else {
        await leaveEvent(modalAction.event._id);
        setJoinedEvents((prev) =>
          prev.filter((item) => item._id !== modalAction.event._id)
        );
        toast({
          tone: "success",
          title: "Event left",
          description: `You are no longer a participant of "${modalAction.event.title}".`,
        });
      }
      setModalAction(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Action failed. Please try again."));
      setModalAction(null);
    } finally {
      setActionLoading(false);
    }
  };

  const activeHostedCount = hostedEvents.filter(
    (event) => event.status !== "cancelled"
  ).length;

  // Keep active events first, then cancelled events in date order.
  const sortedHostedEvents = [...hostedEvents].sort((a, b) => {
    const cancelledDiff =
      Number(a.status === "cancelled") - Number(b.status === "cancelled");
    if (cancelledDiff !== 0) return cancelledDiff;
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  const visibleEvents =
    activeTab === "hosting" ? sortedHostedEvents : joinedEvents;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
            My Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage events you organize and gatherings you have joined.
          </p>
        </div>

        <Button
          to="/events/create"
          className="self-start sm:self-auto"
          icon={<Plus className="h-4 w-4" aria-hidden="true" />}
        >
          Create Event
        </Button>
      </div>

      <Tabs<EventsTab>
        items={[
          { key: "hosting", label: "Hosting", count: activeHostedCount },
          { key: "joined", label: "Joined", count: joinedEvents.length },
        ]}
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel="Filter your events"
      />

      {error && <ErrorBanner message={error} onRetry={loadEvents} />}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <EventCardSkeleton />
          <EventCardSkeleton />
          <EventCardSkeleton />
          <EventCardSkeleton />
        </div>
      ) : visibleEvents.length === 0 ? (
        activeTab === "hosting" ? (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="You are not hosting any events yet"
            description="Create a free local event to meet people nearby."
            action={
              <Button
                to="/events/create"
                icon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Create Event
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="You have not joined any upcoming events"
            description="Explore nearby events within 10 km and send a join request to get started."
            action={
              <Button to="/explore">Explore nearby events</Button>
            }
          />
        )
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleEvents.map((event) => {
            const participantCount = Array.isArray(event.participants)
              ? event.participants.length
              : 0;
            const cancelled =
              event.status === "cancelled" ||
              (activeTab === "hosting" && event.status !== "upcoming");
            const fillPercent = Math.min(
              100,
              Math.round((participantCount / Math.max(1, event.maxParticipants)) * 100)
            );

            return (
              <article
                key={event._id}
                className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:border-orange-200 ${
                  cancelled ? "opacity-85" : ""
                }`}
              >
                <div className="flex gap-4 p-4 sm:p-5">
                  <Link
                    to={`/events/${event._id}`}
                    className="relative hidden h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-orange-50 sm:block"
                    aria-label={`Open ${event.title}`}
                  >
                    {event.image && !cancelled ? (
                      <img
                        src={event.image}
                        alt={event.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="brand-gradient flex h-full w-full items-center justify-center text-white/90">
                        <CalendarDays className="h-7 w-7" aria-hidden="true" />
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="primary">{event.category}</Badge>
                      {event.status === "cancelled" ? (
                        <Badge tone="danger">Cancelled</Badge>
                      ) : (
                        <Badge tone="success">Free</Badge>
                      )}
                      {event.isPrivate && (
                        <Badge tone="neutral">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          Private
                        </Badge>
                      )}
                    </div>

                    <Link
                      to={`/events/${event._id}`}
                      className={`mt-2.5 block truncate text-base font-extrabold tracking-tight text-slate-900 transition hover:text-orange-700 ${
                        cancelled ? "line-through decoration-slate-300" : ""
                      }`}
                    >
                      {event.title}
                    </Link>

                    <div className="mt-2 space-y-1 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <CalendarDays
                          className="h-3.5 w-3.5 shrink-0 text-orange-600"
                          aria-hidden="true"
                        />
                        {formatEventDate(event.date)}
                        <span className="text-slate-300">·</span>
                        <Clock
                          className="h-3.5 w-3.5 shrink-0 text-orange-600"
                          aria-hidden="true"
                        />
                        {formatTime24to12(event.startTime)} –{" "}
                        {formatTime24to12(event.endTime)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin
                          className="h-3.5 w-3.5 shrink-0 text-orange-600"
                          aria-hidden="true"
                        />
                        <span className="truncate">{event.location?.address}</span>
                      </p>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                        <span>
                          {participantCount} / {event.maxParticipants} joined
                        </span>
                        <span>{fillPercent}% full</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${
                            cancelled ? "bg-slate-300" : "bg-orange-500"
                          }`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-3.5 sm:px-5">
                  <Button
                    to={`/events/${event._id}`}
                    variant="outline"
                    size="sm"
                  >
                    Details
                  </Button>

                  {cancelled ? (
                    <span className="text-[11px] font-medium text-slate-400">
                      This event was cancelled. Edit and join actions are closed.
                    </span>
                  ) : activeTab === "hosting" ? (
                    <>
                      <Button
                        to={`/messages?eventId=${event._id}`}
                        variant="outline"
                        size="sm"
                        icon={
                          <MessageSquare
                            className="h-3.5 w-3.5 text-orange-500"
                            aria-hidden="true"
                          />
                        }
                      >
                        Group chat
                      </Button>
                      <Button
                        to={`/events/${event._id}/requests`}
                        variant="outline"
                        size="sm"
                        icon={
                          <UserCheck
                            className="h-3.5 w-3.5 text-emerald-600"
                            aria-hidden="true"
                          />
                        }
                      >
                        Requests
                      </Button>
                      <Button
                        to={`/events/${event._id}/edit`}
                        variant="outline"
                        size="sm"
                        icon={<Edit3 className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        className="ml-auto"
                        onClick={() => setModalAction({ type: "cancel", event })}
                        icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Cancel event
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        to={`/messages?eventId=${event._id}`}
                        variant="outline"
                        size="sm"
                        icon={
                          <MessageSquare
                            className="h-3.5 w-3.5 text-orange-500"
                            aria-hidden="true"
                          />
                        }
                      >
                        Group chat
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        className="ml-auto"
                        onClick={() => setModalAction({ type: "leave", event })}
                      >
                        Leave event
                      </Button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(modalAction)}
        title={
          modalAction?.type === "cancel" ? "Cancel this event?" : "Leave event?"
        }
        description={
          modalAction?.type === "cancel"
            ? `Cancelling "${modalAction.event.title}" will reject all pending requests and notify accepted participants.`
            : `Are you sure you want to leave "${modalAction?.event.title}"? You will lose access to its group chat.`
        }
        confirmLabel={
          modalAction?.type === "cancel" ? "Yes, cancel event" : "Leave event"
        }
        variant="danger"
        loading={actionLoading}
        onConfirm={handleConfirm}
        onCancel={() => setModalAction(null)}
      />
    </div>
  );
}

export default MyEvents;
