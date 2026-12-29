import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents and partialPrefetching are off so the site builds on Cloudflare.
  // (partialPrefetching only works together with cacheComponents.)
  // The project was renamed; keep links to the old address working.
  redirects: async () => [
    {
      source: "/projects/online-gambling-ad-detection",
      destination: "/projects/online-gambling-poster-classification",
      permanent: true,
    },
  ],
  images: {
    // 95 is used for the hero portrait so it stays sharp on HD/retina screens.
    // 40 is used for the blurred background behind project thumbnails.
    qualities: [40, 75, 95],
  },
  turbopack: {
    rules: {
      // CSS Modules keep Next.js's own handling; as plain "*.css" they would lose their scoped names.
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
