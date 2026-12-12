"use client";

import { useState } from "react";
import {
  RotateCw,
  BookOpen,
  CalendarDays,
  CalendarClock,
  Check,
  Loader2,
} from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  addDaysToYmd,
  diffYmdDays,
  formatIndonesianYmd,
  getJakartaTodayYmd,
  type CirculationSettings,
} from "@/lib/circulation/circulation-utils";
import type { ExtensionCandidateItem } from "../types/loan-extensions.types";
import { AVATAR_COLOR_MAP } from "../constants/loan-extensions.constants";
import { cn } from "@/lib/utils";

interface ExtensionConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: ExtensionCandidateItem | null;
  settings: CirculationSettings;
  isExtending: boolean;
  onConfirm: (
    candidate: ExtensionCandidateItem,
    days: number,
    reason?: string,
    printSlip?: boolean
  ) => void;
}

export function ExtensionConfirmDialog({
  open,
  onOpenChange,
  candidate,
  settings,
  isExtending,
  onConfirm,
}: ExtensionConfirmDialogProps) {
  const [printSlip, setPrintSlip] = useState(true);
  const [reason, setReason] = useState("");

  if (!candidate) return null;

  const days = settings.DEFAULT_EXTENSION_DAYS;
  const todayYmd = getJakartaTodayYmd();
  const diff = diffYmdDays(todayYmd, candidate.tempoYmd);
  const diffLabel =
    diff < 0
      ? `Terlambat ${Math.abs(diff)}H`
      : diff === 0
      ? "Hari Ini"
      : `H-${diff}`;
  const newDueYmd = addDaysToYmd(candidate.tempoYmd, days);
  const remainingAfterThis = Math.max(
    0,
    candidate.maxExtensions - (candidate.used + 1)
  );

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Konfirmasi Perpanjangan Masa Pinjam"
      description="Periksa sisa kuota dan rincian sebelum memperbarui jatuh tempo ke database."
      icon={<RotateCw className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />}
      iconBgClass="bg-emerald-100 dark:bg-emerald-950/80"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            type="button"
            variant="ghost"
            disabled={isExtending}
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 text-muted-foreground hover:text-foreground"
          >
            Batal
          </Button>

          <Button
            type="button"
            disabled={isExtending || !candidate.canExtend}
            onClick={() => onConfirm(candidate, days, reason, printSlip)}
            className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 px-4 gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isExtending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>
              {isExtending ? "Menyimpan..." : "Ya, Setujui Perpanjangan"}
            </span>
          </Button>
        </div>
      }
    >
      <div className="p-5 space-y-3.5">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-border bg-slate-50/70 dark:bg-slate-900/40 space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-border/70">
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 select-none",
                  AVATAR_COLOR_MAP[candidate.avatarColor] || AVATAR_COLOR_MAP.a1
                )}
              >
                {candidate.ini}
              </div>
              <div>
                <div className="font-bold text-xs text-foreground">
                  {candidate.nama}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  <span className="font-mono text-[10.5px]">
                    NIS: {candidate.nis}
                  </span>{" "}
                  •{" "}
                  <b className="text-emerald-700 dark:text-emerald-400">
                    {candidate.kelas}
                  </b>
                </div>
              </div>
            </div>

            <Badge variant="info" size="sm" className="text-[9.5px] font-bold">
              BORROWED
            </Badge>
          </div>

          <div>
            <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
              <span>{candidate.judul}</span>
            </div>
            <div className="text-[10.5px] text-muted-foreground mt-0.5">
              Kode: <b className="font-mono">{candidate.kode}</b> • Lokasi:{" "}
              {candidate.lokasi}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/70 text-xs">
            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-border bg-white dark:bg-card">
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">
                BATAS TEMPO SAAT INI
              </span>
              <div className="flex items-center gap-1.5 font-bold text-foreground mt-1 text-[11.5px]">
                <CalendarDays className="w-3.5 h-3.5 text-muted-foreground" />
                <span>
                  {formatIndonesianYmd(candidate.tempoYmd, true)} ({diffLabel})
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40">
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase block">
                BATAS TEMPO BARU
              </span>
              <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-200 mt-1 text-[11.5px]">
                <CalendarClock className="w-3.5 h-3.5 text-emerald-700" />
                <span>
                  {formatIndonesianYmd(newDueYmd, true)} (+{days}H)
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/30 space-y-1.5">
          <div className="flex items-center justify-between">
            <Badge variant="success" dot className="font-bold text-[10.5px]">
              Perpanjangan ke-{candidate.used + 1} dari maks {candidate.maxExtensions}×
            </Badge>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              Sisa Setelah Ini: {remainingAfterThis}×
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Sesuai konfigurasi `system_settings`, perpanjangan default menambah{" "}
            {days} hari kalender dan tercatat permanen di `loan_extensions`.
          </p>
        </div>

        <div>
          <label className="text-[11px] font-bold text-foreground block mb-1">
            Alasan Perpanjangan (Opsional)
          </label>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Belum selesai membaca buku referensi..."
            className="text-xs min-h-14"
          />
        </div>

        <div className="flex items-center space-x-2 pt-1">
          <Checkbox
            id="slipConfirm"
            checked={printSlip}
            onCheckedChange={(checked) => setPrintSlip(!!checked)}
          />
          <label
            htmlFor="slipConfirm"
            className="text-xs font-medium text-foreground cursor-pointer select-none"
          >
            Cetak slip perpanjangan baru setelah disimpan
          </label>
        </div>
      </div>
    </ModalDialog>
  );
}
