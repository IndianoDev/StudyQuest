import os from "node:os";
import type { NextConfig } from "next";

function getLocalLanIps(): string[] {
  const ips = new Set<string>(["192.168.1.10"]);
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const info of list ?? []) {
      if (info.family === "IPv4" && !info.internal) {
        ips.add(info.address);
      }
    }
  }
  return Array.from(ips);
}

const nextConfig: NextConfig = {
  allowedDevOrigins: getLocalLanIps(),
  devIndicators: false,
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
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
