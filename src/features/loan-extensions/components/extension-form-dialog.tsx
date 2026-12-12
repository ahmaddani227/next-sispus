"use client";

import { useState } from "react";
import { CalendarClock, Check, Loader2 } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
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

interface ExtensionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: ExtensionCandidateItem | null;
  settings: CirculationSettings;
  isExtending: boolean;
  onSave: (
    candidate: ExtensionCandidateItem,
    days: number,
    reason?: string,
    printSlip?: boolean
  ) => void;
}

interface ExtensionInnerFormProps {
  candidate: ExtensionCandidateItem;
  settings: CirculationSettings;
  isExtending: boolean;
  onSave: (
    candidate: ExtensionCandidateItem,
    days: number,
    reason?: string,
    printSlip?: boolean
  ) => void;
  onCancel: () => void;
}

function ExtensionInnerForm({
  candidate,
  settings,
  isExtending,
  onSave,
  onCancel,
}: ExtensionInnerFormProps) {
  const [days, setDays] = useState<number>(settings.DEFAULT_EXTENSION_DAYS);
  const [catatan, setCatatan] = useState<string>("");
  const [slip, setSlip] = useState<boolean>(true);

  const safeDays = Math.min(30, Math.max(1, Number(days) || 1));
  const newDueYmd = addDaysToYmd(candidate.tempoYmd, safeDays);
  const todayYmd = getJakartaTodayYmd();
  const isOverdueToday = diffYmdDays(todayYmd, candidate.tempoYmd) <= 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(candidate, safeDays, catatan, slip);
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-4">
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-border bg-slate-50/70 dark:bg-slate-900/40 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-border/70">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none",
                AVATAR_COLOR_MAP[candidate.avatarColor] || AVATAR_COLOR_MAP.a1
              )}
            >
              {candidate.ini}
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm text-foreground">
                {candidate.nama}
              </div>
              <div className="text-[11px] text-muted-foreground">
                <span className="font-mono">NIS: {candidate.nis}</span> •{" "}
                {candidate.kelas}
              </div>
            </div>
          </div>

          <Badge variant="success" size="sm" className="font-bold text-[10.5px]">
            Status Layak Perpanjang
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-muted-foreground block text-[11px]">
              Buku &amp; Kode Eksemplar:
            </span>
            <b className="text-foreground block">{candidate.judul}</b>
            <span className="font-mono text-[10.5px] text-emerald-800 dark:text-emerald-400 font-bold">
              {candidate.kode}
            </span>
          </div>

          <div className="space-y-0.5 text-[11.5px]">
            <div>
              Tanggal Pinjam Semula:{" "}
              <b className="font-mono text-foreground">
                {formatIndonesianYmd(candidate.pinjamYmd, true)}
              </b>
            </div>
            <div>
              Batas Jatuh Tempo Semula:{" "}
              <b className="font-mono text-rose-600 dark:text-rose-400 font-bold">
                {formatIndonesianYmd(candidate.tempoYmd, true)}{" "}
                {isOverdueToday && "(Hari Ini / Lewat)"}
              </b>
            </div>
            <div>
              Kuota Perpanjangan:{" "}
              <b className="text-emerald-700 dark:text-emerald-400">
                Ke-{candidate.used + 1} dari maks {candidate.maxExtensions}×
              </b>
            </div>
          </div>
        </div>
      </div>

      {/* Pilihan Durasi Perpanjangan */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-foreground block">
          Durasi Perpanjangan (Hari Kalender):
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setDays(settings.DEFAULT_EXTENSION_DAYS)}
            className={cn(
              "p-3 rounded-xl border text-left transition-all cursor-pointer",
              safeDays === settings.DEFAULT_EXTENSION_DAYS
                ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-emerald-600"
                : "border-slate-200 dark:border-border hover:bg-slate-50 dark:hover:bg-slate-900/50"
            )}
          >
            <b className="text-xs font-bold text-foreground block">
              +{settings.DEFAULT_EXTENSION_DAYS} Hari (Default Sistem)
            </b>
            <span className="text-[11px] text-muted-foreground block">
              Sesuai `DEFAULT_EXTENSION_DAYS`
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDays(14)}
            className={cn(
              "p-3 rounded-xl border text-left transition-all cursor-pointer",
              safeDays === 14
                ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 ring-1 ring-emerald-600"
                : "border-slate-200 dark:border-border hover:bg-slate-50 dark:hover:bg-slate-900/50"
            )}
          >
            <b className="text-xs font-bold text-foreground block">
              +14 Hari (Khusus)
            </b>
            <span className="text-[11px] text-muted-foreground block">
              Kebutuhan tugas khusus
            </span>
          </button>

          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card">
            <span className="text-[10.5px] font-semibold text-muted-foreground block mb-1">
              Kustom (1–30 Hari):
            </span>
            <Input
              type="number"
              min={1}
              max={30}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="h-8 text-xs font-mono font-bold"
            />
          </div>
        </div>
      </div>

      {/* Due Date Baru Banner */}
      <div className="p-3.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-800 text-white flex items-center justify-center shrink-0">
            <CalendarClock className="w-4 h-4 text-emerald-100" />
          </div>
          <div>
            <span className="text-[10.5px] font-medium text-muted-foreground block">
              Tanggal Jatuh Tempo Baru (Due Date):
            </span>
            <b className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
              {formatIndonesianYmd(newDueYmd, false)}
            </b>
          </div>
        </div>

        <Badge variant="success" size="sm" className="font-bold text-[10.5px]">
          +{safeDays} Hari Otomatis
        </Badge>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-foreground block">
          Alasan / Catatan Perpanjangan (Opsional)
        </label>
        <Textarea
          rows={2}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder="Contoh: Siswa membutuhkan waktu tambahan untuk menyelesaikan tugas..."
          className="text-xs min-h-16"
        />
      </div>

      <div className="flex items-center space-x-2 pt-1">
        <Checkbox
          id="slipForm"
          checked={slip}
          onCheckedChange={(checked) => setSlip(!!checked)}
        />
        <label
          htmlFor="slipForm"
          className="text-xs font-medium text-foreground cursor-pointer select-none"
        >
          Tampilkan ringkasan cetak bukti perpanjangan setelah disimpan
        </label>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border">
        <Button
          type="button"
          variant="outline"
          disabled={isExtending}
          onClick={onCancel}
          className="text-xs h-9 px-4 border-border"
        >
          Batal
        </Button>

        <Button
          type="submit"
          disabled={isExtending || !candidate.canExtend}
          className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 px-5 gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
        >
          {isExtending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Check className="w-4 h-4" />
          )}
          <span>
            {isExtending ? "Menyimpan..." : "Konfirmasi Perpanjang Jatuh Tempo"}
          </span>
        </Button>
      </div>
    </form>
  );
}

export function ExtensionFormDialog({
  open,
  onOpenChange,
  candidate,
  settings,
  isExtending,
  onSave,
}: ExtensionFormDialogProps) {
  if (!candidate) return null;

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Form Penetapan Perpanjangan Masa Pinjam"
      description="Menyimpan riwayat perpanjangan ke tabel loan_extensions dan memperbarui due_date."
      icon={
        <CalendarClock className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />
      }
      iconBgClass="bg-emerald-100 dark:bg-emerald-950/80"
      headerBadge={
        <Badge variant="success" size="sm" className="font-bold text-[10px]">
          {candidate.kode}
        </Badge>
      }
    >
      <ExtensionInnerForm
        key={`${candidate.id}-${candidate.tempoYmd}`}
        candidate={candidate}
        settings={settings}
        isExtending={isExtending}
        onSave={onSave}
        onCancel={() => onOpenChange(false)}
      />
    </ModalDialog>
  );
}
