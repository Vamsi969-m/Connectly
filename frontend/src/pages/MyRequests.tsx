import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Compass, MapPin, UserCheck, X } from "lucide-react";
import {
  cancelJoinRequest,
  getMyJoinRequests,
} from "../services/joinRequestService";
import { getApiErrorMessage } from "../services/api";
import type { JoinRequestItem, JoinRequestStatus } from "../types";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import ConfirmModal from "../components/common/ConfirmModal";
import { ListRowSkeleton } from "../components/common/Skeleton";
import { formatEventDate, formatTime24to12 } from "../utils/dateUtils";
import { formatTimeAgo } from "../utils/formatTimeAgo";

const STATUS_BADGES: Record<JoinRequestStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  accepted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-slate-200 bg-slate-100 text-slate-600",
};

function MyRequests() {
  const [requests, setRequests] = useState<JoinRequestItem[]>([]);
  const [filter, setFilter] = useState<"all" | JoinRequestStatus>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<JoinRequestItem | null>(
    null
  );
  const [cancelling, setCancelling] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getMyJoinRequests();
      setRequests(response.requests || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your join requests."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      const response = await cancelJoinRequest(cancelTarget._id);
      setRequests((prev) =>
        prev.map((item) =>
          item._id === cancelTarget._id
            ? { ...item, status: response.joinRequest.status }
            : item
        )
      );
      setCancelTarget(null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to cancel join request."));
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  const filteredRequests =
    filter === "all"
      ? requests
      : requests.filter((req) => req.status === filter);

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Join Requests
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Track your event join requests and cancel pending ones anytime.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-white p-1">
        {(
          [
            { key: "all", label: `All (${requests.length})` },
            { key: "pending", label: "Pending" },
            { key: "accepted", label: "Accepted" },
            { key: "rejected", label: "Rejected" },
            { key: "cancelled", label: "Cancelled" },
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

      {error && <ErrorBanner message={error} onRetry={loadRequests} />}

      {loading ? (
        <div className="space-y-3">
          <ListRowSkeleton />
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="h-5 w-5" />}
          title="No join requests found"
          description={
            filter === "all"
              ? "When you request to join a nearby event, you can track its approval status here."
              : `You have no ${filter} join requests.`
          }
          action={
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              <Compass className="h-4 w-4" />
              Explore nearby events
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => {
            const eventObj =
              typeof req.event === "object" && req.event !== null
                ? req.event
                : null;

            return (
              <div
                key={req._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                        STATUS_BADGES[req.status]
                      }`}
                    >
                      {req.status}
                    </span>
                    {eventObj?.category && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {eventObj.category}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      Requested {formatTimeAgo(req.createdAt)}
                    </span>
                  </div>

                  {eventObj ? (
                    <Link
                      to={`/events/${eventObj._id}`}
                      className="block truncate text-base font-semibold text-slate-900 hover:text-orange-600"
                    >
                      {eventObj.title}
                    </Link>
                  ) : (
                    <p className="text-base font-semibold text-slate-900">
                      Event unavailable
                    </p>
                  )}

                  {eventObj && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      {eventObj.date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatEventDate(eventObj.date)}
                          {eventObj.startTime
                            ? ` · ${formatTime24to12(eventObj.startTime)}`
                            : ""}
                        </span>
                      )}
                      {eventObj.location?.address && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {eventObj.location.address}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {eventObj && (
                    <Link
                      to={`/events/${eventObj._id}`}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      View event
                    </Link>
                  )}

                  {req.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(req)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel join request?"
        description="Are you sure you want to withdraw this join request?"
        confirmLabel="Cancel request"
        variant="danger"
        loading={cancelling}
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

export default MyRequests;
