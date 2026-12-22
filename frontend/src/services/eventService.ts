import api from "./api";
import type { EventCategory, EventItem, UserSummary } from "../types";

export interface EventsListResponse {
  success: boolean;
  count: number;
  events: EventItem[];
  radius?: string;
}

export interface EventDetailResponse {
  success: boolean;
  message?: string;
  event: EventItem;
}

export interface EventParticipantsResponse {
  success: boolean;
  eventId: string;
  eventTitle: string;
  count: number;
  participants: UserSummary[];
}

export interface CreateEventPayload {
  title: string;
  description: string;
  category: EventCategory;
  image?: string;
  address: string;
  /** [longitude, latitude] */
  coordinates: [number, number];
  date: string;
  startTime: string;
  endTime: string;
  maxParticipants: number;
  isPrivate?: boolean;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export const getNearbyEvents = async (
  latitude: number,
  longitude: number
): Promise<EventsListResponse> => {
  const response = await api.get<EventsListResponse>("/events/nearby", {
    params: { latitude, longitude },
  });
  return response.data;
};

export const getAllEvents = async (): Promise<EventsListResponse> => {
  const response = await api.get<EventsListResponse>("/events");
  return response.data;
};

export const getEventById = async (
  id: string
): Promise<EventDetailResponse> => {
  const response = await api.get<EventDetailResponse>(`/events/${id}`);
  return response.data;
};

export const getMyEvents = async (): Promise<EventsListResponse> => {
  const response = await api.get<EventsListResponse>("/events/my-events");
  return response.data;
};

export const getMyJoinedEvents = async (): Promise<EventsListResponse> => {
  const response = await api.get<EventsListResponse>("/events/joined-events");
  return response.data;
};

export const createEvent = async (
  payload: CreateEventPayload
): Promise<EventDetailResponse> => {
  const response = await api.post<EventDetailResponse>("/events", payload);
  return response.data;
};

export const updateEvent = async (
  id: string,
  payload: UpdateEventPayload
): Promise<EventDetailResponse> => {
  const response = await api.put<EventDetailResponse>(`/events/${id}`, payload);
  return response.data;
};

export const cancelEvent = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  const response = await api.delete(`/events/${id}`);
  return response.data;
};

export const getEventParticipants = async (
  id: string
): Promise<EventParticipantsResponse> => {
  const response = await api.get<EventParticipantsResponse>(
    `/events/${id}/participants`
  );
  return response.data;
};

export const leaveEvent = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  const response = await api.delete(`/events/${id}/leave`);
  return response.data;
};
