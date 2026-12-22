import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCheck,
  Loader2,
  MessageSquare,
  Send,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useTyping } from "../hooks/useTyping";
import { getMyEvents, getMyJoinedEvents } from "../services/eventService";
import {
  getEventConversation,
  getMyConversations,
  getPrivateConversation,
} from "../services/conversationService";
import { getMyConnections, type ConnectionEntry } from "../services/connectionService";
import { getMessages, sendMessageRest } from "../services/messageService";
import { getApiErrorMessage } from "../services/api";
import type { ConversationItem, EventItem, MessageItem } from "../types";
import Avatar from "../components/common/Avatar";
import SearchBar from "../components/common/SearchBar";
import ConversationListItem from "../components/messages/ConversationItem";
import EmptyState from "../components/common/EmptyState";
import ErrorBanner from "../components/common/ErrorBanner";
import { formatEventDate } from "../utils/dateUtils";

function formatMessageTime(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getLastMessagePreview(conversation?: ConversationItem): string {
  const last = conversation?.lastMessage;
  if (!last || typeof last === "string") return "";
  return last.content || "";
}

function Messages() {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedEventId = searchParams.get("eventId") || "";
  const selectedUserId = searchParams.get("userId") || "";
  const hasActiveChat = Boolean(selectedEventId || selectedUserId);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [connections, setConnections] = useState<ConnectionEntry[]>([]);
  const [privateConversations, setPrivateConversations] = useState<
    ConversationItem[]
  >([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [conversation, setConversation] = useState<ConversationItem | null>(
    null
  );
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [roomJoined, setRoomJoined] = useState(false);

  const [draft, setDraft] = useState("");
  const [chatQuery, setChatQuery] = useState("");
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingRef = useRef(false);

  const typingUsers = useTyping(conversation?._id || "");

  const loadChatList = useCallback(async () => {
    try {
      setLoadingList(true);
      setListError(null);

      const results = await Promise.allSettled([
        getMyEvents(),
        getMyJoinedEvents(),
        getMyConnections(),
        getMyConversations(),
      ]);

      const [hostedRes, joinedRes, connectionsRes, conversationsRes] = results;

      const merged = new Map<string, EventItem>();
      if (hostedRes.status === "fulfilled") {
        (hostedRes.value.events || []).forEach((ev) => {
          if (ev.status !== "cancelled") merged.set(ev._id, ev);
        });
      }
      if (joinedRes.status === "fulfilled") {
        (joinedRes.value.events || []).forEach((ev) => merged.set(ev._id, ev));
      }
      setEvents(Array.from(merged.values()));

      if (connectionsRes.status === "fulfilled") {
        setConnections(connectionsRes.value.connections || []);
      }

      if (conversationsRes.status === "fulfilled") {
        setPrivateConversations(
          (conversationsRes.value.conversations || []).filter(
            (conv) => conv.type === "private"
          )
        );
      }

      const failed = results.find((r) => r.status === "rejected");
      if (failed && failed.status === "rejected") {
        setListError(
          getApiErrorMessage(failed.reason, "Unable to load your conversations.")
        );
      }
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadChatList();
  }, [loadChatList]);

  const privateConversationByUser = new Map<string, ConversationItem>();
  privateConversations.forEach((conv) => {
    const other = conv.participants?.find((p) => p._id !== user?._id);
    if (other) privateConversationByUser.set(other._id, conv);
  });

  // Load conversation and message history when the selected chat changes
  useEffect(() => {
    if (!selectedEventId && !selectedUserId) {
      setConversation(null);
      setMessages([]);
      setChatError(null);
      setRoomJoined(false);
      return;
    }

    let cancelled = false;

    const loadConversation = async () => {
      try {
        setLoadingChat(true);
        setChatError(null);
        setRoomJoined(false);
        setMessages([]);

        const convRes = selectedUserId
          ? await getPrivateConversation(selectedUserId)
          : await getEventConversation(selectedEventId);
        if (cancelled) return;

        setConversation(convRes.conversation);

        const msgRes = await getMessages(convRes.conversation._id);
        if (cancelled) return;

        setMessages(msgRes.messages || []);
      } catch (err) {
        if (!cancelled) {
          setChatError(
            getApiErrorMessage(err, "Unable to load this conversation.")
          );
          setConversation(null);
          setMessages([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingChat(false);
        }
      }
    };

    void loadConversation();

    return () => {
      cancelled = true;
    };
  }, [selectedEventId, selectedUserId]);

  // Join Socket.IO conversation room and subscribe to real-time chat events
  useEffect(() => {
    const conversationId = conversation?._id;
    if (!socket || !conversationId) return;

    const handleJoined = (payload: { conversationId: string }) => {
      if (payload.conversationId === conversationId) {
        setRoomJoined(true);
        socket.emit("mark_messages_read", conversationId);
      }
    };

    const handleNewMessage = (incoming: MessageItem) => {
      if (incoming.conversation !== conversationId) return;

      setMessages((prev) => {
        if (prev.some((m) => m._id === incoming._id)) return prev;
        return [...prev, incoming];
      });

      if (incoming.sender?._id !== user?._id) {
        socket.emit("mark_messages_read", conversationId);
      }
    };

    const handleMessagesRead = (payload: {
      conversationId: string;
      userId: string;
    }) => {
      if (payload.conversationId !== conversationId) return;

      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.readBy.includes(payload.userId)) return msg;
          return {
            ...msg,
            readBy: [...msg.readBy, payload.userId],
          };
        })
      );
    };

    const handleChatError = (payload: { message: string }) => {
      setChatError(payload.message);
    };

    const joinRoom = () => {
      setRoomJoined(false);
      socket.emit("join_conversation", conversationId);
    };

    socket.on("conversation_joined", handleJoined);
    socket.on("new_message", handleNewMessage);
    socket.on("messages_read", handleMessagesRead);
    socket.on("chat_error", handleChatError);
    socket.on("connect", joinRoom);

    if (socket.connected) {
      joinRoom();
    }

    return () => {
      if (isTypingRef.current) {
        socket.emit("typing_stop", conversationId);
        isTypingRef.current = false;
      }
      socket.emit("leave_conversation", conversationId);
      socket.off("conversation_joined", handleJoined);
      socket.off("new_message", handleNewMessage);
      socket.off("messages_read", handleMessagesRead);
      socket.off("chat_error", handleChatError);
      socket.off("connect", joinRoom);
      setRoomJoined(false);
    };
  }, [socket, conversation?._id, user?._id]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const stopTypingIndicator = useCallback(() => {
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (socket && conversation?._id && isTypingRef.current) {
      socket.emit("typing_stop", conversation._id);
      isTypingRef.current = false;
    }
  }, [socket, conversation?._id]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!socket || !conversation?._id || !roomJoined) return;

    if (!value.trim()) {
      stopTypingIndicator();
      return;
    }

    if (!isTypingRef.current) {
      socket.emit("typing_start", conversation._id);
      isTypingRef.current = true;
    }

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = window.setTimeout(() => {
      if (socket && conversation?._id && isTypingRef.current) {
        socket.emit("typing_stop", conversation._id);
        isTypingRef.current = false;
      }
    }, 1500);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || !conversation?._id) return;

    stopTypingIndicator();
    setChatError(null);

    if (socket && socket.connected && roomJoined) {
      socket.emit("send_message", {
        conversationId: conversation._id,
        content: trimmed,
      });
      setDraft("");
      return;
    }

    // Fallback to REST endpoint if socket room is temporarily unavailable
    try {
      setSending(true);
      const res = await sendMessageRest(conversation._id, trimmed);
      setMessages((prev) => {
        if (prev.some((m) => m._id === res.data._id)) return prev;
        return [...prev, res.data];
      });
      setDraft("");
    } catch (err) {
      setChatError(getApiErrorMessage(err, "Failed to send message."));
    } finally {
      setSending(false);
    }
  };

  const selectedEvent = events.find((e) => e._id === selectedEventId) || null;
  const selectedConnection = connections.find(
    (c) => c.user._id === selectedUserId
  );
  const selectedPrivateConversation =
    privateConversationByUser.get(selectedUserId);
  const selectedPerson =
    selectedConnection?.user ??
    selectedPrivateConversation?.participants?.find(
      (p) => p._id !== user?._id
    ) ??
    null;

  const normalizedChatQuery = chatQuery.trim().toLowerCase();
  const filteredConnections = connections.filter(
    (entry) =>
      !normalizedChatQuery ||
      entry.user.name.toLowerCase().includes(normalizedChatQuery)
  );
  const filteredChatEvents = events.filter(
    (ev) =>
      !normalizedChatQuery ||
      ev.title.toLowerCase().includes(normalizedChatQuery) ||
      ev.category.toLowerCase().includes(normalizedChatQuery)
  );
  const activeTypingOthers = typingUsers.filter(
    (u) => u.userId !== user?._id
  );
  const totalConversations = connections.length + events.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
            Messages
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Direct chats with your connections and real-time group chats for
            events.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 shadow-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          {connected ? "Connected" : "Reconnecting..."}
        </div>
      </div>

      {listError && <ErrorBanner message={listError} onRetry={loadChatList} />}

      <div className="grid min-h-[600px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card lg:grid-cols-12">
        {/* Conversation List */}
        <aside
          className={`border-b border-slate-200 lg:col-span-4 lg:border-b-0 lg:border-r ${
            hasActiveChat ? "hidden lg:block" : "block"
          }`}
        >
          <div className="space-y-3 border-b border-slate-100 px-4 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                Conversations
              </h2>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-600">
                {totalConversations}
              </span>
            </div>
            <SearchBar
              value={chatQuery}
              onChange={setChatQuery}
              placeholder="Search chats..."
              ariaLabel="Search conversations"
              inputClassName="py-2.5 text-xs"
            />
          </div>

          {loadingList ? (
            <div className="flex items-center justify-center p-10">
              <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
            </div>
          ) : connections.length === 0 && events.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-slate-800">
                No conversations yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Connect with people to start a direct chat, or join an event to
                chat with its group.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link
                  to="/people"
                  className="inline-block rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  Discover people
                </Link>
                <Link
                  to="/explore"
                  className="inline-block rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Explore events
                </Link>
              </div>
            </div>
          ) : (
            <div className="max-h-[520px] overflow-y-auto">
              {/* Direct messages with connections */}
              <div className="px-4 pb-1 pt-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Direct messages
                </h3>
              </div>
              {connections.length === 0 ? (
                <div className="px-4 pb-3 pt-1 text-xs text-slate-500">
                  No connections yet.{" "}
                  <Link
                    to="/people"
                    className="font-semibold text-orange-600 hover:underline"
                  >
                    Find people
                  </Link>
                </div>
              ) : filteredConnections.length === 0 ? (
                <div className="px-4 pb-3 pt-1 text-xs text-slate-500">
                  No connected people match your search.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredConnections.map((entry) => {
                    const isSelected = entry.user._id === selectedUserId;
                    const conv = privateConversationByUser.get(entry.user._id);
                    const preview =
                      getLastMessagePreview(conv) || "Start a conversation";
                    const unread = conv?.unreadCount || 0;

                    return (
                      <li key={entry._id}>
                        <ConversationListItem
                          active={isSelected}
                          title={entry.user.name}
                          preview={preview}
                          unreadCount={unread}
                          avatarName={entry.user.name}
                          avatarSrc={entry.user.profilePicture}
                          onClick={() =>
                            setSearchParams({ userId: entry.user._id })
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Event group chats */}
              <div className="border-t border-slate-100 px-4 pb-1 pt-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Event chats
                </h3>
              </div>
              {events.length === 0 ? (
                <div className="px-4 pb-4 pt-1 text-xs text-slate-500">
                  Create an event or join one to chat with its group.
                </div>
              ) : filteredChatEvents.length === 0 ? (
                <div className="px-4 pb-4 pt-1 text-xs text-slate-500">
                  No event chats match your search.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredChatEvents.map((ev) => {
                    const isSelected = ev._id === selectedEventId;
                    return (
                      <li key={ev._id}>
                        <ConversationListItem
                          active={isSelected}
                          title={ev.title}
                          icon={<Users className="h-4 w-4" aria-hidden="true" />}
                          badge={ev.category}
                          meta={
                            <>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                {formatEventDate(ev.date)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Users className="h-3 w-3" aria-hidden="true" />
                                {ev.participants.length + 1}
                              </span>
                            </>
                          }
                          onClick={() => setSearchParams({ eventId: ev._id })}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}

              {normalizedChatQuery &&
                filteredConnections.length === 0 &&
                filteredChatEvents.length === 0 && (
                  <div className="border-t border-slate-100 p-6 text-center">
                    <p className="text-sm font-bold text-slate-800">
                      No conversations match your search
                    </p>
                    <button
                      type="button"
                      onClick={() => setChatQuery("")}
                      className="mt-3 text-xs font-bold text-orange-600 hover:underline"
                    >
                      Clear search
                    </button>
                  </div>
                )}
            </div>
          )}
        </aside>

        {/* Active Chat Panel */}
        <section
          className={`flex flex-col lg:col-span-8 ${
            hasActiveChat ? "flex" : "hidden lg:flex"
          }`}
        >
          {!hasActiveChat ? (
            <div className="flex flex-1 items-center justify-center p-8">
              <EmptyState
                icon={<MessageSquare className="h-5 w-5" />}
                title="Select a conversation"
                description="Choose a connection or an event on the left to view message history and chat in real time."
              />
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSearchParams({})}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  {selectedUserId ? (
                    <>
                      <Avatar
                        name={selectedPerson?.name}
                        src={selectedPerson?.profilePicture}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-extrabold text-slate-900">
                          {selectedPerson?.name || "Direct Message"}
                        </h2>
                        <p className="text-xs font-medium text-slate-500">
                          Connected · Direct message
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      {selectedEvent?.image ? (
                        <img
                          src={selectedEvent.image}
                          alt={selectedEvent.title}
                          className="h-10 w-10 shrink-0 rounded-full border-2 border-orange-100 object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                          <Users className="h-4 w-4" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-extrabold text-slate-900">
                          {selectedEvent?.title || "Event Group Chat"}
                        </h2>
                        <p className="text-xs font-medium text-slate-500">
                          {conversation?.participants?.length || 0} members
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {selectedUserId ? (
                  selectedPerson && (
                    <Link
                      to={`/users/${selectedPerson._id}`}
                      className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    >
                      View profile
                    </Link>
                  )
                ) : (
                  <Link
                    to={`/events/${selectedEventId}`}
                    className="shrink-0 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                  >
                    View event
                  </Link>
                )}
              </div>

              {chatError && (
                <div className="p-3">
                  <ErrorBanner message={chatError} />
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-orange-50/30 p-4 sm:p-5">
                {loadingChat ? (
                  <div className="flex h-full items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center py-12 text-center">
                    <div>
                      <p className="text-sm font-medium text-slate-800">
                        No messages yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {selectedUserId
                          ? `Start the conversation with ${
                              selectedPerson?.name || "your connection"
                            }!`
                          : "Start the conversation with your event group!"}
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.sender?._id === user?._id;
                    const seenByOthers = msg.readBy.some(
                      (id) => id !== user?._id
                    );

                    return (
                      <div
                        key={msg._id}
                        className={`flex items-end gap-2 ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        {!isMine && (
                          <Avatar
                            name={msg.sender?.name}
                            src={msg.sender?.profilePicture}
                            size="sm"
                          />
                        )}

                        <div
                          className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm ${
                            isMine
                              ? "bg-orange-500 text-white"
                              : "border border-slate-200 bg-white text-slate-900"
                          }`}
                        >
                          {!isMine && (
                            <p className="mb-0.5 text-[11px] font-semibold text-slate-500">
                              {msg.sender?.name || "Member"}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {msg.content}
                          </p>
                          <div
                            className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                              isMine ? "text-orange-100" : "text-slate-400"
                            }`}
                          >
                            <span>{formatMessageTime(msg.createdAt)}</span>
                            {isMine &&
                              (seenByOthers ? (
                                <CheckCheck className="h-3 w-3" />
                              ) : (
                                <Check className="h-3 w-3" />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Typing Indicator */}
              {activeTypingOthers.length > 0 && (
                <div className="border-t border-slate-100 bg-white px-4 py-1.5 text-xs text-slate-500">
                  {activeTypingOthers.map((u) => u.name).join(", ")}{" "}
                  {activeTypingOthers.length === 1 ? "is" : "are"} typing...
                </div>
              )}

              {/* Message Composer */}
              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 sm:px-4"
              >
                <input
                  type="text"
                  maxLength={2000}
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  onBlur={stopTypingIndicator}
                  placeholder="Type a message..."
                  className="block w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending || !conversation}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default Messages;
