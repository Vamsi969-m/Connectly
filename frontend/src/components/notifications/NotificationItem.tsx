import type { ReactNode } from "react";
import {
  Bell,
  CalendarClock,
  CalendarX,
  CheckCircle2,
  MessageSquare,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  XCircle,
} from "lucide-react";
import type { NotificationItem as NotificationData } from "../../types";
import { formatTimeAgo } from "../../utils/formatTimeAgo";

export function getNotificationVisual(type: string): {
  icon: ReactNode;
  tone: string;
} {
  switch (type) {
    case "join_request":
      return {
        icon: <UserPlus className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-orange-50 text-orange-600",
      };
    case "request_accepted":
      return {
        icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-emerald-50 text-emerald-600",
      };
    case "request_rejected":
      return {
        icon: <XCircle className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-red-50 text-red-600",
      };
    case "participant_left":
      return {
        icon: <UserMinus className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-amber-50 text-amber-600",
      };
    case "event_updated":
      return {
        icon: <CalendarClock className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-orange-50 text-orange-600",
      };
    case "event_cancelled":
      return {
        icon: <CalendarX className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-red-50 text-red-600",
      };
    case "connection_request":
      return {
        icon: <UserPlus className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-orange-50 text-orange-600",
      };
    case "connection_accepted":
      return {
        icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-emerald-50 text-emerald-600",
      };
    case "message":
      return {
        icon: <MessageSquare className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-sky-50 text-sky-600",
      };
    case "system":
      return {
        icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-slate-100 text-slate-600",
      };
    default:
      return {
        icon: <Bell className="h-4 w-4" aria-hidden="true" />,
        tone: "bg-slate-100 text-slate-600",
      };
  }
}

interface NotificationItemProps {
  notification: NotificationData;
  onOpen: (notification: NotificationData) => void;
  onMarkRead?: (id: string) => void;
}

function NotificationItem({
  notification,
  onOpen,
  onMarkRead,
}: NotificationItemProps) {
  const { icon, tone } = getNotificationVisual(notification.type);

  return (
    <div
      className={`flex items-center justify-between gap-4 px-5 py-4 transition ${
        notification.isRead ? "bg-white" : "bg-orange-50/40"
      }`}
    >
      <button
        type="button"
        onClick={() => onOpen(notification)}
        className="flex min-w-0 flex-1 items-center gap-3.5 rounded-lg text-left"
      >
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone}`}
        >
          {icon}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span
              className={`truncate text-sm text-slate-900 ${
                notification.isRead ? "font-medium" : "font-bold"
              }`}
            >
              {notification.title}
            </span>
            {!notification.isRead && (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-orange-600"
                aria-label="Unread"
              />
            )}
          </span>
          <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">
            {notification.message}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden text-xs text-slate-400 sm:inline">
          {formatTimeAgo(notification.createdAt)}
        </span>
        {!notification.isRead && onMarkRead && (
          <button
            type="button"
            onClick={() => onMarkRead(notification._id)}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-orange-600 transition hover:bg-orange-100"
          >
            Mark read
          </button>
        )}
      </div>
    </div>
  );
}

export default NotificationItem;
