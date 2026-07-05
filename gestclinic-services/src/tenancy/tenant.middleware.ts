import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NextFunction, Request, Response } from 'express';
import { ExtendedPrismaClient, PRISMA } from '../prisma/prisma.service';
import { extractSubdomain } from './subdomain';
import { runWithTenant, TenantStore } from './tenant-context';

/**
 * Resolves the tenant from the request subdomain and binds it to the async
 * context for the remainder of the request, so the Prisma layer can scope
 * queries automatically.
 *
 * Requests with no (or a reserved) subdomain run without a tenant; routes that
 * require one are protected by TenantGuard.
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  private readonly baseDomain: string;
  private readonly reserved: Set<string>;
  private readonly cache = new Map<
    string,
    { tenantId: string | null; exp: number }
  >();
  private readonly ttlMs = 30_000;

  constructor(
    @Inject(PRISMA) private readonly prisma: ExtendedPrismaClient,
    config: ConfigService,
  ) {
    this.baseDomain = config.get<string>('APP_BASE_DOMAIN', 'localhost');
    const reserved = config.get<string>('RESERVED_SUBDOMAINS', 'www,api,app');
    this.reserved = new Set(
      reserved
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  async use(req: Request, _res: Response, next: NextFunction) {
    const slug = extractSubdomain(req.headers.host, this.baseDomain);

    let store: TenantStore = { tenantId: null, slug: null };
    if (slug && !this.reserved.has(slug)) {
      const tenantId = await this.resolveTenantId(slug);
      store = { tenantId, slug };
    }

    runWithTenant(store, () => next());
  }

  private async resolveTenantId(slug: string): Promise<string | null> {
    const now = Date.now();
    const cached = this.cache.get(slug);
    if (cached && cached.exp > now) return cached.tenantId;

    const tenant = await this.prisma.tenant.findUnique({
      where: { slug },
      select: { id: true, isActive: true },
    });
    const tenantId = tenant?.isActive ? tenant.id : null;

    this.cache.set(slug, { tenantId, exp: now + this.ttlMs });
    return tenantId;
  }
}
