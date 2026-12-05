import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // Test files are excluded from the build; tsconfig.json includes them for
  // the editor and `pnpm --filter FE typecheck`.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  // In production the browser talks only to the FE origin, and these paths are
  // proxied to the BE. That keeps the Better Auth session cookie first-party
  // (FE and BE live on different *.vercel.app sites). Unset in local dev.
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL
    if (!backendUrl) return []
    // `:path+` (not `:path*`): an empty `:path*` would also match "/tickets"
    // and forward it as "/tickets/", which the BE does not route.
    return [
      "/api/auth/:path+",
      "/tickets",
      "/tickets/:path+",
      "/labels",
      "/labels/:path+",
    ].map((source) => ({ source, destination: `${backendUrl}${source}` }))
  },
}

export default nextConfig
