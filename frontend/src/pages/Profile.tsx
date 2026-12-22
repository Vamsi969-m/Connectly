import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Edit3,
  Mail,
  MessageSquare,
  Plus,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSavedEvents } from "../context/SavedEventsContext";
import { useNotificationContext } from "../context/NotificationContext";
import { updateMyProfile } from "../services/userService";
import { getMyEvents, getMyJoinedEvents } from "../services/eventService";
import {
  getMyConnections,
  type ConnectionEntry,
} from "../services/connectionService";
import { getApiErrorMessage } from "../services/api";
import type { EventItem } from "../types";
import Avatar from "../components/common/Avatar";
import Badge from "../components/common/Badge";
import Button from "../components/common/Button";
import Tabs from "../components/common/Tabs";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import { useToast } from "../components/common/Toast";
import EventCard from "../components/events/EventCard";
import { formatEventDate } from "../utils/dateUtils";
import { formatTimeAgo } from "../utils/formatTimeAgo";

type ProfileTab = "about" | "events" | "connections" | "activity";

function Profile() {
  const { user, setUser } = useAuth();
  const { savedEvents, savedCount } = useSavedEvents();
  const { notifications } = useNotificationContext();
  const { toast } = useToast();

  const [tab, setTab] = useState<ProfileTab>("about");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture || "");
  const [interests, setInterests] = useState<string[]>(user?.interests || []);
  const [newInterest, setNewInterest] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [hostedEvents, setHostedEvents] = useState<EventItem[]>([]);
  const [joinedEvents, setJoinedEvents] = useState<EventItem[]>([]);
  const [connections, setConnections] = useState<ConnectionEntry[]>([]);
  const [loadingNetwork, setLoadingNetwork] = useState(true);

  const loadUserEvents = useCallback(async () => {
    try {
      setLoadingNetwork(true);
      const [hostedRes, joinedRes, connectionsRes] = await Promise.all([
        getMyEvents(),
        getMyJoinedEvents(),
        getMyConnections(),
      ]);
      setHostedEvents(hostedRes.events || []);
      setJoinedEvents(joinedRes.events || []);
      setConnections(connectionsRes.connections || []);
    } catch {
      // Non-critical stats on profile
    } finally {
      setLoadingNetwork(false);
    }
  }, []);

  useEffect(() => {
    void loadUserEvents();
  }, [loadUserEvents]);

  const openEditMode = () => {
    setName(user?.name || "");
    setBio(user?.bio || "");
    setProfilePicture(user?.profilePicture || "");
    setInterests(user?.interests || []);
    setSaveError(null);
    setEditing(true);
  };

  const handleAddInterest = () => {
    const trimmed = newInterest.trim();
    if (!trimmed) return;
    if (trimmed.length > 50 || interests.length >= 20) return;
    if (!interests.includes(trimmed)) {
      setInterests((previous) => [...previous, trimmed]);
    }
    setNewInterest("");
  };

  const handleRemoveInterest = (target: string) => {
    setInterests((previous) => previous.filter((item) => item !== target));
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setSaveError("Name must contain at least 2 characters.");
      return;
    }
    if (profilePicture.trim()) {
      try {
        new URL(profilePicture.trim());
      } catch {
        setSaveError("Profile picture must be a valid URL.");
        return;
      }
    }

    try {
      setSaving(true);
      setSaveError(null);
      const response = await updateMyProfile({
        name: name.trim(),
        bio: bio.trim(),
        profilePicture: profilePicture.trim(),
        interests,
      });
      setUser(response.user);
      setEditing(false);
      toast({
        tone: "success",
        title: "Profile updated",
        description: "Your profile changes are now live.",
      });
    } catch (err) {
      setSaveError(getApiErrorMessage(err, "Unable to update profile."));
    } finally {
      setSaving(false);
    }
  };

  const allEvents = [
    ...hostedEvents,
    ...joinedEvents.filter(
      (joined) => !hostedEvents.some((hosted) => hosted._id === joined._id)
    ),
  ];

  const stats = [
    {
      label: "Connections",
      value: connections.length,
      icon: Users,
      tone: "bg-orange-50 text-orange-600",
    },
    {
      label: "Hosting",
      value: hostedEvents.length,
      icon: CalendarDays,
      tone: "bg-orange-50 text-orange-600",
    },
    {
      label: "Joined",
      value: joinedEvents.length,
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Saved",
      value: savedCount,
      icon: Bookmark,
      tone: "bg-sky-50 text-sky-600",
    },
  ];

  return (
    <div className="w-full space-y-5">
      {saveError && <ErrorBanner message={saveError} />}

      {/* Profile header */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="brand-gradient relative h-28 sm:h-36">
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-white/10 blur-2xl"
          />
        </div>

        <div className="px-5 pb-5 sm:px-7 sm:pb-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="-mt-10 flex items-end gap-4 sm:-mt-12">
              <div className="rounded-full border-4 border-white bg-white shadow-md">
                <Avatar name={user?.name} src={user?.profilePicture} size="xl" />
              </div>
              <div className="min-w-0 pb-1">
                <h1 className="truncate text-xl font-extrabold tracking-[-0.02em] text-slate-900 sm:text-2xl">
                  {user?.name}
                </h1>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {user?.email}
                  <Badge tone="neutral" className="ml-1 hidden sm:inline-flex">
                    Private
                  </Badge>
                </p>
              </div>
            </div>

            {!editing && (
              <Button
                onClick={openEditMode}
                icon={<Edit3 className="h-3.5 w-3.5" aria-hidden="true" />}
                className="self-start sm:self-auto"
              >
                Edit Profile
              </Button>
            )}
          </div>

          {!editing && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600">
              {user?.bio || "No bio added yet. Tell people a bit about you."}
            </p>
          )}

          {!editing && (
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
              {stats.map(({ label, value, icon: Icon, tone }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-xl bg-slate-50 px-3.5 py-3"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-lg font-extrabold leading-tight text-slate-900">
                      {value}
                    </span>
                    <span className="block text-[11px] font-medium text-slate-500">
                      {label}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6"
          noValidate
        >
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Edit profile
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Your name, bio, picture, and interests are visible to other members.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profileName" className="block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                id="profileName"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={50}
                required
                aria-invalid={name.trim().length > 0 && name.trim().length < 2}
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
              />
              {name.trim().length > 0 && name.trim().length < 2 && (
                <p className="mt-1.5 text-xs text-red-600">
                  Name must contain at least 2 characters.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="profilePic" className="block text-xs font-semibold text-slate-700">
                Profile Picture URL{" "}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="profilePic"
                type="url"
                value={profilePicture}
                onChange={(event) => setProfilePicture(event.target.value)}
                placeholder="https://..."
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profileBio" className="block text-xs font-semibold text-slate-700">
              About Me <span className="font-normal text-slate-400">({bio.length}/300)</span>
            </label>
            <textarea
              id="profileBio"
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Tell local community members a bit about yourself..."
              className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
            />
          </div>

          <div>
            <label htmlFor="interestInput" className="block text-xs font-semibold text-slate-700">
              Interests ({interests.length}/20)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="interestInput"
                type="text"
                value={newInterest}
                maxLength={50}
                onChange={(event) => setNewInterest(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleAddInterest();
                  }
                }}
                placeholder="Add an interest (e.g., Coding, Cricket, Hiking)"
                className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
              />
              <Button
                variant="outline"
                onClick={handleAddInterest}
                icon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Add
              </Button>
            </div>

            {interests.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <span
                    key={interest}
                    className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50 px-3 py-1 text-xs font-medium text-orange-700"
                  >
                    {interest}
                    <button
                      type="button"
                      onClick={() => handleRemoveInterest(interest)}
                      className="rounded-full text-orange-500 hover:text-orange-800"
                      aria-label={`Remove ${interest}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      ) : (
        <>
          <Tabs<ProfileTab>
            ariaLabel="Profile sections"
            value={tab}
            onChange={setTab}
            items={[
              { key: "about", label: "About" },
              { key: "events", label: "Events", count: allEvents.length },
              { key: "connections", label: "Connections", count: connections.length },
              { key: "activity", label: "Activity" },
            ]}
          />

          {tab === "about" && (
            <div className="grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  About me
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {user?.bio ||
                    "Add a short bio so event organizers can get to know you when reviewing join requests."}
                </p>

                <h3 className="mt-6 text-sm font-bold text-slate-900">Interests</h3>
                {user?.interests && user.interests.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {user.interests.map((interest) => (
                      <Badge key={interest} tone="primary">
                        {interest}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    No interests added yet. Use Edit Profile to add some.
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                    Privacy
                  </h2>
                </div>
                <ul className="mt-4 space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    Your email address is only visible to you.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    Only your name, bio, picture, and interests show on your public
                    profile.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    Private events are visible to the organizer and accepted
                    participants only.
                  </li>
                </ul>
                <Button to="/settings" variant="outline" size="sm" className="mt-5">
                  Open privacy settings
                </Button>
              </section>
            </div>
          )}

          {tab === "events" && (
            <section>
              {loadingNetwork ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
                    />
                  ))}
                </div>
              ) : allEvents.length === 0 ? (
                <EmptyState
                  icon={<CalendarDays className="h-5 w-5" />}
                  title="No events yet"
                  description="Host an event or join one nearby. Your hosted and joined events will appear here."
                  action={
                    <Button to="/explore" variant="outline">
                      Explore events
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {allEvents.map((event) => (
                    <EventCard key={event._id} event={event} />
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "connections" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Your connections
                </h2>
                <Button to="/connections" variant="outline" size="sm">
                  Manage
                </Button>
              </div>

              {loadingNetwork ? (
                <div className="mt-4 space-y-3">
                  <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                  <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
                </div>
              ) : connections.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={<Users className="h-5 w-5" />}
                    title="No connections yet"
                    description="Connect with people you meet at events or discover new members nearby."
                    action={<Button to="/people">Discover people</Button>}
                  />
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {connections.map((entry) => (
                    <li
                      key={entry._id}
                      className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                    >
                      <Link
                        to={`/users/${entry.user._id}`}
                        className="flex min-w-0 items-center gap-3"
                      >
                        <Avatar
                          name={entry.user.name}
                          src={entry.user.profilePicture}
                          size="md"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-900">
                            {entry.user.name}
                          </span>
                          {entry.connectedAt && (
                            <span className="block text-[11px] text-slate-400">
                              Connected {formatTimeAgo(entry.connectedAt)}
                            </span>
                          )}
                        </span>
                      </Link>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          to={`/users/${entry.user._id}`}
                          variant="outline"
                          size="sm"
                        >
                          View Profile
                        </Button>
                        <Button
                          to={`/messages?userId=${entry.user._id}`}
                          size="sm"
                          icon={
                            <MessageSquare
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          }
                        >
                          Message
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {tab === "activity" && (
            <div className="grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">
                    <Bell className="h-4 w-4 text-orange-600" aria-hidden="true" />
                    Recent activity
                  </h2>
                  <Link
                    to="/notifications"
                    className="text-xs font-semibold text-orange-600 hover:underline"
                  >
                    View all
                  </Link>
                </div>

                {notifications.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                    No activity yet. Join requests, approvals, and connection
                    updates will show here.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {notifications.slice(0, 5).map((notification) => (
                      <li key={notification._id} className="py-3">
                        <p className="text-sm font-semibold text-slate-900">
                          {notification.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                          {notification.message}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatTimeAgo(notification.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-slate-900">
                    <Bookmark className="h-4 w-4 text-orange-600" aria-hidden="true" />
                    Saved events
                  </h2>
                  <Link
                    to="/saved"
                    className="text-xs font-semibold text-orange-600 hover:underline"
                  >
                    View all
                  </Link>
                </div>

                {savedEvents.length === 0 ? (
                  <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
                    No saved events yet. Bookmark events you like to find them here.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {savedEvents.slice(0, 5).map((event) => (
                      <li key={event._id}>
                        <Link
                          to={`/events/${event._id}`}
                          className="flex items-center justify-between gap-3 py-3 text-sm transition hover:text-orange-700"
                        >
                          <span className="truncate font-semibold text-slate-800">
                            {event.title}
                          </span>
                          <span className="shrink-0 text-xs text-slate-400">
                            {formatEventDate(event.date)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Profile;
