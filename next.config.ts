import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// Content-Security-Policy: limits where scripts, styles, images and requests may
// come from, so an injected <script> (XSS) can't load or exfiltrate anything.
// Next's hydration uses inline scripts, hence 'unsafe-inline' for scripts; a
// stricter nonce-based policy needs per-request rendering via proxy.ts.
// Dev mode (HMR, React refresh) also needs eval, so the policy is prod-only.
// Vercel injects its comments/feedback toolbar (from vercel.live) into
// preview deployments only. VERCEL_ENV is set by Vercel at build time, so
// production and local builds keep the strict policy below unchanged.
const isVercelPreview = process.env.VERCEL_ENV === "preview";
const vercelToolbar = {
  script: ["https://vercel.live"],
  style: ["https://vercel.live"],
  img: ["https://vercel.live", "https://vercel.com"],
  font: ["https://vercel.live", "https://assets.vercel.com"],
  connect: ["https://vercel.live", "wss://ws-us3.pusher.com"],
  frame: ["https://vercel.live"],
};
const allow = (key: keyof typeof vercelToolbar) =>
  isVercelPreview ? ` ${vercelToolbar[key].join(" ")}` : "";

// When the browser talks to a backend on another origin, allow requests to it.
// A relative base URL (the built-in mock API at /api) is already 'self'.
const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const apiOrigin = URL.canParse(apiBase) ? ` ${new URL(apiBase).origin}` : "";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${allow("script")}`,
  `style-src 'self' 'unsafe-inline'${allow("style")}`,
  `img-src 'self' data: blob:${allow("img")}`, // next/image serves remote images via /_next/image
  `font-src 'self'${allow("font")}`, // next/font self-hosts the font
  `connect-src 'self'${apiOrigin}${allow("connect")}`,
  `frame-src ${isVercelPreview ? vercelToolbar.frame.join(" ") : "'none'"}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  images: {
    // next/image only optimises images from hosts listed here.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "picsum.photos" },
    ],
  },
  async headers() {
    if (!isProd) return [];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
