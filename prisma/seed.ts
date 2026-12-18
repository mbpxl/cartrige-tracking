import "dotenv/config";

import { hash } from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../app/generated/prisma/client";
import {
  PartCategory,
  PartCondition,
  PartStatus,
  TransferType,
  UserRole,
} from "../app/generated/prisma/enums";

// Prisma 7: путь соответствует output = "./generated/prisma"
// в prisma/schema.prisma. Для подключения используется DATABASE_URL,
// а DIRECT_URL остаётся для Prisma CLI и миграций.
let prisma: PrismaClient | undefined;

const SALT_ROUNDS = 10;
const TRANSACTION_TIMEOUT = 30_000;

type ItemHistory =
  | "SHELF"
  | "REPAIR_BOX"
  | "IN_REPAIR"
  | "RETURNED"
  | "WRITTEN_OFF";

type DemoItemDefinition = {
  key: string;
  condition: PartCondition;
  history: ItemHistory;
  serialNumber: string | null;
  notes: string | null;
};

type DemoPartModelDefinition = {
  key: string;
  name: string;
  category: PartCategory;
  vendor: string;
  compatibleWith: string;
  notes: string | null;
  items: DemoItemDefinition[];
};

type CreatedDemoItem = {
  id: string;
  key: string;
  modelName: string;
  modelCategory: PartCategory;
  condition: PartCondition;
  history: ItemHistory;
};

type ItemStateUpdate = {
  id: string;
  status: PartStatus;
  location: string | null;
  updatedAt: Date;
};

type MovementRecord = {
  itemId: string;
  fromStatus: PartStatus | null;
  toStatus: PartStatus;
  reason: string;
  transferId: string | null;
  createdBy: string;
  createdAt: Date;
};

type SeedSummary = {
  models: number;
  items: number;
  transfers: number;
  transferLines: number;
  movements: number;
};

const modelDefinitions: DemoPartModelDefinition[] = [
  {
    key: "cf283a",
    name: "CF283A (HP 85A)",
    category: PartCategory.CARTRIDGE,
    vendor: "HP",
    compatibleWith: "LaserJet Pro M125/M201/M225",
    notes: "Демо-модель картриджа HP 85A",
    items: [
      {
        key: "cf283a-001",
        condition: PartCondition.NEW,
        history: "SHELF",
        serialNumber: "SN-2024-001",
        notes: null,
      },
      {
        key: "cf283a-002",
        condition: PartCondition.REFILLED,
        history: "SHELF",
        serialNumber: null,
        notes: null,
      },
      {
        key: "cf283a-003",
        condition: PartCondition.REFILLED,
        history: "REPAIR_BOX",
        serialNumber: null,
        notes: "demo: ожидает отправки в ремонт",
      },
    ],
  },
  {
    key: "cf287a",
    name: "CF287A (HP 87A)",
    category: PartCategory.CARTRIDGE,
    vendor: "HP",
    compatibleWith: "LaserJet Enterprise M506/M527",
    notes: "Демо-модель картриджа HP 87A",
    items: [
      {
        key: "cf287a-001",
        condition: PartCondition.NEW,
        history: "SHELF",
        serialNumber: null,
        notes: null,
      },
      {
        key: "cf287a-002",
        condition: PartCondition.REFILLED,
        history: "IN_REPAIR",
        serialNumber: null,
        notes: null,
      },
      {
        key: "cf287a-003",
        condition: PartCondition.USED,
        history: "IN_REPAIR",
        serialNumber: null,
        notes: "demo: неисправность после эксплуатации",
      },
    ],
  },
  {
    key: "tk1170",
    name: "TK-1170 (Kyocera)",
    category: PartCategory.CARTRIDGE,
    vendor: "Kyocera",
    compatibleWith: "ECOSYS M2040dn/M2540dn",
    notes: null,
    items: [
      {
        key: "tk1170-001",
        condition: PartCondition.REFILLED,
        history: "SHELF",
        serialNumber: null,
        notes: null,
      },
      {
        key: "tk1170-002",
        condition: PartCondition.USED,
        history: "REPAIR_BOX",
        serialNumber: null,
        notes: null,
      },
      {
        key: "tk1170-003",
        condition: PartCondition.NEW,
        history: "IN_REPAIR",
        serialNumber: null,
        notes: null,
      },
    ],
  },
  {
    key: "dr2455",
    name: "Фотобарабан DR-2455",
    category: PartCategory.DRUM,
    vendor: "Brother",
    compatibleWith: "HL-L2350DW/DCP-L2530DW",
    notes: null,
    items: [
      {
        key: "dr2455-001",
        condition: PartCondition.NEW,
        history: "SHELF",
        serialNumber: null,
        notes: null,
      },
      {
        key: "dr2455-002",
        condition: PartCondition.REFILLED,
        history: "REPAIR_BOX",
        serialNumber: null,
        notes: null,
      },
    ],
  },
  {
    key: "rm21256",
    name: "Печка/термоблок RM2-1256",
    category: PartCategory.FUSER,
    vendor: "HP",
    compatibleWith: "LaserJet Pro M402/M426",
    notes: null,
    items: [
      {
        key: "rm21256-001",
        condition: PartCondition.USED,
        history: "SHELF",
        serialNumber: null,
        notes: null,
      },
      {
        key: "rm21256-002",
        condition: PartCondition.REFILLED,
        history: "RETURNED",
        serialNumber: "SN-2024-002",
        notes: "demo: прошёл ремонт и вернулся на склад",
      },
    ],
  },
  {
    key: "dv5125",
    name: "Девелопер DV-5125",
    category: PartCategory.DEVELOPER,
    vendor: "Kyocera",
    compatibleWith: "ECOSYS M4125idn/M4132idn",
    notes: null,
    items: [
      {
        key: "dv5125-001",
        condition: PartCondition.NEW,
        history: "SHELF",
        serialNumber: null,
        notes: null,
      },
      {
        key: "dv5125-002",
        condition: PartCondition.USED,
        history: "WRITTEN_OFF",
        serialNumber: null,
        notes: "demo: списан из-за неисправности",
      },
    ],
  },
];

