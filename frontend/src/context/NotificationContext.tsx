import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notificationService";
import { getApiErrorMessage } from "../services/api";
import type { NotificationItem } from "../types";
import { useAuth } from "./AuthContext";
import { useSocket } from "./SocketContext";
import { playNotificationSound } from "../utils/playNotificationSound";

const SOUND_PREF_KEY = "connectly_notification_sound";

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  page: number;
  hasMore: boolean;
  loadingMore: boolean;
  soundEnabled: boolean;
  toggleSound: () => void;
  refreshNotifications: () => Promise<void>;
  clearNotifications: () => void;
  loadMoreNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const NotificationContext =
  createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { isAuthenticated, user } = useAuth();
  const { socket } = useSocket();
  const userId = user?._id || null;

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    const stored = localStorage.getItem(SOUND_PREF_KEY);
    return stored === null ? true : stored === "true";
  });

  const seenNotificationIds = useRef(new Set<string>());
  const requestIdRef = useRef(0);
  const hasLoadedInitialRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(SOUND_PREF_KEY, String(next));
      return next;
    });
  }, []);

  const clearNotifications = useCallback(() => {
    requestIdRef.current += 1;
    hasLoadedInitialRef.current = false;
    setNotifications([]);
    setUnreadCount(0);
    setError(null);
    setLoading(false);
    setPage(1);
    setHasMore(false);
    setLoadingMore(false);
    seenNotificationIds.current.clear();
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated || !userId) {
      return;
    }

    const currentRequestId = ++requestIdRef.current;

    try {
      setLoading((prev) => (hasLoadedInitialRef.current ? prev : true));
      setError(null);

      const response = await getMyNotifications(1, 20);
      if (currentRequestId !== requestIdRef.current) return;

      const fetched = response.notifications || [];
      setNotifications(fetched);
      setUnreadCount(response.unreadCount || 0);
      setPage(1);
      setHasMore(response.pagination?.hasMore ?? false);
      seenNotificationIds.current = new Set(fetched.map((item) => item._id));
      hasLoadedInitialRef.current = true;
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;
      console.error("Failed to load notifications:", err);
      setError(
        getApiErrorMessage(err, "Unable to load notifications. Please try again.")
      );
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [isAuthenticated, userId]);

  const loadMoreNotifications = useCallback(async () => {
    if (!isAuthenticated || !userId || loadingMore || !hasMore) return;

    const currentRequestId = requestIdRef.current;

    try {
      setLoadingMore(true);

      const nextPage = page + 1;
      const response = await getMyNotifications(nextPage, 20);
      if (currentRequestId !== requestIdRef.current) return;

      const incoming = response.notifications || [];

      setNotifications((previous) => {
        const existingIds = new Set(previous.map((item) => item._id));
        const newItems = incoming.filter((item) => !existingIds.has(item._id));
        newItems.forEach((item) => seenNotificationIds.current.add(item._id));
        return [...previous, ...newItems];
      });

      setPage(nextPage);
      setHasMore(response.pagination?.hasMore ?? false);
      if (typeof response.unreadCount === "number") {
        setUnreadCount(response.unreadCount);
      }
    } catch (err) {
      console.error("Failed to load more notifications:", err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoadingMore(false);
      }
    }
  }, [isAuthenticated, userId, loadingMore, hasMore, page]);

  // Reset state on logout/account switch and load notifications once authenticated
  useEffect(() => {
    if (!isAuthenticated || !userId) {
      queueMicrotask(() => {
        clearNotifications();
      });
      return;
    }

    queueMicrotask(() => {
      clearNotifications();
      void refreshNotifications();
    });
  }, [isAuthenticated, userId, clearNotifications, refreshNotifications]);

  // Refresh when tab returns to focus (authenticated users only)
  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshNotifications();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isAuthenticated, userId, refreshNotifications]);

  // Listen for real-time notifications and re-sync missed ones on socket reconnect
  useEffect(() => {
    if (!socket || !isAuthenticated || !userId) return;

    const handleNewNotification = (notification: NotificationItem) => {
      if (seenNotificationIds.current.has(notification._id)) {
        return;
      }

      seenNotificationIds.current.add(notification._id);
      setNotifications((previous) => {
        if (previous.some((item) => item._id === notification._id)) {
          return previous;
        }
        return [notification, ...previous];
      });

      if (!notification.isRead) {
        setUnreadCount((previous) => previous + 1);
        if (soundEnabledRef.current) {
          playNotificationSound();
        }
      }
    };

    const handleReconnectSync = () => {
      if (hasLoadedInitialRef.current) {
        void refreshNotifications();
      }
    };

    socket.on("new_notification", handleNewNotification);
    socket.on("connect", handleReconnectSync);

    return () => {
      socket.off("new_notification", handleNewNotification);
      socket.off("connect", handleReconnectSync);
    };
  }, [socket, isAuthenticated, userId, refreshNotifications]);

  const markAsRead = useCallback(
    async (id: string) => {
      const existing = notifications.find((item) => item._id === id);
      if (!existing || existing.isRead) return;

      try {
        await markNotificationAsRead(id);

        setNotifications((previous) =>
          previous.map((item) =>
            item._id === id ? { ...item, isRead: true } : item
          )
        );
        setUnreadCount((previous) => Math.max(0, previous - 1));
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
        setError(
          getApiErrorMessage(err, "Unable to update notification. Please try again.")
        );
      }
    },
    [notifications]
  );

  const markAllAsRead = useCallback(async () => {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
      setError(
        getApiErrorMessage(err, "Unable to update notifications. Please try again.")
      );
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        error,
        page,
        hasMore,
        loadingMore,
        soundEnabled,
        toggleSound,
        refreshNotifications,
        clearNotifications,
        loadMoreNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotificationContext = () => {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotificationContext must be used inside NotificationProvider"
    );
  }

  return context;
};
