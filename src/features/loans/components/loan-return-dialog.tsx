"use client";

import { useState } from "react";
import {
  ArrowDownLeft,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type {
  LoanItem,
  LoanReturnData,
  ReplacementType,
  ReturnCondition,
  ReturnProblemType,
} from "../types/loans.types";
import { cn } from "@/lib/utils";

interface LoanReturnDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loan: LoanItem | null;
  isReturning: boolean;
  onSubmitReturn: (data: LoanReturnData) => void;
}

function LoanReturnForm({
  loan,
  isReturning,
  onSubmitReturn,
  onCancel,
}: {
  loan: LoanItem;
  isReturning: boolean;
  onSubmitReturn: (data: LoanReturnData) => void;
  onCancel: () => void;
}) {
  const [returnCondition, setReturnCondition] =
    useState<ReturnCondition>("GOOD");
  const [problemType, setProblemType] =
    useState<ReturnProblemType>("DAMAGED");
  const [replacementType, setReplacementType] =
    useState<ReplacementType>("REPAIR");
  const [description, setDescription] = useState("");

  const estimatedLateDays = loan.remainingDays < 0 ? Math.abs(loan.remainingDays) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitReturn({
      detailId: loan.id,
      returnCondition,
      problemType: returnCondition === "PROBLEM" ? problemType : null,
      replacementType:
        returnCondition === "PROBLEM"
          ? problemType === "LOST"
            ? "REPLACE_BOOK"
            : replacementType
          : null,
      description: returnCondition === "PROBLEM" ? description : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      {/* Info Ringkas Buku & Siswa */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-border bg-slate-50/70 dark:bg-slate-900/40 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <b className="text-xs sm:text-sm text-foreground">{loan.bookTitle}</b>
          <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            {loan.copyCode}
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          Peminjam: <b className="text-foreground">{loan.studentName}</b> (NIS:{" "}
          <span className="font-mono">{loan.studentNis}</span>) • Tempo:{" "}
          <b className="font-mono">{loan.dueDateLabel}</b>
        </div>
      </div>

      {/* Warning Keterlambatan (PRD Section 5) */}
      {estimatedLateDays > 0 && (
        <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <b>Terlambat {estimatedLateDays} Hari!</b> Sesuai aturan PRD, sistem akan
            menerbitkan <b>skorsing otomatis selama {estimatedLateDays} hari</b> mulai
            hari ini sehingga siswa tidak dapat meminjam selama masa skorsing.
          </div>
        </div>
      )}

      {/* Pilihan Kondisi Utama (PRD Section 6: GOOD vs PROBLEM) */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-foreground block">
          Kondisi Pengembalian Buku (PRD Section 6)
        </label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setReturnCondition("GOOD")}
            className={cn(
              "p-3 rounded-xl border text-left transition-all cursor-pointer",
              returnCondition === "GOOD"
                ? "border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/40 ring-1 ring-emerald-600"
                : "border-border hover:bg-muted/40"
            )}
          >
            <div className="flex items-center gap-2 font-bold text-xs text-foreground">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>GOOD (Kondisi Baik)</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Eksemplar kembali menjadi AVAILABLE.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setReturnCondition("PROBLEM")}
            className={cn(
              "p-3 rounded-xl border text-left transition-all cursor-pointer",
              returnCondition === "PROBLEM"
                ? "border-rose-600 bg-rose-50/80 dark:bg-rose-950/40 ring-1 ring-rose-600"
                : "border-border hover:bg-muted/40"
            )}
          >
            <div className="flex items-center gap-2 font-bold text-xs text-foreground">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>PROBLEM (Rusak / Hilang)</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Membuat kewajiban perbaikan/penggantian PENDING.
            </p>
          </button>
        </div>
      </div>

      {/* Sub-pilihan jika PROBLEM */}
      {returnCondition === "PROBLEM" && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Jenis Masalah
              </label>
              <select
                value={problemType}
                onChange={(e) => {
                  const val = e.target.value as ReturnProblemType;
                  setProblemType(val);
                  if (val === "LOST") setReplacementType("REPLACE_BOOK");
                }}
                className="w-full h-9 px-3 text-xs bg-white dark:bg-card border border-border rounded-lg"
              >
                <option value="DAMAGED">DAMAGED (Buku Rusak)</option>
                <option value="LOST">LOST (Buku Hilang)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Tindak Lanjut Kewajiban
              </label>
              <select
                value={problemType === "LOST" ? "REPLACE_BOOK" : replacementType}
                disabled={problemType === "LOST"}
                onChange={(e) =>
                  setReplacementType(e.target.value as ReplacementType)
                }
                className="w-full h-9 px-3 text-xs bg-white dark:bg-card border border-border rounded-lg disabled:opacity-60"
              >
                {problemType === "DAMAGED" && (
                  <option value="REPAIR">REPAIR (Perbaikan Buku)</option>
                )}
                <option value="REPLACE_BOOK">
                  REPLACE_BOOK (Ganti Buku Baru)
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-foreground block mb-1">
              Keterangan Kerusakan / Kehilangan
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi buku rusak/hilang untuk catatan kewajiban..."
              className="text-xs min-h-16 bg-white dark:bg-card"
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isReturning}
          className="text-xs h-9 px-4"
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isReturning}
          className={cn(
            "text-xs h-9 px-5 font-bold text-white gap-1.5 cursor-pointer",
            returnCondition === "PROBLEM"
              ? "bg-rose-700 hover:bg-rose-800"
              : "bg-emerald-800 hover:bg-emerald-900"
          )}
        >
          {isReturning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ArrowDownLeft className="w-4 h-4" />
          )}
          <span>
            {isReturning ? "Memproses..." : "Konfirmasi Pengembalian"}
          </span>
        </Button>
      </div>
    </form>
  );
}

export function LoanReturnDialog({
  open,
  onOpenChange,
  loan,
  isReturning,
  onSubmitReturn,
}: LoanReturnDialogProps) {
  if (!loan) return null;

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Proses Pengembalian Eksemplar Buku"
      description="Pencatatan pengembalian per eksemplar beserta perhitungan keterlambatan & sanksi otomatis."
      icon={<ArrowDownLeft className="w-4 h-4 text-blue-800 dark:text-blue-300" />}
      iconBgClass="bg-blue-100 dark:bg-blue-950/80"
      headerBadge={
        <Badge variant="info" size="sm" className="font-bold text-[10px]">
          {loan.copyCode}
        </Badge>
      }
    >
      <LoanReturnForm
        key={loan.id}
        loan={loan}
        isReturning={isReturning}
        onSubmitReturn={onSubmitReturn}
        onCancel={() => onOpenChange(false)}
      />
    </ModalDialog>
  );
}
