// app/(app)/page.tsx

import {
  PackageCheck,
  Archive,
  Wrench,
  Trash2,
} from "lucide-react";

import { getDashboardStats } from "@/lib/queries/dashboard";

import { StatCard } from "@/components/dashboard/stat-card";
import { PendingAlert } from "@/components/dashboard/pending-alert";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { DailySentChart } from "@/components/dashboard/daily-sent-chart";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import { RecentTransfers } from "@/components/dashboard/recent-transfers";

/**
 * Главная страница Toner Tracking.
 * Отображает складские показатели, динамику отправок,
 * распределение по категориям и последние складские акты.
 */
export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Предупреждение о длительном ожидании отправки */}
      <PendingAlert
        count={stats.pendingInBoxOlderThan14Days}
      />

      {/* Основные показатели склада */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="На стеллаже"
          value={stats.counts.ON_SHELF}
          icon={PackageCheck}
          accent="emerald"
          href="/inventory?status=ON_SHELF"
          description="готовы к использованию"
        />

        <StatCard
          title="В коробке"
          value={stats.counts.IN_REPAIR_BOX}
          icon={Archive}
          accent="amber"
          href="/inventory?status=IN_REPAIR_BOX"
          description="ждут отправки"
        />

        <StatCard
          title="В ремонте"
          value={stats.counts.IN_REPAIR}
          icon={Wrench}
          accent="sky"
          href="/inventory?status=IN_REPAIR"
          description="у подрядчика"
        />

        <StatCard
          title="Списано"
          value={stats.counts.WRITTEN_OFF}
          icon={Trash2}
          accent="zinc"
          href="/inventory?status=WRITTEN_OFF"
          description="выведено из оборота"
        />
      </div>

      {/* Динамика отправок и быстрые действия */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DailySentChart
            data={stats.dailySent}
            total={stats.sentLast30Days}
          />
        </div>

        <QuickActions />
      </div>

      {/* Распределение по категориям и последние акты */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CategoryBreakdown
            byCategory={stats.byCategory}
          />
        </div>

        <RecentTransfers
          transfers={stats.recentTransfers}
        />
      </div>
    </div>
  );
}