"use client";

import { useState } from "react";
import { Edit, Lock, Check, Loader2 } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDaysToYmd, getJakartaTodayYmd } from "@/lib/circulation/circulation-utils";
import type {
  BookCopyCandidate,
  LoanEditData,
  LoanItem,
} from "../types/loans.types";

interface LoanEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loan: LoanItem | null;
  availableCopies: BookCopyCandidate[];
  isUpdating: boolean;
  onSave: (data: LoanEditData) => void;
}

interface LoanEditFormProps {
  loan: LoanItem;
  availableCopies: BookCopyCandidate[];
  isUpdating: boolean;
  onSave: (data: LoanEditData) => void;
  onCancel: () => void;
}

function LoanEditForm({
  loan,
  availableCopies,
  isUpdating,
  onSave,
  onCancel,
}: LoanEditFormProps) {
  const [bookCopyId, setBookCopyId] = useState<string>(loan.bookCopyId);
  const [dueDateYmd, setDueDateYmd] = useState<string>(loan.dueDateYmd);

  const copyOptions = [
    {
      id: loan.bookCopyId,
      copyCode: loan.copyCode,
      title: loan.bookTitle,
      shelfName: loan.shelfName,
      isCurrent: true,
    },
    ...availableCopies
      .filter((c) => c.id !== loan.bookCopyId)
      .map((c) => ({
        id: c.id,
        copyCode: c.copyCode,
        title: c.title,
        shelfName: c.shelfName,
        isCurrent: false,
      })),
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      detailId: loan.id,
      bookCopyId,
      dueDateYmd,
    });
  };

  const handleApplyPreset = (daysToAdd: number) => {
    const base = getJakartaTodayYmd();
    setDueDateYmd(addDaysToYmd(base, daysToAdd));
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      {/* Box Data Terkunci */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-border bg-slate-100/70 dark:bg-slate-900/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0">
            {loan.studentInitial}
          </div>
          <div>
            <div className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-1.5">
              <span>{loan.studentName}</span>
              <span className="font-mono text-xs text-muted-foreground font-normal">
                (NIS: {loan.studentNis})
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Kelas {loan.studentClass} • TA {loan.studentAcademicYear}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <span className="font-mono text-xs font-bold px-2 py-1 rounded bg-white dark:bg-card border border-border text-foreground">
            {loan.transactionCode}
          </span>
          <Badge variant="neutral" className="text-[10px] font-bold tracking-wider uppercase">
            TERKUNCI
          </Badge>
        </div>
      </div>

      {/* Pilihan Eksemplar */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-foreground block">
          Eksemplar Buku Dipinjam (Tukar jika salah scan)
        </label>
        <select
          value={bookCopyId}
          onChange={(e) => setBookCopyId(e.target.value)}
          className="w-full h-9 px-3 text-xs font-medium text-foreground bg-white dark:bg-card border border-slate-300 dark:border-border rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-700 cursor-pointer"
        >
          {copyOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.copyCode} — {c.title} [Rak: {c.shelfName}]
              {c.isCurrent ? " (Saat Ini)" : " (AVAILABLE)"}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-muted-foreground">
          Jika eksemplar ditukar, eksemplar lama otomatis kembali menjadi AVAILABLE di database.
        </p>
      </div>

      {/* Row Form: Tanggal Mulai & Penyesuaian Jatuh Tempo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-bold text-foreground block mb-1">
            Tanggal Mulai Peminjaman
          </label>
          <div className="h-9 px-3 rounded-lg border border-slate-200 dark:border-border bg-slate-100 dark:bg-slate-900/50 flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>{loan.loanDateLabel}</span>
            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
          <p className="text-[10.5px] text-muted-foreground mt-1">
            Tanggal pinjam awal dikunci untuk integritas data transaksi.
          </p>
        </div>

        <div>
          <label className="text-xs font-bold text-foreground block mb-1">
            Penyesuaian Tanggal Jatuh Tempo
          </label>
          <Input
            type="date"
            min={loan.loanDateYmd}
            value={dueDateYmd}
            onChange={(e) => setDueDateYmd(e.target.value)}
            className="h-9 text-xs font-mono font-bold text-foreground border-slate-300 dark:border-border"
          />
          <div className="flex items-center gap-1.5 mt-1.5">
            <span className="text-[10.5px] text-muted-foreground shrink-0">Preset:</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleApplyPreset(3)}
              className="h-7 text-[10.5px] px-2 py-0 border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              +3 Hari dari Hari Ini
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleApplyPreset(7)}
              className="h-7 text-[10.5px] px-2 py-0 border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              +7 Hari dari Hari Ini
            </Button>
          </div>
        </div>
      </div>

      {/* Petugas Info */}
      <div>
        <label className="text-xs font-bold text-foreground block mb-1">
          Petugas Pemroses Awal
        </label>
        <div className="h-9 px-3 rounded-lg border border-slate-200 dark:border-border bg-slate-100 dark:bg-slate-900/50 flex items-center justify-between text-xs text-muted-foreground font-medium">
          <span>{loan.processedBy}</span>
          <Badge variant="neutral" size="sm" className="text-[10px]">
            Tercatat di Database
          </Badge>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-2 h-2 rounded-full bg-emerald-600" />
          <span>Disimpan secara atomik ke PostgreSQL.</span>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isUpdating}
            className="text-xs h-9 px-4 border-border"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isUpdating}
            className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 px-5 gap-2 shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isUpdating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>{isUpdating ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </Button>
        </div>
      </div>
    </form>
  );
}

export function LoanEditDialog({
  open,
  onOpenChange,
  loan,
  availableCopies,
  isUpdating,
  onSave,
}: LoanEditDialogProps) {
  if (!loan) return null;

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Edit Data Transaksi Peminjaman"
      description={
        <span>
          Perbarui parameter sirkulasi kode{" "}
          <b className="font-mono text-emerald-700 dark:text-emerald-400 font-bold">
            {loan.transactionCode}
          </b>
        </span>
      }
      icon={<Edit className="w-4 h-4 text-amber-800 dark:text-amber-300" />}
      iconBgClass="bg-amber-100 dark:bg-amber-950/80"
      headerBadge={
        <Badge variant="warning" size="sm" className="font-bold text-[10.5px]">
          Mode Koreksi Sirkulasi
        </Badge>
      }
    >
      <LoanEditForm
        key={`${loan.id}-${loan.bookCopyId}-${loan.dueDateYmd}`}
        loan={loan}
        availableCopies={availableCopies}
        isUpdating={isUpdating}
        onSave={onSave}
        onCancel={() => onOpenChange(false)}
      />
    </ModalDialog>
  );
}
