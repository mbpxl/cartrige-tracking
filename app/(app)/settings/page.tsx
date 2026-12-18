
import type { Metadata } from 'next';

import { requireUser } from '@/lib/auth-guards';
import { SettingsClient } from '@/components/settings/settings-client';

export const metadata: Metadata = {
  title: 'Настройки',
};

/**
 * Серверная страница настроек.
 *
 * Получает информацию о текущем пользователе
 * и передаёт её клиентскому компоненту.
 */
export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <SettingsClient
      user={{
        username: user.username,
        role: user.role,
      }}
    />
  );
}
