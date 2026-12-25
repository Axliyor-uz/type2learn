import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The badge would cover the shortcut bar. Errors are still shown.
  devIndicators: false,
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
