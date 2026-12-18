// app/(app)/models/page.tsx

import type { Metadata } from "next";

import { listPartModels } from "@/lib/queries/models";
import { ModelsClient } from "@/components/models/models-client";

export const metadata: Metadata = {
  title: "Модели",
};

/**
 * Страница справочника моделей комплектующих.
 * Загружает модели на сервере и передаёт их клиентскому интерфейсу.
 */
export default async function ModelsPage() {
  const models = await listPartModels();

  return <ModelsClient models={models} />;
}