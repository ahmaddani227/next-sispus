"use client";

import { useState } from "react";
import {
  ArrowDownLeft,
  BookX,
  CheckCircle2,
  Hammer,
  Loader2,
  RefreshCcw,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { addDaysYmd, formatYmd } from "@/utils/date-only";
import type {
  ActiveLoanItem,
  ReplacementType,
  ReturnCondition,
  ReturnFormValues,
  ReturnProblemType,
} from "../types/returns.types";

interface ReturnProcessDialogProps {
  item: ActiveLoanItem | null;
  today: string;
  isLoading: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ReturnFormValues) => void;
}

export function ReturnProcessDialog({
  item,
  today,
  isLoading,
  onOpenChange,
  onSubmit,
}: ReturnProcessDialogProps) {
  return (
    <ModalDialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!isLoading) onOpenChange(open);
      }}
      size="lg"
      title="Proses Pengembalian Buku"
      description="Pilih kondisi buku saat dikembalikan. Keterlambatan dihitung otomatis."
      icon={<ArrowDownLeft className="w-4 h-4" />}
      hideClose={isLoading}
    >
      {/* key = id supaya form otomatis ter-reset setiap membuka item berbeda */}
      {item && (
        <ReturnForm
          key={item.id}
          item={item}
          today={today}
          isLoading={isLoading}
          onCancel={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      )}
    </ModalDialog>
  );
}

interface ChoiceProps {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  hint: string;
  tone?: "good" | "warn" | "danger";
  disabled?: boolean;
}

