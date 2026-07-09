// parity-server:framework-config v2
// Auto-generated wrapper. Edit `next.config.original.ts` for
// your own config — this file is regenerated on every dev-server
// start.
import userConfig from './next.config.original';
import type { NextConfig } from 'next';
const PARITY_PREVIEW_ORIGINS = ['efb8ef0a-5e4a-4229-a8bf-64d2b5c6c835.preview.convonexai.tech'];
const resolved = typeof userConfig === 'function' ? userConfig() : userConfig;
const base = (resolved && (resolved as any).default)
  ? (resolved as any).default
  : resolved;
export default {
  ...(base as any),
  // EA-2a (#369): isolate the prod-build output dir from the live preview's
  // .next when parity's verify build sets PARITY_VERIFY_DIST_DIR.
  ...(process.env.PARITY_VERIFY_DIST_DIR ? { distDir: process.env.PARITY_VERIFY_DIST_DIR } : {}),
  allowedDevOrigins: [
    ...(((base as any) && (base as any).allowedDevOrigins) || []),
    ...PARITY_PREVIEW_ORIGINS,
  ],
} as NextConfig;
