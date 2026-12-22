export interface UserSummary {
  _id: string;
  name: string;
  profilePicture?: string;
  bio?: string;
  interests?: string[];
}

export interface User extends UserSummary {
  email?: string;
  emailVerified?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type EventCategory =
  | "Sports"
  | "Technology"
  | "Education"
  | "Entertainment"
  | "Travel"
  | "Fitness"
  | "Social"
  | "Other";

export type EventStatus = "upcoming" | "ongoing" | "completed" | "cancelled";

export interface EventLocation {
  address: string;
  coordinates: {
    type: "Point";
    /** GeoJSON order: [longitude, latitude] */
    coordinates: [number, number];
  };
}

export interface EventItem {
  _id: string;
  title: string;
  description: string;
  category: EventCategory;
  image?: string;
  organizer: UserSummary | string;
  location: EventLocation;
  date: string;
  startTime: string;
  endTime: string;
  maxParticipants: number;
  participants: Array<UserSummary | string>;
  isPrivate: boolean;
  status: EventStatus;
  distance?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type JoinRequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled";

export interface JoinRequestItem {
  _id: string;
  event:
    | string
    | {
        _id: string;
        title: string;
        category?: EventCategory;
        image?: string;
        date?: string;
        startTime?: string;
        endTime?: string;
        location?: EventLocation;
        organizer?: UserSummary;
        status?: EventStatus;
      };
  user: string | UserSummary;
  message?: string;
  status: JoinRequestStatus;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ConversationLastMessage {
  _id: string;
  content: string;
  sender?: string | { _id?: string; name?: string };
  createdAt?: string;
  messageType?: "text" | "image";
}

export interface ConversationItem {
  _id: string;
  type: "private" | "event_group";
  participants: UserSummary[];
  event?: string | null;
  lastMessage?: string | ConversationLastMessage | null;
  unreadCount?: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MessageItem {
  _id: string;
  conversation: string;
  sender: UserSummary;
  content: string;
  messageType: "text" | "image";
  attachment?: string;
  isDeleted: boolean;
  readBy: string[];
  createdAt: string;
  updatedAt?: string;
}

export type NotificationType =
  | "join_request"
  | "request_accepted"
  | "request_rejected"
  | "participant_left"
  | "event_updated"
  | "event_cancelled";

export interface NotificationItem {
  _id: string;
  recipient: string;
  sender: UserSummary | null;
  type: NotificationType | string;
  title: string;
  message: string;
  relatedEvent?: {
    _id: string;
    title: string;
    image?: string;
    date?: string;
  } | null;
  isRead: boolean;
  createdAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}
