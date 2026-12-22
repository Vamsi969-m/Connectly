import api from "./api";
import type { MessageItem } from "../types";

export interface GetMessagesResponse {
  success: boolean;
  count: number;
  messages: MessageItem[];
}

export interface SendMessageResponse {
  success: boolean;
  message: string;
  data: MessageItem;
}

export const getMessages = async (
  conversationId: string
): Promise<GetMessagesResponse> => {
  const response = await api.get<GetMessagesResponse>(
    `/messages/${conversationId}`
  );
  return response.data;
};

export const sendMessageRest = async (
  conversationId: string,
  content: string
): Promise<SendMessageResponse> => {
  const response = await api.post<SendMessageResponse>(
    `/messages/${conversationId}`,
    { content }
  );
  return response.data;
};
