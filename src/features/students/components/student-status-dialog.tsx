"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Info } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { toggleStudentStatusAction } from "../actions/students.actions";
import type { StudentItem } from "../types/students.types";

interface StudentStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentItem | null;
  onSuccess?: () => void;
}

export function StudentStatusDialog({
  open,
  onOpenChange,
  student,
  onSuccess,
}: StudentStatusDialogProps) {
  const [isPending, startTransition] = useTransition();

  if (!student) return null;

  const isDeactivating = student.status === "ACTIVE";

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await toggleStudentStatusAction(student.id);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      onOpenChange(false);
      onSuccess?.();
    });
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      variant={isDeactivating ? "warning" : "success"}
      title="Konfirmasi Perubahan Status Siswa"
      description={
        <>
          Apakah Anda yakin ingin{" "}
          {isDeactivating ? "menonaktifkan" : "mengaktifkan kembali"} status
          keanggotaan perpustakaan untuk siswa{" "}
          <strong className="text-foreground font-bold">
            {student.fullName}
          </strong>{" "}
          (NIS: {student.nis}
          {student.studentClass ? ` - ${student.studentClass.name}` : ""})?
        </>
      }
      confirmLabel={
        isDeactivating ? "Ya, Nonaktifkan Siswa" : "Ya, Aktifkan Siswa"
      }
      isLoading={isPending}
      closeOnConfirm={false}
      onConfirm={handleConfirm}
    >
      {isDeactivating ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
            <Info className="h-4 w-4 shrink-0" />
            Konsekuensi Penonaktifan:
          </div>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Siswa tidak dapat melakukan peminjaman baru di loket sirkulasi
              perpustakaan.
            </li>
            {student.activeLoansCount > 0 ? (
              <li className="font-medium">
                Tanggungan {student.activeLoansCount} buku yang sedang dipinjam
                tetap wajib dikembalikan tepat waktu.
              </li>
            ) : (
              <li>
                Siswa saat ini tidak memiliki tanggungan peminjaman buku aktif.
              </li>
            )}
            <li>
              Riwayat peminjaman, skorsing, dan kewajiban buku tetap tersimpan
              aman di sistem.
            </li>
          </ul>
        </div>
      ) : (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200">
          <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
            <Info className="h-4 w-4 shrink-0" />
            Informasi Pengaktifan:
          </div>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Siswa akan kembali memperoleh hak akses sirkulasi peminjaman buku
              perpustakaan.
            </li>
            {student.hasActiveSanction && (
              <li className="font-medium text-amber-700 dark:text-amber-300">
                Catatan: Siswa masih memiliki masa skorsing aktif sehingga
                peminjaman tetap dibatasi hingga skorsing berakhir.
              </li>
            )}
          </ul>
        </div>
      )}
    </ConfirmDialog>
  );
}
