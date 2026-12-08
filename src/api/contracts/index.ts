// API contracts: the single description of every request and response the
// frontend exchanges with the backend. Zod schemas validate data at runtime
// (at the network boundary) and the TypeScript types are inferred from them,
// so types and validation can't drift apart. docs/api/openapi.json is
// generated from these schemas for the backend team.
export * from "./auth";
export * from "./error";
export * from "./order";
export * from "./product";
