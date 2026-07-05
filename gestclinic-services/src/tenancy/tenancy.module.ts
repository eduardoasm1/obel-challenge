import { Module } from '@nestjs/common';
import { TenantGuard } from './tenant.guard';

/**
 * Groups tenancy providers. The middleware is wired in AppModule so it can be
 * applied to every route.
 */
@Module({
  providers: [TenantGuard],
  exports: [TenantGuard],
})
export class TenancyModule {}
