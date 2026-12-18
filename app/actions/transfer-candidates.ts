'use server';

import { PartStatus, TransferType } from '@/app/generated/prisma/enums';
import { fail, ok, type ActionResult } from '@/lib/action-result';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-guards';
import type { PartItemListItem } from '@/lib/queries/types';

/**
 * Загружает доступные для выбранного типа акта позиции.
 *
 * Возвращает только позиции с подходящими текущими статусами.
 * Для одного запроса ограничивает выдачу 200 позициями.
 */
export async function getTransferCandidates(
  type: TransferType
): Promise<ActionResult<PartItemListItem[]>> {
  try {
    await requireUser();
  } catch {
    return fail('Требуется авторизация');
  }

  if (type === TransferType.ADJUST) {
    return fail('Тип акта ADJUST не поддерживается');
  }

  let statuses: PartStatus[];

  switch (type) {
    case TransferType.TO_REPAIR:
      statuses = [PartStatus.IN_REPAIR_BOX];
      break;

    case TransferType.FROM_REPAIR:
      statuses = [PartStatus.IN_REPAIR];
      break;

    case TransferType.WRITE_OFF:
      statuses = [
        PartStatus.ON_SHELF,
        PartStatus.IN_REPAIR_BOX,
        PartStatus.IN_REPAIR,
      ];
      break;

    default:
      return fail('Неподдерживаемый тип акта');
  }

  try {
    const items = await prisma.partItem.findMany({
      where: {
        status: {
          in: statuses,
        },
      },
      orderBy: [{ createdAt: 'desc' }],
      take: 200,
      include: {
        model: {
          select: {
            id: true,
            name: true,
            category: true,
            vendor: true,
          },
        },
      },
    });

    const candidates: PartItemListItem[] = items.map((item) => ({
      id: item.id,
      modelId: item.modelId,
      condition: item.condition,
      status: item.status,
      serialNumber: item.serialNumber,
      location: item.location,
      notes: item.notes,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      model: {
        id: item.model.id,
        name: item.model.name,
        category: item.model.category,
        vendor: item.model.vendor,
      },
    }));

    return ok(candidates);
  } catch (error) {
    console.error('[getTransferCandidates] Не удалось загрузить позиции:', error);

    return fail('Не удалось загрузить список позиций');
  }
}