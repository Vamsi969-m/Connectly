import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Bookmark,
  ChevronRight,
  Flag,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  ShieldCheck,
  ShieldOff,
  Trash2,
  User as UserIcon,
  UserX,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotificationContext } from "../context/NotificationContext";
import { useSavedEvents } from "../context/SavedEventsContext";
import { getApiErrorMessage } from "../services/api";
import {
  changeMyPassword,
  deleteMyAccount,
} from "../services/userService";
import {
  createReport,
  getBlockedUsers,
  unblockUser,
  type BlockedUserEntry,
  type ReportCategory,
} from "../services/safetyService";
import {
  getMyConnections,
  type ConnectionEntry,
} from "../services/connectionService";
import Avatar from "../components/common/Avatar";
import Badge from "../components/common/Badge";
import Button from "../components/common/Button";
import ErrorBanner from "../components/common/ErrorBanner";
import ConfirmModal from "../components/common/ConfirmModal";
import { useToast } from "../components/common/Toast";
import FilterDropdown from "../components/common/FilterDropdown";

const REPORT_CATEGORIES: Array<{ value: ReportCategory; label: string }> = [
  { value: "harassment", label: "Harassment or bullying" },
  { value: "fake_profile", label: "Fake profile" },
  { value: "spam", label: "Spam" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "fake_event", label: "Fake event" },
  { value: "safety_concern", label: "Safety concern" },
  { value: "other", label: "Other" },
];

const INPUT_CLASS =
  "block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15";

