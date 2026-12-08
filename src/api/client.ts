import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { z } from "zod";
import { publicEnv } from "@/config/env";

/** Client-side error codes, in addition to the API's own (contracts/error.ts). */
export type ClientErrorCode = "network_error" | "timeout" | "invalid_response";

/**
 * The ONE error type the UI ever sees from the API layer, whatever went
 * wrong: HTTP error, no network, timeout or an unexpected response shape.
 * Components show `message`; logic branches on `status` / `code`.
 */
export class ApiError extends Error {
  status: number;
  code: string;
  issues?: unknown;
  constructor(
    message: string,
    status: number,
    code = "internal_error",
    issues?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

// NEXT_PUBLIC_* vars are inlined into the client bundle at build time.
// Never put secrets in them; anything NEXT_PUBLIC_ is visible to users.
const baseURL = publicEnv.NEXT_PUBLIC_API_BASE_URL;

// The access token lives in memory only. AuthContext also saves it so a page
// reload stays signed in; the refresh token is in an httpOnly cookie that
// this code never sees.
let accessToken: string | null = null;

export function setAuthToken(token: string | null) {
  accessToken = token;
}

type TokenListener = (token: string) => void;
const tokenListeners = new Set<TokenListener>();

/** Lets AuthContext save a token that the interceptor refreshed. */
export function onAccessTokenRefreshed(listener: TokenListener) {
  tokenListeners.add(listener);
  return () => void tokenListeners.delete(listener);
}

export const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  // Send the httpOnly refresh cookie when the API is on another origin.
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// A bare instance for the refresh call: no interceptors, so a failing
// refresh can't trigger another refresh (infinite loop).
const refreshClient = axios.create({
  baseURL,
  timeout: 10000,
  withCredentials: true,
});

// Single flight: if five requests fail with 401 at once, they all wait for
// ONE refresh instead of firing five (which, with refresh-token rotation,
// would also invalidate each other).
let refreshInFlight: Promise<string> | null = null;

export function refreshAccessToken(): Promise<string> {
  refreshInFlight ??= refreshClient
    .post<{ accessToken: string }>("/auth/refresh")
    .then(({ data }) => {
      accessToken = data.accessToken;
      tokenListeners.forEach((listener) => listener(data.accessToken));
      return data.accessToken;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

// Request Interceptor: Automatically inject Authorization header
apiClient.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

type ErrorBody = { message?: string; code?: string; issues?: unknown };

/** Normalise any Axios failure into an ApiError. */
export function toApiError(error: AxiosError<ErrorBody>): ApiError {
  if (error.code === AxiosError.ECONNABORTED || error.code === "ETIMEDOUT") {
    return new ApiError(
      "The server took too long to respond. Please try again.",
      0,
      "timeout",
    );
  }
  if (!error.response) {
    return new ApiError(
      "Can't reach the server. Check your connection and try again.",
      0,
      "network_error",
    );
  }
  const { status, data } = error.response;
  return new ApiError(
    data?.message || error.message || "Something went wrong. Please try again.",
    status,
    data?.code ?? (status >= 500 ? "internal_error" : "unknown"),
    data?.issues,
  );
}

/**
 * Validate a response body against its contract. A backend that changes a
 * field's name or type fails HERE, with a clear error, instead of as
 * `undefined` deep inside a component.
 */
export function parseResponse<T extends z.ZodType>(
  schema: T,
  data: unknown,
): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(
      "API response did not match its contract",
      result.error.issues,
    );
    throw new ApiError(
      "The server sent an unexpected response.",
      0,
      "invalid_response",
      result.error.issues,
    );
  }
  return result.data;
}

// Response Interceptor: refresh-and-retry on 401, normalise every error.
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorBody>) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    const shouldRefresh =
      status === 401 &&
      original !== undefined &&
      !original._retried && // only once per request
      !original.url?.startsWith("/auth/") && // login itself failing ≠ expiry
      accessToken !== null; // a guest has nothing to refresh

    if (shouldRefresh) {
      original._retried = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return await apiClient(original); // replay the original request
      } catch (refreshError) {
        // A replayed request failing for a non-auth reason (500, 409...)
        // has already been turned into an ApiError: pass it through.
        if (refreshError instanceof ApiError && refreshError.status !== 401) {
          throw refreshError;
        }
        window.dispatchEvent(new Event("auth:unauthorized"));
        throw new ApiError(
          "Your session has expired. Please sign in again.",
          401,
          "refresh_failed",
        );
      }
    }

    // A wrong password on /auth/login is not an expired session.
    if (status === 401 && !original?.url?.startsWith("/auth/")) {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    return Promise.reject(toApiError(error));
  },
);
