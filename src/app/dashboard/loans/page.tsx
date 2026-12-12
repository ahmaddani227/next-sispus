import { LoansManagement } from "@/features/loans";
import { getLoansPageDataAction } from "@/features/loans/actions/loans.actions";
import { requireRole } from "@/lib/auth/guard";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Transaksi Peminjaman - SIPUS Ar-Rasyid",
  description:
    "Sirkulasi peminjaman buku perpustakaan, pencatatan eksemplar, validasi kelayakan siswa, dan kontrol batas pinjaman madrasah.",
};

export default async function LoansPage() {
  await requireRole(["ADMIN", "PETUGAS"]);
  const res = await getLoansPageDataAction();

  return <LoansManagement initialData={res.data ?? null} />;
}
