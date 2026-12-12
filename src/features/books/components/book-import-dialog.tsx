"use client";

import { useRef, useState, DragEvent } from "react";
import { UploadCloud, CheckCircle2, AlertTriangle, XCircle, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Button } from "@/components/ui/button";
import { emitRefresh } from "@/lib/client-refresh";
import { importBooksAction } from "../actions/books.actions";
import { downloadImportTemplate, readFileToRows, validateImportFile } from "../utils/import-file";
import type { ImportPreview, ImportResult } from "../types/books.types";

interface BookImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccessImport?: () => void;
}

const PREVIEW_LIMIT = 50;

export function BookImportDialog({ open, onOpenChange, onSuccessImport }: BookImportDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [raw, setRaw] = useState<Record<string, unknown>[] | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setFileName(null);
    setRaw(null);
    setPreview(null);
  };
  const close = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const invalid = validateImportFile(file);
    if (invalid) return void toast.error(invalid);
    setBusy(true);
    try {
      const rows = await readFileToRows(file);
      if (rows.length === 0) throw new Error("File tidak berisi baris data.");
      const res = await importBooksAction(rows, true);
      if (!res.success) throw new Error(res.error);
      const p = res.data as ImportPreview;
      setFileName(file.name);
      setRaw(rows);
      setPreview(p);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const handleFileDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleFile(e.dataTransfer.files?.[0]);
  };

  async function handleConfirmImport() {
    if (!raw) return;
    setBusy(true);
    try {
      const res = await importBooksAction(raw, false);
      if (!res.success) throw new Error(res.error);
      const r = res.data as ImportResult;
      emitRefresh("books", "catalog", "shelves");
      toast.success(`Berhasil mengimpor ${r.createdBooks} judul baru dan ${r.createdCopies} eksemplar.`);
      if (r.skippedRows > 0) toast.warning(`${r.skippedRows} baris error dilewati (tidak disimpan).`);
      onSuccessImport?.();
      close(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const s = preview?.summary;

  return (
    <ModalDialog
      open={open}
      onOpenChange={close}
      size="lg"
      icon={<UploadCloud className="w-4 h-4" />}
      title="Impor Katalog Buku via Spreadsheet"
      description="Unggah file .xlsx atau .csv dengan kolom: No, Judul, Pengarang, Tahun, No Buku"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => close(false)}
            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || !preview || (s?.importable ?? 0) === 0}
            onClick={handleConfirmImport}
            className="text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 shadow-xs cursor-pointer"
          >
            {busy ? "Memproses..." : `Konfirmasi Impor${s ? ` (${s.importable} baris)` : ""}`}
          </Button>
        </>
      }
    >
      <div className="p-6 space-y-4 text-xs">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleFileDrop}
          onClick={() => inputRef.current?.click()}
          className="border-2 border-dashed border-emerald-300/80 dark:border-emerald-700/80 bg-emerald-50/30 dark:bg-emerald-950/20 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/40 transition-colors rounded-xl p-6 text-center cursor-pointer select-none"
        >
          <div className="mx-auto w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-2">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <p className="text-xs font-bold text-slate-800 dark:text-foreground">
            {busy && !preview ? "Memeriksa file…" : "Tarik & letakkan file .xlsx / .csv di sini"}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-muted-foreground mt-0.5">
            atau klik untuk memilih file dari komputer (Maks 5MB)
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="sr-only"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              downloadImportTemplate();
            }}
            className="inline-block mt-3 text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 underline hover:text-emerald-900 dark:hover:text-emerald-300 cursor-pointer"
          >
            Unduh Template Standar SIPUS (.csv)
          </button>
        </div>

        {preview && s && (
          <>
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-foreground">
                  Preview Data Spreadsheet ({s.totalRows} baris terdeteksi)
                </span>
                <span className="text-[11px] text-slate-500 dark:text-muted-foreground">
                  File: <strong className="text-slate-700 dark:text-slate-200">{fileName}</strong>
                </span>
              </div>

              <div className="border border-slate-200 dark:border-border rounded-lg overflow-auto max-h-64 text-[11px]">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-border sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Baris</th>
                      <th className="py-2 px-3">No Buku</th>
                      <th className="py-2 px-3">Judul Buku</th>
                      <th className="py-2 px-3">Pengarang</th>
                      <th className="py-2 px-3">Tahun</th>
                      <th className="py-2 px-3">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium text-slate-600 dark:text-slate-300">
                    {preview.rows.slice(0, PREVIEW_LIMIT).map((r) => (
                      <tr
                        key={r.rowNumber}
                        className={
                          r.status === "ERROR"
                            ? "bg-rose-50/60 dark:bg-rose-950/30"
                            : r.status === "WARNING"
                              ? "bg-amber-50/50 dark:bg-amber-950/30"
                              : ""
                        }
                      >
                        <td className="py-2 px-3 text-slate-400">{r.rowNumber}</td>
                        <td className="py-2 px-3 font-mono">{r.copyCode ?? "otomatis"}</td>
                        <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-200">{r.title || "—"}</td>
                        <td className="py-2 px-3">{r.author ?? "—"}</td>
                        <td className="py-2 px-3">{r.publicationYear ?? "—"}</td>
                        <td className="py-2 px-3">
                          {r.messages.map((m, i) => (
                            <p key={i} className={m.level === "error" ? "text-rose-600 font-bold" : "text-amber-700 dark:text-amber-400"}>
                              {m.text}
                            </p>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.rows.length > PREVIEW_LIMIT && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Menampilkan {PREVIEW_LIMIT} dari {preview.rows.length} baris. Seluruh baris tetap diproses saat impor.
                </p>
              )}
            </div>

            <div className="space-y-2">
              {preview.fileWarnings.map((w) => (
                <div key={w} className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-2 font-medium text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
              <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {s.importable} baris valid ({s.distinctBooks} judul) siap diimpor ke database perpustakaan.
                </span>
              </div>
              {s.warning > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-2 font-medium text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{s.warning} baris memiliki peringatan — tetap diimpor, mohon periksa catatannya.</span>
                </div>
              )}
              {s.error > 0 && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-2 font-medium text-rose-800 dark:text-rose-300">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{s.error} baris error tidak akan disimpan.</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </ModalDialog>
  );
}
