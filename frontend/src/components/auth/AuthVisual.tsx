import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  Cpu,
  HeartPulse,
  MapPin,
  MessageSquare,
  Users,
} from "lucide-react";
import BrandLogo from "../common/BrandLogo";
import { useTilt } from "../../hooks/useTilt";

const SAMPLE_EVENTS = [
  {
    title: "Tech & Coffee Meetup",
    meta: "Saturday · 2.1 km away",
    icon: Cpu,
    tone: "bg-orange-500/15 text-orange-400",
  },
  {
    title: "Sunrise Yoga in the Park",
    meta: "Sunday · 3.4 km away",
    icon: HeartPulse,
    tone: "bg-emerald-500/15 text-emerald-400",
  },
  {
    title: "Neighborhood Board Games",
    meta: "Friday · 1.2 km away",
    icon: Users,
    tone: "bg-amber-500/15 text-amber-400",
  },
];

const BENEFITS = [
  "Discover free events within 10 km",
  "Organizer-approved members only",
  "Private group chat for accepted guests",
];

function AuthVisual() {
  const reduce = useReducedMotion();
  const tilt = useTilt(8);

  return (
    <aside className="relative hidden overflow-hidden bg-[#090909] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-orange-600/35 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-orange-500/20 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-10 top-1/2 h-40 w-40 rounded-full border-[14px] border-white/5"
      />

      <Link
        to="/"
        className="relative inline-flex w-fit rounded-xl"
        aria-label="Connectly home"
      >
        <BrandLogo size="md" onDark />
      </Link>

      <div
        aria-hidden="true"
        className="perspective-scene relative my-10 grid flex-1 place-items-center pb-8"
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
      >
        <motion.div
          className="preserve-3d relative w-full max-w-[400px]"
          style={{ rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
        >
          <div
            aria-hidden="true"
            className="absolute -left-8 -top-8 h-20 w-20 rounded-full border-[10px] border-orange-500/30"
            style={{ transform: "translateZ(45px)" }}
          />

          {/* Main events card */}
          <div className="rounded-[28px] border border-white/10 bg-[#151515] p-5 shadow-[0_30px_70px_-24px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-400">
                  Near you
                </p>
                <p className="mt-0.5 text-base font-extrabold">
                  Events this week
                </p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
                <MapPin className="h-5 w-5" />
              </span>
            </div>

            <ul className="mt-5 space-y-2.5">
              {SAMPLE_EVENTS.map(({ title, meta, icon: Icon, tone }) => (
                <li
                  key={title}
                  className="flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.04] p-3"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-white">
                      {title}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-white/50">
                      {meta}
                    </span>
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
                    Free
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Floating chat card */}
          <motion.div
            className="absolute -right-5 top-20 hidden w-[210px] items-start gap-2.5 rounded-2xl bg-white p-3.5 text-slate-900 shadow-xl sm:flex"
            style={{ z: 70 }}
            animate={reduce ? undefined : { y: [0, -9, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 5, repeat: Infinity, ease: "easeInOut" }
            }
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
              <MessageSquare className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-orange-600">
                New message
              </span>
              <span className="mt-0.5 block text-xs font-semibold leading-snug text-slate-800">
                See you at the meetup!
              </span>
            </span>
          </motion.div>

          {/* Floating attendees card */}
          <motion.div
            className="absolute -bottom-8 -left-4 flex items-center gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-xl"
            style={{ z: 80 }}
            animate={reduce ? undefined : { y: [0, 7, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.7 }
            }
          >
            <div className="flex -space-x-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-orange-600 text-[10px] font-extrabold text-white">
                AS
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-orange-400 text-[10px] font-extrabold text-white">
                PK
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-[10px] font-extrabold text-white">
                RM
              </span>
            </div>
            <div>
              <p className="text-xs font-bold">12 going</p>
              <p className="text-[10px] text-slate-500">Neighbors like you</p>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <div className="relative space-y-4">
        <ul className="space-y-2.5">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-center gap-2.5 text-sm text-white/80">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-orange-400"
                aria-hidden="true"
              />
              {benefit}
            </li>
          ))}
        </ul>
        <p className="text-xs text-white/45">
          Connectly · Your neighborhood, one event away.
        </p>
      </div>
    </aside>
  );
}

export default AuthVisual;
