import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Генератор prisma-client с output = "./generated/prisma"
// в prisma/schema.prisma создаёт клиент в prisma/generated/prisma.
// Поэтому из lib/prisma.ts импортируем через ../prisma/generated/prisma.

/**
 * Singleton PrismaClient для всего приложения.
 * Предотвращает создание множества подключений при Hot Reload в Next.js.
 * В production экземпляр переиспользуется в рамках одного serverless-инстанса.
 */
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL не задан в переменных окружения.");
  }

  // Prisma 7 использует драйвер-адаптер для подключения к PostgreSQL.
  // DATABASE_URL используется для runtime-запросов, DIRECT_URL — для миграций.
  const adapter = new PrismaPg({
    connectionString: databaseUrl,
  });

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["error"],
  });
}

export const prisma =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}