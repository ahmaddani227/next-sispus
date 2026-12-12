
import { defineConfig } from "vitest/config";
import path from "node:path";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@prisma-client": path.resolve(
        __dirname,
        "prisma/generated/prisma/client"
      ),
    },
  },
  test: {
    environment: "node",
    clearMocks: true,
    include: [
      "tests/unit/**/*.test.{ts,tsx}",
      "tests/integration/**/*.test.{ts,tsx}",
    ],
    exclude: ["node_modules/**", "tests/e2e/**"],
  },
});
