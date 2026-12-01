import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@prisma-client": path.resolve(__dirname, "prisma/generated/prisma/client"),
    },
  },
  test: { environment: "node", include: ["src/**/*.test.ts"], clearMocks: false },
});
