import type { Metadata } from "next";
import { Dashboard } from "@/features/dashboard";
import { getDashboardData } from "@/features/dashboard/services/dashboard.service";
import { requireRole } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Admin - SIPUS Ar-Rasyid",
  description:
    "Dashboard administrasi perpustakaan madrasah MI & MTs Ar-Rasyid.",
};

export default async function DashboardPage() {
  const user = await requireRole(["ADMIN", "PETUGAS"]);
  const data = await getDashboardData();

  return (
    <Dashboard
      initialData={data}
      officerName={user.fullName}
      role={user.role}
    />
  );
}
