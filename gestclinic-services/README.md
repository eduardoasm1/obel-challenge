# GestClinic — services

Backend **multi-tenant** para un SaaS de clínicas, construido con **NestJS + Prisma + PostgreSQL**.

Cada clínica es un _tenant_ y se identifica por **subdominio** (`clinica-demo.tudominio.com`). Los datos se aíslan por `tenantId` y las consultas se filtran automáticamente por el tenant activo.

## 🧱 Arquitectura multi-tenant

- **Modelo de aislamiento:** una sola base de datos PostgreSQL compartida. Cada tabla de negocio (`users`, `patients`, …) lleva una columna `tenantId`.
- **Resolución del tenant:** un middleware (`TenantMiddleware`) lee el subdominio del header `Host`, resuelve la clínica en la tabla `tenants` y guarda el `tenantId` en el contexto de la petición (`AsyncLocalStorage`).
- **Scoping automático:** una _Prisma Client extension_ (`buildPrismaClient`) inyecta el `tenantId` en el `where` de las lecturas y en el `data` de las escrituras. No hay que pasar `tenantId` a mano en los servicios.
- **Refuerzo opcional (siguiente hito):** `prisma/rls.sql` contiene políticas de **Row-Level Security** de PostgreSQL para blindar el aislamiento a nivel de base de datos.

```
Request  ──►  TenantMiddleware  ──►  AsyncLocalStorage { tenantId }
                                          │
                                          ▼
                       Prisma extension añade WHERE tenantId = …
```

## 📋 Requisitos

- **Node.js 24** (ver `.nvmrc`)
- **pnpm**
- **Docker** (para PostgreSQL en local) o un PostgreSQL accesible

## 🔧 Puesta en marcha

```bash
# 1. Instalar dependencias
pnpm install

# 2. Variables de entorno
cp .env.example .env

# 3. Levantar PostgreSQL en local
docker compose up -d

# 4. Crear el esquema en la base de datos
pnpm prisma:migrate

# 5. Datos de ejemplo (2 clínicas demo)
pnpm db:seed

# 6. Arrancar en modo desarrollo
pnpm start:dev
```

API en `http://localhost:3000/api` · Swagger en `http://localhost:3000/api/docs`.

## 🧪 Probar el multi-tenant en local

Los subdominios `*.localhost` resuelven a `127.0.0.1` en la mayoría de sistemas, así que puedes probar sin tocar `/etc/hosts`:

```bash
# Salud (sin tenant)
curl http://localhost:3000/api/health

# Pacientes de la Clínica Demo (tenant = subdominio)
curl http://clinica-demo.localhost:3000/api/patients

# Pacientes de otra clínica: verás datos distintos, aislados
curl http://clinica-norte.localhost:3000/api/patients

# Crear un paciente en la Clínica Demo
curl -X POST http://clinica-demo.localhost:3000/api/patients \
  -H 'Content-Type: application/json' \
  -d '{"firstName":"Ana","lastName":"García"}'
```

Sin subdominio válido, las rutas de datos responden `404` (no hay clínica).

## 📁 Estructura

```
src/
├── prisma/        # Cliente Prisma con scoping automático por tenant
├── tenancy/       # Contexto (ALS), middleware de subdominio, guard
├── patients/      # Módulo de ejemplo (CRUD de pacientes, tenant-scoped)
├── health/        # Health check
├── app.module.ts
└── main.ts
prisma/
├── schema.prisma  # Tenant, User, Patient
├── seed.ts        # Clínicas y datos de ejemplo
└── rls.sql        # Políticas RLS opcionales (siguiente hito)
```

## 🗄️ Modelo de datos

- **Tenant** — la clínica. `slug` = subdominio.
- **User** — personal de la clínica (`tenantId`, `role`).
- **Patient** — paciente (`tenantId`).

## 🛠️ Stack

| | |
|---|---|
| Framework | NestJS 11 |
| Runtime | Node.js 24 |
| ORM | Prisma 6 |
| Base de datos | PostgreSQL 16 |
| Validación | class-validator |
| Docs | Swagger / OpenAPI |
| Lenguaje | TypeScript |

## 🗺️ Próximos pasos

- [ ] Autenticación (JWT) y asociación usuario ↔ tenant
- [ ] Wiring de RLS (`SET LOCAL app.current_tenant_id`) por petición
- [ ] Roles y permisos por clínica
- [ ] Módulos de negocio: citas, agenda, historiales

## 📝 Licencia

UNLICENSED
