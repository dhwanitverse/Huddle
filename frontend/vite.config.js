import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          material: ["@mui/material", "@emotion/react", "@emotion/styled"],
          react: ["react", "react-dom", "react-router-dom"],
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": process.env.HUDDLE_API_TARGET || "http://127.0.0.1:4000",
      "/uploads": process.env.HUDDLE_API_TARGET || "http://127.0.0.1:4000",
    },
  },
});
