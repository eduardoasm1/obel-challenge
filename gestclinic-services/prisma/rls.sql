-- Optional hardening: PostgreSQL Row-Level Security (defense-in-depth).
--
-- The application already scopes every query by tenantId (see
-- src/prisma/prisma.service.ts). RLS enforces the same rule inside the
-- database, so even a query that forgets the filter cannot leak another
-- tenant's rows.
--
-- To use it you must set `app.current_tenant_id` on the connection for each
-- request (e.g. `SET LOCAL app.current_tenant_id = '<id>'` inside a
-- transaction). Wiring that into the Prisma layer is the next milestone —
-- this file is provided so the policies are ready when we get there.
--
-- Apply with: psql "$DATABASE_URL" -f prisma/rls.sql

ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "patients" ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_users ON "users"
  USING ("tenantId" = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_patients ON "patients"
  USING ("tenantId" = current_setting('app.current_tenant_id', true));
