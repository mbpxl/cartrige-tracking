
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { TransferDetailView } from '@/components/transfers/transfer-detail-view';
import { getTransferById } from '@/lib/queries/transfers';
import { getMovementsByTransfer } from '@/lib/queries/movements';

export const metadata: Metadata = {
  title: 'Акт',
};

interface TransferPageProps {
  params: Promise<{
    id: string;
  }>;
}

/**
 * Детальная страница акта.
 *
 * Получает акт и историю его движений по идентификатору.
 * Если акт не найден, возвращает страницу 404.
 */
export default async function TransferPage({
  params,
}: TransferPageProps) {
  const { id } = await params;

  const transfer = await getTransferById(id);

  if (!transfer) {
    notFound();
  }

  const movements = await getMovementsByTransfer(id);

  return (
    <TransferDetailView
      transfer={transfer}
      movements={movements}
    />
  );
}
