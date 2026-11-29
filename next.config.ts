import path from "node:path";
import type { NextConfig } from "next";

// Pin the workspace root to this app. Lockfiles in parent directories
// otherwise make Next.js infer the wrong root for Turbopack and tracing.
const projectRoot = path.resolve(__dirname);

const NO_STORE_HEADERS = [
  { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, proxy-revalidate' },
  { key: 'Pragma', value: 'no-cache' },
  { key: 'Expires', value: '0' },
];

const nextConfig: NextConfig = {
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
  images: {
    // Serve AVIF where supported, WebP otherwise (the default is WebP only).
    formats: ['image/avif', 'image/webp'],
    // The defaults plus 1440, so a large render on a dense screen does not
    // jump from 1200 straight to 1920 (the home portrait's film grain makes
    // that jump about four times the bytes).
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
    // 75 is the default; 65 is the home portrait's (see HomePortrait).
    qualities: [65, 75],
  },
  // Admin pages and API responses are never cached. Public pages are
  // pre-rendered and keep Next.js's own cache headers, so the CDN can serve
  // them; a content save refreshes them (see src/lib/storage-adapter.ts).
  headers: async () => [
    { source: '/admin/:path*', headers: NO_STORE_HEADERS },
    { source: '/api/:path*', headers: NO_STORE_HEADERS },
    {
      source: '/api/media/:path*',
      headers: [
        { key: 'Cache-Control', value: 'private, no-store' },
      ],
    },
  ],
};

export default nextConfig;
