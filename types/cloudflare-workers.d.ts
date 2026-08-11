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
    VARIATECH_ADMIN_EMAILS?: string;
    ALLOWED_EMAIL_DOMAINS?: string;
    ENTITY_EMAIL_MAP?: string;
  }
}
