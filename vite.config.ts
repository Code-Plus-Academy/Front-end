import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { workersCacheCdnAdapter } from "@vinext/cloudflare/cache/workers-cache-cdn-adapter";

const grpcClientPath = path
  .resolve(import.meta.dirname, "src/grpc/client.js")
  .replaceAll("\\", "/");
const grpcWorkersShimPath = path.resolve(
  import.meta.dirname,
  "src/grpc/client.workers.js"
);

function workersGrpcShimPlugin(): Plugin {
  return {
    name: "cpa-workers-grpc-shim",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!source.includes("grpc/client")) return null;
      const resolved = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      });
      if (
        resolved &&
        resolved.id.replaceAll("\\", "/").split("?")[0] === grpcClientPath
      ) {
        return grpcWorkersShimPath;
      }
      return null;
    },
  };
}

function workersClientCleanupPlugin(): Plugin {
  return {
    name: "cpa-workers-client-cleanup",
    applyToEnvironment(env) {
      return env.name === "client";
    },
    closeBundle() {
      const clientOutDir = path.resolve(
        this.environment.config.root,
        this.environment.config.build.outDir
      );
      // Wrangler reads `_redirects` directly from disk even when listed in `.assetsignore`.
      for (const file of ["_redirects", "_routes.json"]) {
        fs.rmSync(path.join(clientOutDir, file), { force: true });
      }
    },
  };
}

export default defineConfig({
  plugins: [
    workersGrpcShimPlugin(),
    workersClientCleanupPlugin(),
    vinext({
      cache: {
        cdn: workersCacheCdnAdapter(),
      },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
