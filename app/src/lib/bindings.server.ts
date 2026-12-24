// Server-only access to the Worker bindings configured in the deploy workflow.
// Every binding is optional: check it exists before use.
import { env } from "cloudflare:workers";
import type { D1Database, KVNamespace, R2Bucket } from "@cloudflare/workers-types";

type AppEnv = {
  DB?: D1Database;
  STORAGE?: R2Bucket;
  KV?: KVNamespace;
  APP_SLUG?: string;
  PAYMENT_CREDENTIALS_ENCRYPTION_KEY?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CLOUDFLARE_ZONE_ID?: string;
  PAGES_CNAME_TARGET?: string;
  PAGES_SAAS_READY?: string;
};

export function bindings(): AppEnv {
  return env as unknown as AppEnv;
}
