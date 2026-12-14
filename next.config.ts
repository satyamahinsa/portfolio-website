import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents and partialPrefetching are off so the site builds on Cloudflare.
  // (partialPrefetching only works together with cacheComponents.)
  images: {
    // 95 is used for the hero portrait so it stays sharp on HD/retina screens.
    // 40 is used for the blurred background behind project thumbnails.
    qualities: [40, 75, 95],
  },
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
