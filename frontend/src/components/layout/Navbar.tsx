import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../NotificationBell";
import Avatar from "../common/Avatar";
import BrandLogo from "../common/BrandLogo";
import LocationSelector from "./LocationSelector";

interface NavbarProps {
  onOpenMobileMenu: () => void;
}

function Navbar({ onOpenMobileMenu }: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/people?q=${encodeURIComponent(trimmed)}` : "/people");
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
      <div className="flex h-[68px] w-full items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
        {/* Left: mobile menu + brand */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="rounded-xl p-2 text-slate-600 transition hover:bg-orange-50 hover:text-orange-600"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/dashboard" aria-label="Connectly home" className="rounded-lg">
            <BrandLogo size="sm" />
          </Link>
        </div>

        {/* Desktop global search */}
        <form
          role="search"
          onSubmit={handleSearch}
          className="relative hidden w-full max-w-md lg:block"
        >
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people by name or interest..."
            aria-label="Search people"
            className="block w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/15"
          />
        </form>

        {/* Right: location, create, messages, bell, profile */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden md:block">
            <LocationSelector />
          </div>

          <Link
            to="/events/create"
            className="hidden items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-soft transition hover:bg-orange-700 sm:inline-flex"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Event
          </Link>

          <Link
            to="/messages"
            className="rounded-xl p-2.5 text-slate-600 transition hover:bg-orange-50 hover:text-orange-600"
            aria-label="Messages"
            title="Messages"
          >
            <MessageSquare className="h-5 w-5" />
          </Link>

          <NotificationBell />

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((previous) => !previous)}
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1 pr-2.5 shadow-xs transition hover:border-orange-200 hover:bg-orange-50/40"
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <Avatar name={user?.name} src={user?.profilePicture} size="sm" />
              <span className="hidden max-w-[110px] truncate text-xs font-bold text-slate-800 sm:inline">
                {user?.name?.split(" ")[0]}
              </span>
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-pop"
                >
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {user?.name}
                    </p>
                    {user?.email && (
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                    )}
                  </div>

                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-orange-50/70 hover:text-orange-700"
                  >
                    <UserIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    My Profile
                  </Link>
                  <Link
                    to="/saved"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-orange-50/70 hover:text-orange-700"
                  >
                    <Bookmark className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Saved Events
                  </Link>
                  <Link
                    to="/settings"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-orange-50/70 hover:text-orange-700"
                  >
                    <Settings className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    Settings
                  </Link>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
