import type { ReactNode } from "react";
import Avatar from "../common/Avatar";
import Badge from "../common/Badge";

interface ConversationItemProps {
  active?: boolean;
  title: string;
  preview?: string;
  time?: string;
  unreadCount?: number;
  avatarName?: string;
  avatarSrc?: string;
  online?: boolean;
  icon?: ReactNode;
  badge?: string;
  meta?: ReactNode;
  onClick: () => void;
}

function ConversationItem({
  active = false,
  title,
  preview,
  time,
  unreadCount = 0,
  avatarName,
  avatarSrc,
  online,
  icon,
  badge,
  meta,
  onClick,
}: ConversationItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "true" : undefined}
      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
        active
          ? "bg-orange-50/80 shadow-[inset_3px_0_0_0_#FF6B00]"
          : "bg-white hover:bg-slate-50"
      }`}
    >
      {icon ? (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600">
          {icon}
        </span>
      ) : (
        <Avatar name={avatarName} src={avatarSrc} size="md" online={online} />
      )}

      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-slate-900">
            {title}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {time && <span className="text-[10px] text-slate-400">{time}</span>}
            {unreadCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </span>
        </span>

        {preview && (
          <span
            className={`mt-0.5 block truncate text-xs ${
              unreadCount > 0 ? "font-medium text-slate-700" : "text-slate-500"
            }`}
          >
            {preview}
          </span>
        )}

        {(meta || badge) && (
          <span className="mt-1 flex flex-wrap items-center gap-2">
            {badge && <Badge tone="primary">{badge}</Badge>}
            {meta && (
              <span className="flex items-center gap-3 text-[11px] text-slate-500">
                {meta}
              </span>
            )}
          </span>
        )}
      </span>
    </button>
  );
}

export default ConversationItem;