// Все даты вычисляются относительно момента запуска seed.
// Поэтому повторный запуск создаёт актуальную относительно текущего
// времени демо-историю, а не записи с захардкоженными датами.
const now = new Date();

function daysAgo(days: number): Date {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

function getFinalStatus(history: ItemHistory): PartStatus {
  switch (history) {
    case "SHELF":
    case "RETURNED":
      return PartStatus.ON_SHELF;

    case "REPAIR_BOX":
      return PartStatus.IN_REPAIR_BOX;

    case "IN_REPAIR":
      return PartStatus.IN_REPAIR;

    case "WRITTEN_OFF":
      return PartStatus.WRITTEN_OFF;
  }
}

// Проверяем распределение до обращения к базе.
// 7 единиц постоянно остаются на складе, ещё одна возвращается из ремонта.
function assertDemoDistribution(): void {
  const allItems = modelDefinitions.flatMap((model) => model.items);

  if (modelDefinitions.length !== 6) {
    throw new Error("В демо-наборе должно быть ровно 6 моделей.");
  }

  if (allItems.length !== 15) {
    throw new Error("В демо-наборе должно быть ровно 15 комплектующих.");
  }

  for (const model of modelDefinitions) {
    if (model.items.length < 2 || model.items.length > 3) {
      throw new Error(
        `Модель "${model.name}" должна содержать 2–3 комплектующих.`,
      );
    }
  }

  const actualCounts: Record<PartStatus, number> = {
    [PartStatus.ON_SHELF]: 0,
    [PartStatus.IN_REPAIR_BOX]: 0,
    [PartStatus.IN_REPAIR]: 0,
    [PartStatus.WRITTEN_OFF]: 0,
  };

  for (const item of allItems) {
    actualCounts[getFinalStatus(item.history)] += 1;
  }

  const expectedCounts: Record<PartStatus, number> = {
    [PartStatus.ON_SHELF]: 8,
    [PartStatus.IN_REPAIR_BOX]: 3,
    [PartStatus.IN_REPAIR]: 3,
    [PartStatus.WRITTEN_OFF]: 1,
  };

  const statuses: PartStatus[] = [
    PartStatus.ON_SHELF,
    PartStatus.IN_REPAIR_BOX,
    PartStatus.IN_REPAIR,
    PartStatus.WRITTEN_OFF,
  ];

  for (const status of statuses) {
    if (actualCounts[status] !== expectedCounts[status]) {
      throw new Error(
        `Неверное распределение статусов ${status}: ` +
        `ожидалось ${expectedCounts[status]}, получено ${actualCounts[status]}.`,
      );
    }
  }
}

function createTransferLine(item: CreatedDemoItem) {
  return {
    itemId: item.id,
    snapshotModelName: item.modelName,
    snapshotCategory: item.modelCategory,
    snapshotCondition: item.condition,
  };
}

async function main(): Promise<void> {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminPassword) {
    throw new Error("SEED_ADMIN_PASSWORD не задан в .env");
  }

  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL не задан в .env");
  }

  const adminUsername =
    process.env.SEED_ADMIN_USERNAME?.trim() || "admin";

  assertDemoDistribution();

  // Prisma 7 требует драйвер-адаптер.
  // DATABASE_URL — pooled URL Neon для запросов приложения и seed.
  const adapter = new PrismaPg({
    connectionString: databaseUrl,
  });

  prisma = new PrismaClient({ adapter });

  const db = prisma;

  // Администратор обеспечивается при каждом запуске.
  // Повторный запуск обновит пароль и роль существующего пользователя.
  const passwordHash = await hash(adminPassword, SALT_ROUNDS);

  await db.user.upsert({
    where: {
      username: adminUsername,
    },
    update: {
      passwordHash,
      role: UserRole.ADMIN,
    },
    create: {
      username: adminUsername,
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  console.log(`✓ Admin user ensured: ${adminUsername}`);

  // Если модели уже существуют, демо-данные не изменяем.
  const existingModelsCount = await db.partModel.count();

  if (existingModelsCount > 0) {
    console.log("→ Demo data already exists, skipping demo seed.");
    return;
  }

  const summary = await db.$transaction(
    async (tx: any): Promise<SeedSummary> => {
      const createdItems: CreatedDemoItem[] = [];
      const movementRecords: MovementRecord[] = [];
      const stateUpdates: ItemStateUpdate[] = [];

      const shelfLocation = "Стеллаж A, полка 2";
      const returnedShelfLocation = "Стеллаж B, полка 1";

      let itemOrdinal = 0;

      // ---------------------------------------------------------
      // 1. Создание моделей и комплектующих.
      // Все комплектующие изначально создаются на стеллаже.
      // ---------------------------------------------------------

      for (const modelDefinition of modelDefinitions) {
        const modelCreatedAt = daysAgo(35);

        const model = await tx.partModel.create({
          data: {
            name: modelDefinition.name,
            category: modelDefinition.category,
            vendor: modelDefinition.vendor,
            compatibleWith: modelDefinition.compatibleWith,
            notes: modelDefinition.notes,
            createdAt: modelCreatedAt,
            updatedAt: modelCreatedAt,
          },
          select: {
            id: true,
            name: true,
            category: true,
          },
        });

        for (const itemDefinition of modelDefinition.items) {
          const itemCreatedAt = daysAgo(30 + (itemOrdinal % 4));
          itemOrdinal += 1;

          const item = await tx.partItem.create({
            data: {
              modelId: model.id,
              condition: itemDefinition.condition,
              status: PartStatus.ON_SHELF,
              serialNumber: itemDefinition.serialNumber,
              location: shelfLocation,
              notes: itemDefinition.notes,
              createdAt: itemCreatedAt,
              updatedAt: itemCreatedAt,
            },
            select: {
              id: true,
            },
          });

          const createdItem: CreatedDemoItem = {
            id: item.id,
            key: itemDefinition.key,
            modelName: model.name,
            modelCategory: model.category,
            condition: itemDefinition.condition,
            history: itemDefinition.history,
          };

          createdItems.push(createdItem);

          // Начальное движение есть у каждой единицы без исключения.
          movementRecords.push({
            itemId: item.id,
            fromStatus: null,
            toStatus: PartStatus.ON_SHELF,
            reason: "created",
            transferId: null,
            createdBy: "admin",
            createdAt: itemCreatedAt,
          });
        }
      }

      const itemByKey = new Map<string, CreatedDemoItem>(
        createdItems.map((item) => [item.key, item]),
      );

      const getItem = (key: string): CreatedDemoItem => {
        const item = itemByKey.get(key);

        if (!item) {
          throw new Error(`Не удалось найти демо-комплектующее: ${key}`);
        }

        return item;
      };

      const repairItems = createdItems.filter(
        (item) => item.history === "IN_REPAIR",
      );

      const returnedItem = createdItems.find(
        (item) => item.history === "RETURNED",
      );

      if (repairItems.length !== 3) {
        throw new Error("Для отправки в ремонт должно быть 3 комплектующих.");
      }

      if (!returnedItem) {
        throw new Error("Не найдено комплектующее для цикла возврата из ремонта.");
      }

      // ---------------------------------------------------------
      // 2. Создание актов.
      //
      // Помимо акта А-001 создаётся отдельный исторический акт
      // отправки для единицы, которая позднее вернётся из ремонта.
      // Это сохраняет связь каждого перехода в IN_REPAIR с актом.
      // ---------------------------------------------------------

      const returnedDispatchDate = daysAgo(10);

      const returnedDispatch = await tx.transfer.create({
        data: {
          type: TransferType.TO_REPAIR,
          occurredAt: returnedDispatchDate,
          createdAt: returnedDispatchDate,
          driverName: "Иванов И.И.",
          contractor: "ООО Сервис-Принт",
          documentNumber: "А-000",
          notes: "demo: отправка комплектующего, позднее возвращённого из ремонта",
          createdBy: "admin",
          lines: {
            create: [createTransferLine(returnedItem)],
          },
        },
        select: {
          id: true,
        },
      });

      const repairDispatchDate = daysAgo(5);

      const repairDispatch = await tx.transfer.create({
        data: {
          type: TransferType.TO_REPAIR,
          occurredAt: repairDispatchDate,
          createdAt: repairDispatchDate,
          driverName: "Иванов И.И.",
          contractor: "ООО Сервис-Принт",
          documentNumber: "А-001",
          notes: "demo: отправка трёх комплектующих в ремонт",
          createdBy: "admin",
          lines: {
            create: repairItems.map(createTransferLine),
          },
        },
        select: {
          id: true,
        },
      });

      const fromRepairDate = daysAgo(1);

      const fromRepair = await tx.transfer.create({
        data: {
          type: TransferType.FROM_REPAIR,
          occurredAt: fromRepairDate,
          createdAt: fromRepairDate,
          driverName: "Петров П.П.",
          contractor: "ООО Сервис-Принт",
          documentNumber: "А-002",
          notes: "demo: поступление комплектующего после ремонта",
          createdBy: "admin",
          lines: {
            create: [createTransferLine(returnedItem)],
          },
        },
        select: {
          id: true,
        },
      });

      // ---------------------------------------------------------
      // 3. Формирование историй перемещений.
      //
      // Каждая единица уже имеет начальное движение:
      // null -> ON_SHELF.
      //
      // Далее добавляются переходы в зависимости от её истории.
      // ---------------------------------------------------------

      const boxItems = createdItems.filter(
        (item) => item.history === "REPAIR_BOX",
      );

      boxItems.forEach((item, index) => {
        // Эти единицы находятся в коробке уже более 14 дней.
        const boxDate = daysAgo(18 + index);

        movementRecords.push({
          itemId: item.id,
          fromStatus: PartStatus.ON_SHELF,
          toStatus: PartStatus.IN_REPAIR_BOX,
          reason: "manual: to repair box",
          transferId: null,
          createdBy: "admin",
          createdAt: boxDate,
        });

        stateUpdates.push({
          id: item.id,
          status: PartStatus.IN_REPAIR_BOX,
          location: null,
          updatedAt: boxDate,
        });
      });

      // Три единицы для акта А-001:
      // ON_SHELF -> IN_REPAIR_BOX -> IN_REPAIR.
      for (const item of repairItems) {
        const boxDate = daysAgo(6);

        movementRecords.push(
          {
            itemId: item.id,
            fromStatus: PartStatus.ON_SHELF,
            toStatus: PartStatus.IN_REPAIR_BOX,
            reason: "manual: to repair box",
            transferId: null,
            createdBy: "admin",
            createdAt: boxDate,
          },
          {
            itemId: item.id,
            fromStatus: PartStatus.IN_REPAIR_BOX,
            toStatus: PartStatus.IN_REPAIR,
            reason: "transfer: to repair",
            transferId: repairDispatch.id,
            createdBy: "admin",
            createdAt: repairDispatchDate,
          },
        );

        stateUpdates.push({
          id: item.id,
          status: PartStatus.IN_REPAIR,
          location: null,
          updatedAt: repairDispatchDate,
        });
      }

      // Полный цикл для возвращаемой единицы:
      // ON_SHELF -> IN_REPAIR_BOX -> IN_REPAIR -> ON_SHELF.
      // Оба перехода через IN_REPAIR и обратно связаны с актами.
      const returnedBoxDate = daysAgo(11);

      movementRecords.push(
        {
          itemId: returnedItem.id,
          fromStatus: PartStatus.ON_SHELF,
          toStatus: PartStatus.IN_REPAIR_BOX,
          reason: "manual: to repair box",
          transferId: null,
          createdBy: "admin",
          createdAt: returnedBoxDate,
        },
        {
          itemId: returnedItem.id,
          fromStatus: PartStatus.IN_REPAIR_BOX,
          toStatus: PartStatus.IN_REPAIR,
          reason: "transfer: to repair",
          transferId: returnedDispatch.id,
          createdBy: "admin",
          createdAt: returnedDispatchDate,
        },
        {
          itemId: returnedItem.id,
          fromStatus: PartStatus.IN_REPAIR,
          toStatus: PartStatus.ON_SHELF,
          reason: "transfer: from repair",
          transferId: fromRepair.id,
          createdBy: "admin",
          createdAt: fromRepairDate,
        },
      );

      stateUpdates.push({
        id: returnedItem.id,
        status: PartStatus.ON_SHELF,
        location: returnedShelfLocation,
        updatedAt: fromRepairDate,
      });

      // Списание: ON_SHELF -> WRITTEN_OFF.
      const writtenOffItems = createdItems.filter(
        (item) => item.history === "WRITTEN_OFF",
      );

      if (writtenOffItems.length !== 1) {
        throw new Error("В демо-наборе должна быть одна списанная единица.");
      }

      const writtenOffDate = daysAgo(22);

      for (const item of writtenOffItems) {
        movementRecords.push({
          itemId: item.id,
          fromStatus: PartStatus.ON_SHELF,
          toStatus: PartStatus.WRITTEN_OFF,
          reason: "write-off",
          transferId: null,
          createdBy: "admin",
          createdAt: writtenOffDate,
        });

        stateUpdates.push({
          id: item.id,
          status: PartStatus.WRITTEN_OFF,
          location: null,
          updatedAt: writtenOffDate,
        });
      }

      // ---------------------------------------------------------
      // 4. Запись движений и обновление текущего состояния.
      //
      // История хранится отдельно от актуального статуса.
      // Сначала записываем все движения, затем устанавливаем
      // итоговые статусы комплектующих.
      // ---------------------------------------------------------

      const movementResult = await tx.movement.createMany({
        data: movementRecords,
      });

      for (const update of stateUpdates) {
        await tx.partItem.update({
          where: {
            id: update.id,
          },
          data: {
            status: update.status,
            location: update.location,
            updatedAt: update.updatedAt,
          },
        });
      }

      // Финальная проверка количества комплектующих и их статусов
      // непосредственно внутри транзакции.
      const persistedItems = await tx.partItem.findMany({
        select: {
          status: true,
        },
      });

      const persistedCounts: Record<PartStatus, number> = {
        [PartStatus.ON_SHELF]: 0,
        [PartStatus.IN_REPAIR_BOX]: 0,
        [PartStatus.IN_REPAIR]: 0,
        [PartStatus.WRITTEN_OFF]: 0,
      };

      for (const item of persistedItems) {
        //@ts-ignore
        persistedCounts[item.status] += 1;
      }

      const expectedCounts: Record<PartStatus, number> = {
        [PartStatus.ON_SHELF]: 8,
        [PartStatus.IN_REPAIR_BOX]: 3,
        [PartStatus.IN_REPAIR]: 3,
        [PartStatus.WRITTEN_OFF]: 1,
      };

      const statuses: PartStatus[] = [
        PartStatus.ON_SHELF,
        PartStatus.IN_REPAIR_BOX,
        PartStatus.IN_REPAIR,
        PartStatus.WRITTEN_OFF,
      ];

      for (const status of statuses) {
        if (persistedCounts[status] !== expectedCounts[status]) {
          throw new Error(
            `Проверка итоговых статусов не пройдена: ${status}. ` +
            `Ожидалось ${expectedCounts[status]}, ` +
            `получено ${persistedCounts[status]}.`,
          );
        }
      }

      if (persistedItems.length !== 15) {
        throw new Error(
          `Ожидалось 15 комплектующих, создано ${persistedItems.length}.`,
        );
      }

      return {
        models: modelDefinitions.length,
        items: createdItems.length,
        transfers: 3,
        transferLines: 5,
        movements: movementResult.count,
      };
    },
    {
      maxWait: 10_000,
      timeout: TRANSACTION_TIMEOUT,
    },
  );

  console.log(`✓ Created ${summary.models} part models`);
  console.log(
    `✓ Created ${summary.items} part items ` +
    "(8 shelf, 3 box, 3 repair, 1 written off)",
  );
  console.log(
    `✓ Created ${summary.transfers} transfers ` +
    `with ${summary.transferLines} lines`,
  );
  console.log(`✓ Created ${summary.movements} movements`);
}

async function run(): Promise<void> {
  let exitCode = 0;

  try {
    await main();
  } catch (error: unknown) {
    console.error(error);
    exitCode = 1;
  } finally {
    if (prisma) {
      try {
        await prisma.$disconnect();
      } catch (disconnectError: unknown) {
        console.error("Prisma disconnect error:", disconnectError);
        exitCode = 1;
      }
    }
  }

  if (exitCode !== 0) {
    process.exit(1);
  }
}

void run();