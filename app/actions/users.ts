
'use server';

import { revalidatePath } from 'next/cache';

import bcrypt from 'bcryptjs';

import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth-guards';

import {
  ok,
  fail,
  fromZodError,
  type ActionResult,
} from '@/lib/action-result';

import {
  changePasswordSchema,
  type ChangePasswordInput,
} from '@/lib/validators/auth';

/**
 * Изменяет пароль текущего авторизованного пользователя.
 *
 * Проверяет входные данные, сверяет текущий пароль с хешем
 * в базе данных и сохраняет новый пароль в захешированном виде.
 *
 * @param input Текущий и новый пароли пользователя.
 * @returns Результат выполнения операции.
 */
export async function changePassword(
  input: ChangePasswordInput,
): Promise<ActionResult<void>> {
  let user;

  try {
    user = await requireUser();
  } catch {
    return fail('Требуется авторизация');
  }

  const parsed = changePasswordSchema.safeParse(input);

  if (!parsed.success) {
    return fromZodError(parsed.error);
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: {
        id: user.id,
      },
    });

    if (!dbUser) {
      return fail('Пользователь не найден');
    }

    const valid = await bcrypt.compare(
      parsed.data.currentPassword,
      dbUser.passwordHash,
    );

    if (!valid) {
      return fail('Текущий пароль неверен', {
        currentPassword: ['Неверный пароль'],
      });
    }

    const passwordHash = await bcrypt.hash(
      parsed.data.newPassword,
      10,
    );

    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        passwordHash,
      },
    });

    revalidatePath('/settings');

    return ok(undefined);
  } catch (error) {
    console.error('[changePassword]', error);

    return fail(
      'Не удалось изменить пароль. Попробуйте ещё раз.',
    );
  }
}
