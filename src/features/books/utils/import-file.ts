/** Membaca file Excel/CSV di browser dan menyediakan template. Dipakai dialog impor & halaman impor. */
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;

export async function readFileToRows(file: File): Promise<Record<string, unknown>[]> {
  const XLSX = await import("xlsx"); // dimuat hanya saat dibutuhkan
  const isCsv = /\.csv$/i.test(file.name);
  const wb = isCsv
    ? XLSX.read(await file.text(), { type: "string", raw: true }) // raw: pertahankan "001" sebagai teks
    : XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) throw new Error("File tidak memiliki sheet.");
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false });
}

export function validateImportFile(file: File): string | null {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return "Format file harus .xlsx, .xls, atau .csv";
  if (file.size > IMPORT_MAX_BYTES) return "Ukuran file maksimal 5 MB";
  return null;
}

export function downloadImportTemplate() {
  const csv = "No,Judul,Pengarang,Tahun,No Buku\n1,Contoh Judul Buku,Nama Pengarang,2015,001\n";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "template-import-buku.csv";
  a.click();
  URL.revokeObjectURL(url);
}
