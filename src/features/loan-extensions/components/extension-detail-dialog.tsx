"use client";

import {
  FileText,
  Building2,
  CheckCircle2,
  UserCheck,
  RotateCw,
  Printer,
  ArrowRight,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIndonesianYmd, type CirculationSettings } from "@/lib/circulation/circulation-utils";
import type { ExtensionCandidateItem } from "../types/loan-extensions.types";
import {
  AVATAR_COLOR_MAP,
  getTempoInfo,
} from "../constants/loan-extensions.constants";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ExtensionDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: ExtensionCandidateItem | null;
  settings: CirculationSettings;
  isExtending: boolean;
  onExtendNow: (candidate: ExtensionCandidateItem, days: number) => void;
  onOpenNextForm: (id: string) => void;
}

export function ExtensionDetailDialog({
  open,
  onOpenChange,
  candidate,
  settings,
  isExtending,
  onExtendNow,
  onOpenNextForm,
}: ExtensionDetailDialogProps) {
  if (!candidate) return null;

  const defaultDays = settings.DEFAULT_EXTENSION_DAYS;
  const info = getTempoInfo(candidate);

  const handlePrintDetail = () => {
    toast.success("Mencetak lembar rincian transaksi...", {
      description: `Dokumen rincian peminjaman untuk ${candidate.nama} (${candidate.kode}).`,
    });
  };

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Rincian Transaksi & Status Kuota Peminjaman"
      description="Informasi peminjaman eksemplar, kepatuhan anggota, dan status kuota perpanjangan dari database."
      icon={<FileText className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />}
      iconBgClass="bg-emerald-100 dark:bg-emerald-950/80"
      headerBadge={
        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white dark:bg-card border border-border text-foreground">
          {candidate.transactionCode}
        </span>
      }
      footer={
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 text-muted-foreground hover:text-foreground"
          >
            Tutup
          </Button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handlePrintDetail}
              className="text-xs h-9 px-3.5 gap-1.5 border-border"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Lembar Rincian</span>
            </Button>

            <Button
              type="button"
              disabled={!candidate.canExtend || isExtending}
              onClick={() => {
                onOpenChange(false);
                onOpenNextForm(candidate.id);
              }}
              className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 px-4 gap-1.5 shadow-xs cursor-pointer disabled:opacity-40"
            >
              <span>Lanjutkan Proses Perpanjangan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      }
    >
      <div className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-border bg-slate-50/70 dark:bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm shrink-0",
                AVATAR_COLOR_MAP[candidate.avatarColor] || AVATAR_COLOR_MAP.a1
              )}
            >
              {candidate.ini}
            </div>
            <div>
              <div className="font-bold text-sm text-foreground">
                {candidate.nama}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                <span className="font-mono text-[11px]">
                  NIS: {candidate.nis}
                </span>{" "}
                • {candidate.kelas} ({candidate.academicYear})
              </div>
            </div>
          </div>

          <div className="sm:text-right">
            {candidate.canExtend ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Layak Perpanjang</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Tidak Memenuhi Syarat</span>
              </span>
            )}
            <div className="text-[11px] text-muted-foreground mt-0.5">
              Status Siswa: {candidate.studentStatus}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-border bg-white dark:bg-card space-y-2">
          <div className="flex items-center justify-between pb-1.5 border-b border-border/60">
            <span className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase">
              INFORMASI BUKU &amp; EKSEMPLAR
            </span>
            <Badge variant="info" size="sm" className="text-[10px] font-bold">
              STATUS: BORROWED
            </Badge>
          </div>

          <div className="font-bold text-xs sm:text-sm text-foreground">
            {candidate.judul}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
              {candidate.kode}
            </span>
            <span>•</span>
            <span>Pengarang: {candidate.author}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-y-1 gap-x-4 text-xs text-muted-foreground pt-1.5 border-t border-border/60">
            <span className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-slate-500" />
              Lokasi Rak: <b className="text-foreground">{candidate.lokasi}</b>
            </span>
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Status Buku: <b className="font-bold">BORROWED</b>
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-border bg-slate-50/70 dark:bg-slate-900/40 space-y-2.5">
          <div className="text-[11px] font-bold text-muted-foreground tracking-wider uppercase pb-1 border-b border-border/60">
            RINCIAN JADWAL &amp; KUOTA PERPANJANGAN
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">
                Tanggal Peminjaman Awal:
              </span>
              <b className="font-mono text-foreground">
                {formatIndonesianYmd(candidate.pinjamYmd, false)}
              </b>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">
                Batas Jatuh Tempo Saat Ini:
              </span>
              <div className="flex items-center gap-2">
                <b className="font-mono text-rose-600 dark:text-rose-400 font-bold">
                  {formatIndonesianYmd(candidate.tempoYmd, false)}
                </b>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800">
                  {info.label}
                </span>
              </div>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">
                Histori Perpanjangan:
              </span>
              <b>
                {candidate.used === 0
                  ? "Belum pernah diperpanjang"
                  : `Sudah ${candidate.used}× diperpanjang`}{" "}
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  ({candidate.used}/{candidate.maxExtensions})
                </span>
              </b>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">
                Tambahan Durasi Default:
              </span>
              <b>
                <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                  +{defaultDays} Hari
                </span>{" "}
                <span className="text-muted-foreground font-normal text-[10.5px]">
                  (Maks {candidate.maxExtensions}× per eksemplar)
                </span>
              </b>
            </div>
          </div>

          <div className="pt-2 border-t border-border/60 flex items-center gap-1.5 text-xs text-muted-foreground">
            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              Petugas Peminjaman Awal:{" "}
              <b className="text-foreground">{candidate.processedBy}</b>
            </span>
          </div>
        </div>

        {candidate.canExtend ? (
          <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider">
              AKSI CEPAT:
            </div>
            <Button
              type="button"
              disabled={isExtending}
              onClick={() => onExtendNow(candidate, defaultDays)}
              className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-8 px-3 gap-1.5 shadow-2xs cursor-pointer disabled:opacity-40"
            >
              {isExtending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCw className="w-3.5 h-3.5" />
              )}
              <span>Perpanjang Sekarang (+{defaultDays} Hari)</span>
            </Button>
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/20 text-xs text-rose-700 dark:text-rose-300 font-medium">
            {candidate.blockReason}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
