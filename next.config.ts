import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pages merged in the redesign; old links and installed shortcuts keep working
  async redirects() {
    return [
      { source: "/health", destination: "/progress", permanent: true },
      { source: "/schedule", destination: "/workout", permanent: true },
      { source: "/onboarding", destination: "/", permanent: true },
    ];
  },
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
};

export default nextConfig;
