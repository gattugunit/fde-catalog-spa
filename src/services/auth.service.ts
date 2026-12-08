import { apiClient, parseResponse } from "@/api/client";
import {
  LoginResponseSchema,
  type LoginRequest,
  type LoginResponse,
} from "@/api/contracts";

// Token refresh is NOT here: it's a transport concern, handled by the Axios
// interceptor in src/api/client.ts so every request benefits from it.
export const authService = {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post("/auth/login", credentials);
    return parseResponse(LoginResponseSchema, data);
  },

  /** Clears the httpOnly refresh cookie (JavaScript can't). */
  async logout(): Promise<void> {
    await apiClient.post("/auth/logout");
  },
};
