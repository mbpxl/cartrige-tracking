import { prisma } from '@/lib/prisma';

async function main() {
  await prisma.$transaction([
    prisma.movement.deleteMany(),
    prisma.transferLine.deleteMany(),
    prisma.transfer.deleteMany(),
    prisma.partItem.deleteMany(),
    prisma.partModel.deleteMany(),
  ]);

  const users = await prisma.user.findMany({
    select: { username: true, role: true },
  });

  console.log('✓ Очищены таблицы: Movement, TransferLine, Transfer, PartItem, PartModel');
  console.log(`✓ Пользователи сохранены: ${users.map((u) => `${u.username} (${u.role})`).join(', ') || '—'}`);
}

main()
  .catch((e) => {
    console.error('Ошибка очистки:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });