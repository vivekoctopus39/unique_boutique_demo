import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the workspace root so Next.js doesn't pick up stray lockfiles in parent folders.
  outputFileTracingRoot: path.resolve(__dirname),
  turbopack: { root: path.resolve(__dirname) },
  allowedDevOrigins: ["192.168.31.217", "*.devtunnels.ms"],
  // The lehenga page used to live at the misspelt /lahanga.
  redirects() {
    return [{ source: "/lahanga", destination: "/lehenga", permanent: true }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
