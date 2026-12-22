import api from "./api";
import type { UserSummary } from "../types";

export type PersonConnectionStatus =
  | "none"
  | "pending_sent"
  | "pending_received"
  | "accepted";

export interface DiscoverPerson extends UserSummary {
  createdAt?: string;
  connectionStatus: PersonConnectionStatus;
  connectionId: string | null;
  mutualConnections: number;
}

export interface ConnectionEntry {
  _id: string;
  user: UserSummary;
  connectedAt?: string;
  createdAt?: string;
}

export interface DiscoverPeopleResponse {
  success: boolean;
  count: number;
  people: DiscoverPerson[];
}

export interface MyConnectionsResponse {
  success: boolean;
  connections: ConnectionEntry[];
  incomingRequests: ConnectionEntry[];
  outgoingRequests: ConnectionEntry[];
}

export const discoverPeople = async (): Promise<DiscoverPeopleResponse> => {
  const response = await api.get<DiscoverPeopleResponse>(
    "/connections/discover"
  );
  return response.data;
};

export const getMyConnections = async (): Promise<MyConnectionsResponse> => {
  const response = await api.get<MyConnectionsResponse>("/connections");
  return response.data;
};

export const sendConnectionRequest = async (userId: string) => {
  const response = await api.post(`/connections/request/${userId}`);
  return response.data;
};

export const respondToConnectionRequest = async (
  connectionId: string,
  status: "accepted" | "rejected"
) => {
  const response = await api.patch(`/connections/${connectionId}/respond`, {
    status,
  });
  return response.data;
};

export const cancelConnectionRequest = async (connectionId: string) => {
  const response = await api.patch(`/connections/${connectionId}/cancel`);
  return response.data;
};

export const removeConnection = async (connectionId: string) => {
  const response = await api.delete(`/connections/${connectionId}`);
  return response.data;
};
