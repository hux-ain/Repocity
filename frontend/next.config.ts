import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "avatars.githubusercontent.com" }],
  },
  experimental: {
    // AI jawab 30 second se zyada le sakta hai (default proxy timeout 30s hai)
    proxyTimeout: 120_000,
  },
  // /api/* ko backend tak src/proxy.ts pohanchata hai (asli user IP ke saath)
};

export default nextConfig;
