import { AsyncLocalStorage } from 'node:async_hooks';

export interface TenantStore {
  /** Id of the tenant (clinic) that owns the current request, if any. */
  tenantId: string | null;
  /** Slug (subdomain) the tenant was resolved from. */
  slug: string | null;
}

/**
 * Per-request store holding the active tenant. Populated by TenantMiddleware
 * and read by the Prisma layer to auto-scope every query.
 */
export const tenantStorage = new AsyncLocalStorage<TenantStore>();

/** Returns the current tenant id, or null when running outside a tenant scope. */
export function getTenantId(): string | null {
  return tenantStorage.getStore()?.tenantId ?? null;
}

/** Runs `fn` with the given tenant bound to the async context. */
export function runWithTenant<T>(store: TenantStore, fn: () => T): T {
  return tenantStorage.run(store, fn);
}
