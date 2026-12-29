import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";
const repository = process.env.GITHUB_REPOSITORY ?? "";
const [owner, repositoryName] = repository.split("/");
const isUserSite =
  Boolean(owner && repositoryName) && repositoryName.toLowerCase() === `${owner}.github.io`.toLowerCase();
const basePath = (
  process.env.NEXT_PUBLIC_BASE_PATH ||
  (isGithubPages ? (repositoryName && !isUserSite ? `/${repositoryName}` : "") : "")
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
  basePath: basePath || undefined,
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

if (isGithubPages) {
  // GitHub Pages is purely static. `out/` is uploaded by the Pages workflow.
  nextConfig.output = "export";
} else {
  // Headers are only available during `next start`; static hosts use their own.
  nextConfig.headers = async () => [
    {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Service-Worker-Allowed", value: "/" },
      ],
    },
    {
      source: "/manifest.webmanifest",
      headers: [
        { key: "Content-Type", value: "application/manifest+json; charset=utf-8" },
        { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
      ],
    },
  ];
}

export default nextConfig;
