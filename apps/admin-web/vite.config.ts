import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

const BASE = process.env.VITE_PUBLIC_BASE || "/aishop/";

export default defineConfig({
  base: BASE,
  plugins: [vue()],
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
      "@haojisong/shared": new URL("../../packages/shared/src/index.ts", import.meta.url).pathname
    }
  },
  server: {
    proxy: {
      "/api": "http://127.0.0.1:3000",
      ...(BASE !== "/" ? { [`${BASE}api`]: "http://127.0.0.1:3000" } : {})
    }
  }
});
