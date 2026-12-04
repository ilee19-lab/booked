import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16 `next dev` writes an AGENTS.md file with its own AI-agent instructions
  // into the project root. CLAUDE.md is this project's only AI instruction file, so both
  // generators are turned off.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Book covers (D10, narrowed to the verified seed books; migration 13). Covers are loaded
  // through Next.js image handling, so the server fetches, resizes and caches them and readers'
  // browsers never contact Open Library. Only cover-ID URLs are allowed. Open Library answers
  // with a redirect to archive.org; Next.js follows up to `maximumRedirects` (3) hops.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "covers.openlibrary.org",
        pathname: "/b/id/**",
      },
    ],
    // A cover ID always points to the same image, so cached copies can be kept for 30 days.
    minimumCacheTTL: 2_592_000,
  },
};

export default nextConfig;
