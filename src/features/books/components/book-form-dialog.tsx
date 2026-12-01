"use client";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button, Field, Modal, inputCls } from "@/components/library/primitives";
import { useShelves } from "@/features/shelves/hooks/use-shelves";
import { useCreateBook, useUpdateBook } from "../hooks/use-books";
import type { BookSummary } from "../types";

interface FormValues {
  title: string;
  author: string;
  edition: string;
  publicationYear: string;
  shelfId: string;
  initialCopies: string;
}

const EMPTY: FormValues = { title: "", author: "", edition: "", publicationYear: "", shelfId: "", initialCopies: "1" };

export function BookFormDialog({ open, book, onClose }: { open: boolean; book: BookSummary | null; onClose: () => void }) {
  const editing = !!book;
  const shelves = useShelves();
  const create = useCreateBook();
  const update = useUpdateBook();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: EMPTY });

  useEffect(() => {
    if (!open) return;
    reset(
      book
        ? {
            title: book.title,
            author: book.author ?? "",
            edition: book.edition ?? "",
            publicationYear: book.publicationYear?.toString() ?? "",
            shelfId: book.shelfId ?? "",
            initialCopies: "0",
          }
        : EMPTY,
    );
  }, [open, book, reset]);

  const busy = create.isPending || update.isPending;

  const onSubmit = handleSubmit((v) => {
    const payload = {
      title: v.title.trim(),
      author: v.author.trim() || null,
      edition: v.edition.trim() || null,
      publicationYear: v.publicationYear.trim() ? Number(v.publicationYear) : null,
      shelfId: v.shelfId || null,
    };
    const done = { onSuccess: onClose };
    if (book) update.mutate({ id: book.id, data: payload }, done);
    else create.mutate({ ...payload, initialCopies: Number(v.initialCopies) || 0 }, done);
  });

  return (
    <Modal
      open={open}
      title={editing ? "Ubah Buku" : "Tambah Buku"}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={onSubmit} disabled={busy}>
            {busy ? "Menyimpan…" : "Simpan"}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Judul *" error={errors.title?.message}>
          <input className={inputCls} {...register("title", { required: "Judul wajib diisi", maxLength: { value: 500, message: "Maksimal 500 karakter" } })} />
        </Field>
        <Field label="Pengarang" error={errors.author?.message}>
          <input className={inputCls} {...register("author", { maxLength: { value: 255, message: "Maksimal 255 karakter" } })} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Tahun terbit" error={errors.publicationYear?.message}>
            <input
              inputMode="numeric"
              placeholder="mis. 2015"
              className={inputCls}
              {...register("publicationYear", {
                validate: (v) => !v.trim() || (/^\d{4}$/.test(v.trim()) && Number(v) >= 1000) || "Tahun harus 4 digit",
              })}
            />
          </Field>
          <Field label="Edisi" error={errors.edition?.message}>
            <input className={inputCls} {...register("edition", { maxLength: { value: 100, message: "Maksimal 100 karakter" } })} />
          </Field>
        </div>
        <Field label="Lokasi rak" hint="Boleh dikosongkan dan diisi kemudian.">
          <select className={inputCls} {...register("shelfId")}>
            <option value="">— Belum ditentukan —</option>
            {shelves.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>
        </Field>
        {!editing && (
          <Field label="Jumlah eksemplar awal" hint="Kode eksemplar dibuat otomatis (COPY-001, dst.). Bisa ditambah nanti." error={errors.initialCopies?.message}>
            <input
              type="number"
              min={0}
              max={100}
              className={inputCls}
              {...register("initialCopies", { min: { value: 0, message: "Minimal 0" }, max: { value: 100, message: "Maksimal 100" } })}
            />
          </Field>
        )}
      </form>
    </Modal>
  );
}
