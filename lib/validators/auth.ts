
import { z } from 'zod';

/**
 * Схема валидации данных для смены пароля.
 *
 * Проверяет наличие текущего пароля и длину нового пароля.
 */
export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, 'Введите текущий пароль'),

  newPassword: z
    .string()
    .min(8, 'Минимум 8 символов')
    .max(100, 'Слишком длинный пароль'),
});

/**
 * Тип входных данных для смены пароля,
 * автоматически выведенный из changePasswordSchema.
 */
export type ChangePasswordInput = z.infer<
  typeof changePasswordSchema
>;
