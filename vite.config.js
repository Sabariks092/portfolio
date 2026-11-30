import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  // three.js alone is ~600 kB; the original loaded the same libraries from CDNs
  build: { chunkSizeWarningLimit: 1100 }
});
