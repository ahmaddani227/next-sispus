import { Users } from "@/features/users";
import { requireRole } from "@/lib/auth/guard";
import { getPenggunaListAction } from "@/features/users/actions/users.actions";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manajemen Petugas - SIPUS Ar-Rasyid",
  description:
    "Pengelolaan akun staf, otorisasi hak akses, dan penugasan role pustakawan madrasah MI & MTs Ar-Rasyid.",
};

export default async function UsersPage() {
  await requireRole(["ADMIN"]);
  const res = await getPenggunaListAction();

  return <Users initialUsers={res.data ?? []} />;
}
