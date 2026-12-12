"use client";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, EmptyState } from "@/components/shared/library-primitives";
import { emitRefresh } from "@/lib/client-refresh";
import { importBooksAction } from "../actions/books.actions";
import { downloadImportTemplate as downloadTemplate, readFileToRows, validateImportFile } from "../utils/import-file";
import type { ImportPreview, ImportResult, ImportRow } from "../types/books.types";

const SHOW_LIMIT = 200;

type Tab = "ALL" | "ERROR" | "WARNING" | "VALID";

const STATUS_TONE = { VALID: "green", WARNING: "amber", ERROR: "red" } as const;
const STATUS_LABEL = { VALID: "Valid", WARNING: "Peringatan", ERROR: "Error" } as const;

export function ImportView() {
  const [fileName, setFileName] = useState("");
  const [raw, setRaw] = useState<Record<string, unknown>[] | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [tab, setTab] = useState<Tab>("ALL");
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setFileName("");
    setRaw(null);
    setPreview(null);
    setResult(null);
    setTab("ALL");
  };

  async function onFile(file: File | undefined) {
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
      setResult(null);
      setTab(p.summary.error > 0 ? "ERROR" : "ALL");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function onCommit() {
    if (!raw) return;
    setBusy(true);
    try {
      const res = await importBooksAction(raw, false);
      if (!res.success) throw new Error(res.error);
      const r = res.data as ImportResult;
      setResult(r);
      setPreview(null);
      emitRefresh("books", "catalog", "shelves");
      toast.success(`${r.createdCopies} eksemplar berhasil diimpor`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const rows: ImportRow[] = preview ? preview.rows.filter((r) => tab === "ALL" || r.status === tab) : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Import Data Buku</h1>
        <p className="text-sm text-slate-500">
          Unggah file Excel/CSV data buku lama. Data diperiksa dan ditampilkan sebagai preview sebelum disimpan.
        </p>
      </div>

      {result ? (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="font-semibold text-emerald-900">Import selesai</h2>
          <ul className="space-y-1 text-sm text-emerald-900">
            <li>{result.createdBooks} judul buku baru dibuat</li>
            {result.matchedBooks > 0 && <li>{result.matchedBooks} judul sudah ada — eksemplar ditambahkan ke buku tersebut</li>}
            <li>{result.createdCopies} eksemplar tersimpan</li>
            {result.skippedRows > 0 && <li className="text-amber-800">{result.skippedRows} baris dilewati karena error (tidak disimpan)</li>}
          </ul>
          {result.skipped.length > 0 && (
            <details className="text-sm text-slate-700">
              <summary className="cursor-pointer font-medium">Lihat baris yang dilewati</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {result.skipped.map((s) => (
                  <li key={s.rowNumber}>Baris {s.rowNumber}: {s.reason}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="flex gap-2">
            <Link href="/dashboard/books" className="inline-flex items-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">Lihat daftar buku</Link>
            <Button variant="secondary" onClick={reset}>Import file lain</Button>
          </div>
        </div>
      ) : !preview ? (
        <div className="space-y-3">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center hover:border-emerald-600">
            <span className="font-medium text-slate-700">{busy ? "Memeriksa file…" : "Klik untuk memilih file .xlsx / .csv"}</span>
            <span className="text-xs text-slate-500">Kolom: No, Judul, Pengarang, Tahun, No Buku (Penerbit diabaikan). Maks. 5 MB.</span>
            <input type="file" accept=".xlsx,.xls,.csv" className="sr-only" disabled={busy} onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <Button variant="ghost" size="sm" onClick={downloadTemplate}>Unduh template CSV</Button>
          <p className="text-xs text-slate-500">Tips: pada Excel, format kolom “No Buku” sebagai Text agar angka 0 di depan (mis. 001) tidak hilang.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">File: <span className="font-medium">{fileName}</span></p>
            <Button variant="ghost" size="sm" onClick={reset}>Ganti file</Button>
          </div>

          {preview.fileWarnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {preview.fileWarnings.map((w) => <p key={w}>• {w}</p>)}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([
              ["Total baris", preview.summary.totalRows, "text-slate-900"],
              ["Valid", preview.summary.valid, "text-emerald-700"],
              ["Peringatan", preview.summary.warning, "text-amber-600"],
              ["Error", preview.summary.error, "text-red-600"],
            ] as const).map(([label, n, color]) => (
              <div key={label} className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                <div className={`text-xl font-bold ${color}`}>{n}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {(["ALL", "ERROR", "WARNING", "VALID"] as Tab[]).map((t) => (
              <Button key={t} size="sm" variant={tab === t ? "primary" : "secondary"} onClick={() => setTab(t)}>
                {t === "ALL" ? "Semua" : STATUS_LABEL[t]}
              </Button>
            ))}
          </div>

          {rows.length === 0 ? (
            <EmptyState title="Tidak ada baris pada filter ini" />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Baris</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Judul</th>
                    <th className="px-3 py-2">Pengarang</th>
                    <th className="px-3 py-2">Tahun</th>
                    <th className="px-3 py-2">No Buku</th>
                    <th className="px-3 py-2">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, SHOW_LIMIT).map((r) => (
                    <tr key={r.rowNumber} className="align-top">
                      <td className="px-3 py-2 text-slate-500">{r.rowNumber}</td>
                      <td className="px-3 py-2"><Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge></td>
                      <td className="px-3 py-2">{r.title || <span className="text-slate-400">—</span>}</td>
                      <td className="px-3 py-2">{r.author ?? "—"}</td>
                      <td className="px-3 py-2">{r.publicationYear ?? "—"}</td>
                      <td className="px-3 py-2 font-mono">{r.copyCode ?? <span className="text-slate-400">otomatis</span>}</td>
                      <td className="px-3 py-2 text-xs">
                        {r.messages.map((m, i) => (
                          <p key={i} className={m.level === "error" ? "text-red-600" : "text-amber-700"}>{m.text}</p>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > SHOW_LIMIT && <p className="text-xs text-slate-500">Menampilkan {SHOW_LIMIT} dari {rows.length} baris. Seluruh baris tetap diproses saat import.</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-700">
              {preview.summary.importable > 0 ? (
                <>
                  <b>{preview.summary.importable}</b> baris ({preview.summary.distinctBooks} judul) akan disimpan.
                  {preview.summary.error > 0 && <> <b>{preview.summary.error}</b> baris error <u>tidak</u> akan disimpan.</>}
                </>
              ) : (
                "Tidak ada baris yang bisa diimpor. Perbaiki file lalu unggah ulang."
              )}
            </p>
            <Button disabled={busy || preview.summary.importable === 0} onClick={onCommit}>
              {busy ? "Menyimpan…" : "Simpan ke Database"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
