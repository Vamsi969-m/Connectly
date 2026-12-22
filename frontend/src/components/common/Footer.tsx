import { Link } from "react-router-dom";
import {
  ArrowRight,
  Heart,
  Users,
} from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

interface FooterProps {
  variant?: "public" | "app";
}

function Footer({ variant = "public" }: FooterProps) {
  const isApp = variant === "app";

  return (
    <footer className="mt-auto w-full border-t border-[#222222] bg-[#090909] px-6 py-12 text-white sm:px-8 lg:px-[8%] lg:pb-6 lg:pt-[75px]">
      <div className="mx-auto max-w-[1250px]">
        <div className="grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1fr_1fr] lg:gap-[55px] lg:pb-[60px]">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link
              to={isApp ? "/dashboard" : "/"}
              className="inline-flex items-center gap-2.5 text-[25px] font-extrabold text-white no-underline"
              aria-label="Connectly home"
            >
              <span className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-[#ff6b00]">
                <Users className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
              </span>
              <span>
                Connectly<span className="text-[#ff6b00]">.</span>
              </span>
            </Link>

            <h2 className="mt-6 mb-4 text-[26px] leading-[1.35] font-extrabold sm:text-[30px]">
              Discover people.
              <br />
              <span className="text-[#FF8A33]">Build connections.</span>
            </h2>
            <p className="mb-6 max-w-[330px] text-sm leading-[1.8] text-[#a1a1aa]">
              Bringing communities together through nearby events, shared interests,
              and meaningful connections.
            </p>
            <Link
              to={isApp ? "/explore" : "/login"}
              className="inline-flex items-center gap-2.5 rounded-[7px] bg-[#ff6b00] px-5 py-3 text-sm font-semibold text-white no-underline transition duration-300 hover:-translate-y-[3px] hover:bg-[#e85f00]"
            >
              Explore Events
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <nav className="flex flex-col gap-[17px]" aria-label="Explore footer navigation">
            <h3 className="mt-2 mb-3 text-base font-bold text-white">Explore</h3>
            <Link to={isApp ? "/dashboard" : "/"} className="footer-link">
              Home
            </Link>
            <Link to="/explore" className="footer-link">
              Nearby Events
            </Link>
            <Link to="/people" className="footer-link">
              Discover People
            </Link>
            <Link to="/connections" className="footer-link">
              Connections
            </Link>
          </nav>

          <nav className="flex flex-col gap-[17px]" aria-label="Community footer navigation">
            <h3 className="mt-2 mb-3 text-base font-bold text-white">Community</h3>
            <Link to="/events/create" className="footer-link">
              Create Event
            </Link>
            <Link to="/messages" className="footer-link">
              Messages
            </Link>
            <Link to="/notifications" className="footer-link">
              Notifications
            </Link>
            <Link to="/profile" className="footer-link">
              My Profile
            </Link>
          </nav>

          <nav className="flex flex-col gap-[17px]" aria-label="Support footer navigation">
            <h3 className="mt-2 mb-3 text-base font-bold text-white">Support</h3>
            {isApp ? (
              <Link to="/settings" className="footer-link">
                Account Settings
              </Link>
            ) : (
              <a href="#how-it-works" className="footer-link">
                About Connectly
              </a>
            )}
            <Link to="/settings" className="footer-link">
              Help Center
            </Link>
            <Link to="/settings" className="footer-link">
              Privacy Policy
            </Link>
            <Link to="/settings" className="footer-link">
              Terms &amp; Conditions
            </Link>
          </nav>
        </div>

        <div
          className={
            isApp
              ? "flex flex-col items-start justify-between gap-5 border-t border-[#292929] pt-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-[#858585] sm:flex-row sm:items-center sm:pb-0"
              : "flex flex-col items-start justify-between gap-5 border-t border-[#292929] pt-6 text-[#858585] sm:flex-row sm:items-center"
          }
        >
          <p className="m-0 text-[13px]">
            © {CURRENT_YEAR} Connectly. All rights reserved.
          </p>
          <p className="m-0 text-[13px]">
            Made for communities <Heart className="mx-1 inline h-3.5 w-3.5 fill-[#ff6b00] text-[#ff6b00]" aria-label="love" />
          </p>
          <div className="flex items-center gap-3">
            <a
              href="#"
              aria-label="Instagram"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#303030] bg-[#191919] text-[#b5b5b5] no-underline transition duration-300 hover:-translate-y-[3px] hover:border-[#ff6b00] hover:bg-[#ff6b00] hover:text-white"
            >
              <span className="text-xs font-extrabold" aria-hidden="true">IG</span>
            </a>
            <a
              href="https://github.com/Vamsi969-m/Tourist-places"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#303030] bg-[#191919] text-[#b5b5b5] no-underline transition duration-300 hover:-translate-y-[3px] hover:border-[#ff6b00] hover:bg-[#ff6b00] hover:text-white"
            >
              <span className="text-xs font-extrabold" aria-hidden="true">GH</span>
            </a>
            <a
              href="#"
              aria-label="LinkedIn"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#303030] bg-[#191919] text-[#b5b5b5] no-underline transition duration-300 hover:-translate-y-[3px] hover:border-[#ff6b00] hover:bg-[#ff6b00] hover:text-white"
            >
              <span className="text-xs font-extrabold" aria-hidden="true">in</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
