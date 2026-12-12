"use client";

import { useMemo, useState } from "react";
import { Plus, QrCode, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { BookItem, type BookCopy } from "../types/books.types";
import { MANUAL_COPY_STATUSES, type CopyStatus, type ManualCopyStatus } from "../types/books.types";
import { useAddCopies, useBook, useDeleteCopy, useSetCopyStatus } from "../hooks/use-books";
import { generateCopyCodes } from "../utils/copy-code";

type Tile = "all" | "AVAILABLE" | "BORROWED" | "PROBLEM";

const STATUS_META: Record<CopyStatus, { label: string; dot: string; text: string }> = {
  AVAILABLE: { label: "TERSEDIA", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" },
  BORROWED: { label: "DIPINJAM", dot: "bg-blue-500", text: "text-blue-700 dark:text-blue-400" },
  DAMAGED: { label: "RUSAK", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400" },
  LOST: { label: "HILANG", dot: "bg-rose-500", text: "text-rose-700 dark:text-rose-400" },
};
const MANUAL_LABEL: Record<ManualCopyStatus, string> = { AVAILABLE: "Tersedia di Rak", DAMAGED: "Rusak / Perbaikan", LOST: "Hilang" };

interface BookCopiesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  book: BookItem | null;
}

export function BookCopiesDialog({ open, onOpenChange, book }: BookCopiesDialogProps) {
  const { data: detail, isLoading } = useBook(open && book ? book.id : null);
  const addCopies = useAddCopies();
  const setStatus = useSetCopyStatus();
  const deleteCopy = useDeleteCopy();
  const [tile, setTile] = useState<Tile>("all");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [copyToDelete, setCopyToDelete] = useState<BookCopy | null>(null);

  const copies = useMemo(() => detail?.copies ?? [], [detail]);
  const nextCode = useMemo(() => generateCopyCodes(copies.map((c) => c.copyCode), 1)[0], [copies]);
  const counts = detail?.counts ?? { total: book?.totalCopies ?? 0, available: 0, borrowed: 0, damaged: 0, lost: 0 };
  const pct = (n: number) => (counts.total ? (Math.round((n / counts.total) * 1000) / 10).toString() : "0");

  const visible = copies.filter((c) =>
    tile === "all" ? true : tile === "PROBLEM" ? c.status === "DAMAGED" || c.status === "LOST" : c.status === tile,
  );

  if (!book) return null;

  const handleRegister = async () => {
    const value = (code.trim() || nextCode).trim();
    if (value.length > 100) return setError("Kode eksemplar maksimal 100 karakter.");
    if (copies.some((c) => c.copyCode.toLowerCase() === value.toLowerCase())) {
      return setError(`Kode "${value}" sudah terdaftar. Gunakan kode unik lain.`);
    }
    setError("");
    try {
      await addCopies.mutateAsync({ id: book.id, data: { copyCode: value } });
      setCode("");
    } catch {
      // toast ditampilkan oleh mutation
    }
  };

  const tiles: { key: Tile; label: string; value: string; sub?: string; valueCls?: string }[] = [
    { key: "all", label: "Total Eksemplar", value: String(counts.total), sub: "Eks" },
    { key: "AVAILABLE", label: "Tersedia di Rak", value: String(counts.available), sub: `Eks (${pct(counts.available)}%)`, valueCls: "text-slate-900" },
    { key: "BORROWED", label: "Sedang Dipinjam", value: String(counts.borrowed), sub: `Eks (${pct(counts.borrowed)}%)`, valueCls: "text-blue-700" },
    { key: "PROBLEM", label: "Rusak / Hilang", value: String(counts.damaged + counts.lost), sub: "Eks", valueCls: "text-rose-700" },
  ];

  return (
    <ModalDialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setTile("all");
          setCode("");
          setError("");
        }
        onOpenChange(v);
      }}
      size="lg"
      icon={<QrCode className="w-4 h-4" />}
      headerBadge={
        <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
          {book.firstCopyCode ?? "—"}
        </span>
      }
      title="Manajemen Eksemplar Fisik & Barcode"
      description={`Kelola copy fisik buku: ${book.title} (Total: ${counts.total} Eksemplar)`}
      footer={
        <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs font-semibold cursor-pointer">
          Tutup
        </Button>
      }
    >
      <div className="p-5 space-y-4 text-xs">
        {/* Kartu ringkasan (klik untuk menyaring daftar) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {tiles.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTile(t.key)}
              className={cn(
                "text-left rounded-xl border p-3 transition-colors cursor-pointer",
                tile === t.key
                  ? "border-slate-400 bg-slate-50 dark:bg-slate-900/60 dark:border-slate-500 shadow-xs"
                  : "border-slate-200 dark:border-border bg-white dark:bg-card hover:bg-slate-50 dark:hover:bg-slate-900/40",
              )}
            >
              <span className="block text-[11px] text-slate-500 dark:text-muted-foreground">{t.label}</span>
              <span className={cn("text-2xl font-bold", t.valueCls ?? "text-slate-900 dark:text-foreground")}>{t.value}</span>{" "}
              <span className="text-[11px] text-slate-500 dark:text-muted-foreground">{t.sub}</span>
            </button>
          ))}
        </div>

        {/* Registrasi cepat */}
        <div className="rounded-xl border border-slate-200 dark:border-border p-4 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-foreground">
              <Plus className="w-3.5 h-3.5" /> Registrasi Eksemplar Baru Cepat
            </span>
            <span className="text-[11px] text-slate-500 dark:text-muted-foreground">
              Nomor Urut Otomatis Selanjutnya: <b className="font-mono">{nextCode}</b>
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1 space-y-1">
              <Label className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">Kode Barcode</Label>
              <Input
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError("");
                }}
                placeholder={nextCode}
                maxLength={100}
                className={cn("h-9 text-xs font-mono bg-white dark:bg-slate-900", error && "border-rose-400")}
              />
              {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleRegister}
              disabled={addCopies.isPending}
              className="h-9 gap-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-900 dark:bg-emerald-800 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {addCopies.isPending ? "Menyimpan..." : "Registrasi Eksemplar"}
            </Button>
          </div>
        </div>

        {/* Daftar eksemplar */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-slate-800 dark:text-foreground">Daftar Eksemplar Terdaftar</span>
            <span className="text-[11px] text-slate-500 dark:text-muted-foreground">
              Menampilkan {visible.length} dari {copies.length} eksemplar
            </span>
          </div>
          <div className="border border-slate-200 dark:border-border rounded-xl overflow-hidden">
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-left text-xs min-w-[460px]">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-[11px] uppercase tracking-wide text-slate-500 dark:text-muted-foreground border-b border-slate-200 dark:border-border sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3 w-10">No</th>
                    <th className="py-2.5 px-3">Kode Barcode</th>
                    <th className="py-2.5 px-3">Status Ketersediaan</th>
                    <th className="py-2.5 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {visible.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        {isLoading ? "Memuat eksemplar…" : "Belum ada eksemplar pada filter ini."}
                      </td>
                    </tr>
                  )}
                  {visible.map((c, i) => {
                    const m = STATUS_META[c.status];
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 px-3 text-slate-400 tabular-nums">{i + 1}</td>
                        <td className="py-2.5 px-3">
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[11px]">
                            {c.copyCode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={cn("inline-flex items-center gap-1.5 text-[11px] font-bold", m.text)}>
                            <span className={cn("w-1.5 h-1.5 rounded-full", m.dot)} />
                            {m.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-end gap-2">
                            {c.status === "BORROWED" ? (
                              <span className="text-[11px] text-slate-400 w-32 text-right">Diatur modul peminjaman</span>
                            ) : (
                              <Select
                                value={c.status}
                                onValueChange={(v) => setStatus.mutate({ copyId: c.id, status: v as ManualCopyStatus })}
                              >
                                <SelectTrigger className="h-7 w-36 text-[11px] bg-white dark:bg-slate-900">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {MANUAL_COPY_STATUSES.map((s) => (
                                    <SelectItem key={s} value={s} className="text-xs">{MANUAL_LABEL[s]}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={!c.canDelete || deleteCopy.isPending}
                              title={
                                c.canDelete
                                  ? `Hapus eksemplar ${c.copyCode}`
                                  : c.status === "BORROWED"
                                    ? "Eksemplar sedang dipinjam"
                                    : "Tidak dapat dihapus karena memiliki riwayat peminjaman"
                              }
                              onClick={() => setCopyToDelete(c)}
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-35 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(copyToDelete)}
        onOpenChange={(v) => {
          if (!v) setCopyToDelete(null);
        }}
        title="Hapus Eksemplar Fisik?"
        description={
          copyToDelete
            ? `Eksemplar "${copyToDelete.copyCode}" akan dihapus secara permanen dari inventaris buku ini. Tindakan ini tidak dapat dibatalkan.`
            : ""
        }
        confirmLabel="Hapus Eksemplar"
        variant="danger"
        isLoading={deleteCopy.isPending}
        onConfirm={async () => {
          if (!copyToDelete) return;
          try {
            await deleteCopy.mutateAsync(copyToDelete.id);
            setCopyToDelete(null);
          } catch {
            // toast ditampilkan oleh mutation
          }
        }}
      />
    </ModalDialog>
  );
}
