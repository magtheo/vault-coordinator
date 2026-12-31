import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The review preview is its own page and bundle: no service worker, and the
// main app's build is unaffected.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  server: { port: 5174, proxy: { "/api": "http://127.0.0.1:8656" } },
  build: { outDir: "dist-review", emptyOutDir: true, rollupOptions: { input: "review.html" } },
});