function Choice({ selected, onClick, icon, title, hint, tone = "good", disabled }: ChoiceProps) {
  const toneSelected = {
    good: "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-emerald-600/40",
    warn: "border-amber-600 bg-amber-50 dark:bg-amber-950/40 ring-1 ring-amber-600/40",
    danger: "border-rose-600 bg-rose-50 dark:bg-rose-950/40 ring-1 ring-rose-600/40",
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={cn(
        "flex flex-1 items-start gap-2.5 rounded-xl border p-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60",
        selected ? toneSelected : "border-border bg-card hover:bg-muted/50"
      )}
    >
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="space-y-0.5">
        <span className="block text-xs font-bold text-foreground">{title}</span>
        <span className="block text-[11px] leading-snug text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}

function ReturnForm({
  item,
  today,
  isLoading,
  onCancel,
  onSubmit,
}: {
  item: ActiveLoanItem;
  today: string;
  isLoading: boolean;
  onCancel: () => void;
  onSubmit: (values: ReturnFormValues) => void;
}) {
  const [condition, setCondition] = useState<ReturnCondition>("GOOD");
  const [problemType, setProblemType] = useState<ReturnProblemType | null>(null);
  const [followUp, setFollowUp] = useState<ReplacementType | null>(null);
  const [notes, setNotes] = useState("");

  const effectiveFollowUp: ReplacementType | null =
    problemType === "LOST" ? "REPLACE_BOOK" : followUp;

  const canSubmit =
    condition === "GOOD" ||
    (problemType === "LOST") ||
    (problemType === "DAMAGED" && followUp !== null);

  const suspensionEnd =
    item.lateDays > 0 ? addDaysYmd(today, item.lateDays - 1) : null;

  const pickCondition = (next: ReturnCondition) => {
    setCondition(next);
    if (next === "GOOD") {
      setProblemType(null);
      setFollowUp(null);
    }
  };

  const pickProblem = (next: ReturnProblemType) => {
    setProblemType(next);
    setFollowUp(next === "LOST" ? "REPLACE_BOOK" : null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isLoading) return;
    onSubmit(
      condition === "GOOD"
        ? { condition }
        : {
            condition,
            problemType: problemType ?? undefined,
            followUp: effectiveFollowUp ?? undefined,
            notes: notes.trim() || undefined,
          }
    );
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-5 p-6">
        {/* Ringkasan peminjaman */}
        <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs">
          <div className="font-bold text-foreground text-sm">{item.bookTitle}</div>
          <div className="mt-1 text-muted-foreground font-mono">{item.copyCode}</div>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
            <div>
              <span className="text-muted-foreground">Peminjam: </span>
              <span className="font-semibold text-foreground">{item.studentName}</span>
            </div>
            <div>
              <span className="text-muted-foreground">NIS: </span>
              <span className="font-mono font-semibold text-foreground">{item.nis}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Jatuh tempo: </span>
              <span className="font-semibold text-foreground">{formatYmd(item.dueDate)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Dikembalikan: </span>
              <span className="font-semibold text-foreground">{formatYmd(today)}</span>
            </div>
          </div>
        </div>

        {/* Pratinjau keterlambatan / skorsing */}
        {item.lateDays > 0 ? (
          <div className="flex gap-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-xs">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="space-y-0.5">
              <div className="font-bold text-rose-800 dark:text-rose-300">
                Terlambat {item.lateDays} hari — skorsing otomatis dibuat
              </div>
              <div className="text-rose-700/90 dark:text-rose-300/80">
                Siswa tidak dapat meminjam pada {formatYmd(today)} sampai{" "}
                {formatYmd(suspensionEnd)}.
              </div>
            </div>
          </div>
        ) : (
          <div className="flex gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-xs">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <div className="font-semibold text-emerald-800 dark:text-emerald-300">
              Tidak terlambat — tidak ada skorsing.
            </div>
          </div>
        )}

        {/* Kondisi utama */}
        <div className="space-y-2">
          <Label className="text-xs font-bold text-foreground">
            Kondisi Buku <span className="text-rose-500">*</span>
          </Label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Choice
              selected={condition === "GOOD"}
              onClick={() => pickCondition("GOOD")}
              disabled={isLoading}
              icon={<CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />}
              title="Baik (GOOD)"
              hint="Buku kembali ke rak dan berstatus tersedia."
            />
            <Choice
              selected={condition === "PROBLEM"}
              onClick={() => pickCondition("PROBLEM")}
              disabled={isLoading}
              tone="warn"
              icon={<TriangleAlert className="w-4 h-4 text-amber-700 dark:text-amber-400" />}
              title="Bermasalah (PROBLEM)"
              hint="Buku rusak atau hilang dan perlu tindak lanjut."
            />
          </div>
        </div>

        {/* Jenis masalah */}
        {condition === "PROBLEM" && (
          <div className="space-y-2">
            <Label className="text-xs font-bold text-foreground">
              Jenis Masalah <span className="text-rose-500">*</span>
            </Label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Choice
                selected={problemType === "DAMAGED"}
                onClick={() => pickProblem("DAMAGED")}
                disabled={isLoading}
                tone="warn"
                icon={<Hammer className="w-4 h-4 text-amber-700 dark:text-amber-400" />}
                title="Rusak (DAMAGED)"
                hint="Buku dikembalikan tetapi tidak layak pinjam."
              />
              <Choice
                selected={problemType === "LOST"}
                onClick={() => pickProblem("LOST")}
                disabled={isLoading}
                tone="danger"
                icon={<BookX className="w-4 h-4 text-rose-700 dark:text-rose-400" />}
                title="Hilang (LOST)"
                hint="Buku tidak dapat dikembalikan. Wajib diganti."
              />
            </div>
          </div>
        )}

        {/* Tindak lanjut untuk buku rusak */}
        {condition === "PROBLEM" && problemType === "DAMAGED" && (
          <div className="space-y-2">
            <Label className="text-xs font-bold text-foreground">
              Tindak Lanjut <span className="text-rose-500">*</span>
            </Label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Choice
                selected={followUp === "REPAIR"}
                onClick={() => setFollowUp("REPAIR")}
                disabled={isLoading}
                icon={<Hammer className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />}
                title="Perbaiki (REPAIR)"
                hint="Buku diperbaiki, lalu tersedia lagi setelah diverifikasi."
              />
              <Choice
                selected={followUp === "REPLACE_BOOK"}
                onClick={() => setFollowUp("REPLACE_BOOK")}
                disabled={isLoading}
                icon={<RefreshCcw className="w-4 h-4 text-blue-700 dark:text-blue-400" />}
                title="Ganti Buku (REPLACE_BOOK)"
                hint="Siswa menyediakan buku pengganti yang sesuai."
              />
            </div>
          </div>
        )}

        {condition === "PROBLEM" && problemType && (
          <div className="space-y-2">
            <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300">
              Siswa akan <b>diblokir dari peminjaman baru</b> sampai kewajiban ini
              diselesaikan dan diverifikasi petugas di menu Manajemen Kasus.
            </div>
            <Label htmlFor="return-notes" className="text-xs font-bold text-foreground">
              Catatan (opsional)
            </Label>
            <Textarea
              id="return-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              disabled={isLoading}
              placeholder="Contoh: sampul sobek, halaman 20–35 terlepas."
              className="text-xs min-h-20"
            />
          </div>
        )}
      </div>

      <div className="p-4 px-6 border-t border-border flex items-center justify-end gap-2.5 bg-muted/40">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isLoading}
          className="text-xs font-semibold"
        >
          Batal
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={!canSubmit || isLoading}
          className="gap-1.5 text-xs font-bold bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memproses...
            </>
          ) : (
            "Konfirmasi Pengembalian"
          )}
        </Button>
      </div>
    </form>
  );
}
