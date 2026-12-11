import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

const base = process.env["VITE_BASE_PATH"] || "/";

export default defineConfig({
  base,
  plugins: [tsconfigPaths(), react()],
  css: {
    transformer: "postcss",
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    cssMinify: false,
  },
});
