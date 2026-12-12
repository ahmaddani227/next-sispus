"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { AlertCircle, BookOpen, Layers, MapPin, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { HeaderBanner } from "@/components/shared/header-banner";
import { MetricCards, type MetricCardProps } from "@/components/shared/metric-cards";
import { TableCard, TableCardHeader } from "@/components/shared/table-card";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ShelfItem } from "../types/shelves.types";
import { useDeleteShelf, useSaveShelf, useShelves } from "../hooks/use-shelves";

interface FormValues {
  code: string;
  name: string;
  description: string;
}

function ShelfFormDialog({
  shelf,
  open,
  onOpenChange,
}: {
  shelf: ShelfItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useSaveShelf();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { code: "", name: "", description: "" } });

  useEffect(() => {
    if (open) {
      reset(
        shelf
          ? { code: shelf.code, name: shelf.name, description: shelf.description ?? "" }
          : { code: "", name: "", description: "" },
      );
    }
  }, [open, shelf, reset]);

  const submit = handleSubmit((v) =>
    save.mutate(
      {
        id: shelf?.id ?? null,
        data: {
          code: v.code.trim(),
          name: v.name.trim(),
          description: v.description.trim() || null,
        },
      },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      icon={<MapPin className="w-4 h-4" />}
      title={shelf ? `Edit Lokasi Rak: ${shelf.code}` : "Tambah Lokasi Rak Baru"}
      description="Atur kode dan nama rak fisik yang digunakan untuk penempatan buku dan katalog publik."
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={save.isPending}
            className="text-xs font-semibold cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={submit}
            disabled={save.isPending}
            className="text-xs font-semibold bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
          >
            {save.isPending ? "Menyimpan..." : shelf ? "Simpan Perubahan" : "Tambah Rak"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="p-6 space-y-4 text-xs">
        <div className="space-y-1.5">
          <Label htmlFor="shelf-code" className="text-xs font-semibold text-foreground">
            Kode Rak <span className="text-rose-500">*</span>
          </Label>
          <Input
            id="shelf-code"
            placeholder="Contoh: A1 (otomatis huruf besar)"
            {...register("code", {
              required: "Kode rak wajib diisi",
              maxLength: { value: 50, message: "Maksimal 50 karakter" },
            })}
            className={cn(
              "h-9 text-xs font-mono uppercase",
              errors.code && "border-rose-400 focus-visible:ring-rose-400/20",
            )}
          />
          {errors.code?.message && (
            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.code.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="shelf-name" className="text-xs font-semibold text-foreground">
            Nama Rak / Kategori <span className="text-rose-500">*</span>
          </Label>
          <Input
            id="shelf-name"
            placeholder="Contoh: Agama Islam & Fiqih"
            {...register("name", {
              required: "Nama rak wajib diisi",
              maxLength: { value: 100, message: "Maksimal 100 karakter" },
            })}
            className={cn(
              "h-9 text-xs",
              errors.name && "border-rose-400 focus-visible:ring-rose-400/20",
            )}
          />
          {errors.name?.message && (
            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="shelf-description" className="text-xs font-semibold text-foreground">
            Deskripsi <span className="text-muted-foreground font-normal">(Opsional)</span>
          </Label>
          <Textarea
            id="shelf-description"
            rows={3}
            placeholder="Keterangan posisi rak atau cakupan koleksi buku..."
            {...register("description", {
              maxLength: { value: 1000, message: "Maksimal 1000 karakter" },
            })}
            className={cn(
              "text-xs resize-none",
              errors.description && "border-rose-400 focus-visible:ring-rose-400/20",
            )}
          />
          {errors.description?.message && (
            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.description.message}
            </p>
          )}
        </div>
      </form>
    </ModalDialog>
  );
}

export function ShelvesView() {
  const shelves = useShelves();
  const del = useDeleteShelf();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ShelfItem | null>(null);
  const [toDelete, setToDelete] = useState<ShelfItem | null>(null);

  const items = useMemo(() => shelves.data ?? [], [shelves.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q),
    );
  }, [items, search]);

  const metricItems = useMemo<MetricCardProps[]>(() => {
    const totalShelves = items.length;
    const totalBooks = items.reduce((acc, s) => acc + s.bookCount, 0);
    const occupiedShelves = items.filter((s) => s.bookCount > 0).length;
    const emptyShelves = totalShelves - occupiedShelves;
    return [
      {
        id: "stat-shelves-total",
        title: "Total Rak Fisik",
        value: totalShelves.toLocaleString("id-ID"),
        unit: "Rak",
        badgeText: "Lokasi Terdaftar",
        badgeVariant: "emerald",
        description: "Ditampilkan di katalog & form buku",
        iconName: "layers",
      },
      {
        id: "stat-shelves-books",
        title: "Judul Buku Terpetakan",
        value: totalBooks.toLocaleString("id-ID"),
        unit: "Judul",
        badgeText: "Terlokasi",
        badgeVariant: "info",
        description: "Total judul buku pada seluruh rak",
        iconName: "book-open",
      },
      {
        id: "stat-shelves-occupied",
        title: "Rak Terisi",
        value: occupiedShelves.toLocaleString("id-ID"),
        unit: "Rak",
        badgeText: `${emptyShelves} Rak Kosong`,
        badgeVariant: emptyShelves > 0 ? "warning" : "emerald",
        description: "Rak yang sudah memiliki koleksi buku",
        iconName: "check-circle",
      },
    ];
  }, [items]);

  return (
    <div className="space-y-6">
      <HeaderBanner
        title="Manajemen Rak & Lokasi Buku"
        badge={
          <Badge variant="secondary" className="text-[11px] font-semibold">
            Data Master Perpustakaan
          </Badge>
        }
        description="Atur kode rak, kategori koleksi, dan keterangan lokasi fisik yang ditampilkan pada katalog publik dan manajemen data buku."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="gap-1.5 text-xs font-semibold bg-emerald-800 hover:bg-emerald-900 text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Rak
          </Button>
        }
      />

      <MetricCards items={metricItems} columns={3} />

      <TableCard>
        <TableCardHeader
          title="Daftar Rak & Lokasi Penyimpanan"
          description="Menampilkan seluruh kode rak fisik beserta jumlah judul buku yang ditempatkan."
          badge={
            <Badge variant="outline" className="text-[11px] font-semibold">
              {filtered.length} Rak
            </Badge>
          }
          actions={
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode, nama, atau deskripsi..."
                className="h-8 pl-8 text-xs"
              />
            </div>
          }
        />

        {shelves.isError ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-rose-600">Gagal memuat data rak</p>
            <p className="text-xs text-muted-foreground">{(shelves.error as Error)?.message}</p>
            <Button size="sm" variant="outline" onClick={() => shelves.refetch()} className="mt-2 text-xs">
              Coba Lagi
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-28 text-xs font-bold uppercase tracking-wider">Kode</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-wider">Nama Rak</TableHead>
                  <TableHead className="hidden md:table-cell text-xs font-bold uppercase tracking-wider">Deskripsi</TableHead>
                  <TableHead className="w-36 text-xs font-bold uppercase tracking-wider">Jumlah Judul</TableHead>
                  <TableHead className="w-28 text-right text-xs font-bold uppercase tracking-wider">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shelves.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-xs text-muted-foreground">
                      Memuat data rak...
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Layers className="w-8 h-8 opacity-40" />
                        <p className="text-sm font-semibold text-foreground">
                          {search ? "Rak tidak ditemukan" : "Belum ada rak terdaftar"}
                        </p>
                        <p className="text-xs">
                          {search
                            ? "Coba kata kunci pencarian yang lain."
                            : "Tambahkan rak pertama, misalnya A1 – Pelajaran Umum."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((s) => (
                    <TableRow key={s.id} className="hover:bg-muted/30">
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="font-mono font-bold text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
                        >
                          {s.code}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-xs text-foreground">
                        {s.name}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-md truncate">
                        {s.description || "—"}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground tabular-nums">
                          <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
                          {s.bookCount} Judul
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            title="Edit rak"
                            onClick={() => {
                              setEditing(s);
                              setFormOpen(true);
                            }}
                            className="text-muted-foreground hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            title="Hapus rak"
                            onClick={() => setToDelete(s)}
                            className="text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </TableCard>

      <ShelfFormDialog shelf={editing} open={formOpen} onOpenChange={setFormOpen} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(v) => {
          if (!v) setToDelete(null);
        }}
        title="Hapus Lokasi Rak?"
        description={
          toDelete
            ? toDelete.bookCount > 0
              ? `Rak "${toDelete.code} - ${toDelete.name}" akan dihapus. Sebanyak ${toDelete.bookCount} buku di rak ini tidak ikut terhapus, melainkan menjadi "belum ada rak".`
              : `Rak "${toDelete.code} - ${toDelete.name}" akan dihapus secara permanen.`
            : ""
        }
        confirmLabel="Hapus Rak"
        variant="danger"
        isLoading={del.isPending}
        onConfirm={() => {
          if (!toDelete) return;
          del.mutate(toDelete.id, { onSettled: () => setToDelete(null) });
        }}
      />
    </div>
  );
}
