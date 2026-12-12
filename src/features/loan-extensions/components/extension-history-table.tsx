"use client";

import { History, ArrowRight, Eye, Edit, RotateCcw, Trash2 } from "lucide-react";
import { TableCard, TableCardHeader } from "@/components/shared/table-card";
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
import { formatIndonesianYmd } from "@/lib/circulation/circulation-utils";
import type { ExtensionHistoryItem } from "../types/loan-extensions.types";

interface ExtensionHistoryTableProps {
  history: ExtensionHistoryItem[];
  onViewHistoryDetail: (item: ExtensionHistoryItem) => void;
  onEditHistory: (item: ExtensionHistoryItem) => void;
  onCancelHistory: (item: ExtensionHistoryItem) => void;
  onDeleteHistory: (item: ExtensionHistoryItem) => void;
}

export function ExtensionHistoryTable({
  history,
  onViewHistoryDetail,
  onEditHistory,
  onCancelHistory,
  onDeleteHistory,
}: ExtensionHistoryTableProps) {
  return (
    <TableCard className="bg-white dark:bg-card border-slate-200 dark:border-border shadow-xs rounded-xl overflow-hidden">
      <TableCardHeader
        title={
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <span>Histori Perpanjangan Tercatat (Database)</span>
          </div>
        }
        description="Riwayat perpanjangan batas jatuh tempo dari tabel loan_extensions beserta petugas pemroses."
        badge={
          <Badge variant="success" dot className="text-xs font-bold">
            {history.length} Histori Terbaru
          </Badge>
        }
      />

      <div className="overflow-x-auto scrollbar-thin">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80 dark:bg-muted/40 border-b border-border">
              <TableHead className="w-32 text-xs font-bold text-slate-700 dark:text-slate-300">
                WAKTU
              </TableHead>
              <TableHead className="min-w-[180px] text-xs font-bold text-slate-700 dark:text-slate-300">
                PEMINJAM / KELAS
              </TableHead>
              <TableHead className="min-w-[220px] text-xs font-bold text-slate-700 dark:text-slate-300">
                BUKU &amp; ALASAN
              </TableHead>
              <TableHead className="w-52 text-center text-xs font-bold text-slate-700 dark:text-slate-300">
                PERUBAHAN JATUH TEMPO
              </TableHead>
              <TableHead className="w-28 text-center text-xs font-bold text-slate-700 dark:text-slate-300">
                PETUGAS
              </TableHead>
              <TableHead className="w-36 text-right pr-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                AKSI
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center py-8 text-muted-foreground text-xs"
                >
                  Belum ada histori perpanjangan di database.
                </TableCell>
              </TableRow>
            ) : (
              history.map((h) => (
                <TableRow
                  key={h.id}
                  className="hover:bg-slate-50/60 dark:hover:bg-muted/30 transition-colors border-b border-border"
                >
                  <TableCell>
                    <div className="font-mono text-xs font-semibold text-foreground">
                      {h.waktu}
                    </div>
                    <div className="text-[10.5px] text-muted-foreground">
                      {h.isToday ? "Hari Ini" : h.tanggalLabel}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-bold text-xs text-foreground">
                      {h.nama}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      <span className="font-mono">{h.nis}</span> • {h.kelas}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-medium text-xs text-foreground line-clamp-1">
                      {h.judul}{" "}
                      <span className="font-mono text-[10px] text-emerald-800 dark:text-emerald-400">
                        ({h.kode})
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                      Catatan: {h.reason}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center justify-center gap-2 font-mono text-xs">
                      <span className="text-muted-foreground line-through text-[11px]">
                        {formatIndonesianYmd(h.lamaYmd, true)}
                      </span>
                      <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                      <span className="font-bold text-emerald-800 dark:text-emerald-400">
                        {formatIndonesianYmd(h.baruYmd, true)}
                        <small className="ml-1 text-[10px] text-muted-foreground font-semibold">
                          (+{h.plusDays}H)
                        </small>
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="text-center">
                    <div className="text-[11px] font-medium text-foreground truncate max-w-[110px] mx-auto">
                      {h.extendedByName}
                    </div>
                  </TableCell>

                  <TableCell className="text-right pr-4">
                    <div className="inline-flex items-center gap-1 justify-end">
                      <Button
                        variant="outline"
                        size="icon-xs"
                        onClick={() => onViewHistoryDetail(h)}
                        className="w-7 h-7 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 cursor-pointer"
                        title="Lihat Detail Perpanjangan"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Button>

                      <Button
                        variant="outline"
                        size="icon-xs"
                        onClick={() => onEditHistory(h)}
                        className="w-7 h-7 text-slate-700 dark:text-slate-300 border-border hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Edit Catatan Perpanjangan"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>

                      {h.canModifyOrCancel && (
                        <Button
                          variant="outline"
                          size="icon-xs"
                          onClick={() => onCancelHistory(h)}
                          className="w-7 h-7 text-amber-700 hover:bg-amber-50 border-amber-200 dark:text-amber-400 dark:border-amber-900 dark:hover:bg-amber-950/50 cursor-pointer"
                          title="Batalkan Perpanjangan Terakhir"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </Button>
                      )}

                      {h.canDeleteCompleted && (
                        <Button
                          variant="outline"
                          size="icon-xs"
                          onClick={() => onDeleteHistory(h)}
                          className="w-7 h-7 text-rose-700 hover:bg-rose-50 border-rose-200 dark:text-rose-400 dark:border-rose-900 dark:hover:bg-rose-950/50 cursor-pointer"
                          title="Hapus Histori Perpanjangan (Peminjaman Selesai)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </TableCard>
  );
}
