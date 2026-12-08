## What and why

<!-- What does this change, and why is it needed? Link the issue/assignment. -->

## How to test

<!-- Steps a reviewer can follow, or the tests that cover it. -->

## Checklist

- [ ] Commits follow Conventional Commits (`feat:`, `fix:`, `docs:` ...)
- [ ] Tests added or updated; `npm run test:coverage` passes
- [ ] `npm run lint` and `npm run typecheck` pass
- [ ] UI changes checked on mobile width and with the keyboard
- [ ] API contract changed? Ran `npm run openapi` and committed `docs/api/openapi.json`
- [ ] New env variable? Added to `src/config/env.ts` and `.env.example`
- [ ] Architecture decision? Added an ADR in `docs/adr`
