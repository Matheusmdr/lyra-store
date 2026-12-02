import { varlockNextConfigPlugin } from "@varlock/nextjs-integration/plugin";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// The Docker image resolves the env at boot through varlock/auto-load
const withVarlock = varlockNextConfigPlugin({ freezeIntoBundle: false });
const workspaceRoot = fileURLToPath(new URL("../..", import.meta.url));

const nextConfig: NextConfig = {
  typedRoutes: true,
  reactCompiler: true,
  transpilePackages: ["@app/contracts"],
  output: "standalone",
  turbopack: { root: workspaceRoot },
};

export default withVarlock(nextConfig);
