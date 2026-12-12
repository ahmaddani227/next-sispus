import { Metadata } from "next";
import { requireRole } from "@/lib/auth/guard";
import { Transactions } from "@/features/transactions";
import { getTransactionHistoryData } from "@/features/transactions/services/transactions.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Riwayat Transaksi | SIPUS Ar-Rasyid",
  description:
    "Arsip lengkap riwayat peminjaman, pengembalian, perpanjangan, dan kasus buku perpustakaan.",
};

export default async function TransactionsPage() {
  await requireRole(["ADMIN", "PETUGAS"]);
  const initialData = await getTransactionHistoryData();

  return <Transactions initialData={initialData} />;
}
