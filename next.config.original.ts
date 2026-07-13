import type { NextConfig } from "next";
import { config as loadEnv } from "dotenv";

loadEnv();

const ngrokHost = process.env.NEXT_PUBLIC_NGROK_HOST?.trim() ?? "";

const nextConfig: NextConfig = {
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },

  allowedDevOrigins: [
    "*.preview.convonexai.tech",
    "*.preview.localhost",
    // Wildcard — allows any ngrok subdomain without needing to update on each restart
    "*.ngrok-free.app",
    "*.ngrok.io",
    "*.ngrok.app",
    ...(ngrokHost ? [ngrokHost] : []),
  ],
};

export default function createNextConfig(): NextConfig {
  return nextConfig;
}
