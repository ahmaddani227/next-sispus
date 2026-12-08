export const COPY_PREFIX = "COPY-";

export function formatCopyCode(n: number): string {
  return `${COPY_PREFIX}${String(n).padStart(3, "0")}`;
}

export function parseCopySeq(code: string): number | null {
  const m = /^COPY-(\d+)$/i.exec(code.trim());
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Buat `count` kode eksemplar berikutnya (COPY-001, COPY-002, ...) yang belum dipakai.
 * Kode yang tidak berpola COPY-<angka> (mis. "001" dari data lama) diabaikan saat mencari nomor terbesar.
 */
export function generateCopyCodes(existing: Iterable<string>, count: number): string[] {
  let max = 0;
  for (const code of existing) {
    const n = parseCopySeq(code);
    if (n !== null && n > max) max = n;
  }
  return Array.from({ length: count }, (_, i) => formatCopyCode(max + i + 1));
}
