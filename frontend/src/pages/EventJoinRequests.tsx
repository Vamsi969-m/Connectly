import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Loader2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { getEventById } from "../services/eventService";
import {
  getEventJoinRequests,
  reviewJoinRequest,
} from "../services/joinRequestService";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import type { EventItem, JoinRequestItem, UserSummary } from "../types";
import Avatar from "../components/common/Avatar";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import ConfirmModal from "../components/common/ConfirmModal";
import { ListRowSkeleton } from "../components/common/Skeleton";
import { formatTimeAgo } from "../utils/formatTimeAgo";

const STATUS_BADGES: Record<string, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  accepted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-slate-200 bg-slate-100 text-slate-600",
};

function EventJoinRequests() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [requests, setRequests] = useState<JoinRequestItem[]>([]);
  const [filter, setFilter] = useState<
    "pending" | "accepted" | "rejected" | "all"
  >("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<JoinRequestItem | null>(
    null
  );

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const [eventRes, requestsRes] = await Promise.all([
        getEventById(id),
        getEventJoinRequests(id),
      ]);
      setEvent(eventRes.event);
      setRequests(requestsRes.requests || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load join requests."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDecision = async (
    requestId: string,
    status: "accepted" | "rejected"
  ) => {
    if (!id) return;
    try {
      setProcessingId(requestId);
      setActionError(null);
      const response = await reviewJoinRequest(id, requestId, status);

      setRequests((prev) =>
        prev.map((item) =>
          item._id === requestId
            ? {
                ...item,
                status: response.joinRequest.status,
                reviewedAt: response.joinRequest.reviewedAt,
              }
            : item
        )
      );

      if (
        status === "accepted" &&
        typeof response.participantCount === "number"
      ) {
        const acceptedReq = requests.find((r) => r._id === requestId);
        if (acceptedReq) {
          setEvent((prev) => {
            if (!prev) return prev;
            const userId =
              typeof acceptedReq.user === "string"
                ? acceptedReq.user
                : acceptedReq.user._id;
            const alreadyIn = prev.participants.some((p) =>
              typeof p === "string" ? p === userId : p._id === userId
            );
            if (alreadyIn) return prev;
            return {
              ...prev,
              participants: [...prev.participants, acceptedReq.user],
            };
          });
        }
      }

      setRejectTarget(null);
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Unable to review this request.")
      );
      setRejectTarget(null);
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="w-full space-y-4">
        <ListRowSkeleton />
        <ListRowSkeleton />
        <ListRowSkeleton />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="w-full space-y-4">
        <ErrorBanner
          message={error || "Event not found."}
          onRetry={loadData}
        />
        <Link
          to="/my-events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Events
        </Link>
      </div>
    );
  }

  const organizerId =
    typeof event.organizer === "string" ? event.organizer : event.organizer?._id;
  if (organizerId !== user?._id) {
    return (
      <div className="w-full space-y-4">
        <ErrorBanner message="Only the event organizer can manage join requests." />
        <Link
          to={`/events/${event._id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Event
        </Link>
      </div>
    );
  }

  const filledCount = event.participants.length;
  const isFull = filledCount >= event.maxParticipants;
  const isCancelled = event.status === "cancelled";

  const filteredRequests =
    filter === "all"
      ? requests
      : requests.filter((req) => req.status === filter);

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="w-full space-y-6">
      <div>
        <Link
          to={`/events/${event._id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {event.title}
        </Link>

        <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Join Requests
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review attendees for{" "}
              <span className="font-medium text-slate-900">{event.title}</span>
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
            <Users className="h-4 w-4 text-slate-400" />
            <span>
              {filledCount} / {event.maxParticipants} spots filled
            </span>
          </div>
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
        {(
          [
            { key: "pending", label: `Pending (${pendingCount})` },
            { key: "accepted", label: "Accepted" },
            { key: "rejected", label: "Rejected" },
            { key: "all", label: `All (${requests.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
              filter === tab.key
                ? "bg-orange-500 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="h-5 w-5" />}
          title={`No ${filter === "all" ? "" : filter} join requests`}
          description={
            filter === "pending"
              ? "When people request to join this event, their profiles and intro notes will appear here."
              : "No requests match this status filter."
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => {
            const requester: UserSummary | null =
              typeof req.user === "object" ? req.user : null;
            const isPending = req.status === "pending";
            const isProcessing = processingId === req._id;

            return (
              <div
                key={req._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <Avatar
                    name={requester?.name || "User"}
                    src={requester?.profilePicture}
                    size="lg"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {requester?.name || "Community Member"}
                      </p>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                          STATUS_BADGES[req.status] || STATUS_BADGES.pending
                        }`}
                      >
                        {req.status}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatTimeAgo(req.createdAt)}
                      </span>
                    </div>

                    {requester?.bio && (
                      <p className="text-xs text-slate-600">{requester.bio}</p>
                    )}

                    {req.message && (
                      <p className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        &ldquo;{req.message}&rdquo;
                      </p>
                    )}

                    {requester?.interests && requester.interests.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {requester.interests.slice(0, 5).map((interest) => (
                          <span
                            key={interest}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                          >
                            {interest}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {isPending && !isCancelled && (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={isProcessing || isFull}
                      onClick={() => handleDecision(req._id, "accepted")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isProcessing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      {isFull ? "Event full" : "Approve"}
                    </button>

                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => setRejectTarget(req)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Reject join request?"
        description={`Are you sure you want to decline ${
          typeof rejectTarget?.user === "object"
            ? rejectTarget.user.name
            : "this user"
        }'s request? They will be notified.`}
        confirmLabel="Reject request"
        variant="danger"
        loading={Boolean(processingId)}
        onConfirm={() =>
          rejectTarget && handleDecision(rejectTarget._id, "rejected")
        }
        onCancel={() => setRejectTarget(null)}
      />
    </div>
  );
}

export default EventJoinRequests;
