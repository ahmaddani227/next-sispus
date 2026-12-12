import { Returns } from "@/features/returns";
import { getActiveLoansAction } from "@/features/returns/actions/returns.actions";
import { requireRole } from "@/lib/auth/guard";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pengembalian Buku - SIPUS Ar-Rasyid",
  description:
    "Proses pengembalian buku, pengecekan kondisi, dan tindak lanjut denda atau penggantian.",
};

export default async function ReturnsPage() {
  await requireRole(["ADMIN", "PETUGAS"]);
  const res = await getActiveLoansAction();

  return (
    <Returns
      initialItems={res.data?.items ?? []}
      initialToday={res.data?.today ?? ""}
    />
  );
}