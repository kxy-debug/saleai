import uniPlugin from "@dcloudio/vite-plugin-uni";
import { defineConfig } from "vite";

const uni = typeof uniPlugin === "function" ? uniPlugin : uniPlugin.default;

export default defineConfig({
  base: process.env.VITE_PUBLIC_BASE || "/",
  plugins: [uni()]
});
