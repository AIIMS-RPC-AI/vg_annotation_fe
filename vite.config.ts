import federation from "@originjs/vite-plugin-federation";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    federation({
      name: "vg_annotation_fe",
      filename: "remoteEntry.js",
      // `./manifest` is the ONLY thing the host can import.
      exposes: { "./manifest": "./src/manifest.tsx" },
      shared: ["react", "react-dom", "react-i18next"],
    }),
    react(),
  ],
  build: {
    target: "esnext",
    minify: true,
    cssCodeSplit: false,
    modulePreload: { polyfill: false },
    rollupOptions: {
      external: [],
      input: { main: "./index.html" },
      output: { format: "esm" },
    },
  },
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  preview: {
    port: 5274,
    host: "127.0.0.1",
    strictPort: true,
    cors: true,
    allowedHosts: true,
  },
});
