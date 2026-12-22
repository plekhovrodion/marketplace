import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import path from "node:path";

// Статичный сайт для GitHub Pages: NEXT_PUBLIC_BASE_PATH=/имя-репозитория при сборке
const base = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const config = (phase: string): NextConfig => {
  const server = phase === PHASE_DEVELOPMENT_SERVER || process.env.CATALOG_SERVER === "1";
  return {
    reactStrictMode: true,
    env: { NEXT_PUBLIC_OWNER_API: server ? "1" : "0" },
    devIndicators: false,
    output: server ? undefined : "export",
    trailingSlash: true,
    skipTrailingSlashRedirect: server,
    basePath: base,
    images: { unoptimized: true },
    turbopack: { root: path.resolve(__dirname) },
  };
};
export default config;
