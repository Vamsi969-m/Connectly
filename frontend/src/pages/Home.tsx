import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  Cpu,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  MapPin,
  Menu,
  MessageSquare,
  Music2,
  Plane,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/common/BrandLogo";
import Footer from "../components/common/Footer";
import Button from "../components/common/Button";
import Reveal from "../components/common/Reveal";
import Hero3D from "../components/home/Hero3D";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#community", label: "Community" },
  { href: "#categories", label: "Categories" },
];

const HIGHLIGHTS = [
  {
    icon: MapPin,
    title: "10 km local discovery",
    description: "Find free events right around you.",
  },
  {
    icon: CalendarCheck2,
    title: "100% free events",
    description: "No tickets, no fees, no pressure.",
  },
  {
    icon: ShieldCheck,
    title: "Organizer-approved",
    description: "Every join request is reviewed.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Find Events",
    description: "Discover free nearby events within 10 km of your location.",
    icon: Compass,
  },
  {
    step: "02",
    title: "Join Request",
    description: "Send a request to join with a short intro note.",
    icon: UserCheck,
  },
  {
    step: "03",
    title: "Get Approved",
    description: "Wait for the organizer to accept your request.",
    icon: CalendarCheck2,
  },
  {
    step: "04",
    title: "Connect & Enjoy",
    description: "Meet people, join the group chat, and enjoy the event.",
    icon: MessageSquare,
  },
];

const FEATURES = [
  {
    title: "Automatic nearby discovery",
    description:
      "Events appear based on your browser location. No cluttered search bars and no guessing where to look.",
    icon: Compass,
  },
  {
    title: "Simple join requests",
    description:
      "Send a request, get approved by the organizer, and unlock the private group chat for accepted attendees.",
    icon: UserCheck,
  },
  {
    title: "Real-time event chat",
    description:
      "Coordinate meeting points, ask questions, and share updates with your group through live messaging.",
    icon: MessageSquare,
  },
  {
    title: "Connections that last",
    description:
      "Discover people with shared interests and build a local network beyond a single event.",
    icon: Users,
  },
  {
    title: "Saved events and calendar",
    description:
      "Bookmark events you like and add them to your calendar with one tap.",
    icon: Bookmark,
  },
  {
    title: "Safety built in",
    description:
      "Block and report tools keep your community space respectful and calm.",
    icon: ShieldCheck,
  },
];

const BENEFITS = [
  {
    title: "More real meetups",
    description: "Turn a hobby into a regular local plan with people near you.",
  },
  {
    title: "Safe by design",
    description:
      "Organizers approve every request. Block and report tools are built in.",
  },
  {
    title: "Private group chat",
    description: "Only the organizer and accepted guests enter the event chat.",
  },
  {
    title: "Zero cost",
    description: "All events are free. No tickets, no fees, no payments.",
  },
];

const CATEGORIES: Array<{
  name: string;
  description: string;
  icon: LucideIcon;
  tone: string;
}> = [
  {
    name: "Sports",
    description: "Games and friendly matches",
    icon: Dumbbell,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    name: "Technology",
    description: "Meetups, demos, and coding",
    icon: Cpu,
    tone: "bg-orange-50 text-orange-700",
  },
  {
    name: "Education",
    description: "Workshops and study groups",
    icon: GraduationCap,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    name: "Entertainment",
    description: "Music, film, and fun nights",
    icon: Music2,
    tone: "bg-amber-50 text-amber-700",
  },
  {
    name: "Travel",
    description: "Local trips and walks",
    icon: Plane,
    tone: "bg-sky-50 text-sky-700",
  },
  {
    name: "Fitness",
    description: "Yoga, runs, and workouts",
    icon: HeartPulse,
    tone: "bg-rose-50 text-rose-700",
  },
  {
    name: "Social",
    description: "Casual meetups and chai chats",
    icon: Users,
    tone: "bg-orange-50 text-orange-700",
  },
  {
    name: "Other",
    description: "Anything your community loves",
    icon: Sparkles,
    tone: "bg-slate-100 text-slate-700",
  },
];

