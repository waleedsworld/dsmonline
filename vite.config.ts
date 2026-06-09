import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Modern baseline: skip legacy transpilation for smaller, faster output.
    target: "es2020",
    cssCodeSplit: true,
    // Split heavy dependencies into their own chunks so the initial
    // payload stays lean and 3D assets only load when they're needed.
    rollupOptions: {
      output: {
        manualChunks: {
          "vendor-three": ["three", "@google/model-viewer"],
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-charts": ["recharts"],
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
  // Strip console/debugger noise from production bundles.
  esbuild: {
    drop: mode === "production" ? ["console", "debugger"] : [],
  },
}));
