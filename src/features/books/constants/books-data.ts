/** Opsi tahun terbit untuk form buku (tahun depan s.d. 1950). Data buku sendiri dibaca dari database lewat API. */
export const YEAR_OPTIONS = Array.from(
  { length: new Date().getFullYear() + 2 - 1950 },
  (_, i) => new Date().getFullYear() + 1 - i,
);
