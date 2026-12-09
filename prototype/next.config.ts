import type { NextConfig } from "next";
import path from "node:path";

// Статичный сайт для GitHub Pages: NEXT_PUBLIC_BASE_PATH=/имя-репозитория при сборке
const base = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const config: NextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  basePath: base,
  images: { unoptimized: true },
  turbopack: { root: path.resolve(__dirname) },
};
export default config;
