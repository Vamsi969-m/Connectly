import api from "./api";

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  interests?: string[];
}

export interface RegisterResponse {
  success: boolean;
  requiresVerification: boolean;
  message: string;
  email: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified?: boolean;
  };
}

export interface VerifyEmailPayload {
  email: string;
  otp: string;
}

export const registerRequest = async (
  payload: RegisterPayload
): Promise<RegisterResponse> => {
  const response = await api.post<RegisterResponse>("/auth/register", payload);
  return response.data;
};

export const verifyEmailRequest = async (
  payload: VerifyEmailPayload
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/auth/verify-email", payload);
  return response.data;
};

export const resendOtpRequest = async (
  email: string
): Promise<{ success: boolean; message: string }> => {
  const response = await api.post<{ success: boolean; message: string }>(
    "/auth/resend-otp",
    { email }
  );
  return response.data;
};

export const loginRequest = async (
  payload: LoginPayload
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/auth/login", payload);
  return response.data;
};
