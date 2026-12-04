import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js 16 `next dev` writes an AGENTS.md file with its own AI-agent instructions
  // into the project root. CLAUDE.md is this project's only AI instruction file, so both
  // generators are turned off.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
