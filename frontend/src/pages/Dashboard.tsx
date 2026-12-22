import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotificationContext } from "../context/NotificationContext";
import { useAppLocation } from "../context/LocationContext";
import {
  getMyEvents,
  getMyJoinedEvents,
  getNearbyEvents,
} from "../services/eventService";
import {
  getMyJoinRequests,
  getOrganizerPendingRequests,
  reviewJoinRequest,
} from "../services/joinRequestService";
import {
  discoverPeople,
  getMyConnections,
  sendConnectionRequest,
  type ConnectionEntry,
  type DiscoverPerson,
} from "../services/connectionService";
import { getMyConversations } from "../services/conversationService";
import { getApiErrorMessage } from "../services/api";
import type {
  ConversationItem,
  EventItem,
  JoinRequestItem,
} from "../types";
import EventCard from "../components/events/EventCard";
import PersonCard from "../components/people/PersonCard";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import Button from "../components/common/Button";
import Badge from "../components/common/Badge";
import Avatar from "../components/common/Avatar";
import AnimatedNumber from "../components/common/AnimatedNumber";
import { useToast } from "../components/common/Toast";
import {
  EventCardSkeleton,
  PersonCardSkeleton,
  SkeletonLoader,
} from "../components/common/Skeleton";
import { getNotificationVisual } from "../components/notifications/NotificationItem";
import { formatTimeAgo } from "../utils/formatTimeAgo";
import {
  formatDistanceKm,
  formatEventDate,
  formatTime24to12,
} from "../utils/dateUtils";

interface ConversationPreview {
  id: string;
  title: string;
  preview: string;
  to: string;
  avatarName: string;
  avatarSrc?: string;
}

interface PopulatedConversationEvent {
  _id?: string;
  title?: string;
}

function buildConversationPreview(
  conversation: ConversationItem,
  currentUserId?: string
): ConversationPreview {
  let preview = "Open conversation";
  if (typeof conversation.lastMessage === "string" && conversation.lastMessage.trim()) {
    preview = conversation.lastMessage.trim();
  } else if (
    conversation.lastMessage &&
    typeof conversation.lastMessage === "object" &&
    conversation.lastMessage.content
  ) {
    preview = conversation.lastMessage.content;
  }

  if (conversation.type === "event_group") {
    const rawEvent: unknown = conversation.event;
    const eventObj =
      typeof rawEvent === "object" && rawEvent !== null
        ? (rawEvent as PopulatedConversationEvent)
        : null;
    const eventId =
      eventObj?._id || (typeof rawEvent === "string" ? rawEvent : null);
    const title = eventObj?.title || "Event group chat";

    return {
      id: conversation._id,
      title,
      preview,
      to: eventId ? `/messages?eventId=${eventId}` : "/messages",
      avatarName: title,
    };
  }

  const other = conversation.participants?.find((p) => p._id !== currentUserId);
  return {
    id: conversation._id,
    title: other?.name || "Direct message",
    preview,
    to: other ? `/messages?userId=${other._id}` : "/messages",
    avatarName: other?.name || "Chat",
    avatarSrc: other?.profilePicture,
  };
}

