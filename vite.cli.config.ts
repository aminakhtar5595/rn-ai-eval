import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/cli.ts"),
      formats: ["es"],
      fileName: () => "cli.js",
    },
    rollupOptions: {
      external: [/^node:/],
    },
    emptyOutDir: false,
    copyPublicDir: false,
  },
  plugins: [
    {
      name: "cli-shebang",
      generateBundle(_options, bundle) {
        const cli = bundle["cli.js"];
        if (cli && cli.type === "chunk" && !cli.code.startsWith("#!")) {
          cli.code = `#!/usr/bin/env node\n${cli.code}`;
        }
      },
    },
  ],
});
