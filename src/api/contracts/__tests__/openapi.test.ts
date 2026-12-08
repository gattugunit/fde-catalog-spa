// Contract check: docs/api/openapi.json must match the Zod contracts.
// After changing a contract, run `npm run openapi` and commit the result.
import { globSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildOpenApiDocument } from "../openapi";

const FILE = path.resolve(process.cwd(), "docs/api/openapi.json");

describe("OpenAPI document", () => {
  const document = buildOpenApiDocument();
  const generated = `${JSON.stringify(document, null, 2)}\n`;

  it("is up to date with the Zod contracts", () => {
    if (process.env.UPDATE_OPENAPI) writeFileSync(FILE, generated);
    expect(readFileSync(FILE, "utf8")).toBe(generated);
  });

  it("only references schemas that exist", () => {
    const refs = [
      ...generated.matchAll(/"#\/components\/schemas\/(\w+)"/g),
    ].map(([, name]) => name!);
    const defined = Object.keys(document.components.schemas);
    expect(refs.filter((name) => !defined.includes(name))).toEqual([]);
  });

  it("documents every API route the app implements", () => {
    // src/app/api/orders/[id]/route.ts → /orders/{id}
    const implemented = globSync("src/app/api/**/route.ts")
      .map((file) =>
        file
          .replace(/^src\/app\/api/, "")
          .replace(/\/route\.ts$/, "")
          .replace(/\[(\w+)\]/g, "{$1}"),
      )
      .sort();
    expect(Object.keys(document.paths).sort()).toEqual(implemented);
  });
});
