import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  build: { chunkSizeWarningLimit: 800 }, // the 3D mascots (three.js) load as a separate chunk
  plugins: [react(), tailwindcss()],
  test: { environment: "jsdom", setupFiles: "./src/test-setup.js" },
});
