// app/api/auth/[...nextauth]/route.ts

import { handlers } from "@/auth";

/**
 * Route Handler для всех эндпоинтов NextAuth v5.
 */
export const { GET, POST } = handlers;