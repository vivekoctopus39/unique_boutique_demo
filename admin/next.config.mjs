import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the workspace root so Next.js doesn't pick up stray lockfiles in parent folders.
  outputFileTracingRoot: projectRoot,
  serverExternalPackages: ["pg", "bcryptjs"],
  // Let the dev server answer pages opened through VS Code / devtunnel links.
  allowedDevOrigins: ["*.devtunnels.ms"],
  // Keep the dev server small on low-memory machines.
  experimental: {
    webpackMemoryOptimizations: true,
    preloadEntriesOnStart: false,
  },
  onDemandEntries: { maxInactiveAge: 30 * 1000, pagesBufferLength: 2 },
  webpack(config, { dev }) {
    // The on-disk build cache needs large memory blocks to save and crashed with
    // ERR_MEMORY_ALLOCATION_FAILED; dev rebuilds are slower without it but stable.
    if (dev) config.cache = false;
    return config;
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
