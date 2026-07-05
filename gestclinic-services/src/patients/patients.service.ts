import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ExtendedPrismaClient, PRISMA } from '../prisma/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';

@Injectable()
export class PatientsService {
  constructor(@Inject(PRISMA) private readonly prisma: ExtendedPrismaClient) {}

  // Every call below is automatically scoped to the current tenant by the
  // Prisma extension — no need to pass tenantId around.

  findAll() {
    return this.prisma.patient.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    // findFirst (not findUnique) so the injected tenantId filter applies.
    const patient = await this.prisma.patient.findFirst({ where: { id } });
    if (!patient) throw new NotFoundException(`Patient ${id} not found`);
    return patient;
  }

  create(dto: CreatePatientDto) {
    // `tenantId` is injected by the tenant-scoping Prisma extension at runtime,
    // so it is intentionally absent here (hence the cast).
    const data = {
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
    } as Prisma.PatientCreateInput;

    return this.prisma.patient.create({ data });
  }
}
