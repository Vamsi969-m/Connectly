import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  Compass,
  List,
  Map as MapIcon,
  MapPin,
  Plus,
  RefreshCw,
  SearchX,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { useAppLocation } from "../context/LocationContext";
import { getNearbyEvents } from "../services/eventService";
import { getApiErrorMessage } from "../services/api";
import type { EventItem } from "../types";
import EventCard from "../components/events/EventCard";
import EventMap from "../components/events/EventMap";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import Button from "../components/common/Button";
import Badge from "../components/common/Badge";
import FilterDropdown from "../components/common/FilterDropdown";
import { EventCardSkeleton } from "../components/common/Skeleton";
import {
  formatDistanceKm,
  formatEventDate,
  formatTime24to12,
} from "../utils/dateUtils";

type SortOption = "distance" | "date";
type ViewMode = "list" | "map";
type DateFilter = "any" | "today" | "tomorrow" | "weekend" | "week";

const KNOWN_CATEGORIES = [
  "Social",
  "Technology",
  "Sports",
  "Entertainment",
  "Education",
  "Travel",
  "Fitness",
  "Other",
];

const SORT_OPTIONS = [
  { value: "distance", label: "Nearest first" },
  { value: "date", label: "Soonest first" },
];

const DATE_FILTERS: Array<{ value: DateFilter; label: string }> = [
  { value: "any", label: "Any date" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "weekend", label: "This weekend" },
  { value: "week", label: "Next 7 days" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function matchesDateFilter(dateString: string, filter: DateFilter): boolean {
  if (filter === "any") return true;

  const eventDate = new Date(dateString);
  if (Number.isNaN(eventDate.getTime())) return false;

  const now = new Date();
  const todayStart = startOfLocalDay(now);
  const eventDayStart = startOfLocalDay(eventDate);

  if (filter === "today") {
    return eventDayStart === todayStart;
  }

  if (filter === "tomorrow") {
    return eventDayStart === todayStart + DAY_MS;
  }

  if (filter === "week") {
    return (
      eventDate.getTime() >= now.getTime() &&
      eventDate.getTime() <= now.getTime() + 7 * DAY_MS
    );
  }

  // Weekend: upcoming Saturday or Sunday within the next 7 days.
  const dayOfWeek = eventDate.getDay();
  const diffDays = Math.round((eventDayStart - todayStart) / DAY_MS);
  return (
    diffDays >= 0 &&
    diffDays <= 7 &&
    (dayOfWeek === 6 || dayOfWeek === 0)
  );
}

function ExploreEvents() {
  const {
    coordinates,
    status: geoStatus,
    errorMessage: geoError,
    requestLocation,
    locationLabel,
  } = useAppLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [category, setCategory] = useState(
    () => searchParams.get("category") || "All"
  );
  const [dateFilter, setDateFilter] = useState<DateFilter>("any");
  const [sortBy, setSortBy] = useState<SortOption>("distance");
  const [view, setView] = useState<ViewMode>("list");

  // Keep the category in sync when a link changes the URL (for example a category card).
  useEffect(() => {
    const urlCategory = searchParams.get("category");
    if (urlCategory) {
      queueMicrotask(() => setCategory(urlCategory));
    }
  }, [searchParams]);

  const fetchNearby = useCallback(async (lat: number, lng: number) => {
    try {
      setLoadingEvents(true);
      setApiError(null);
      const response = await getNearbyEvents(lat, lng);
      setEvents(response.events || []);
    } catch (error) {
      setApiError(getApiErrorMessage(error, "Failed to load nearby events."));
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  useEffect(() => {
    if (coordinates) {
      void fetchNearby(coordinates.latitude, coordinates.longitude);
    }
  }, [coordinates, fetchNearby]);

  const categories = useMemo(() => {
    const present = new Set(events.map((event) => event.category));
    const ordered = KNOWN_CATEGORIES.filter((item) =>
      present.has(item as EventItem["category"])
    );
    const extra = Array.from(present)
      .filter((item) => !KNOWN_CATEGORIES.includes(item))
      .sort((a, b) => a.localeCompare(b));
    return [...ordered, ...extra];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const filtered = events.filter((event) => {
      const matchesCategory = category === "All" || event.category === category;
      const matchesDate = matchesDateFilter(event.date, dateFilter);
      return matchesCategory && matchesDate;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "date") {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      return (
        (a.distance ?? Number.POSITIVE_INFINITY) -
        (b.distance ?? Number.POSITIVE_INFINITY)
      );
    });
  }, [events, category, dateFilter, sortBy]);

  const hasActiveFilters = category !== "All" || dateFilter !== "any";

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    const nextParams = new URLSearchParams(searchParams);
    if (nextCategory === "All") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", nextCategory);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const clearFilters = () => {
    setCategory("All");
    setDateFilter("any");
    setSortBy("distance");
    setSearchParams({}, { replace: true });
  };

  const featuredEvent =
    filteredEvents.find((event) => Boolean(event.image)) ||
    filteredEvents[0] ||
    null;

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
            Nearby Events
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 text-orange-600" aria-hidden="true" />
            Free public events within 10 km ·
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
              {locationLabel}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={requestLocation}
            disabled={geoStatus === "requesting" || loadingEvents}
            icon={
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  geoStatus === "requesting" || loadingEvents ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
            }
          >
            Refresh location
          </Button>
          <Button
            to="/events/create"
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Create Event
          </Button>
        </div>
      </div>

      {/* Geolocation requesting */}
      {geoStatus === "requesting" && !coordinates && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-card">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
            <Compass className="h-6 w-6 animate-pulse" aria-hidden="true" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Detecting your location...
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Allow browser location access, or pick a city in the top bar, to
            discover free events within 10 km.
          </p>
        </div>
      )}

      {/* Geolocation denied / unavailable / error */}
      {(geoStatus === "denied" ||
        geoStatus === "unavailable" ||
        geoStatus === "error") &&
        !coordinates && (
          <EmptyState
            icon={<MapPin className="h-5 w-5" />}
            title={
              geoStatus === "denied"
                ? "Location access is turned off"
                : "Unable to get your location"
            }
            description={
              geoError ||
              "Enable location permission in your browser, or choose a city from the location selector in the top bar."
            }
            action={
              <Button
                onClick={requestLocation}
                icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
              >
                Try again
              </Button>
            }
          />
        )}

      {apiError && coordinates && (
        <ErrorBanner
          message={apiError}
          onRetry={() => fetchNearby(coordinates.latitude, coordinates.longitude)}
        />
      )}

      {coordinates && (
        <>
          {/* Featured event hero */}
          {!loadingEvents && featuredEvent && view === "list" && (
            <section
              aria-label="Featured event"
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card"
            >
              <div className="grid lg:grid-cols-[1.05fr_1fr]">
                <Link
                  to={`/events/${featuredEvent._id}`}
                  className="relative block h-56 overflow-hidden bg-orange-50 lg:h-full lg:min-h-[260px]"
                >
                  {featuredEvent.image ? (
                    <img
                      src={featuredEvent.image}
                      alt={featuredEvent.title}
                      className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="brand-gradient flex h-full w-full items-center justify-center text-white/90">
                      <CalendarDays className="h-12 w-12" aria-hidden="true" />
                    </div>
                  )}
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-orange-700 shadow-sm backdrop-blur">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Featured
                  </span>
                </Link>

                <div className="flex flex-col justify-center p-5 sm:p-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="primary">{featuredEvent.category}</Badge>
                    <Badge tone="success">Free</Badge>
                    {featuredEvent.distance !== undefined && (
                      <Badge tone="neutral">
                        {formatDistanceKm(featuredEvent.distance)} away
                      </Badge>
                    )}
                  </div>

                  <Link
                    to={`/events/${featuredEvent._id}`}
                    className="mt-3 line-clamp-2 text-xl font-extrabold tracking-[-0.02em] text-slate-900 transition hover:text-orange-700 sm:text-2xl"
                  >
                    {featuredEvent.title}
                  </Link>

                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {featuredEvent.description}
                  </p>

                  <div className="mt-4 grid gap-2 text-xs font-medium text-slate-600 sm:grid-cols-2">
                    <span className="flex items-center gap-2">
                      <CalendarDays
                        className="h-4 w-4 shrink-0 text-orange-600"
                        aria-hidden="true"
                      />
                      {formatEventDate(featuredEvent.date)}
                    </span>
                    <span className="flex items-center gap-2">
                      <SlidersHorizontal
                        className="h-4 w-4 shrink-0 text-orange-600"
                        aria-hidden="true"
                      />
                      {formatTime24to12(featuredEvent.startTime)} –{" "}
                      {formatTime24to12(featuredEvent.endTime)}
                    </span>
                    <span className="flex items-center gap-2 sm:col-span-2">
                      <MapPin
                        className="h-4 w-4 shrink-0 text-orange-600"
                        aria-hidden="true"
                      />
                      <span className="line-clamp-1">
                        {featuredEvent.location?.address}
                      </span>
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
                    <Button to={`/events/${featuredEvent._id}`}>
                      View details
                    </Button>
                    <span className="text-xs font-semibold text-slate-500">
                      {featuredEvent.participants.length} /{" "}
                      {featuredEvent.maxParticipants} going
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Category, date, sort, and view filters */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_14px_36px_-32px_rgba(17,24,39,0.35)] sm:p-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {["All", ...categories].map((item) => {
                  const active = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleCategoryChange(item)}
                      aria-pressed={active}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-orange-600 bg-orange-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <FilterDropdown
                  value={sortBy}
                  onChange={(value) => setSortBy(value as SortOption)}
                  options={SORT_OPTIONS}
                  ariaLabel="Sort nearby events"
                  icon={
                    <SlidersHorizontal
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  }
                />

                <div
                  className="inline-flex rounded-xl border border-slate-200 bg-white p-1"
                  role="group"
                  aria-label="Switch between list and map view"
                >
                  <button
                    type="button"
                    onClick={() => setView("list")}
                    aria-pressed={view === "list"}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      view === "list"
                        ? "bg-orange-600 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                    List
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("map")}
                    aria-pressed={view === "map"}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      view === "map"
                        ? "bg-orange-600 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    Map
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <CalendarDays className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
                When
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {DATE_FILTERS.map((filter) => {
                  const active = dateFilter === filter.value;
                  return (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => setDateFilter(filter.value)}
                      aria-pressed={active}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-orange-50 text-orange-700 ring-1 ring-orange-300"
                          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      }`}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Results */}
          {loadingEvents ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <EventCardSkeleton key={index} />
              ))}
            </div>
          ) : events.length === 0 && !apiError ? (
            <EmptyState
              icon={<Compass className="h-5 w-5" />}
              title="No upcoming events within 10 km"
              description="There are no free public events near you yet. Host one for your community."
              action={
                <Button
                  to="/events/create"
                  icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                >
                  Create Event
                </Button>
              }
            />
          ) : filteredEvents.length === 0 && !apiError ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" />}
              title="No events match your filters"
              description="Try a different category or date, or clear filters to see all nearby events."
              action={
                <Button
                  onClick={clearFilters}
                  icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="text-xs font-medium text-slate-500">
                  Showing{" "}
                  <span className="font-bold text-slate-900">
                    {filteredEvents.length}
                  </span>{" "}
                  of {events.length} {events.length === 1 ? "event" : "events"}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-orange-600 hover:text-orange-700 hover:underline"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              {view === "list" ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredEvents.map((event) => (
                    <EventCard key={event._id} event={event} />
                  ))}
                </div>
              ) : (
                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="order-2 space-y-3 lg:order-1 lg:col-span-5">
                    {filteredEvents.map((event) => (
                      <EventCard key={event._id} event={event} compact />
                    ))}
                  </div>
                  <div className="order-1 lg:order-2 lg:col-span-7">
                    <div className="lg:sticky lg:top-[92px]">
                      <EventMap
                        center={[coordinates.latitude, coordinates.longitude]}
                        userLocation={coordinates}
                        events={filteredEvents}
                        showRadiusCircle
                        heightClassName="h-80 sm:h-96 lg:h-[calc(100vh-13rem)] min-h-[440px]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default ExploreEvents;
