import type { NextConfig } from "next";

// ---------------------------------------------------------------------------
// dotenv — load .env file for local development only.
// On Vercel env vars are injected at build time via the dashboard,
// so we skip this entirely in production / CI.
// ---------------------------------------------------------------------------
if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { config } = require("dotenv") as { config: () => void };
  config();
}

const ngrokHost = process.env.NEXT_PUBLIC_NGROK_HOST?.trim() ?? "";

const nextConfig: NextConfig = {
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },

  // allowedDevOrigins is only used by the Next.js dev server — ignored on Vercel.
  allowedDevOrigins: [
    "*.preview.convonexai.tech",
    "*.preview.localhost",
    "*.ngrok-free.app",
    "*.ngrok.io",
    "*.ngrok.app",
    ...(ngrokHost ? [ngrokHost] : []),
  ],
};

export default function createNextConfig(): NextConfig {
  return nextConfig;
}
