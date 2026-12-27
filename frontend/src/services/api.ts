import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

// VITE_API_URL is the Render backend URL, for example
// https://connectly-backend.onrender.com. Remove trailing slashes so
// requests do not contain a double slash.
const rawApiBaseUrl = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? "https://connectly-5myl.onrender.com"
    : "http://localhost:5000")
).trim();

export const API_BASE_URL = rawApiBaseUrl.replace(/\/+$/, "");

export const TOKEN_STORAGE_KEY = "token";

type NetworkListener = (pendingRequests: number) => void;

type TrackedConfig = InternalAxiosRequestConfig & {
  _networkTracked?: boolean;
  _rateLimitRetries?: number;
};

let onUnauthorizedCallback: (() => void) | null = null;
const networkListeners = new Set<NetworkListener>();
let pendingRequests = 0;

export const registerUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorizedCallback = handler;
};

export const subscribeToNetworkActivity = (listener: NetworkListener) => {
  networkListeners.add(listener);
  listener(pendingRequests);
  return () => {
    networkListeners.delete(listener);
  };
};

const notifyNetworkListeners = () => {
  networkListeners.forEach((listener) => listener(pendingRequests));
};

const startRequest = (config: InternalAxiosRequestConfig) => {
  (config as TrackedConfig)._networkTracked = true;
  pendingRequests += 1;
  notifyNetworkListeners();
};

const finishRequest = (config?: InternalAxiosRequestConfig) => {
  const tracked = config as TrackedConfig | undefined;
  if (!tracked?._networkTracked) return;
  tracked._networkTracked = false;
  pendingRequests = Math.max(0, pendingRequests - 1);
  notifyNetworkListeners();
};

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    startRequest(config);

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    finishRequest(error?.config);
    return Promise.reject(error);
  }
);

const MAX_RATE_LIMIT_RETRIES = 2;
const MAX_RETRY_DELAY_MS = 15_000;

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });

const getRateLimitDelay = (error: AxiosError, attempt: number): number => {
  const retryAfter = Number(error.response?.headers?.["retry-after"]);
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    return Math.min(retryAfter * 1000, MAX_RETRY_DELAY_MS);
  }
  return Math.min(1000 * 2 ** attempt, 8000);
};

api.interceptors.response.use(
  (response) => {
    finishRequest(response.config);
    return response;
  },
  async (error: AxiosError) => {
    const config = error?.config as TrackedConfig | undefined;
    finishRequest(config);

    const status = error?.response?.status;
    const requestUrl: string = config?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register") ||
      requestUrl.includes("/auth/verify-email") ||
      requestUrl.includes("/auth/resend-otp");

    // An unverified account is rejected with 403 EMAIL_NOT_VERIFIED. Keep the
    // session handling on 401, and also end a session when exactly that code
    // comes back for a protected request.
    const errorData = error?.response?.data as { code?: string } | undefined;
    const notVerified = errorData?.code === "EMAIL_NOT_VERIFIED";

    if (
      (status === 401 || (status === 403 && !isAuthEndpoint && notVerified)) &&
      !isAuthEndpoint &&
      onUnauthorizedCallback
    ) {
      onUnauthorizedCallback();
    }

    // Retry safe GET requests after a short wait when the server is rate limited.
    const method = (config?.method || "get").toLowerCase();
    const attempt = config?._rateLimitRetries || 0;

    if (
      status === 429 &&
      config &&
      method === "get" &&
      attempt < MAX_RATE_LIMIT_RETRIES
    ) {
      config._rateLimitRetries = attempt + 1;
      await wait(getRateLimitDelay(error, attempt));
      return api.request(config);
    }

    return Promise.reject(error);
  }
);

export const isUnauthorizedError = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 401;

export const getApiErrorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string => {
  if (axios.isAxiosError(error)) {
    const serverMessage = error.response?.data?.message;
    if (typeof serverMessage === "string" && serverMessage.trim()) {
      return serverMessage;
    }
    if (error.response?.status === 429) {
      return "Too many requests. Please wait a moment and try again.";
    }
    if (error.code === "ECONNABORTED") {
      return "The server is taking too long to respond. Please try again.";
    }
    if (error.message === "Network Error") {
      return "Unable to reach the server. Please check your connection.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
};

export default api;
