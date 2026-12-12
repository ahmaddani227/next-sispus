import { LoanExtensionsManagement } from "@/features/loan-extensions";
import { getLoanExtensionsPageDataAction } from "@/features/loan-extensions/actions/loan-extensions.actions";
import { requireRole } from "@/lib/auth/guard";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Perpanjangan Peminjaman - SIPUS Ar-Rasyid",
  description:
    "Layanan sirkulasi perpanjangan masa pinjam buku fisik per eksemplar, validasi batas kuota perpanjangan, dan histori persetujuan due date madrasah.",
};

export default async function LoanExtensionsPage() {
  await requireRole(["ADMIN", "PETUGAS"]);
  const res = await getLoanExtensionsPageDataAction();

  return <LoanExtensionsManagement initialData={res.data ?? null} />;
}
