import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  Flag,
  Loader2,
  MessageSquare,
  ShieldOff,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getPublicProfile } from "../services/userService";
import {
  cancelConnectionRequest,
  getMyConnections,
  sendConnectionRequest,
  type PersonConnectionStatus,
} from "../services/connectionService";
import { getApiErrorMessage } from "../services/api";
import type { User } from "../types";
import {
  blockUser,
  getBlockedUsers,
  unblockUser,
} from "../services/safetyService";
import Avatar from "../components/common/Avatar";
import ErrorBanner from "../components/common/ErrorBanner";
import ConfirmModal from "../components/common/ConfirmModal";
import { useToast } from "../components/common/Toast";

function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<User | null>(null);
  const [relation, setRelation] = useState<{
    status: PersonConnectionStatus;
    connectionId: string | null;
  }>({ status: "none", connectionId: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const { toast } = useToast();

  const loadProfile = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);

      const [userRes, connRes, blockedRes] = await Promise.all([
        getPublicProfile(id),
        getMyConnections(),
        getBlockedUsers(),
      ]);

      setProfile(userRes.user);
      setBlocked(
        (blockedRes.blocks || []).some((entry) => entry.blockedUser?._id === id)
      );

      const accepted = (connRes.connections || []).find(
        (c) => c.user._id === id
      );
      const sent = (connRes.outgoingRequests || []).find(
        (c) => c.user._id === id
      );
      const received = (connRes.incomingRequests || []).find(
        (c) => c.user._id === id
      );

      if (accepted) {
        setRelation({ status: "accepted", connectionId: accepted._id });
      } else if (sent) {
        setRelation({ status: "pending_sent", connectionId: sent._id });
      } else if (received) {
        setRelation({ status: "pending_received", connectionId: received._id });
      } else {
        setRelation({ status: "none", connectionId: null });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load user profile."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleConnect = async () => {
    if (!id) return;
    try {
      setBusy(true);
      const res = await sendConnectionRequest(id);
      setRelation({
        status: "pending_sent",
        connectionId: res.connection?._id || null,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to send connection request."));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!relation.connectionId) return;
    try {
      setBusy(true);
      await cancelConnectionRequest(relation.connectionId);
      setRelation({ status: "none", connectionId: null });
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to cancel request."));
    } finally {
      setBusy(false);
    }
  };

  const handleBlock = async () => {
    if (!id) return;
    try {
      setBlocking(true);
      await blockUser(id);
      setBlocked(true);
      setRelation({ status: "none", connectionId: null });
      setConfirmBlock(false);
      toast({
        tone: "success",
        title: "User blocked",
        description: "They can no longer connect with you or send messages.",
      });
    } catch (err) {
      toast({
        tone: "error",
        title: "User not blocked",
        description: getApiErrorMessage(err, "Unable to block this user."),
      });
    } finally {
      setBlocking(false);
    }
  };

  const handleUnblock = async () => {
    if (!id) return;
    try {
      setBlocking(true);
      await unblockUser(id);
      setBlocked(false);
      toast({ tone: "info", title: "User unblocked" });
    } catch (err) {
      toast({
        tone: "error",
        title: "User not unblocked",
        description: getApiErrorMessage(err, "Unable to unblock this user."),
      });
    } finally {
      setBlocking(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="w-full space-y-4">
        <ErrorBanner
          message={error || "User not found."}
          onRetry={loadProfile}
        />
        <Link
          to="/people"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discover People
        </Link>
      </div>
    );
  }

  const isOwnProfile = currentUser?._id === profile._id;

  return (
    <div className="w-full space-y-5">
      <Link
        to="/people"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Discover People
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <Avatar
              name={profile.name}
              src={profile.profilePicture}
              size="xl"
            />
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {profile.name}
              </h1>
              {profile.createdAt && (
                <p className="mt-0.5 text-xs text-slate-500">
                  Member since{" "}
                  {new Date(profile.createdAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          {!isOwnProfile && (
            <div>
              {relation.status === "accepted" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
                    <UserCheck className="h-4 w-4" />
                    Connected
                  </span>
                  <Link
                    to={`/messages?userId=${profile._id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-600"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Message
                  </Link>
                </div>
              ) : relation.status === "pending_sent" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCancel}
                  className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Request Sent · Cancel
                </button>
              ) : relation.status === "pending_received" ? (
                <Link
                  to="/connections"
                  className="inline-flex rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                >
                  Respond in Connections
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleConnect}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  Connect
                </button>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2 sm:justify-end">
                {blocked ? (
                  <button
                    type="button"
                    disabled={blocking}
                    onClick={handleUnblock}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Unblock user
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={blocking}
                    onClick={() => setConfirmBlock(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                  >
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                    Block user
                  </button>
                )}
                <Link
                  to="/settings"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-orange-700"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Report
                </Link>
              </div>
            </div>
          )}
        </div>

        <ConfirmModal
          open={confirmBlock}
          title={`Block ${profile.name}?`}
          description="They will not be able to connect with you or message you, and any existing connection between you will be removed."
          confirmLabel="Block user"
          variant="danger"
          loading={blocking}
          onConfirm={handleBlock}
          onCancel={() => setConfirmBlock(false)}
        />

        <div className="mt-6 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-bold text-slate-900">About</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {profile.bio || "This user has not added a bio yet."}
          </p>

          <h2 className="mt-5 text-sm font-bold text-slate-900">Interests</h2>
          {profile.interests && profile.interests.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {profile.interests.map((interest) => (
                <span
                  key={interest}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  {interest}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">
              No interests listed yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default UserProfile;
