import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Volume2, VolumeX } from "lucide-react";
import { useNotificationContext } from "../context/NotificationContext";
import type { NotificationItem as NotificationData } from "../types";
import ErrorBanner from "../components/common/ErrorBanner";
import EmptyState from "../components/common/EmptyState";
import Button from "../components/common/Button";
import NotificationItem from "../components/notifications/NotificationItem";
import { ListRowSkeleton } from "../components/common/Skeleton";

type NotificationGroupKey = "today" | "yesterday" | "earlier";

const GROUP_LABELS: Record<NotificationGroupKey, string> = {
  today: "Today",
  yesterday: "Yesterday",
  earlier: "Earlier",
};

function getGroupKey(dateString: string): NotificationGroupKey {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "earlier";

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (date >= startOfToday) return "today";
  if (date >= startOfYesterday) return "yesterday";
  return "earlier";
}

function Notifications() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    soundEnabled,
    toggleSound,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    hasMore,
    loadingMore,
    loadMoreNotifications,
  } = useNotificationContext();

  const grouped = useMemo(() => {
    const groups: Record<NotificationGroupKey, NotificationData[]> = {
      today: [],
      yesterday: [],
      earlier: [],
    };
    notifications.forEach((notification) => {
      groups[getGroupKey(notification.createdAt)].push(notification);
    });
    return (["today", "yesterday", "earlier"] as NotificationGroupKey[])
      .map((key) => ({ key, items: groups[key] }))
      .filter((group) => group.items.length > 0);
  }, [notifications]);

  const handleOpenNotification = async (notification: NotificationData) => {
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }

    if (notification.relatedEvent?._id) {
      if (notification.type === "join_request") {
        navigate(`/events/${notification.relatedEvent._id}/requests`);
      } else {
        navigate(`/events/${notification.relatedEvent._id}`);
      }
    } else if (
      notification.type === "connection_request" ||
      notification.type === "connection_accepted"
    ) {
      navigate("/connections");
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-[0_14px_36px_-32px_rgba(17,24,39,0.35)] sm:flex-row sm:items-center sm:px-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount > 0
              ? `You have ${unreadCount} unread ${unreadCount === 1 ? "update" : "updates"}.`
              : "You are all caught up on events, requests, and connections."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            icon={
              soundEnabled ? (
                <Volume2 className="h-4 w-4 text-orange-600" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
              )
            }
          >
            {soundEnabled ? "Sound on" : "Sound muted"}
          </Button>

          {unreadCount > 0 && (
            <Button
              variant="secondary"
              onClick={markAllAsRead}
              icon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}
            >
              Mark all as read
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={refreshNotifications} />}

      {loading ? (
        <div className="space-y-3">
          <ListRowSkeleton />
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No notifications yet"
          description="Event updates, join requests, connection requests, and approvals will appear here."
          action={
            <Button variant="outline" onClick={refreshNotifications}>
              Refresh notifications
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {grouped.map(({ key, items }) => (
            <section key={key} aria-label={GROUP_LABELS[key]}>
              <h2 className="mb-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                {GROUP_LABELS[key]}
              </h2>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_14px_36px_-34px_rgba(17,24,39,0.35)]">
                {items.map((notification) => (
                  <NotificationItem
                    key={notification._id}
                    notification={notification}
                    onOpen={handleOpenNotification}
                    onMarkRead={markAsRead}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button variant="outline" onClick={loadMoreNotifications} loading={loadingMore}>
            {loadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}

export default Notifications;
