"use client";

import { RotateCw, Eye, Lock, BookOpen, AlertTriangle } from "lucide-react";
import {
  TableCard,
  TableCardHeader,
  TableEmptyState,
} from "@/components/shared/table-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIndonesianYmd, type CirculationSettings } from "@/lib/circulation/circulation-utils";
import type {
  ExtensionCandidateItem,
  ExtensionModalType,
} from "../types/loan-extensions.types";
import {
  AVATAR_COLOR_MAP,
  getKuotaLabel,
  getTempoInfo,
} from "../constants/loan-extensions.constants";
import { cn } from "@/lib/utils";

interface ExtensionCandidatesTableProps {
  candidates: ExtensionCandidateItem[];
  selectedId: string;
  totalAll: number;
  settings: CirculationSettings;
  onSelectCandidate: (id: string) => void;
  onOpenModal: (type: ExtensionModalType, id: string) => void;
  onResetFilter: () => void;
}

export function ExtensionCandidatesTable({
  candidates,
  selectedId,
  totalAll,
  settings,
  onSelectCandidate,
  onOpenModal,
  onResetFilter,
}: ExtensionCandidatesTableProps) {
  return (
    <TableCard className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl overflow-hidden">
      <TableCardHeader
        title="Daftar Koleksi Dipinjam yang Dapat Diperpanjang"
        description="Pilih baris transaksi eksemplar berstatus BORROWED untuk memproses perpanjangan batas tanggal jatuh tempo."
        badge={
          <Badge
            variant="outline"
            className="text-xs bg-slate-50 dark:bg-slate-900 border-border"
          >
            Total:{" "}
            <span className="font-bold text-foreground ml-1">
              {totalAll} Buku Dipinjam
            </span>
          </Badge>
        }
      />

      <div className="overflow-x-auto scrollbar-thin">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80 dark:bg-muted/40 border-b border-border">
              <TableHead className="w-12 text-center text-xs font-bold text-slate-700 dark:text-slate-300">
                PILIH
              </TableHead>
              <TableHead className="w-12 text-center text-xs font-bold text-slate-700 dark:text-slate-300">
                NO
              </TableHead>
              <TableHead className="min-w-[210px] text-xs font-bold text-slate-700 dark:text-slate-300">
                IDENTITAS PEMINJAM
              </TableHead>
              <TableHead className="min-w-[230px] text-xs font-bold text-slate-700 dark:text-slate-300">
                BUKU &amp; EKSEMPLAR
              </TableHead>
              <TableHead className="min-w-[165px] text-xs font-bold text-slate-700 dark:text-slate-300">
                JATUH TEMPO
              </TableHead>
              <TableHead className="min-w-[185px] text-xs font-bold text-slate-700 dark:text-slate-300">
                STATUS KUOTA &amp; SYARAT
              </TableHead>
              <TableHead className="w-32 text-right pr-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                AKSI
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {candidates.length === 0 ? (
              <TableEmptyState
                asTableRow
                icon={<BookOpen className="w-8 h-8 text-muted-foreground" />}
                title="Tidak Ada Koleksi Dipinjam"
                description="Belum ada transaksi berstatus BORROWED di database atau tidak ada yang cocok dengan filter pencarian."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onResetFilter}
                    className="text-xs"
                  >
                    Reset Filter
                  </Button>
                }
                colSpan={7}
              />
            ) : (
              candidates.map((r, i) => {
                const isSelected = selectedId === r.id;
                const isMax = r.used >= r.maxExtensions;
                const info = getTempoInfo(r);

                return (
                  <TableRow
                    key={r.id}
                    onClick={() => onSelectCandidate(r.id)}
                    className={cn(
                      "cursor-pointer transition-colors border-b border-border",
                      isSelected
                        ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-l-4 border-l-emerald-700"
                        : "hover:bg-slate-50/60 dark:hover:bg-muted/30",
                      !r.canExtend && "opacity-85"
                    )}
                  >
                    <TableCell className="text-center">
                      <input
                        type="radio"
                        checked={isSelected}
                        onChange={() => onSelectCandidate(r.id)}
                        className="w-4 h-4 text-emerald-800 accent-emerald-800 cursor-pointer"
                        aria-label={`Pilih ${r.nama}`}
                      />
                    </TableCell>

                    <TableCell className="text-center font-mono text-xs text-muted-foreground">
                      {i + 1}
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none",
                            AVATAR_COLOR_MAP[r.avatarColor] || AVATAR_COLOR_MAP.a1
                          )}
                        >
                          {r.ini}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-foreground truncate">
                            {r.nama}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            <span className="font-mono text-[10.5px]">
                              NIS: {r.nis}
                            </span>{" "}
                            • <span>{r.kelas}</span>
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div
                        className="font-semibold text-xs text-foreground line-clamp-1"
                        title={r.judul}
                      >
                        {r.judul}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-mono text-[10px] font-bold bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 px-1.5 py-0.5 rounded">
                          {r.kode}
                        </span>
                        <Badge
                          variant={isMax ? "neutral" : "info"}
                          size="sm"
                          className="text-[9.5px] px-1.5 py-0 font-bold"
                        >
                          BORROWED
                        </Badge>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1">
                        <b
                          className={cn(
                            "font-mono text-xs block font-bold",
                            info.red
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-foreground"
                          )}
                        >
                          {formatIndonesianYmd(r.tempoYmd, true)}
                        </b>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.2 rounded border",
                            info.tone === "red"
                              ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800"
                              : info.tone === "amber"
                              ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                          )}
                        >
                          {!info.big && (
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          )}
                          {info.label}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-1">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-md border",
                            !r.canExtend
                              ? "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                          )}
                        >
                          {!r.canExtend ? (
                            isMax ? (
                              <Lock className="w-3 h-3 text-slate-500" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 text-rose-500" />
                            )
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                          )}
                          <span>{getKuotaLabel(r.used, r.maxExtensions)}</span>
                        </span>
                        {!r.canExtend && !isMax && r.blockReason && (
                          <div className="text-[10px] text-rose-600 dark:text-rose-400 font-medium line-clamp-1">
                            {r.blockReason}
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-right pr-4">
                      <div
                        className="inline-flex items-center gap-1.5 justify-end"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="default"
                          size="sm"
                          disabled={!r.canExtend}
                          onClick={() => {
                            onSelectCandidate(r.id);
                            onOpenModal("confirm", r.id);
                          }}
                          className="h-7 px-2.5 text-xs gap-1 bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 text-white font-bold disabled:opacity-40 cursor-pointer shadow-2xs"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>Perpanjang</span>
                        </Button>

                        <Button
                          variant="outline"
                          size="icon-xs"
                          onClick={() => onOpenModal("detail", r.id)}
                          className="w-7 h-7 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                          title="Lihat Rincian Lengkap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="p-3.5 border-t border-border bg-slate-50/50 dark:bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-600" />
          <span>
            Kebijakan Aktif: Maksimal {settings.MAX_LOAN_EXTENSIONS}× perpanjangan
            (+{settings.DEFAULT_EXTENSION_DAYS} hari default)
          </span>
        </div>
        <div>
          Menampilkan <span className="font-bold text-foreground">{candidates.length}</span>{" "}
          dari <span className="font-bold text-foreground">{totalAll}</span> Transaksi
          Pinjam Aktif
        </div>
      </div>
    </TableCard>
  );
}
