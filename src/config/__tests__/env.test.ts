import { describe, it, expect, vi, afterEach } from "vitest";

describe("environment config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses safe defaults when nothing is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined as unknown as string);
    vi.stubEnv("API_BASE_URL", "");
    const { publicEnv, getServerEnv } = await import("../env");
    expect(publicEnv.NEXT_PUBLIC_API_BASE_URL).toBe("/api");
    expect(getServerEnv()).toMatchObject({
      API_BASE_URL: undefined,
      AUTH_ACCESS_TOKEN_TTL_SECONDS: expect.any(Number),
    });
  });

  it("accepts a real backend URL and strips the trailing slash", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.com/v1/");
    const { publicEnv } = await import("../env");
    expect(publicEnv.NEXT_PUBLIC_API_BASE_URL).toBe(
      "https://api.example.com/v1",
    );
  });

  it("fails fast with a readable message on a bad value", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "api.example.com");
    await expect(import("../env")).rejects.toThrow(
      /Invalid public environment variables[\s\S]*NEXT_PUBLIC_API_BASE_URL/,
    );
  });

  it("rejects a server API_BASE_URL that isn't a URL", async () => {
    vi.stubEnv("API_BASE_URL", "not a url");
    const { getServerEnv } = await import("../env");
    expect(() => getServerEnv()).toThrow(/API_BASE_URL/);
  });
});
