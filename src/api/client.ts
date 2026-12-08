import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// NEXT_PUBLIC_* vars are inlined into the client bundle at build time.
// Never put secrets in them; anything NEXT_PUBLIC_ is visible to users.
const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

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
  headers: {
    "Content-Type": "application/json",
  },
});

// A bare instance for the refresh call: no interceptors, so a failing
// refresh can't trigger another refresh (infinite loop).
const refreshClient = axios.create({ baseURL, timeout: 10000 });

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

const toApiError = (error: AxiosError<{ message?: string }>) =>
  new ApiError(
    error.response?.data?.message ||
      error.message ||
      "An unexpected network error occurred",
    error.response?.status ?? 500,
  );

// Response Interceptor: refresh-and-retry on 401, normalise every error.
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {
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
        );
      }
    }

    if (status === 401) {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    return Promise.reject(toApiError(error));
  },
);
