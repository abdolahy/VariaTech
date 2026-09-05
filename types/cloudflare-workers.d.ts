declare module "cloudflare:workers" {
  export const env: Cloudflare.Env;
}

declare namespace Cloudflare {
  interface Env {
    FILES: R2Bucket;
    DB: D1Database;
    ASSETS: Fetcher;
    ENVIRONMENT?: string;
    DEV_AUTH_BYPASS?: string;
    DEV_SEED_DATA?: string;
    CF_ACCESS_TEAM_DOMAIN?: string;
    CF_ACCESS_AUD?: string;
    SUPER_ADMIN_PASSWORD?: string;
    ENTITY_EMAIL_MAP?: string;
    ENTITY_DOMAIN_MAP?: string;
  }
}
