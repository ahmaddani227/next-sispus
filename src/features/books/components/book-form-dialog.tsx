"use client";

import { Plus, AlertCircle } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { SearchableSelect } from "@/features/books/components/searchable-select";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { BookItem, BookFormData, ShelfOption } from "../types/books.types";
import { YEAR_OPTIONS } from "../constants/books.constants";
import { useBookForm } from "../hooks/use-book-form";

interface BookFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookToEdit: BookItem | null;
  shelfOptions: ShelfOption[];
  onSave: (formData: BookFormData) => Promise<void> | void;
}

const labelCls = "text-xs font-semibold text-slate-700 dark:text-slate-200";
const inputCls = "text-xs h-9 bg-white dark:bg-slate-900 border-slate-200 dark:border-border dark:text-slate-100";
const Err = ({ msg }: { msg?: string }) =>
  msg ? (
    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      {msg}
    </p>
  ) : null;

export function BookFormDialog({ open, onOpenChange, bookToEdit, shelfOptions, onSave }: BookFormDialogProps) {
  const {
    isEditing, register, errors, isSubmitting, selectedShelfId, selectedYear,
    isActive, setIsActive, setShelfId, setPublicationYear, onSubmit, onSubmitDraft,
  } = useBookForm({ open, bookToEdit, defaultShelfId: shelfOptions[0]?.id ?? "", onSave, onOpenChange });

  const years = Array.from(new Set([...YEAR_OPTIONS, ...(selectedYear ? [selectedYear] : [])])).sort((a, b) => b - a);

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<Plus className="w-4 h-4" />}
      title={isEditing ? `Edit Data Buku: ${bookToEdit?.title}` : "Tambah Judul Buku & Bibliografi Baru"}
      description="Masukkan informasi katalog standar perpustakaan madrasah. Data tersimpan langsung ke database."
    >
      <form onSubmit={onSubmit} className="p-6 space-y-4 text-xs">
        {/* Baris 1: Judul & Edisi */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="title" className={labelCls}>Judul Utama Buku <span className="text-rose-500">*</span></Label>
            <Input
              id="title"
              {...register("title")}
              placeholder="Contoh: Fiqih Madrasah Ibtidaiyah Kelas 5"
              className={cn(inputCls, errors.title && "border-rose-400 focus-visible:ring-rose-400/20")}
            />
            <Err msg={errors.title?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edition" className={labelCls}>
              Edisi / Cetakan / Jilid <span className="text-slate-400 font-normal">(Opsional)</span>
            </Label>
            <Input id="edition" {...register("edition")} placeholder="Contoh: Cetakan ke-2 / Jilid 2" className={inputCls} />
            <Err msg={errors.edition?.message} />
          </div>
        </div>

        {/* Baris 2: Pengarang & Tahun */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="author" className={labelCls}>
              Pengarang Utama / Penulis <span className="text-slate-400 font-normal">(Opsional)</span>
            </Label>
            <Input id="author" {...register("author")} placeholder="Contoh: Prof. Dr. H. Abdul Wahid, M.Ag" className={inputCls} />
            <Err msg={errors.author?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="publicationYear" className={labelCls}>
              Tahun Terbit <span className="text-slate-400 font-normal">(Opsional)</span>
            </Label>
            <Select value={selectedYear ? String(selectedYear) : ""} onValueChange={(v) => setPublicationYear(v ? Number(v) : null)}>
              <SelectTrigger id="publicationYear" className={cn("w-full", inputCls)}>
                <SelectValue placeholder="Pilih tahun terbit..." />
              </SelectTrigger>
              <SelectContent>
                {years.map((yr) => (
                  <SelectItem key={yr} value={String(yr)}>Tahun {yr}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Err msg={errors.publicationYear?.message} />
          </div>
        </div>

        {/* Baris 3: Rak & Jumlah eksemplar awal */}
        <div className={cn("grid grid-cols-1 gap-4", !isEditing && "sm:grid-cols-3")}>
          <div className={cn("space-y-1.5", !isEditing && "sm:col-span-2")}>
            <Label htmlFor="shelf" className={labelCls}>Lokasi Rak Fisik <span className="text-rose-500">*</span></Label>
            <SearchableSelect
              id="shelf"
              value={selectedShelfId}
              onChange={setShelfId}
              options={shelfOptions.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}`, sublabel: s.description ?? undefined }))}
              placeholder="Pilih lokasi penempatan rak fisik..."
              searchPlaceholder="Cari kode atau nama rak..."
              emptyText="Belum ada rak. Tambahkan dulu di menu Rak & Lokasi."
              hasError={Boolean(errors.shelfId)}
            />
            <Err msg={errors.shelfId?.message} />
          </div>
          {!isEditing && (
            <div className="space-y-1.5">
              <Label htmlFor="initialCopies" className={labelCls}>Jumlah Eksemplar Awal <span className="text-rose-500">*</span></Label>
              <Input
                id="initialCopies"
                type="number"
                min={0}
                max={100}
                {...register("initialCopies", { valueAsNumber: true })}
                className={inputCls}
              />
              <Err msg={errors.initialCopies?.message} />
            </div>
          )}
        </div>
        {!isEditing && (
          <p className="text-[11px] text-slate-500 dark:text-muted-foreground -mt-1">
            Kode eksemplar dibuat otomatis (COPY-001, COPY-002, …). Kode khusus dapat ditambahkan lewat tombol Eksemplar.
          </p>
        )}

        {/* Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-border flex flex-wrap items-center justify-between gap-3">
          {!isEditing ? (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
              <Checkbox checked={isActive} onCheckedChange={(v) => setIsActive(v === true)} className="w-4 h-4" />
              Aktifkan di OPAC &amp; Sirkulasi
            </label>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2.5">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
              Batal
            </Button>
            {!isEditing && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => onSubmitDraft()}
                className="text-xs font-semibold cursor-pointer"
              >
                Simpan sebagai Draf
              </Button>
            )}
            <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 dark:bg-emerald-800 dark:hover:bg-emerald-900 shadow-xs cursor-pointer">
              {!isEditing && <Plus className="w-3.5 h-3.5" />}
              {isSubmitting ? "Menyimpan..." : isEditing ? "Simpan Perubahan" : "Simpan & Daftarkan Buku"}
            </Button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
