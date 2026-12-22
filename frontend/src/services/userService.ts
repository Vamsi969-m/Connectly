import api from "./api";
import type { User } from "../types";

export interface UserResponse {
  success: boolean;
  message?: string;
  user: User;
}

export interface UpdateProfilePayload {
  name?: string;
  bio?: string;
  interests?: string[];
  profilePicture?: string;
}

export const getMyProfile = async (): Promise<UserResponse> => {
  const response = await api.get<UserResponse>("/users/me");
  return response.data;
};

export const updateMyProfile = async (
  payload: UpdateProfilePayload
): Promise<UserResponse> => {
  const response = await api.put<UserResponse>("/users/me", payload);
  return response.data;
};

export const getPublicProfile = async (
  userId: string
): Promise<UserResponse> => {
  const response = await api.get<UserResponse>(`/users/${userId}`);
  return response.data;
};

export const changeMyPassword = async (payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; message: string }> => {
  const response = await api.put<{ success: boolean; message: string }>(
    "/users/me/password",
    payload
  );
  return response.data;
};

export const deleteMyAccount = async (): Promise<{
  success: boolean;
  message: string;
}> => {
  const response = await api.delete<{ success: boolean; message: string }>(
    "/users/me"
  );
  return response.data;
};