function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { notifications, unreadCount } = useNotificationContext();
  const { coordinates, status: geoStatus, requestLocation, locationLabel } =
    useAppLocation();

  const [nearbyEvents, setNearbyEvents] = useState<EventItem[]>([]);
  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [joinedEvents, setJoinedEvents] = useState<EventItem[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequestItem[]>([]);
  const [connections, setConnections] = useState<ConnectionEntry[]>([]);
  const [pendingForReview, setPendingForReview] = useState<JoinRequestItem[]>([]);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingPending, setLoadingPending] = useState(true);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(
    null
  );

  const [recommended, setRecommended] = useState<DiscoverPerson[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(true);
  const [busyPersonId, setBusyPersonId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      setLoadingOverview(true);
      setOverviewError(null);
      const [myEventsRes, joinedRes, requestsRes, connectionsRes] =
        await Promise.all([
          getMyEvents(),
          getMyJoinedEvents(),
          getMyJoinRequests(),
          getMyConnections(),
        ]);
      setMyEvents(myEventsRes.events || []);
      setJoinedEvents(joinedRes.events || []);
      setJoinRequests(requestsRes.requests || []);
      setConnections(connectionsRes.connections || []);
    } catch (error) {
      setOverviewError(
        getApiErrorMessage(error, "Unable to load your dashboard overview.")
      );
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const loadPendingForReview = useCallback(async () => {
    try {
      setLoadingPending(true);
      const response = await getOrganizerPendingRequests();
      setPendingForReview(response.requests || []);
    } catch {
      // The organizer queue is optional here; the event requests page shows full errors.
    } finally {
      setLoadingPending(false);
    }
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      setLoadingConversations(true);
      const response = await getMyConversations();
      setConversations(response.conversations || []);
    } catch {
      // Conversation previews are optional; the Messages page shows full errors.
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  const loadRecommendedPeople = useCallback(async () => {
    try {
      setLoadingPeople(true);
      const response = await discoverPeople();
      setRecommended(
        (response.people || [])
          .filter((person) => person.connectionStatus === "none")
          .slice(0, 3)
      );
    } catch {
      // Recommendations are optional; the Discover page shows full errors.
    } finally {
      setLoadingPeople(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    void loadPendingForReview();
    void loadConversations();
    void loadRecommendedPeople();
  }, [
    loadOverview,
    loadPendingForReview,
    loadConversations,
    loadRecommendedPeople,
  ]);

  useEffect(() => {
    if (!coordinates) return;
    let cancelled = false;

    const loadNearby = async () => {
      try {
        setLoadingNearby(true);
        const response = await getNearbyEvents(
          coordinates.latitude,
          coordinates.longitude
        );
        if (!cancelled) {
          setNearbyEvents(response.events || []);
        }
      } catch {
        // The Explore page shows full geolocation and API errors.
      } finally {
        if (!cancelled) {
          setLoadingNearby(false);
        }
      }
    };

    void loadNearby();
    return () => {
      cancelled = true;
    };
  }, [coordinates]);

  const handleConnectFromDashboard = async (person: DiscoverPerson) => {
    try {
      setBusyPersonId(person._id);
      const res = await sendConnectionRequest(person._id);
      setRecommended((previous) =>
        previous.map((item) =>
          item._id === person._id
            ? {
                ...item,
                connectionStatus: "pending_sent",
                connectionId: res.connection?._id || null,
              }
            : item
        )
      );
      toast({
        tone: "success",
        title: "Request sent",
        description: `Your connection request to ${person.name} was sent.`,
      });
    } catch (error) {
      toast({
        tone: "error",
        title: "Request not sent",
        description: getApiErrorMessage(error, "Failed to send connection request."),
      });
    } finally {
      setBusyPersonId(null);
    }
  };

  const handleReviewRequest = async (
    request: JoinRequestItem,
    decision: "accepted" | "rejected"
  ) => {
    const eventId =
      typeof request.event === "string" ? request.event : request.event._id;
    if (!eventId) return;

    try {
      setProcessingRequestId(request._id);
      await reviewJoinRequest(eventId, request._id, decision);
      setPendingForReview((previous) =>
        previous.filter((item) => item._id !== request._id)
      );
      const applicantName =
        typeof request.user === "string" ? "The applicant" : request.user.name;
      toast({
        tone: "success",
        title: decision === "accepted" ? "Request accepted" : "Request rejected",
        description:
          decision === "accepted"
            ? `${applicantName} is now an accepted participant.`
            : `${applicantName} was removed from the pending list.`,
      });
      if (decision === "accepted") {
        void loadOverview();
      }
    } catch (error) {
      toast({
        tone: "error",
        title: "Action failed",
        description: getApiErrorMessage(error, "Unable to review this join request."),
      });
    } finally {
      setProcessingRequestId(null);
    }
  };

  const hostedActive = useMemo(
    () => myEvents.filter((event) => event.status !== "cancelled"),
    [myEvents]
  );
  const pendingRequests = joinRequests.filter((item) => item.status === "pending");
  const recentNotifications = notifications.slice(0, 4);
  const totalUpcoming = hostedActive.length + joinedEvents.length;

  const featuredEvent = nearbyEvents[0] || null;
  const moreNearby = nearbyEvents.slice(1, 3);

  const connectionPeople = useMemo(
    () =>
      connections
        .map((entry) => entry.user)
        .filter((person): person is NonNullable<typeof person> => Boolean(person))
        .slice(0, 4),
    [connections]
  );

  const conversationPreviews = useMemo(
    () =>
      conversations
        .slice(0, 4)
        .map((conversation) => buildConversationPreview(conversation, user?._id)),
    [conversations, user?._id]
  );

  const trendingCommunities = useMemo(() => {
    const source =
      nearbyEvents.length > 0 ? nearbyEvents : [...myEvents, ...joinedEvents];
    const counts = new Map<string, number>();
    source.forEach((event) => {
      counts.set(event.category, (counts.get(event.category) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([category, count]) => ({ category, count }));
  }, [nearbyEvents, myEvents, joinedEvents]);

  const stats = [
    {
      label: "Upcoming events",
      value: totalUpcoming,
      loading: loadingOverview,
      hint: "Hosted and joined",
      to: "/my-events",
      icon: CalendarDays,
      iconTone: "bg-orange-50 text-orange-600",
    },
    {
      label: "Events you host",
      value: hostedActive.length,
      loading: loadingOverview,
      hint: "Active events you created",
      to: "/my-events",
      icon: Compass,
      iconTone: "bg-orange-50 text-orange-600",
    },
    {
      label: "Connections",
      value: connections.length,
      loading: loadingOverview,
      hint: "People in your network",
      to: "/connections",
      icon: Users,
      iconTone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Unread alerts",
      value: unreadCount,
      loading: false,
      hint: "New notifications",
      to: "/notifications",
      icon: Bell,
      iconTone: "bg-sky-50 text-sky-600",
    },
  ];

  const userInterests = user?.interests || [];

  return (
    <div className="w-full space-y-6">
      {/* Greeting row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-orange-600">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[30px]">
            Welcome back, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here is what is happening around you and in your network.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={requestLocation}
            disabled={geoStatus === "requesting"}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-orange-200 hover:bg-orange-50/60"
          >
            <MapPin className="h-4 w-4 text-orange-600" aria-hidden="true" />
            {locationLabel}
            <RefreshCw
              className={`h-3.5 w-3.5 text-orange-600 ${
                geoStatus === "requesting" ? "animate-spin" : ""
              }`}
              aria-hidden="true"
            />
          </button>
          <Button
            to="/explore"
            variant="outline"
            icon={<Compass className="h-4 w-4" aria-hidden="true" />}
          >
            Explore events
          </Button>
        </div>
      </div>

      {overviewError && (
        <ErrorBanner message={overviewError} onRetry={loadOverview} />
      )}

      {/* Animated activity summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, loading, hint, to, icon: Icon, iconTone }) => (
          <Link
            key={label}
            to={to}
            className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_16px_40px_-34px_rgba(17,24,39,0.35)] transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-card"
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-500">
                {label}
              </p>
              <p className="mt-0.5 text-2xl font-extrabold leading-tight text-slate-900">
                {loading ? "—" : <AnimatedNumber value={value} />}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">{hint}</p>
            </div>
            <ChevronRight
              className="ml-auto hidden h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-orange-600 sm:block"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {/* Nearby events */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Nearby events
                </h2>
                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
                  Free public events within 10 km ·{" "}
                  <span className="font-semibold text-slate-700">
                    {locationLabel}
                  </span>
                </p>
              </div>
              <Link
                to="/explore"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-orange-600 transition hover:bg-orange-50"
              >
                View all
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-4">
              {!coordinates ? (
                <EmptyState
                  icon={<MapPin className="h-5 w-5" />}
                  title="Enable location for nearby discovery"
                  description="Allow browser location access, or pick a city in the top bar, to see free events near you."
                  action={
                    <Button
                      onClick={requestLocation}
                      loading={geoStatus === "requesting"}
                    >
                      {geoStatus === "requesting" ? "Locating..." : "Enable Location"}
                    </Button>
                  }
                />
              ) : loadingNearby ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <EventCardSkeleton />
                  <EventCardSkeleton />
                </div>
              ) : nearbyEvents.length === 0 ? (
                <EmptyState
                  icon={<Compass className="h-5 w-5" />}
                  title="No nearby events within 10 km"
                  description="Be the first to host a free community meetup in your area."
                  action={<Button to="/events/create">Create Event</Button>}
                />
              ) : (
                <div className="grid gap-4 lg:grid-cols-5">
                  {featuredEvent && (
                    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-3">
                      <Link
                        to={`/events/${featuredEvent._id}`}
                        className="relative block h-48 overflow-hidden bg-orange-50 sm:h-52"
                      >
                        {featuredEvent.image ? (
                          <img
                            src={featuredEvent.image}
                            alt={featuredEvent.title}
                            className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="brand-gradient flex h-full w-full items-center justify-center text-white/90">
                            <CalendarDays className="h-12 w-12" aria-hidden="true" />
                          </div>
                        )}
                        <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-emerald-700 shadow-sm backdrop-blur">
                          Free · {featuredEvent.category}
                        </span>
                        {featuredEvent.distance !== undefined && (
                          <span className="absolute right-3.5 top-3.5 rounded-full bg-orange-600 px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                            {formatDistanceKm(featuredEvent.distance)}
                          </span>
                        )}
                      </Link>

                      <div className="p-4 sm:p-5">
                        <Link
                          to={`/events/${featuredEvent._id}`}
                          className="line-clamp-1 text-base font-extrabold tracking-tight text-slate-900 transition hover:text-orange-700"
                        >
                          {featuredEvent.title}
                        </Link>

                        <div className="mt-2.5 space-y-1.5 text-xs font-medium text-slate-500">
                          <p className="flex items-center gap-2">
                            <CalendarDays
                              className="h-3.5 w-3.5 shrink-0 text-orange-600"
                              aria-hidden="true"
                            />
                            {formatEventDate(featuredEvent.date)} ·{" "}
                            {formatTime24to12(featuredEvent.startTime)}
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-orange-600"
                              aria-hidden="true"
                            />
                            <span className="line-clamp-1">
                              {featuredEvent.location?.address}
                            </span>
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                          <div className="flex min-w-0 items-center gap-2">
                            <div className="flex -space-x-2">
                              {featuredEvent.participants
                                .slice(0, 3)
                                .map((participant, index) => (
                                  <Avatar
                                    key={
                                      typeof participant === "string"
                                        ? participant
                                        : participant._id
                                    }
                                    name={
                                      typeof participant === "string"
                                        ? `Member ${index + 1}`
                                        : participant.name
                                    }
                                    src={
                                      typeof participant === "string"
                                        ? undefined
                                        : participant.profilePicture
                                    }
                                    size="sm"
                                  />
                                ))}
                            </div>
                            <span className="truncate text-[11px] font-semibold text-slate-500">
                              {featuredEvent.participants.length} going
                            </span>
                          </div>

                          <Button to={`/events/${featuredEvent._id}`} size="sm">
                            View details
                          </Button>
                        </div>
                      </div>
                    </article>
                  )}

                  <div className="flex flex-col gap-3 lg:col-span-2">
                    {moreNearby.length > 0 ? (
                      moreNearby.map((event) => (
                        <EventCard key={event._id} event={event} compact />
                      ))
                    ) : (
                      <div className="flex h-full flex-col justify-center rounded-2xl border border-orange-100 bg-orange-50/60 p-5">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-orange-600 shadow-xs">
                          <Clock className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <p className="mt-3 text-sm font-bold text-slate-900">
                          More events are on the way
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                          Host a free meetup and bring your neighbors together this
                          week.
                        </p>
                        <Button
                          to="/events/create"
                          variant="outline"
                          size="sm"
                          className="mt-4 w-fit"
                        >
                          Create Event
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Pending join requests for hosted events */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Pending join requests
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  People waiting for your approval on events you host
                </p>
              </div>
              {pendingForReview.length > 0 && (
                <Badge tone="warning" className="shrink-0">
                  {pendingForReview.length} waiting
                </Badge>
              )}
            </div>

            {loadingPending ? (
              <div className="mt-4 space-y-3">
                <SkeletonLoader className="h-16 w-full" />
                <SkeletonLoader className="h-16 w-full" />
              </div>
            ) : pendingForReview.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                No pending join requests. New requests for your events will show
                up here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {pendingForReview.slice(0, 4).map((request) => {
                  const eventObj =
                    typeof request.event === "object" && request.event !== null
                      ? request.event
                      : null;
                  const applicant =
                    typeof request.user === "object" && request.user !== null
                      ? request.user
                      : null;
                  const eventId =
                    eventObj?._id ||
                    (typeof request.event === "string" ? request.event : "");
                  const busy = processingRequestId === request._id;

                  return (
                    <li
                      key={request._id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <Avatar
                          name={applicant?.name || "Applicant"}
                          src={applicant?.profilePicture}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {applicant?.name || "Community member"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            wants to join{" "}
                            {eventObj?.title ? (
                              <Link
                                to={`/events/${eventObj._id}/requests`}
                                className="font-semibold text-orange-600 hover:underline"
                              >
                                {eventObj.title}
                              </Link>
                            ) : (
                              "your event"
                            )}
                          </p>
                          {request.message && (
                            <p className="mt-1 line-clamp-1 text-[11px] italic text-slate-500">
                              “{request.message}”
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          size="sm"
                          loading={busy}
                          disabled={busy}
                          onClick={() => handleReviewRequest(request, "accepted")}
                          icon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => handleReviewRequest(request, "rejected")}
                          icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          Reject
                        </Button>
                        {eventId && (
                          <Link
                            to={`/events/${eventId}/requests`}
                            className="hidden rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-orange-50 hover:text-orange-700 lg:inline-flex"
                          >
                            All
                          </Link>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Hosted and joined events */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Upcoming events
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {pendingRequests.length > 0
                    ? `You have ${pendingRequests.length} pending join ${
                        pendingRequests.length === 1 ? "request" : "requests"
                      } awaiting approval`
                    : "Events you host and events you joined"}
                </p>
              </div>
              <Link
                to="/my-events"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-orange-600 transition hover:bg-orange-50"
              >
                Manage
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {loadingOverview ? (
              <div className="mt-4 space-y-3">
                <SkeletonLoader className="h-16 w-full" />
                <SkeletonLoader className="h-16 w-full" />
              </div>
            ) : hostedActive.length === 0 && joinedEvents.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={<CalendarDays className="h-5 w-5" />}
                  title="No upcoming events yet"
                  description="Create an event or join one nearby to see it on your schedule."
                  action={
                    <Button
                      to="/events/create"
                      icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                    >
                      Create Event
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                      Events you host
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {hostedActive.length}
                    </span>
                  </div>
                  {hostedActive.length === 0 ? (
                    <div className="mt-2.5 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center">
                      <p className="text-xs text-slate-500">
                        You are not hosting any active events.
                      </p>
                      <Button
                        to="/events/create"
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        icon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Host an event
                      </Button>
                    </div>
                  ) : (
                    <ul className="mt-1 divide-y divide-slate-100">
                      {hostedActive.slice(0, 3).map((event) => (
                        <li key={event._id}>
                          <Link
                            to={`/events/${event._id}`}
                            className="group flex items-center justify-between gap-3 py-3 transition"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 transition group-hover:bg-orange-600 group-hover:text-white">
                                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-orange-700">
                                  {event.title}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                  {formatEventDate(event.date)} ·{" "}
                                  {event.location?.address}
                                </p>
                              </div>
                            </div>
                            <Badge tone="primary" className="shrink-0">
                              {event.participants.length} going
                            </Badge>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                      Upcoming joined events
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {joinedEvents.length}
                    </span>
                  </div>
                  {joinedEvents.length === 0 ? (
                    <div className="mt-2.5 rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center">
                      <p className="text-xs text-slate-500">
                        You have not joined any events yet.
                      </p>
                      <Button to="/explore" variant="outline" size="sm" className="mt-3">
                        Explore nearby events
                      </Button>
                    </div>
                  ) : (
                    <ul className="mt-1 divide-y divide-slate-100">
                      {joinedEvents.slice(0, 3).map((event) => (
                        <li key={event._id}>
                          <Link
                            to={`/events/${event._id}`}
                            className="group flex items-center justify-between gap-3 py-3 transition"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white">
                                <UserCheck className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-orange-700">
                                  {event.title}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                  {formatEventDate(event.date)} ·{" "}
                                  {event.location?.address}
                                </p>
                              </div>
                            </div>
                            <Badge tone="success" className="shrink-0">
                              Going
                            </Badge>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {pendingRequests.length > 0 && (
                    <Link
                      to="/my-requests"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 hover:text-orange-700"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {pendingRequests.length} pending join{" "}
                      {pendingRequests.length === 1 ? "request" : "requests"}
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Recommended people */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Suggested people
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Community members you may want to meet
                </p>
              </div>
              <Link
                to="/people"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-orange-600 transition hover:bg-orange-50"
              >
                Discover
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {loadingPeople ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <PersonCardSkeleton />
                <PersonCardSkeleton />
                <PersonCardSkeleton />
              </div>
            ) : recommended.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                You have already connected with everyone we found. Check back later
                for new members.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recommended.map((person) => (
                  <PersonCard
                    key={person._id}
                    person={person}
                    busy={busyPersonId === person._id}
                    onConnect={handleConnectFromDashboard}
                    onCancel={() => undefined}
                    onRespond={() => undefined}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-6 xl:col-span-4">
          {/* Profile summary */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            <div className="brand-gradient h-16" aria-hidden="true" />
            <div className="-mt-8 px-5 pb-5">
              <Avatar
                name={user?.name || "Member"}
                src={user?.profilePicture}
                size="lg"
                className="ring-4 ring-white"
              />
              <h2 className="mt-2.5 truncate text-base font-extrabold tracking-tight text-slate-900">
                {user?.name || "Community member"}
              </h2>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                {user?.bio ||
                  "Add a short bio so people know what you enjoy before they connect."}
              </p>
              {userInterests.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {userInterests.slice(0, 3).map((interest) => (
                    <span
                      key={interest}
                      className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700"
                    >
                      {interest}
                    </span>
                  ))}
                  {userInterests.length > 3 && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                      +{userInterests.length - 3}
                    </span>
                  )}
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button to="/profile" variant="outline" size="sm">
                  View profile
                </Button>
                <Button
                  to="/events/create"
                  size="sm"
                  icon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Host event
                </Button>
              </div>
            </div>
          </section>

          {/* Connections summary */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Connections
                </h2>
              </div>
              <Link
                to="/connections"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                Manage
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {loadingOverview ? (
              <SkeletonLoader className="mt-4 h-12 w-full" />
            ) : connections.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 px-4 py-4 text-center text-xs text-slate-500">
                No connections yet. Meet people in{" "}
                <Link to="/people" className="font-semibold text-orange-600 hover:underline">
                  Discover
                </Link>
                .
              </p>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {connectionPeople.map((person) => (
                    <Avatar
                      key={person._id}
                      name={person.name}
                      src={person.profilePicture}
                      size="md"
                    />
                  ))}
                </div>
                <p className="text-xs leading-relaxed text-slate-500">
                  <span className="font-bold text-slate-900">
                    {connections.length}
                  </span>{" "}
                  {connections.length === 1 ? "person" : "people"} in your network.
                  Message them any time.
                </p>
              </div>
            )}
          </section>

          {/* Recent conversations */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center gap-2.5 pb-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Recent conversations
                </h2>
              </div>
              <Link
                to="/messages"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                Open
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {loadingConversations ? (
              <div className="space-y-3">
                <SkeletonLoader className="h-12 w-full" />
                <SkeletonLoader className="h-12 w-full" />
              </div>
            ) : conversationPreviews.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-4 py-6 text-center">
                <MessageSquare
                  className="mx-auto h-5 w-5 text-slate-400"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs font-medium text-slate-500">
                  No conversations yet. Connect with people or join an event group
                  chat to start talking.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {conversationPreviews.map((conversation) => (
                  <Link
                    key={conversation.id}
                    to={conversation.to}
                    className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-orange-50/60"
                  >
                    <Avatar
                      name={conversation.avatarName}
                      src={conversation.avatarSrc}
                      size="md"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">
                        {conversation.title}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {conversation.preview}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-300"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Trending communities */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Trending communities
                </h2>
                <p className="text-[11px] text-slate-500">
                  Popular event categories around you
                </p>
              </div>
            </div>

            {trendingCommunities.length === 0 ? (
              <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                Categories will show here as events appear near you.
              </p>
            ) : (
              <ul className="mt-3 space-y-1">
                {trendingCommunities.map(({ category, count }, index) => (
                  <li key={category}>
                    <Link
                      to={`/explore?category=${encodeURIComponent(category)}`}
                      className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-orange-50/60"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-xs font-extrabold text-orange-700">
                          {index + 1}
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-slate-900">
                            {category}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {count} {count === 1 ? "event" : "events"} nearby
                          </span>
                        </span>
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-slate-300"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent notifications */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-center justify-between gap-3 pb-3">
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                Recent notifications
              </h2>
              <Link
                to="/notifications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                View all
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {recentNotifications.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-4 py-8 text-center">
                <Bell className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-slate-500">
                  No recent notifications.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentNotifications.map((notification) => {
                  const { icon, tone } = getNotificationVisual(notification.type);
                  return (
                    <Link
                      key={notification._id}
                      to={
                        notification.relatedEvent?._id
                          ? notification.type === "join_request"
                            ? `/events/${notification.relatedEvent._id}/requests`
                            : `/events/${notification.relatedEvent._id}`
                          : "/notifications"
                      }
                      className={`flex items-start gap-3 rounded-xl p-3 transition hover:bg-orange-50/60 ${
                        notification.isRead ? "bg-white" : "bg-orange-50/50"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone}`}
                      >
                        {icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 block text-xs font-bold text-slate-900">
                          {notification.title}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-slate-500">
                          {notification.message}
                        </span>
                        <span className="mt-1 block text-[10px] font-medium text-slate-400">
                          {formatTimeAgo(notification.createdAt)}
                        </span>
                      </span>
                      {!notification.isRead && (
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-orange-600"
                          aria-hidden="true"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Host CTA */}
          <section className="rounded-2xl bg-[#151515] p-5 text-white shadow-card">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-white">
                  Host a meetup
                </h2>
                <p className="text-[11px] text-white/55">
                  Free, simple, and open to your community
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-white/70">
              Create an event, review join requests, and chat with accepted
              attendees in real time.
            </p>
            <Button to="/events/create" fullWidth className="mt-4">
              Create Event
            </Button>
            <Link
              to="/my-requests"
              className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-white/60 transition hover:text-orange-400"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              View my join requests
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
