import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Org site: served from the root of https://kkk-trading.github.io
export default defineConfig({
  plugins: [react()],
  base: "/",
  build: { sourcemap: false, chunkSizeWarningLimit: 1200 },
});
