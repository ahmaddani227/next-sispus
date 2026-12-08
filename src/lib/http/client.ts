/** Helper fetch untuk sisi browser. Semua error dilempar sebagai ApiError (pesan siap tampil). */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let tokenGetter: (() => string | null) | null = null;

/**
 * Opsional: jika access token disimpan di memori/Zustand (bukan cookie), daftarkan getter-nya
 * satu kali (mis. di provider auth milik Dani) agar dikirim sebagai header Authorization.
 */
export function setAuthTokenGetter(fn: (() => string | null) | null) {
  tokenGetter = fn;
}

export function qs(params: Record<string, string | number | boolean | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export async function apiFetch<T>(
  url: string,
  init: Omit<RequestInit, "body"> & { json?: unknown } = {},
): Promise<T> {
  const { json, headers, ...rest } = init;
  const token = tokenGetter?.();
  const res = await fetch(url, {
    ...rest,
    credentials: "same-origin",
    headers: {
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError((data && data.message) || `Permintaan gagal (${res.status})`, res.status);
  }
  return data as T;
}
