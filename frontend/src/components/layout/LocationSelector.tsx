import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, LocateFixed, MapPin } from "lucide-react";
import {
  LOCATION_PRESETS,
  useAppLocation,
} from "../../context/LocationContext";

function LocationSelector() {
  const {
    coordinates,
    status,
    requestLocation,
    manualPlace,
    setManualPlace,
    locationLabel,
  } = useAppLocation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Location: ${locationLabel}`}
        className="flex h-10 max-w-[170px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50/50"
      >
        <MapPin className="h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
        <span className="truncate">{locationLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-pop"
            role="listbox"
            aria-label="Choose location"
          >
            <button
              type="button"
              role="option"
              aria-selected={!manualPlace && Boolean(coordinates)}
              onClick={() => {
                requestLocation();
                setOpen(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LocateFixed
                className={`h-4 w-4 ${status === "requesting" ? "animate-spin text-orange-600" : "text-orange-600"}`}
                aria-hidden="true"
              />
              <span className="flex-1">
                {status === "requesting" ? "Detecting..." : "Use my current location"}
              </span>
              {!manualPlace && coordinates && (
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              )}
            </button>

            <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Browse a city
            </p>

            {LOCATION_PRESETS.map((place) => {
              const selected = manualPlace?.label === place.label;
              return (
                <button
                  key={place.label}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setManualPlace(place);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {place.label}
                  {selected && (
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default LocationSelector;
