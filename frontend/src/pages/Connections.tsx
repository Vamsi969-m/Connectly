import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Compass,
  MessageSquare,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import {
  cancelConnectionRequest,
  discoverPeople,
  getMyConnections,
  removeConnection,
  respondToConnectionRequest,
  sendConnectionRequest,
  type ConnectionEntry,
  type DiscoverPerson,
} from "../services/connectionService";
import { getApiErrorMessage } from "../services/api";
import Avatar from "../components/common/Avatar";
import Badge from "../components/common/Badge";
import Button from "../components/common/Button";
import Tabs from "../components/common/Tabs";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import ConfirmModal from "../components/common/ConfirmModal";
import { useToast } from "../components/common/Toast";
import PersonCard from "../components/people/PersonCard";
import {
  ListRowSkeleton,
  PersonCardSkeleton,
} from "../components/common/Skeleton";
import { formatTimeAgo } from "../utils/formatTimeAgo";

type ConnectionTab = "all" | "pending" | "sent" | "suggestions";

function Connections() {
  const { toast } = useToast();
  const [tab, setTab] = useState<ConnectionTab>("all");
  const [connections, setConnections] = useState<ConnectionEntry[]>([]);
  const [incoming, setIncoming] = useState<ConnectionEntry[]>([]);
  const [outgoing, setOutgoing] = useState<ConnectionEntry[]>([]);
  const [suggestions, setSuggestions] = useState<DiscoverPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionsLoaded, setSuggestionsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<ConnectionEntry | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getMyConnections();
      setConnections(res.connections || []);
      setIncoming(res.incomingRequests || []);
      setOutgoing(res.outgoingRequests || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your connections."));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSuggestions = useCallback(async () => {
    try {
      setLoadingSuggestions(true);
      const res = await discoverPeople();
      setSuggestions(
        (res.people || []).filter(
          (person) => person.connectionStatus === "none"
        )
      );
      setSuggestionsLoaded(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load suggestions."));
    } finally {
      setLoadingSuggestions(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (tab === "suggestions" && !suggestionsLoaded) {
      void loadSuggestions();
    }
  }, [tab, suggestionsLoaded, loadSuggestions]);

  const handleRespond = async (
    connectionId: string,
    status: "accepted" | "rejected"
  ) => {
    try {
      setBusyId(connectionId);
      setError(null);
      await respondToConnectionRequest(connectionId, status);
      const target = incoming.find((item) => item._id === connectionId);
      setIncoming((previous) => previous.filter((item) => item._id !== connectionId));
      if (status === "accepted" && target) {
        setConnections((previous) => [
          { ...target, connectedAt: new Date().toISOString() },
          ...previous,
        ]);
        toast({
          tone: "success",
          title: "Connection accepted",
          description: `You and ${target.user.name} are now connected.`,
        });
      }
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to update request.");
      setError(message);
      toast({ tone: "error", title: "Request not updated", description: message });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (connectionId: string) => {
    try {
      setBusyId(connectionId);
      setError(null);
      await cancelConnectionRequest(connectionId);
      setOutgoing((previous) => previous.filter((item) => item._id !== connectionId));
      toast({ tone: "info", title: "Request cancelled" });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to cancel request.");
      setError(message);
      toast({ tone: "error", title: "Request not cancelled", description: message });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    try {
      setBusyId(removeTarget._id);
      setError(null);
      await removeConnection(removeTarget._id);
      setConnections((previous) =>
        previous.filter((item) => item._id !== removeTarget._id)
      );
      toast({
        tone: "info",
        title: "Connection removed",
        description: `${removeTarget.user.name} was removed from your connections.`,
      });
      setRemoveTarget(null);
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to remove connection.");
      setError(message);
      toast({ tone: "error", title: "Connection not removed", description: message });
      setRemoveTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const updateSuggestion = (person: DiscoverPerson, patch: Partial<DiscoverPerson>) => {
    setSuggestions((previous) =>
      previous.map((item) => (item._id === person._id ? { ...item, ...patch } : item))
    );
  };

  const handleSuggestionConnect = async (person: DiscoverPerson) => {
    try {
      setBusyId(person._id);
      const res = await sendConnectionRequest(person._id);
      updateSuggestion(person, {
        connectionStatus: "pending_sent",
        connectionId: res.connection?._id || null,
      });
      setOutgoing((previous) => [
        { _id: res.connection?._id || person._id, user: person },
        ...previous,
      ]);
      toast({
        tone: "success",
        title: "Request sent",
        description: `Your connection request to ${person.name} was sent.`,
      });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to send connection request.");
      setError(message);
      toast({ tone: "error", title: "Request not sent", description: message });
    } finally {
      setBusyId(null);
    }
  };

  const handleSuggestionCancel = async (person: DiscoverPerson) => {
    if (!person.connectionId) return;
    try {
      setBusyId(person._id);
      await cancelConnectionRequest(person.connectionId);
      updateSuggestion(person, { connectionStatus: "none", connectionId: null });
      setOutgoing((previous) =>
        previous.filter((item) => item._id !== person.connectionId)
      );
      toast({ tone: "info", title: "Request cancelled" });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to cancel request.");
      setError(message);
      toast({ tone: "error", title: "Request not cancelled", description: message });
    } finally {
      setBusyId(null);
    }
  };

  const handleSuggestionRespond = async (
    person: DiscoverPerson,
    status: "accepted" | "rejected"
  ) => {
    if (!person.connectionId) return;
    try {
      setBusyId(person._id);
      await respondToConnectionRequest(person.connectionId, status);
      updateSuggestion(person, {
        connectionStatus: status === "accepted" ? "accepted" : "none",
        connectionId: status === "accepted" ? person.connectionId : null,
      });
      if (status === "accepted") {
        setConnections((previous) => [
          { ...person, _id: person.connectionId as string, user: person },
          ...previous,
        ]);
        setIncoming((previous) =>
          previous.filter((item) => item._id !== person.connectionId)
        );
      }
      toast({
        tone: status === "accepted" ? "success" : "info",
        title: status === "accepted" ? "Connection accepted" : "Request declined",
      });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to update request.");
      setError(message);
      toast({ tone: "error", title: "Request not updated", description: message });
    } finally {
      setBusyId(null);
    }
  };

  const activeList =
    tab === "all" ? connections : tab === "pending" ? incoming : outgoing;

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
            Connections
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your network, review requests, and find new people to meet.
          </p>
        </div>

        <Button to="/people" className="self-start sm:self-auto" icon={<Compass className="h-4 w-4" aria-hidden="true" />}>
          Discover People
        </Button>
      </div>

      <Tabs<ConnectionTab>
        ariaLabel="Connection lists"
        value={tab}
        onChange={setTab}
        items={[
          { key: "all", label: "All", count: connections.length },
          { key: "pending", label: "Pending", count: incoming.length },
          { key: "sent", label: "Sent", count: outgoing.length },
          {
            key: "suggestions",
            label: "Suggestions",
            count: suggestionsLoaded ? suggestions.length : undefined,
          },
        ]}
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {tab === "suggestions" ? (
        loadingSuggestions && !suggestionsLoaded ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <PersonCardSkeleton key={index} />
            ))}
          </div>
        ) : suggestions.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No suggestions right now"
            description="You have sent or received requests with everyone we could find. Check back later for new members."
            action={
              <Button to="/people" variant="outline">
                Open Discover
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {suggestions.map((person) => (
              <PersonCard
                key={person._id}
                person={person}
                busy={busyId === person._id}
                onConnect={handleSuggestionConnect}
                onCancel={handleSuggestionCancel}
                onRespond={handleSuggestionRespond}
              />
            ))}
          </div>
        )
      ) : loading ? (
        <div className="space-y-3">
          <ListRowSkeleton />
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      ) : activeList.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={
            tab === "all"
              ? "No connections yet"
              : tab === "pending"
                ? "No pending requests"
                : "No sent requests"
          }
          description={
            tab === "all"
              ? "Visit Discover People to connect with members in your local community."
              : tab === "pending"
                ? "Incoming connection requests will appear here."
                : "Connection requests you send will appear here."
          }
          action={
            <Button to="/people" icon={<Compass className="h-4 w-4" aria-hidden="true" />}>
              Discover People
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {activeList.map((entry, index) => {
            const isBusy = busyId === entry._id;
            const key = `${entry._id}-${entry.user._id}-${index}`;

            return (
              <article
                key={key}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-orange-200 hover:shadow-card sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <Link to={`/users/${entry.user._id}`} aria-label={`View ${entry.user.name}'s profile`}>
                    <Avatar
                      name={entry.user.name}
                      src={entry.user.profilePicture}
                      size="lg"
                    />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/users/${entry.user._id}`}
                        className="truncate text-sm font-bold tracking-tight text-slate-900 transition hover:text-orange-700"
                      >
                        {entry.user.name}
                      </Link>
                      {tab === "all" && <Badge tone="success">Connected</Badge>}
                      {tab === "pending" && <Badge tone="warning">Needs review</Badge>}
                      {tab === "sent" && <Badge tone="neutral">Waiting</Badge>}
                    </div>
                    {entry.user.bio && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                        {entry.user.bio}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      {tab === "all" && entry.connectedAt
                        ? `Connected ${formatTimeAgo(entry.connectedAt)}`
                        : entry.createdAt
                          ? `Requested ${formatTimeAgo(entry.createdAt)}`
                          : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button to={`/users/${entry.user._id}`} variant="outline" size="sm">
                    View Profile
                  </Button>

                  {tab === "pending" && (
                    <>
                      <Button
                        size="sm"
                        loading={isBusy}
                        onClick={() => handleRespond(entry._id, "accepted")}
                        icon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Accept
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleRespond(entry._id, "rejected")}
                        icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Decline
                      </Button>
                    </>
                  )}

                  {tab === "sent" && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={isBusy}
                      onClick={() => handleCancel(entry._id)}
                    >
                      Cancel Request
                    </Button>
                  )}

                  {tab === "all" && (
                    <>
                      <Button
                        to={`/messages?userId=${entry.user._id}`}
                        size="sm"
                        icon={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Message
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => setRemoveTarget(entry)}
                        icon={<UserMinus className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Remove
                      </Button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(removeTarget)}
        title="Remove connection?"
        description={`Are you sure you want to remove ${removeTarget?.user.name} from your connections? You can send a new request later.`}
        confirmLabel="Remove"
        variant="danger"
        loading={Boolean(busyId)}
        onConfirm={handleConfirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}

export default Connections;
