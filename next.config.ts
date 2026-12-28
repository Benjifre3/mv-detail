import type { NextConfig } from "next";

const live = process.env.OLDAL_ELES === "1";
const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "pg", "sharp", "nodemailer"],
  outputFileTracingIncludes: { "/**": ["./content/referenciak/**/*", "./app/fonts/gabarito-800.ttf"] },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [390, 640, 828, 1080, 1440, 1920, 2560],
    qualities: [70, 80],
    localPatterns: [{ pathname: "/media/**" }],
    minimumCacheTTL: 31536000,
  },
  experimental: { serverActions: { bodySizeLimit: "30mb" } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ...(live ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
      ],
    }, { source: "/foglalas/:path*", headers: [{ key: "Referrer-Policy", value: "same-origin" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};
export default config;
