/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/index.ts"),
      formats: ["es"],
      fileName: () => "index.js",
    },
    emptyOutDir: true,
    copyPublicDir: false,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
