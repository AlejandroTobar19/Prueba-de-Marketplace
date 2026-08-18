import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.create({
    data: { email: 'admin@marketplace.com', passwordHash, fullName: 'Admin', role: 'ADMIN' },
  });

  const vendorUser = await prisma.user.create({
    data: { email: 'vendedor@marketplace.com', passwordHash, fullName: 'NutriMax SA', role: 'VENDOR' },
  });

  const buyer = await prisma.user.create({
    data: { email: 'comprador@marketplace.com', passwordHash, fullName: 'Juan Comprador', role: 'BUYER' },
  });

  const store = await prisma.store.create({
    data: {
      ownerId: vendorUser.id,
      name: 'NutriMax',
      slug: 'nutrimax',
      description: 'Suplementos de calidad certificada',
      isVerified: true, // en seed lo dejamos verificado para probar el flujo completo
    },
  });

  const category = await prisma.category.create({
    data: { name: 'Proteínas', slug: 'proteinas' },
  });

  await prisma.product.create({
    data: {
      storeId: store.id,
      categoryId: category.id,
      name: 'Whey Protein Vainilla 1kg',
      slug: 'whey-protein-vainilla-1kg',
      description: 'Proteína de suero premium, 25g de proteína por porción',
      priceCents: 2999,
      stock: 50,
      brand: 'NutriMax',
      servingSize: '30g',
      servingsPerContainer: 33,
    },
  });

  console.log('✅ Seed completo:', { admin: admin.email, vendor: vendorUser.email, buyer: buyer.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
