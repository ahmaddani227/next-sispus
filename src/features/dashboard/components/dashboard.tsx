"use client";

import { MetricCards, type MetricCardProps } from "@/components/shared/metric-cards";
import { WelcomeBanner } from "./welcome-banner";
import { RecentTransactions } from "./recent-transactions";
import type { DashboardData } from "../types/dashboard.types";

interface DashboardProps {
  initialData: DashboardData;
  officerName?: string;
  role?: string;
}

export function Dashboard({ initialData, officerName, role }: DashboardProps) {
  return (
    <div className="space-y-6">
      <WelcomeBanner
        borrowedCount={initialData.stats.totalBorrowedCopies}
        overdueCount={initialData.stats.totalOverdueLoans}
        officerName={officerName}
        role={role}
      />

      <section aria-labelledby="metric-heading">
        <h2 id="metric-heading" className="sr-only">
          Ringkasan Operasional Perpustakaan
        </h2>
        <MetricCards items={initialData.metrics as MetricCardProps[]} columns={3} />
      </section>

      <section aria-labelledby="transaksi-heading">
        <h2 id="transaksi-heading" className="sr-only">
          Transaksi dan Sirkulasi Terkini
        </h2>
        <RecentTransactions transactions={initialData.transactions} />
      </section>
    </div>
  );
}