function Settings() {
  const { user, logout } = useAuth();
  const { soundEnabled, toggleSound } = useNotificationContext();
  const { savedCount } = useSavedEvents();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [blocked, setBlocked] = useState<BlockedUserEntry[]>([]);
  const [loadingBlocked, setLoadingBlocked] = useState(true);
  const [blockedError, setBlockedError] = useState<string | null>(null);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);
  const [connections, setConnections] = useState<ConnectionEntry[]>([]);

  const [reportedUser, setReportedUser] = useState("");
  const [reportCategory, setReportCategory] = useState<ReportCategory>("harassment");
  const [reportDescription, setReportDescription] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadSafetyData = useCallback(async () => {
    try {
      setLoadingBlocked(true);
      setBlockedError(null);
      const [blockedRes, connectionsRes] = await Promise.all([
        getBlockedUsers(),
        getMyConnections(),
      ]);
      setBlocked(blockedRes.blocks || []);
      setConnections(connectionsRes.connections || []);
    } catch (err) {
      setBlockedError(
        getApiErrorMessage(err, "Unable to load your safety settings.")
      );
    } finally {
      setLoadingBlocked(false);
    }
  }, []);

  useEffect(() => {
    void loadSafetyData();
  }, [loadSafetyData]);

  const handleUnblock = async (entry: BlockedUserEntry) => {
    if (!entry.blockedUser) return;
    try {
      setUnblockingId(entry._id);
      setBlockedError(null);
      await unblockUser(entry.blockedUser._id);
      setBlocked((previous) => previous.filter((item) => item._id !== entry._id));
      toast({
        tone: "success",
        title: "User unblocked",
        description: `${entry.blockedUser.name} can now connect with you again.`,
      });
    } catch (err) {
      const message = getApiErrorMessage(err, "Unable to unblock this user.");
      setBlockedError(message);
      toast({ tone: "error", title: "User not unblocked", description: message });
    } finally {
      setUnblockingId(null);
    }
  };

  const handleReport = async (event: React.FormEvent) => {
    event.preventDefault();
    setReportError(null);
    if (!reportedUser) {
      setReportError("Choose the person you want to report.");
      return;
    }
    if (reportDescription.trim().length < 5) {
      setReportError("Add a short description (at least 5 characters).");
      return;
    }

    try {
      setReporting(true);
      const res = await createReport({
        reportedUser,
        category: reportCategory,
        description: reportDescription.trim(),
      });
      setReportedUser("");
      setReportCategory("harassment");
      setReportDescription("");
      toast({
        tone: "success",
        title: "Report submitted",
        description: res.message || "Thank you for helping keep Connectly safe.",
      });
    } catch (err) {
      const message = getApiErrorMessage(err, "Unable to submit the report.");
      setReportError(message);
      toast({ tone: "error", title: "Report not sent", description: message });
    } finally {
      setReporting(false);
    }
  };

  const handlePasswordChange = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("New password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    try {
      setSavingPassword(true);
      await changeMyPassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordForm(false);
      toast({ tone: "success", title: "Password updated" });
    } catch (err) {
      setPasswordError(getApiErrorMessage(err, "Unable to change password."));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleDeleteAccount = async () => {
    try {
      setDeleting(true);
      await deleteMyAccount();
      setDeleteOpen(false);
      toast({ tone: "info", title: "Account deleted" });
      logout();
      navigate("/");
    } catch (err) {
      toast({
        tone: "error",
        title: "Account not deleted",
        description: getApiErrorMessage(err, "Unable to delete your account."),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your account, notifications, privacy, and safety.
        </p>
      </div>

      {blockedError && <ErrorBanner message={blockedError} onRetry={loadSafetyData} />}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Account */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">
            Account
          </h2>

          <div className="mt-3 divide-y divide-slate-100">
            <div className="flex items-center justify-between gap-3 py-3.5">
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">
                    Email verification
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {user?.email}
                  </span>
                </span>
              </span>
              {user?.emailVerified === false ? (
                <Badge tone="warning">Not verified</Badge>
              ) : (
                <Badge tone="success">Verified</Badge>
              )}
            </div>

            <Link
              to="/profile"
              className="flex items-center justify-between gap-3 py-3.5 transition hover:text-orange-700"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">
                    Profile information
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-slate-500">
                    {user?.name} · {user?.email}
                  </span>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            </Link>

            <Link
              to="/saved"
              className="flex items-center justify-between gap-3 py-3.5 transition hover:text-orange-700"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">
                    Saved events
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {savedCount} {savedCount === 1 ? "event" : "events"} saved on this device
                  </span>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            </Link>

            <div className="py-3.5">
              <button
                type="button"
                onClick={() => {
                  setShowPasswordForm((previous) => !previous);
                  setPasswordError(null);
                }}
                aria-expanded={showPasswordForm}
                className="flex w-full items-center justify-between gap-3 text-left transition hover:text-orange-700"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">
                      Password
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Change your sign-in password
                    </span>
                  </span>
                </span>
                <ChevronRight
                  className={`h-4 w-4 shrink-0 text-slate-400 transition ${
                    showPasswordForm ? "rotate-90" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {showPasswordForm && (
                <form onSubmit={handlePasswordChange} className="mt-4 space-y-3" noValidate>
                  {passwordError && (
                    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                      {passwordError}
                    </p>
                  )}
                  <div>
                    <label htmlFor="currentPassword" className="block text-xs font-semibold text-slate-700">
                      Current password
                    </label>
                    <input
                      id="currentPassword"
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                      className={`mt-1.5 ${INPUT_CLASS}`}
                      required
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="newPassword" className="block text-xs font-semibold text-slate-700">
                        New password
                      </label>
                      <input
                        id="newPassword"
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        className={`mt-1.5 ${INPUT_CLASS}`}
                        minLength={8}
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-700">
                        Confirm new password
                      </label>
                      <input
                        id="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        className={`mt-1.5 ${INPUT_CLASS}`}
                        minLength={8}
                        required
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowPasswordForm(false);
                        setPasswordError(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" loading={savingPassword}>
                      Update password
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <Button
              variant="outline"
              onClick={handleLogout}
              icon={<LogOut className="h-4 w-4" aria-hidden="true" />}
              className="w-full"
            >
              Log out from Connectly
            </Button>
          </div>
        </section>

        <div className="space-y-5">
          {/* Notification preferences */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Notifications
            </h2>

            <div className="mt-3 divide-y divide-slate-100">
              <div className="flex items-center justify-between gap-3 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    {soundEnabled ? (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Sound alerts
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Play a soft chime when new alerts arrive
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={soundEnabled}
                  aria-label="Sound alerts"
                  onClick={toggleSound}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                    soundEnabled ? "bg-orange-600" : "bg-slate-200"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition ${
                      soundEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              <Link
                to="/notifications"
                className="flex items-center justify-between gap-3 py-3.5 transition hover:text-orange-700"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">
                      Notification history
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Review unread alerts and past updates
                    </span>
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              </Link>
            </div>
          </section>

          {/* Privacy controls */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                Privacy controls
              </h2>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              <div className="flex items-center justify-between gap-3 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Location privacy
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      One-time browser permission only. No background tracking.
                    </p>
                  </div>
                </div>
                <Badge tone="success">Protected</Badge>
              </div>

              <div className="flex items-center justify-between gap-3 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Event chat privacy
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Open to the organizer and accepted participants only.
                    </p>
                  </div>
                </div>
                <Badge tone="success">Active</Badge>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Safety: blocked users + report */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <UserX className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                Blocked users
              </h2>
              <p className="text-xs text-slate-500">
                Blocked people cannot connect with you or message you.
              </p>
            </div>
          </div>

          {loadingBlocked ? (
            <div className="mt-4 space-y-2">
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : blocked.length === 0 ? (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-slate-600">
                You have not blocked anyone. You can block a member from their
                profile page.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {blocked.map((entry) => {
                const person = entry.blockedUser;
                if (!person) return null;
                return (
                  <li
                    key={entry._id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={person.name} src={person.profilePicture} size="md" />
                      <div className="min-w-0">
                        <Link
                          to={`/users/${person._id}`}
                          className="block truncate text-sm font-semibold text-slate-900 hover:text-orange-700"
                        >
                          {person.name}
                        </Link>
                        {entry.reason && (
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            Reason: {entry.reason}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      loading={unblockingId === entry._id}
                      onClick={() => handleUnblock(entry)}
                      icon={
                        <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      }
                    >
                      Unblock
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Flag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                Report a user
              </h2>
              <p className="text-xs text-slate-500">
                Reports are private. The reported person is not notified.
              </p>
            </div>
          </div>

          <form onSubmit={handleReport} className="mt-4 space-y-3.5" noValidate>
            {reportError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                {reportError}
              </p>
            )}

            <div>
              <label htmlFor="reportUser" className="block text-xs font-semibold text-slate-700">
                Person
              </label>
              <select
                id="reportUser"
                value={reportedUser}
                onChange={(event) => setReportedUser(event.target.value)}
                className={`mt-1.5 ${INPUT_CLASS}`}
                required
              >
                <option value="">
                  {connections.length === 0
                    ? "No connections to choose from yet"
                    : "Select a connection"}
                </option>
                {connections.map((entry) => (
                  <option key={entry._id} value={entry.user._id}>
                    {entry.user.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reportCategory" className="block text-xs font-semibold text-slate-700">
                Reason
              </label>
              <FilterDropdown
                value={reportCategory}
                onChange={(value) => setReportCategory(value as ReportCategory)}
                options={REPORT_CATEGORIES}
                ariaLabel="Report reason"
                className="mt-1.5 block w-full [&>select]:h-11 [&>select]:w-full [&>select]:text-sm [&>select]:font-normal"
              />
            </div>

            <div>
              <label htmlFor="reportDescription" className="block text-xs font-semibold text-slate-700">
                What happened? ({reportDescription.length}/1000)
              </label>
              <textarea
                id="reportDescription"
                rows={3}
                maxLength={1000}
                value={reportDescription}
                onChange={(event) => setReportDescription(event.target.value)}
                placeholder="Describe the issue in a few words..."
                className={`mt-1.5 ${INPUT_CLASS}`}
                required
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                loading={reporting}
                icon={<Flag className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Submit report
              </Button>
            </div>
          </form>
        </section>
      </div>

      {/* Danger zone */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/40 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-xs">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Delete account
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
              This permanently removes your profile, connections, messages, and
              events you host. This action cannot be undone.
            </p>
          </div>
        </div>

        <Button
          variant="danger"
          onClick={() => setDeleteOpen(true)}
          icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          className="shrink-0 self-start sm:self-auto"
        >
          Delete account
        </Button>
      </section>

      <ConfirmModal
        open={deleteOpen}
        title="Delete your account?"
        description={`This permanently deletes ${user?.name || "your"} account, along with your profile, connections, messages, and hosted events. This cannot be undone.`}
        confirmLabel="Delete account"
        cancelLabel="Keep account"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}

export default Settings;
