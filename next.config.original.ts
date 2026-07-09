import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { turbopackFileSystemCacheForDev: false },
  allowedDevOrigins: ["*.preview.convonexai.tech", "*.preview.localhost"],
  /* config options here */
};

export default function createNextConfig(): NextConfig {
  return nextConfig;
}
