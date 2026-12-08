/** Persentase satu desimal; 0 jika pembagi kosong. */
export function fmtPct(part?: number, total?: number): string {
  if (!total) return "0";
  return (Math.round(((part ?? 0) / total) * 1000) / 10).toString();
}
