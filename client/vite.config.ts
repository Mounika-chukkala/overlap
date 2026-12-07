import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: process.env.PAGES === "1" ? "/overlap/" : "/",
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(here, "..") },
  },
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:4000" },
  },
});
