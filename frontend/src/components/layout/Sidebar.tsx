import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  Bookmark,
  CalendarDays,
  CalendarPlus,
  Compass,
  Home as HomeIcon,
  LogOut,
  MessageSquare,
  Settings,
  UserRoundPlus,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNotificationContext } from "../../context/NotificationContext";
import { useSavedEvents } from "../../context/SavedEventsContext";
import BrandLogo from "../common/BrandLogo";
import Avatar from "../common/Avatar";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: "notifications" | "saved";
}

const PRIMARY_LINKS: NavItem[] = [
  { to: "/dashboard", label: "Home", icon: HomeIcon },
  { to: "/people", label: "Discover", icon: Compass },
  { to: "/explore", label: "Events", icon: CalendarDays },
  { to: "/messages", label: "Messages", icon: MessageSquare },
  { to: "/connections", label: "Connections", icon: Users },
  { to: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
  { to: "/saved", label: "Saved", icon: Bookmark, badge: "saved" },
  { to: "/settings", label: "Settings", icon: Settings },
];

const MANAGE_LINKS: NavItem[] = [
  { to: "/events/create", label: "Create event", icon: CalendarPlus },
  { to: "/my-events", label: "My events", icon: UserCheck },
  { to: "/my-requests", label: "My requests", icon: UserRoundPlus },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotificationContext();
  const { savedCount } = useSavedEvents();
  const navigate = useNavigate();

  const handleLogout = () => {
    onNavigate?.();
    logout();
    navigate("/login");
  };

  const renderLink = ({ to, label, icon: Icon, badge }: NavItem) => {
    const badgeCount =
      badge === "notifications" ? unreadCount : badge === "saved" ? savedCount : 0;

    return (
      <NavLink
        key={to}
        to={to}
        onClick={onNavigate}
        className={({ isActive }) =>
          `group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
            isActive
              ? "bg-orange-50 text-orange-700"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span className="flex items-center gap-3">
              <Icon
                className={`h-[18px] w-[18px] ${
                  isActive
                    ? "text-orange-600"
                    : "text-slate-400 group-hover:text-slate-600"
                }`}
                strokeWidth={2}
                aria-hidden="true"
              />
              {label}
            </span>
            {badgeCount > 0 && (
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-orange-600 text-white"
                    : "bg-orange-50 text-orange-700"
                }`}
              >
                {badgeCount > 99 ? "99+" : badgeCount}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          aria-label="Connectly home"
          className="inline-flex rounded-lg"
        >
          <BrandLogo size="md" />
        </Link>
      </div>

      <div className="hide-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Workspace
        </p>
        <nav className="space-y-0.5" aria-label="Main navigation">
          {PRIMARY_LINKS.map(renderLink)}
        </nav>

        <p className="mt-6 px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Manage
        </p>
        <nav className="space-y-0.5" aria-label="Event management">
          {MANAGE_LINKS.map(renderLink)}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
          <Link
            to="/profile"
            onClick={onNavigate}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg"
          >
            <Avatar name={user?.name} src={user?.profilePicture} size="md" />
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-slate-900">
                {user?.name || "Your profile"}
              </span>
              <span className="block truncate text-[11px] text-slate-500">
                View profile
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-red-600"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-[248px] shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl"
          >
            <button
              type="button"
              onClick={onCloseMobile}
              className="absolute right-3 top-6 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close navigation drawer"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={onCloseMobile} />
          </div>
        </div>
      )}
    </>
  );
}

export default Sidebar;
