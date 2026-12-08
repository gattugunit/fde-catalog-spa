import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: [
        "src/features/cart/**/*.{ts,tsx}",
        "src/features/checkout/**/*.{ts,tsx}",
        "src/features/catalog/**/*.{ts,tsx}",
        "src/features/auth/**/*.{ts,tsx}",
        "src/features/orders/**/*.{ts,tsx}",
        "src/components/**/*.{ts,tsx}",
        "src/api/**/*.{ts,tsx}",
        "src/lib/**/*.{ts,tsx}",
        "src/services/**/*.{ts,tsx}",
        "src/config/**/*.{ts,tsx}",
        "src/server/**/*.{ts,tsx}",
        "src/hooks/**/*.{ts,tsx}",
        "src/app/(shop)/products/**/*.{ts,tsx}",
      ],
      exclude: ["**/*.d.ts", "**/types/**", "**/*.test.{ts,tsx}"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
});