function Home() {
  const { isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Connectly home">
            <BrandLogo size="md" />
          </Link>

          <nav
            className="hidden items-center gap-8 text-sm font-semibold text-slate-600 lg:flex"
            aria-label="Landing page sections"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="transition hover:text-orange-600"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <Button
                to="/dashboard"
                icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                Dashboard
              </Button>
            ) : (
              <>
                <span className="hidden sm:block">
                  <Button to="/login" variant="outline">
                    Log in
                  </Button>
                </span>
                <Button to="/register">Get Started</Button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-orange-200 hover:text-orange-600 lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="home-mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            id="home-mobile-menu"
            className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile landing navigation">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-orange-50 hover:text-orange-700"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            {!isAuthenticated && (
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <Button to="/login" variant="outline">
                  Log in
                </Button>
                <Button to="/register">Get Started</Button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Hero */}
      <section
        id="top"
        className="relative overflow-hidden bg-[linear-gradient(180deg,#FFF3E8_0%,#FFF8F2_55%,#FFFFFF_100%)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-orange-200/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-0 h-96 w-96 rounded-full bg-orange-100/80 blur-3xl"
        />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:px-8 lg:pb-28 lg:pt-20">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3.5 py-1.5 text-xs font-bold text-orange-700 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
              Your neighborhood, one event away
            </span>

            <h1 className="text-balance mt-6 text-[40px] font-extrabold leading-[1.08] tracking-[-0.04em] text-slate-900 sm:text-[52px] lg:text-[60px]">
              Discover Events,
              <br />
              Meet People,
              <br />
              <span className="text-orange-600">Build Community</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Find and join free local events within 10 km, connect with
              like-minded people nearby, and become part of your community.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button
                to={isAuthenticated ? "/explore" : "/register"}
                size="lg"
                icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
              >
                {isAuthenticated ? "Explore Events" : "Get Started"}
              </Button>
              <Button
                to={isAuthenticated ? "/dashboard" : "/explore"}
                variant="outline"
                size="lg"
              >
                {isAuthenticated ? "Open Dashboard" : "Explore Events"}
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500">
              {["Free to join", "Real local people", "Private group chats"].map(
                (item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-4 w-4 text-orange-600"
                      aria-hidden="true"
                    />
                    {item}
                  </span>
                )
              )}
            </div>
          </Reveal>

          <Reveal delay={0.12} y={16}>
            <Hero3D />
          </Reveal>
        </div>

        {/* Highlight strip */}
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
          <Reveal delay={0.08} y={16}>
            <div className="grid gap-4 rounded-3xl border border-orange-100 bg-white p-4 shadow-card sm:grid-cols-3 sm:p-5">
              {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="flex items-center gap-3.5 rounded-2xl px-3 py-2.5 transition hover:bg-orange-50/70"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="scroll-mt-24 bg-white py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">
              Simple by design
            </span>
            <h2 className="text-balance mt-3 text-3xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-4xl">
              How It Works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Get started in four simple steps and meet your community.
            </p>
          </Reveal>

          <div className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map(({ step, title, description, icon: Icon }, index) => (
              <Reveal key={step} delay={index * 0.07} className="h-full">
                <div className="group relative h-full rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-[0_14px_40px_-30px_rgba(23,23,23,0.35)] transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-card">
                  <span className="absolute right-5 top-5 text-[11px] font-extrabold tracking-widest text-orange-200 transition group-hover:text-orange-400">
                    {step}
                  </span>
                  <div className="brand-gradient mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-soft">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-base font-extrabold text-slate-900">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="scroll-mt-24 bg-orange-50/50 py-16 sm:py-20"
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="grid items-end gap-6 lg:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">
                Everything you need
              </span>
              <h2 className="text-balance mt-3 text-3xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-4xl">
                Built for real neighborhood connections
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Simple tools for discovering local events, managing attendees,
                saving favorites, and chatting in real time.
              </p>
            </div>
            <Button
              to={isAuthenticated ? "/explore" : "/register"}
              variant="outline"
              className="self-start lg:self-auto"
              icon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {isAuthenticated ? "Find nearby events" : "Create free account"}
            </Button>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ title, description, icon: Icon }, index) => (
              <Reveal key={title} delay={index * 0.05} className="h-full">
                <div className="h-full rounded-3xl border border-orange-100 bg-white p-6 shadow-[0_12px_36px_-28px_rgba(255,107,0,0.45)] transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-card">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-slate-900">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Community benefits (dark) */}
      <section
        id="community"
        className="relative scroll-mt-24 overflow-hidden bg-[#090909] py-16 text-white sm:py-20"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-0 h-96 w-96 rounded-full bg-orange-600/25 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-orange-500/15 blur-[110px]"
        />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">
              Community benefits
            </span>
            <h2 className="text-balance mt-3 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
              A community space that feels safe and simple
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/60 sm:text-base">
              Connectly is made for local people who want real plans without
              noise, fees, or pressure.
            </p>

            <ul className="mt-8 space-y-5">
              {BENEFITS.map(({ title, description }) => (
                <li key={title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-600/15 text-orange-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">{title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-white/55">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.12} className="hidden lg:block">
            <div
              aria-hidden="true"
              className="perspective-scene relative mx-auto h-[380px] max-w-lg"
            >
              <div
                className="absolute left-0 top-16 w-[280px] rounded-3xl border border-white/10 bg-[#151515] p-5 shadow-2xl"
                style={{ transform: "rotateY(14deg) rotateX(6deg)" }}
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600/15 text-orange-400">
                  <CalendarCheck2 className="h-5 w-5" />
                </span>
                <p className="mt-4 text-base font-extrabold">Host a free meetup</p>
                <p className="mt-1 text-xs leading-relaxed text-white/55">
                  Pick a place within your neighborhood and open the guest list.
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-[11px] font-semibold text-white/60">
                    10 km discovery radius
                  </span>
                </div>
              </div>

              <div
                className="absolute right-0 top-0 w-[250px] rounded-3xl bg-orange-600 p-5 shadow-[0_30px_60px_-20px_rgba(255,107,0,0.55)]"
                style={{ transform: "rotateY(-12deg) rotateX(-4deg)" }}
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white">
                  <UserCheck className="h-5 w-5" />
                </span>
                <p className="mt-4 text-base font-extrabold">Join request accepted</p>
                <p className="mt-1 text-xs leading-relaxed text-white/80">
                  The event group chat opens for approved guests.
                </p>
              </div>

              <div
                className="absolute bottom-0 right-4 w-[270px] rounded-3xl border border-orange-100 bg-white p-4 text-slate-900 shadow-2xl"
                style={{ transform: "rotateY(-8deg) rotateX(6deg)" }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                      <Users className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold">Tech &amp; Coffee Meetup</p>
                      <p className="text-[11px] text-slate-500">
                        Saturday · 2.1 km away
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                    Free
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Popular categories */}
      <section id="categories" className="scroll-mt-24 bg-white py-16 sm:py-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">
              Popular categories
            </span>
            <h2 className="text-balance mt-3 text-3xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-4xl">
              Find events that match your vibe
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Browse local events by category and meet people who enjoy what
              you enjoy.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {CATEGORIES.map(({ name, description, icon: Icon, tone }, index) => (
              <Reveal key={name} delay={index * 0.04} className="h-full">
                <Link
                  to={`/explore?category=${encodeURIComponent(name)}`}
                  className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(23,23,23,0.4)] transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-card"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="mt-4 text-sm font-extrabold text-slate-900 group-hover:text-orange-700">
                    {name}
                  </span>
                  <span className="mt-1 text-xs leading-relaxed text-slate-500">
                    {description}
                  </span>
                  <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-orange-600">
                    Browse events
                    <ArrowRight
                      className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white pb-16 sm:pb-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="brand-gradient relative overflow-hidden rounded-[32px] px-6 py-12 text-center text-white shadow-[0_28px_60px_-28px_rgba(255,107,0,0.65)] sm:px-12 sm:py-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-white/10 blur-2xl"
              />
              <div className="relative mx-auto max-w-2xl">
                <h2 className="text-balance text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">
                  Ready to meet your neighbors?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-orange-50 sm:text-base">
                  Join Connectly, discover free events within 10 km, and turn
                  nearby plans into real friendships.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  {isAuthenticated ? (
                    <Link
                      to="/explore"
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-orange-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-orange-50"
                    >
                      Explore Events
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/register"
                        className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-orange-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-orange-50"
                      >
                        Join Connectly Free
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/login"
                        className="inline-flex items-center rounded-xl border border-white/50 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                      >
                        I already have an account
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </div>
  );
}

export default Home;
