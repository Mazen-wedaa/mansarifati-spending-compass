import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

const base = process.env["VITE_BASE_PATH"] || "/";

export default defineConfig({
  base,
  plugins: [tailwindcss(), tsconfigPaths(), react()],
  css: {
    transformer: "postcss",
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    cssMinify: false,
  },
});
