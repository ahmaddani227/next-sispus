"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Badge, Button, EmptyState, Field, Modal, inputCls } from "@/components/shared/library-primitives";
import type { ShelfItem } from "../types/shelves.types";
import { useDeleteShelf, useSaveShelf, useShelves } from "../hooks/use-shelves";

interface FormValues {
  code: string;
  name: string;
  description: string;
}

function ShelfFormDialog({ shelf, open, onClose }: { shelf: ShelfItem | null; open: boolean; onClose: () => void }) {
  const save = useSaveShelf();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { code: "", name: "", description: "" } });

  useEffect(() => {
    if (open) reset(shelf ? { code: shelf.code, name: shelf.name, description: shelf.description ?? "" } : { code: "", name: "", description: "" });
  }, [open, shelf, reset]);

  const submit = handleSubmit((v) =>
    save.mutate(
      { id: shelf?.id ?? null, data: { code: v.code.trim(), name: v.name.trim(), description: v.description.trim() || null } },
      { onSuccess: onClose },
    ),
  );

  return (
    <Modal
      open={open}
      title={shelf ? "Ubah Rak" : "Tambah Rak"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={save.isPending}>{save.isPending ? "Menyimpan…" : "Simpan"}</Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Kode rak *" hint="Contoh: A1 (otomatis huruf besar)" error={errors.code?.message}>
          <input className={inputCls} {...register("code", { required: "Kode rak wajib diisi", maxLength: { value: 50, message: "Maksimal 50 karakter" } })} />
        </Field>
        <Field label="Nama rak *" error={errors.name?.message}>
          <input className={inputCls} {...register("name", { required: "Nama rak wajib diisi", maxLength: { value: 100, message: "Maksimal 100 karakter" } })} />
        </Field>
        <Field label="Deskripsi" error={errors.description?.message}>
          <textarea rows={3} className={inputCls} {...register("description", { maxLength: { value: 1000, message: "Maksimal 1000 karakter" } })} />
        </Field>
      </form>
    </Modal>
  );
}

export function ShelvesView() {
  const shelves = useShelves();
  const del = useDeleteShelf();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ShelfItem | null>(null);
  const [toDelete, setToDelete] = useState<ShelfItem | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Manajemen Rak</h1>
          <p className="text-sm text-slate-500">Atur lokasi rak yang ditampilkan di katalog.</p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>+ Tambah Rak</Button>
      </div>

      {shelves.isError ? (
        <EmptyState title="Gagal memuat rak" hint={(shelves.error as Error).message} />
      ) : shelves.isLoading ? (
        <p className="py-12 text-center text-sm text-slate-500">Memuat…</p>
      ) : shelves.data && shelves.data.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Nama</th>
                <th className="hidden px-4 py-3 md:table-cell">Deskripsi</th>
                <th className="px-4 py-3">Jumlah judul</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shelves.data.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3"><Badge tone="blue">{s.code}</Badge></td>
                  <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                  <td className="hidden px-4 py-3 text-slate-600 md:table-cell">{s.description ?? "—"}</td>
                  <td className="px-4 py-3">{s.bookCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => { setEditing(s); setFormOpen(true); }}>Ubah</Button>
                      <Button variant="ghost" size="sm" onClick={() => setToDelete(s)}>Hapus</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Belum ada rak" hint="Tambahkan rak pertama, mis. A1 – Pelajaran Umum." />
      )}

      <ShelfFormDialog shelf={editing} open={formOpen} onClose={() => setFormOpen(false)} />

      <Modal
        open={!!toDelete}
        title="Hapus rak?"
        onClose={() => setToDelete(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDelete(null)}>Batal</Button>
            <Button variant="danger" disabled={del.isPending} onClick={() => toDelete && del.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}>Hapus</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Rak “{toDelete?.code} · {toDelete?.name}” akan dihapus.
          {toDelete && toDelete.bookCount > 0 && <> {toDelete.bookCount} buku di rak ini tidak ikut terhapus, hanya menjadi “belum ada rak”.</>}
        </p>
      </Modal>
    </div>
  );
}
