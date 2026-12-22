import { NavLink } from "react-router-dom";
import {
  CalendarDays,
  Compass,
  Home as HomeIcon,
  MessageSquare,
  Users,
} from "lucide-react";

const MOBILE_LINKS = [
  { to: "/dashboard", label: "Home", icon: HomeIcon },
  { to: "/people", label: "Discover", icon: Compass },
  { to: "/explore", label: "Events", icon: CalendarDays },
  { to: "/messages", label: "Messages", icon: MessageSquare },
  { to: "/connections", label: "Connections", icon: Users },
];

function MobileNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {MOBILE_LINKS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-semibold transition ${
                  isActive ? "text-orange-600" : "text-slate-500"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                      isActive ? "bg-orange-50" : ""
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default MobileNav;
