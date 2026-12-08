# 0005: Short-lived access token + httpOnly refresh cookie

**Status:** Accepted

## Context

A token readable by JavaScript can be stolen by any XSS bug. A long-lived
one stays useful to an attacker for a long time.

## Decision

- Login returns a short-lived access token (5 minutes) in the body. The
  client sends it as `Authorization: Bearer`.
- The refresh token is an `HttpOnly; Secure; SameSite=Strict` cookie scoped
  to `/api/auth`, rotated on every refresh, cleared by logout.
- The Axios interceptor refreshes once per failed request (single flight)
  and replays it; if refresh fails the user is signed out.
- The access token is saved in localStorage so a reload stays signed in.

## Consequences

- A leaked access token is useful for minutes, and the refresh token can't
  be read by scripts at all.
- The server can't see the session on page requests, so route guards run in
  the browser. Moving the access token to memory only, and the guard to
  `proxy.ts` with a session cookie, is the next hardening step.
- With the backend on another origin, it must allow credentials (CORS) and
  set the cookie for its own domain.
