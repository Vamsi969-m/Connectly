import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Check,
  MessageSquare,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import type { DiscoverPerson } from "../../services/connectionService";
import Avatar from "../common/Avatar";
import Badge from "../common/Badge";
import Button from "../common/Button";

interface PersonCardProps {
  person: DiscoverPerson;
  view?: "grid" | "list";
  busy?: boolean;
  onConnect: (person: DiscoverPerson) => void;
  onCancel: (person: DiscoverPerson) => void;
  onRespond: (person: DiscoverPerson, status: "accepted" | "rejected") => void;
}

function PersonCard({
  person,
  view = "grid",
  busy = false,
  onConnect,
  onCancel,
  onRespond,
}: PersonCardProps) {
  const actions = (
    <>
      {person.connectionStatus === "accepted" ? (
        <>
          <Badge tone="success">
            <UserCheck className="h-3 w-3" aria-hidden="true" />
            Connected
          </Badge>
          <Button
            to={`/messages?userId=${person._id}`}
            size="sm"
            aria-label={`Message ${person.name}`}
            icon={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Message
          </Button>
        </>
      ) : person.connectionStatus === "pending_sent" ? (
        <Button
          variant="outline"
          size="sm"
          loading={busy}
          onClick={() => onCancel(person)}
        >
          Pending · Cancel
        </Button>
      ) : person.connectionStatus === "pending_received" ? (
        <>
          <Button
            size="sm"
            loading={busy}
            onClick={() => onRespond(person, "accepted")}
            icon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Accept
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onRespond(person, "rejected")}
            aria-label={`Decline request from ${person.name}`}
            className="px-2.5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </>
      ) : (
        <Button
          size="sm"
          loading={busy}
          onClick={() => onConnect(person)}
          icon={<UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Connect
        </Button>
      )}
    </>
  );

  const identity = (
    <div className="flex min-w-0 items-start gap-3.5">
      <Link to={`/users/${person._id}`} aria-label={`View ${person.name}'s profile`}>
        <Avatar name={person.name} src={person.profilePicture} size="lg" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          to={`/users/${person._id}`}
          className="block truncate text-sm font-bold tracking-tight text-slate-900 transition hover:text-orange-700"
        >
          {person.name}
        </Link>
        {person.mutualConnections > 0 ? (
          <p className="mt-0.5 text-xs font-medium text-orange-600">
            {person.mutualConnections} mutual{" "}
            {person.mutualConnections === 1 ? "connection" : "connections"}
          </p>
        ) : (
          <p className="mt-0.5 text-xs text-slate-400">Community member</p>
        )}
        {person.bio && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
            {person.bio}
          </p>
        )}
      </div>
    </div>
  );

  const interests = person.interests && person.interests.length > 0 && (
    <div className="mt-3.5 flex flex-wrap gap-1.5">
      {person.interests.slice(0, 5).map((interest) => (
        <Badge key={interest}>{interest}</Badge>
      ))}
    </div>
  );

  if (view === "list") {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-orange-200 hover:shadow-card sm:flex-row sm:items-center"
      >
        <div className="min-w-0 flex-1">
          {identity}
          {interests}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          <Link
            to={`/users/${person._id}`}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Profile
          </Link>
          {actions}
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      whileHover={{ y: -2 }}
      className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_14px_36px_-32px_rgba(17,24,39,0.35)] transition hover:border-orange-200 hover:shadow-card"
    >
      <div className="flex-1">
        {identity}
        {interests}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <Link
          to={`/users/${person._id}`}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Profile
        </Link>
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>
    </motion.article>
  );
}

export default PersonCard;
