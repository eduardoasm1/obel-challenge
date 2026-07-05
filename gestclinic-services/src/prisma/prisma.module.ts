import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import {
  buildPrismaClient,
  ExtendedPrismaClient,
  PRISMA,
} from './prisma.service';

@Global()
@Module({
  providers: [
    {
      provide: PRISMA,
      useFactory: () => buildPrismaClient(),
    },
  ],
  exports: [PRISMA],
})
export class PrismaModule implements OnModuleDestroy {
  constructor(@Inject(PRISMA) private readonly prisma: ExtendedPrismaClient) {}

  async onModuleDestroy() {
    await this.prisma.$disconnect();
  }
}
