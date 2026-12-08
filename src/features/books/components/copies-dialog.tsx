"use client";
import { useState } from "react";
import { Badge, Button, Modal, inputCls } from "@/components/library/primitives";
import { useAddCopies, useBook, useSetCopyStatus } from "../hooks/use-books";
import { COPY_STATUS_LABEL, MANUAL_COPY_STATUSES, type CopyStatus, type ManualCopyStatus } from "../types";

const TONE: Record<CopyStatus, "green" | "blue" | "amber" | "red"> = {
  AVAILABLE: "green",
  BORROWED: "blue",
  DAMAGED: "amber",
  LOST: "red",
};

export function CopiesDialog({ bookId, onClose }: { bookId: string | null; onClose: () => void }) {
  const { data: book, isLoading } = useBook(bookId);
  const add = useAddCopies();
  const setStatus = useSetCopyStatus();
  const [count, setCount] = useState("1");
  const [code, setCode] = useState("");

  return (
    <Modal open={!!bookId} title={book ? `Eksemplar — ${book.title}` : "Eksemplar"} onClose={onClose} wide>
      {isLoading || !book ? (
        <p className="py-8 text-center text-sm text-slate-500">Memuat…</p>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge>Total {book.counts.total}</Badge>
            <Badge tone="green">Tersedia {book.counts.available}</Badge>
            <Badge tone="blue">Dipinjam {book.counts.borrowed}</Badge>
            <Badge tone="amber">Rusak {book.counts.damaged}</Badge>
            <Badge tone="red">Hilang {book.counts.lost}</Badge>
          </div>

          <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-sm font-medium text-slate-700">Tambah otomatis</p>
              <div className="flex gap-2">
                <input type="number" min={1} max={100} value={count} onChange={(e) => setCount(e.target.value)} className={inputCls} aria-label="Jumlah eksemplar" />
                <Button disabled={add.isPending} onClick={() => add.mutate({ id: book.id, data: { count: Number(count) || 1 } })}>
                  Tambah
                </Button>
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-slate-700">Tambah dengan kode sendiri</p>
              <div className="flex gap-2">
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="mis. 001" className={inputCls} aria-label="Kode eksemplar" />
                <Button
                  disabled={add.isPending || !code.trim()}
                  onClick={() => add.mutate({ id: book.id, data: { copyCode: code.trim() } }, { onSuccess: () => setCode("") })}
                >
                  Tambah
                </Button>
              </div>
            </div>
          </div>

          {book.copies.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Belum ada eksemplar untuk buku ini.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2">Kode eksemplar</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Ubah status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {book.copies.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-2 font-mono">{c.copyCode}</td>
                      <td className="px-4 py-2">
                        <Badge tone={TONE[c.status]}>{COPY_STATUS_LABEL[c.status]}</Badge>
                      </td>
                      <td className="px-4 py-2">
                        {c.status === "BORROWED" ? (
                          <span className="text-xs text-slate-400">Diatur lewat peminjaman/pengembalian</span>
                        ) : (
                          <select
                            aria-label={`Ubah status ${c.copyCode}`}
                            className={inputCls + " max-w-[10rem]"}
                            value={c.status}
                            disabled={setStatus.isPending}
                            onChange={(e) => setStatus.mutate({ copyId: c.id, status: e.target.value as ManualCopyStatus })}
                          >
                            {MANUAL_COPY_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {COPY_STATUS_LABEL[s]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
