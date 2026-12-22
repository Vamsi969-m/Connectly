import api from "./api";
import type { JoinRequestItem } from "../types";

export interface JoinRequestsResponse {
  success: boolean;
  count: number;
  requests: JoinRequestItem[];
}

export interface JoinRequestActionResponse {
  success: boolean;
  message: string;
  joinRequest: JoinRequestItem;
  participantCount?: number;
}

export const getMyJoinRequests = async (): Promise<JoinRequestsResponse> => {
  const response = await api.get<JoinRequestsResponse>("/events/my-requests");
  return response.data;
};

export const createJoinRequest = async (
  eventId: string,
  message?: string
): Promise<JoinRequestActionResponse> => {
  const response = await api.post<JoinRequestActionResponse>(
    `/events/${eventId}/join-requests`,
    message ? { message } : {}
  );
  return response.data;
};

export const getOrganizerPendingRequests =
  async (): Promise<JoinRequestsResponse> => {
    const response = await api.get<JoinRequestsResponse>(
      "/events/pending-requests"
    );
    return response.data;
  };

export const getEventJoinRequests = async (
  eventId: string
): Promise<JoinRequestsResponse> => {
  const response = await api.get<JoinRequestsResponse>(
    `/events/${eventId}/join-requests`
  );
  return response.data;
};

export const reviewJoinRequest = async (
  eventId: string,
  requestId: string,
  status: "accepted" | "rejected"
): Promise<JoinRequestActionResponse> => {
  const response = await api.patch<JoinRequestActionResponse>(
    `/events/${eventId}/join-requests/${requestId}`,
    { status }
  );
  return response.data;
};

export const cancelJoinRequest = async (
  requestId: string
): Promise<JoinRequestActionResponse> => {
  const response = await api.patch<JoinRequestActionResponse>(
    `/events/join-requests/${requestId}/cancel`
  );
  return response.data;
};
