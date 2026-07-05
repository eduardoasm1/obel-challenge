import { CanActivate, Injectable, NotFoundException } from '@nestjs/common';
import { getTenantId } from './tenant-context';

/**
 * Rejects requests that are not scoped to a resolved tenant. Apply it to any
 * controller/route that operates on tenant-owned data.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(): boolean {
    if (!getTenantId()) {
      throw new NotFoundException(
        'Unknown or missing clinic. Use a valid clinic subdomain, e.g. https://clinica-demo.<domain>',
      );
    }
    return true;
  }
}
