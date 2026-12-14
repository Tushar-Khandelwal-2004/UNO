import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@uno/game-engine", "@uno/protocol"],
  async headers() {
    const preview = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";
    return [{
      source: "/:path*",
      missing: preview ? [] : [{ type: "host", value: "playuno\\.xyz" }],
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    }];
  },
  async redirects() {
    const aliases = process.env.VERCEL_ENV === "production"
      ? "(?:www\\.playuno\\.xyz|[^.]+\\.vercel\\.app)"
      : "www\\.playuno\\.xyz";
    return [
      {
        source: "/how-to-play",
        destination: "https://playuno.xyz/play-uno-online-with-friends",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: aliases }],
        destination: "https://playuno.xyz/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
