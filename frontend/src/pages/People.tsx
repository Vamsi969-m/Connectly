import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  LayoutGrid,
  List,
  SearchX,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import {
  cancelConnectionRequest,
  discoverPeople,
  respondToConnectionRequest,
  sendConnectionRequest,
  type DiscoverPerson,
} from "../services/connectionService";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/common/Toast";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import SearchBar from "../components/common/SearchBar";
import FilterDropdown from "../components/common/FilterDropdown";
import Button from "../components/common/Button";
import PersonCard from "../components/people/PersonCard";
import { PersonCardSkeleton } from "../components/common/Skeleton";

type FilterKey = "all" | "mutual" | "interests" | "recent";
type SortKey = "mutual" | "name" | "recent";

const FILTER_CHIPS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "All members" },
  { key: "mutual", label: "Mutual connections" },
  { key: "interests", label: "Shared interests" },
  { key: "recent", label: "Recently joined" },
];

const SORT_OPTIONS = [
  { value: "mutual", label: "Most mutual connections" },
  { value: "name", label: "Name (A–Z)" },
  { value: "recent", label: "Recently joined" },
];

const RECENT_WINDOW_MS = 60 * 24 * 60 * 60 * 1000;

function People() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [people, setPeople] = useState<DiscoverPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sortBy, setSortBy] = useState<SortKey>("mutual");
  const [view, setView] = useState<"grid" | "list">("grid");

  const loadPeople = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await discoverPeople();
      setPeople(response.people || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load community members."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);

  // Keep the search field in sync when the navbar search changes the URL.
  useEffect(() => {
    const urlQuery = searchParams.get("q");
    if (urlQuery !== null) {
      queueMicrotask(() => setQuery(urlQuery));
    }
  }, [searchParams]);

  const handleConnect = async (person: DiscoverPerson) => {
    try {
      setBusyUserId(person._id);
      setActionError(null);
      const res = await sendConnectionRequest(person._id);
      setPeople((previous) =>
        previous.map((item) =>
          item._id === person._id
            ? {
                ...item,
                connectionStatus: "pending_sent",
                connectionId: res.connection?._id || null,
              }
            : item
        )
      );
      toast({
        tone: "success",
        title: "Request sent",
        description: `Your connection request to ${person.name} was sent.`,
      });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to send connection request.");
      setActionError(message);
      toast({ tone: "error", title: "Request not sent", description: message });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleCancel = async (person: DiscoverPerson) => {
    if (!person.connectionId) return;
    try {
      setBusyUserId(person._id);
      setActionError(null);
      await cancelConnectionRequest(person.connectionId);
      setPeople((previous) =>
        previous.map((item) =>
          item._id === person._id
            ? { ...item, connectionStatus: "none", connectionId: null }
            : item
        )
      );
      toast({ tone: "info", title: "Request cancelled" });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to cancel connection request.");
      setActionError(message);
      toast({ tone: "error", title: "Request not cancelled", description: message });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRespond = async (
    person: DiscoverPerson,
    status: "accepted" | "rejected"
  ) => {
    if (!person.connectionId) return;
    try {
      setBusyUserId(person._id);
      setActionError(null);
      await respondToConnectionRequest(person.connectionId, status);
      setPeople((previous) =>
        previous.map((item) =>
          item._id === person._id
            ? {
                ...item,
                connectionStatus: status === "accepted" ? "accepted" : "none",
                connectionId: status === "accepted" ? item.connectionId : null,
              }
            : item
        )
      );
      toast({
        tone: status === "accepted" ? "success" : "info",
        title: status === "accepted" ? "Connection accepted" : "Request declined",
        description:
          status === "accepted"
            ? `You and ${person.name} are now connected.`
            : undefined,
      });
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Failed to respond to connection request."
      );
      setActionError(message);
      toast({ tone: "error", title: "Request not updated", description: message });
    } finally {
      setBusyUserId(null);
    }
  };

  const myInterests = useMemo(
    () => new Set((user?.interests || []).map((item) => item.toLowerCase())),
    [user?.interests]
  );

  const visiblePeople = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const now = Date.now();

    const filtered = people.filter((person) => {
      const matchesQuery =
        !normalizedQuery ||
        [person.name, person.bio || "", ...(person.interests || [])].some((field) =>
          field.toLowerCase().includes(normalizedQuery)
        );

      if (!matchesQuery) return false;
      if (filter === "mutual") return person.mutualConnections > 0;
      if (filter === "interests") {
        return (person.interests || []).some((interest) =>
          myInterests.has(interest.toLowerCase())
        );
      }
      if (filter === "recent") {
        if (!person.createdAt) return false;
        return now - new Date(person.createdAt).getTime() <= RECENT_WINDOW_MS;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "recent") {
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        );
      }
      return b.mutualConnections - a.mutualConnections;
    });
  }, [people, query, filter, sortBy, myInterests]);

  const hasActiveFilters = query.trim() !== "" || filter !== "all";

  const clearFilters = () => {
    setQuery("");
    if (searchParams.get("q") !== null) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("q");
      setSearchParams(nextParams, { replace: true });
    }
    setFilter("all");
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
            Discover People
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Find community members who share your interests and grow your network.
          </p>
        </div>

        <Button
          to="/connections"
          variant="outline"
          icon={<Users className="h-4 w-4 text-orange-600" aria-hidden="true" />}
          className="self-start sm:self-auto"
        >
          Manage Connections
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadPeople} />}
      {actionError && <ErrorBanner message={actionError} />}

      {/* Search + filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_14px_36px_-32px_rgba(17,24,39,0.35)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search by name, bio, or interest..."
            ariaLabel="Search people"
            className="flex-1"
          />

          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              value={sortBy}
              onChange={(value) => setSortBy(value as SortKey)}
              options={SORT_OPTIONS}
              ariaLabel="Sort people"
              icon={<SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />}
            />

            <div
              className="inline-flex rounded-xl border border-slate-200 bg-white p-1"
              role="group"
              aria-label="Layout"
            >
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                aria-label="Grid view"
                className={`rounded-lg p-2 transition ${
                  view === "grid"
                    ? "bg-orange-600 text-white"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-pressed={view === "list"}
                aria-label="List view"
                className={`rounded-lg p-2 transition ${
                  view === "list"
                    ? "bg-orange-600 text-white"
                    : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {FILTER_CHIPS.map((chip) => {
            const active = filter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                aria-pressed={active}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-orange-600 bg-orange-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                }`}
              >
                {chip.label}
              </button>
            );
          })}

          {!loading && people.length > 0 && (
            <span className="ml-auto text-xs text-slate-500">
              Showing <span className="font-bold text-slate-900">{visiblePeople.length}</span>{" "}
              of {people.length}
            </span>
          )}
        </div>
      </section>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <PersonCardSkeleton key={index} />
          ))}
        </div>
      ) : people.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No community members to show yet"
          description="As more people join Connectly, you will be able to discover and connect with them here."
        />
      ) : visiblePeople.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="No people match your filters"
          description="Try a different search, choose another filter chip, or clear the filters to see everyone."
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
          {hasActiveFilters && (
            <div className="-mt-1 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700 hover:underline"
              >
                Clear filters
              </button>
            </div>
          )}
          <div
            className={
              view === "grid"
                ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                : "space-y-3"
            }
          >
            {visiblePeople.map((person) => (
              <PersonCard
                key={person._id}
                person={person}
                view={view}
                busy={busyUserId === person._id}
                onConnect={handleConnect}
                onCancel={handleCancel}
                onRespond={handleRespond}
              />
            ))}
          </div>
        </>
      )}

      <p className="text-center text-xs text-slate-400">
        Looking for someone specific?{" "}
        <Link to="/connections" className="font-semibold text-orange-600 hover:underline">
          Check your connections
        </Link>
      </p>
    </div>
  );
}

export default People;
