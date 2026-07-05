import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { tenantStorage } from '../tenancy/tenant-context';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  check() {
    const store = tenantStorage.getStore();
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      tenant: store?.slug ?? null,
    };
  }
}
