import vinext from "vinext";
import { defineConfig } from "vite";

const LOCAL_DATABASE_ID =
  "00000000-0000-4000-8000-000000000000";

const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  d1_databases: [
    {
      binding: "DB",
      database_name: "varia-drive-db",
      database_id: LOCAL_DATABASE_ID,
    },
  ],
  r2_buckets: [
    {
      binding: "FILES",
      bucket_name: "varia-drive-files",
    },
  ],
};

const vinextOptimization = {
  exclude: ["vinext"],
};

export default defineConfig(async () => {
  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    server: { watch: { useFsEvents: false, usePolling: true } },
    // Top-level optimizeDeps configures the client environment. RSC is a
    // separate Vite environment, so it needs the same exclusion explicitly.
    optimizeDeps: vinextOptimization,
    environments: {
      rsc: { optimizeDeps: vinextOptimization },
    },
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: localBindingConfig,
      }),
    ],
  };
});
