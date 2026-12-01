"use client";

import { useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { bookFormSchema, BookFormSchema } from "../schemas/books.schema";
import { BookItem, BookFormData } from "../types/books.types";

interface UseBookFormParams {
  open: boolean;
  bookToEdit: BookItem | null;
  defaultShelfId: string;
  onSave: (formData: BookFormData) => Promise<void> | void;
  onOpenChange: (open: boolean) => void;
}

export function useBookForm({ open, bookToEdit, defaultShelfId, onSave, onOpenChange }: UseBookFormParams) {
  const isEditing = Boolean(bookToEdit);

  const form = useForm<BookFormSchema>({
    resolver: zodResolver(bookFormSchema),
    defaultValues: {
      title: "",
      author: "",
      edition: "",
      publicationYear: new Date().getFullYear(),
      shelfId: defaultShelfId,
      initialCopies: 1,
      isActive: true,
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = form;

  const selectedShelfId = watch("shelfId") || "";
  const selectedYear = watch("publicationYear");

  // Sinkronisasi data saat modal dibuka atau buku yang diedit berubah
  useEffect(() => {
    if (!open) return;
    if (bookToEdit) {
      reset({
        title: bookToEdit.title,
        author: bookToEdit.author || "",
        edition: bookToEdit.edition || "",
        publicationYear: bookToEdit.publicationYear,
        shelfId: bookToEdit.shelfId || defaultShelfId,
      });
    } else {
      reset({
        title: "",
        author: "",
        edition: "",
        publicationYear: new Date().getFullYear(),
        shelfId: defaultShelfId,
        initialCopies: 1,
        isActive: true,
      });
    }
  }, [bookToEdit, open, reset, defaultShelfId]);

  const setShelfId = useCallback((val: string) => setValue("shelfId", val, { shouldValidate: true }), [setValue]);
  const setPublicationYear = useCallback(
    (year: number | null) => setValue("publicationYear", year, { shouldValidate: true }),
    [setValue],
  );

  const submit = (asDraft: boolean) =>
    handleSubmit(async (data: BookFormSchema) => {
    try {
      await onSave({
        id: bookToEdit?.id,
        ...data,
        publicationYear: data.publicationYear ?? null,
        isActive: asDraft ? false : (data.isActive ?? true),
      });
      onOpenChange(false);
    } catch {
      // Pesan error sudah ditampilkan oleh mutation (toast); modal tetap terbuka agar data tidak hilang.
    }
  });
  const onSubmit = submit(false);
  const onSubmitDraft = submit(true);

  return { isEditing, register, errors, isSubmitting, selectedShelfId, selectedYear, isActive: watch("isActive") ?? true, setIsActive: (v: boolean) => setValue("isActive", v), setShelfId, setPublicationYear, onSubmit, onSubmitDraft };
}
