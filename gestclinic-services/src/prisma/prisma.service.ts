import { PrismaClient } from '@prisma/client';
import { getTenantId } from '../tenancy/tenant-context';

/** DI token for the tenant-aware Prisma client. */
export const PRISMA = 'PRISMA_CLIENT';

/**
 * Models that carry a `tenantId` column and must be scoped to the current
 * tenant automatically. `Tenant` itself is intentionally excluded — it is the
 * registry we resolve tenants from, so it is always queried unscoped.
 */
const TENANT_MODELS = new Set<string>(['User', 'Patient']);

/**
 * Collection / bulk operations whose `where` clause we can safely constrain to
 * the current tenant. Single-record operations that require a *unique* locator
 * (findUnique, update, delete) are deliberately left out: adding a non-unique
 * `tenantId` to a unique where is invalid in Prisma. For those, query by a
 * non-unique field with `findFirst`, or rely on Postgres RLS (see prisma/rls.sql).
 */
const SCOPED_WHERE_OPS = new Set([
  'findFirst',
  'findFirstOrThrow',
  'findMany',
  'updateMany',
  'deleteMany',
  'count',
  'aggregate',
  'groupBy',
]);

/**
 * Builds a PrismaClient that transparently scopes every tenant-owned query to
 * the tenant bound to the current async context (see tenant-context.ts).
 *
 * - Reads/bulk-writes get `tenantId` injected into their `where`.
 * - Creates get `tenantId` injected into their `data`.
 *
 * When there is no tenant in context (e.g. the middleware resolved none), no
 * scoping is applied and queries run as-is.
 */
export function buildPrismaClient() {
  const base = new PrismaClient();

  return base.$extends({
    name: 'tenant-scoping',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const tenantId = getTenantId();
          if (!tenantId || !TENANT_MODELS.has(model)) {
            return query(args);
          }

          const next: any = { ...(args as any) };

          switch (operation) {
            case 'create':
              next.data = { ...next.data, tenantId };
              break;
            case 'createMany':
              next.data = (
                Array.isArray(next.data) ? next.data : [next.data]
              ).map((row: any) => ({ ...row, tenantId }));
              break;
            case 'upsert':
              next.create = { ...next.create, tenantId };
              next.where = { ...next.where, tenantId };
              break;
            default:
              if (SCOPED_WHERE_OPS.has(operation)) {
                next.where = { ...next.where, tenantId };
              }
          }

          return query(next);
        },
      },
    },
  });
}

export type ExtendedPrismaClient = ReturnType<typeof buildPrismaClient>;
