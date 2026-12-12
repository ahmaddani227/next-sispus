import { Cases } from "@/features/cases";
import { getCasesAction } from "@/features/cases/actions/cases.actions";
import { requireRole } from "@/lib/auth/guard";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manajemen Kasus & Sanksi - SIPUS Ar-Rasyid",
  description:
    "Manajemen sanksi keterlambatan dan kewajiban penggantian buku perpustakaan madrasah.",
};

export default async function CasesPage() {
  await requireRole(["ADMIN", "PETUGAS"]);
  const res = await getCasesAction();

  return (
    <Cases
      initialData={
        res.data ?? { sanctions: [], obligations: [], blockedStudentCount: 0 }
      }
    />
  );
}