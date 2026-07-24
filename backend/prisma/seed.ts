import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const rounds = Number(process.env.BCRYPT_ROUNDS ?? 12);
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (!adminPassword || !userPassword) {
    throw new Error('Set SEED_ADMIN_PASSWORD and SEED_USER_PASSWORD env vars before seeding');
  }

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash: await bcrypt.hash(adminPassword, rounds),
      nickname: 'admin',
      role: Role.ADMIN,
    },
  });

  const seller = await prisma.user.upsert({
    where: { email: 'seller@example.com' },
    update: {},
    create: {
      email: 'seller@example.com',
      passwordHash: await bcrypt.hash(userPassword, rounds),
      nickname: 'seller01',
    },
  });

  // 송금(구매) 기능 데모용 구매자 계정. User.balance 기본값(1,000,000원)을 그대로 사용.
  await prisma.user.upsert({
    where: { email: 'buyer@example.com' },
    update: {},
    create: {
      email: 'buyer@example.com',
      passwordHash: await bcrypt.hash(userPassword, rounds),
      nickname: 'buyer01',
    },
  });

  await prisma.product.createMany({
    data: [
      { sellerId: seller.id, title: '아이폰 13 미개봉', description: '미개봉 새제품입니다.', price: 750000n, category: '전자기기' },
      { sellerId: seller.id, title: '캠핑 의자 2개', description: '거의 새것, 직거래 선호', price: 30000n, category: '아웃도어' },
    ],
    skipDuplicates: true,
  });

  // eslint-disable-next-line no-console
  console.log('Seed complete:', { admin: admin.email, seller: seller.email });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
