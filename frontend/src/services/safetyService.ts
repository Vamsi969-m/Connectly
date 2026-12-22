import api from "./api";

export type ReportCategory =
  | "harassment"
  | "fake_profile"
  | "spam"
  | "inappropriate_content"
  | "fake_event"
  | "safety_concern"
  | "other";

export interface BlockedUserEntry {
  _id: string;
  blockedUser: {
    _id: string;
    name: string;
    profilePicture?: string;
  } | null;
  reason?: string;
  createdAt?: string;
}

interface BlockedUsersResponse {
  success: boolean;
  blocks: BlockedUserEntry[];
}

export interface CreateReportPayload {
  reportedUser: string;
  category: ReportCategory;
  description: string;
}

export const getBlockedUsers = async (): Promise<BlockedUsersResponse> => {
  const response = await api.get<BlockedUsersResponse>("/safety/blocked");
  return response.data;
};

export const blockUser = async (userId: string, reason?: string) => {
  const response = await api.post(`/safety/block/${userId}`, { reason });
  return response.data;
};

export const unblockUser = async (userId: string) => {
  const response = await api.delete(`/safety/block/${userId}`);
  return response.data;
};

export const createReport = async (payload: CreateReportPayload) => {
  const response = await api.post("/safety/report", payload);
  return response.data;
};
