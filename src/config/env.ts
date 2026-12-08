// Typed, validated environment configuration. Read env vars ONLY through
// this module, never process.env directly, so a missing or malformed value
// fails at startup with a clear message instead of misbehaving later.
//
// Which file Next loads (later ones win):
//   .env  →  .env.development | .env.production  →  .env.local (never committed)
// `next dev` uses .env.development; `next build` / `next start` use
// .env.production. On Vercel, values set in the dashboard override both.
import { z } from "zod";

/** A full URL (https://api.example.com/v1) or a same-origin path (/api). */
const urlOrPath = z
  .string()
  .trim()
  .refine(
    (v) => v.startsWith("/") || URL.canParse(v),
    "must be a URL or a path starting with /",
  )
  .transform((v) => v.replace(/\/+$/, "")); // no trailing slash

const PublicEnvSchema = z.object({
  /** Where the BROWSER sends API requests. Inlined into the client bundle. */
  NEXT_PUBLIC_API_BASE_URL: urlOrPath.default("/api"),
  NEXT_PUBLIC_APP_ENV: z
    .enum(["development", "test", "preview", "production"])
    .default("development"),
});

const ServerEnvSchema = z.object({
  /**
   * Where SERVER code (Server Components, build-time static generation)
   * reads data from. Unset = use the built-in mock data. Set it to the real
   * backend's absolute URL to switch the server side over.
   */
  API_BASE_URL: z
    .url()
    .optional()
    .or(z.literal("").transform(() => undefined)),
  /** Lifetime of mock access tokens issued by the built-in auth routes. */
  AUTH_ACCESS_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(300),
});

function parse<T extends z.ZodType>(
  schema: T,
  values: Record<string, unknown>,
  label: string,
) {
  const result = schema.safeParse(values);
  if (!result.success) {
    throw new Error(
      `Invalid ${label} environment variables:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data as z.infer<T>;
}

// NEXT_PUBLIC_ vars must be referenced literally: Next replaces these exact
// expressions with their values at build time.
export const publicEnv = parse(
  PublicEnvSchema,
  {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
  },
  "public",
);

/** Server-only values. In the browser these are undefined, so only call this in server code. */
export function getServerEnv() {
  return parse(
    ServerEnvSchema,
    {
      API_BASE_URL: process.env.API_BASE_URL,
      AUTH_ACCESS_TOKEN_TTL_SECONDS: process.env.AUTH_ACCESS_TOKEN_TTL_SECONDS,
    },
    "server",
  );
}
