import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Two demo clinics (tenants). Their `slug` is the subdomain you use to reach
  // them, e.g. http://clinica-demo.localhost:3000
  const demo = await prisma.tenant.upsert({
    where: { slug: 'clinica-demo' },
    update: {},
    create: { slug: 'clinica-demo', name: 'Clínica Demo' },
  });

  const norte = await prisma.tenant.upsert({
    where: { slug: 'clinica-norte' },
    update: {},
    create: { slug: 'clinica-norte', name: 'Clínica Norte' },
  });

  await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: demo.id, email: 'admin@clinica-demo.test' },
    },
    update: {},
    create: {
      tenantId: demo.id,
      email: 'admin@clinica-demo.test',
      name: 'Admin Demo',
      role: 'ADMIN',
    },
  });

  await prisma.patient.createMany({
    data: [
      { tenantId: demo.id, firstName: 'Ana', lastName: 'García' },
      { tenantId: demo.id, firstName: 'Luis', lastName: 'Martín' },
      { tenantId: norte.id, firstName: 'Marta', lastName: 'Ruiz' },
    ],
    skipDuplicates: true,
  });

  console.log('Seed completed:', { demo: demo.slug, norte: norte.slug });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
