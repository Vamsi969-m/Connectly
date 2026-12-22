import { motion, useReducedMotion } from "framer-motion";
import {
  CalendarCheck2,
  MapPin,
  MessageSquare,
  Sparkles,
  Star,
} from "lucide-react";
import { useTilt } from "../../hooks/useTilt";

function Hero3D() {
  const reduce = useReducedMotion();
  const tilt = useTilt(9);

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 rounded-[48px] bg-orange-100/70 blur-3xl"
      />

      <div
        className="perspective-scene relative"
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
      >
        <motion.div
          className="preserve-3d relative"
          style={{ rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
        >
          {/* Decorative depth shapes */}
          <div
            aria-hidden="true"
            className="absolute -left-7 -top-7 h-24 w-24 rounded-full border-[10px] border-orange-200/80"
            style={{ transform: "translateZ(50px)" }}
          />
          <div
            aria-hidden="true"
            className="absolute -right-3 bottom-24 hidden h-16 w-16 rounded-full bg-orange-500/90 sm:block"
            style={{ transform: "translateZ(70px)" }}
          />

          {/* Main photo card */}
          <div
            className="relative overflow-hidden rounded-[32px] border border-orange-100 bg-white p-2.5 shadow-[0_36px_80px_-34px_rgba(255,107,0,0.5)]"
            style={{ transform: "translateZ(20px)" }}
          >
            <div className="relative overflow-hidden rounded-[24px]">
              <img
                src="/hero-community.jpg"
                alt="Friends high-fiving at a local community event"
                className="aspect-[4/3] w-full object-cover"
                width={840}
                height={630}
                fetchPriority="high"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0"
              />

              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-sm backdrop-blur">
                <MapPin className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
                Events within 10 km
              </span>
              <span className="absolute right-4 top-4 inline-flex items-center rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm">
                100% Free
              </span>

              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                <div className="text-white">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">
                    Your neighborhood
                  </p>
                  <p className="mt-0.5 text-base font-extrabold leading-tight sm:text-lg">
                    Find your people, one event away.
                  </p>
                </div>
                <span className="hidden shrink-0 rounded-full bg-orange-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-soft sm:inline-flex">
                  Join free
                </span>
              </div>
            </div>
          </div>

          {/* Floating attendees card */}
          <motion.div
            className="absolute -right-3 top-14 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-pop backdrop-blur sm:flex"
            style={{ z: 80 }}
            animate={reduce ? undefined : { y: [0, -8, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 5, repeat: Infinity, ease: "easeInOut" }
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
              <p className="text-xs font-bold text-slate-900">12 going</p>
              <p className="text-[10px] font-medium text-slate-500">
                Neighbors like you
              </p>
            </div>
          </motion.div>

          {/* Floating category chips */}
          <motion.span
            className="absolute -left-5 top-28 hidden items-center gap-1.5 rounded-full border border-orange-100 bg-white px-3 py-1.5 text-[11px] font-bold text-orange-700 shadow-card md:inline-flex"
            style={{ z: 60 }}
            animate={reduce ? undefined : { y: [0, 6, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }
            }
          >
            <Star className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
            Social
          </motion.span>
          <motion.span
            className="absolute -bottom-4 right-8 hidden items-center gap-1.5 rounded-full border border-orange-100 bg-white px-3 py-1.5 text-[11px] font-bold text-orange-700 shadow-card lg:inline-flex"
            style={{ z: 55 }}
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.9 }
            }
          >
            <Sparkles className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
            Technology
          </motion.span>

          {/* Floating event card */}
          <motion.div
            className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-pop backdrop-blur sm:-bottom-6 sm:left-[-28px] sm:right-auto sm:w-[280px]"
            style={{ z: 70 }}
            animate={reduce ? undefined : { y: [0, 7, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }
            }
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  Tech &amp; Coffee Meetup
                </p>
                <p className="truncate text-[11px] font-medium text-slate-500">
                  This Saturday · 2.1 km away
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              Free
            </span>
          </motion.div>

          {/* Floating chat bubble */}
          <motion.div
            className="absolute -bottom-4 right-1 hidden items-center gap-2.5 rounded-2xl bg-[#151515] p-3 text-white shadow-pop sm:flex"
            style={{ z: 85 }}
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={
              reduce
                ? undefined
                : { duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.2 }
            }
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-600 text-white">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-orange-400">
                New message
              </span>
              <span className="mt-0.5 block text-xs font-semibold">
                See you there!
              </span>
            </span>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export default Hero3D;
