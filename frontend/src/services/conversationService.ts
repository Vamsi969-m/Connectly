import api from "./api";
import type { ConversationItem } from "../types";

export interface EventConversationResponse {
  success: boolean;
  conversation: ConversationItem;
}

export interface ConversationListResponse {
  success: boolean;
  count: number;
  conversations: ConversationItem[];
}

export const getMyConversations =
  async (): Promise<ConversationListResponse> => {
    const response = await api.get<ConversationListResponse>("/conversations");
    return response.data;
  };

export const getPrivateConversation = async (
  userId: string
): Promise<EventConversationResponse> => {
  const response = await api.post<EventConversationResponse>(
    `/conversations/private/${userId}`
  );
  return response.data;
};

export const getEventConversation = async (
  eventId: string
): Promise<EventConversationResponse> => {
  const response = await api.get<EventConversationResponse>(
    `/conversations/events/${eventId}`
  );
  return response.data;
};
