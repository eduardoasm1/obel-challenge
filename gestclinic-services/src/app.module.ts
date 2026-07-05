import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthModule } from './health/health.module';
import { PatientsModule } from './patients/patients.module';
import { PrismaModule } from './prisma/prisma.module';
import { TenantMiddleware } from './tenancy/tenant.middleware';
import { TenancyModule } from './tenancy/tenancy.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    TenancyModule,
    HealthModule,
    PatientsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Resolve the tenant on every request. '{*splat}' is the Express 5 /
    // path-to-regexp v8 syntax for a catch-all path.
    consumer.apply(TenantMiddleware).forRoutes('{*splat}');
  }
}
