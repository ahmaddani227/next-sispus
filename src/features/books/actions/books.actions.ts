"use server";

import { revalidatePath } from "next/cache";
import { requireActionRole } from "@/lib/auth/guard";
import { assertUuid, runAction, type ActionResult } from "@/lib/action-result";
import {
  addCopiesSchema,
  bookActiveSchema,
  bookInputSchema,
  bookQuerySchema,
  copyStatusSchema,
  createBookSchema,
} from "../schemas/books.schema";
import { importRequestSchema } from "../schemas/import.schema";
import {
  addCopies,
  createBook,
  deleteBook,
  deleteBookCopy,
  getBook,
  getBookStats,
  listBooks,
  setBookActive,
  updateBook,
  updateCopyStatus,
} from "../services/books.service";
import { commitImport, previewImport } from "../services/import.service";
import type {
  BookCopy,
  BookDetail,
  BookListParams,
  BookPayload,
  BookStats,
  BookSummary,
  ImportPreview,
  ImportResult,
  ManualCopyStatus,
  Paginated,
} from "../types/books.types";

function revalidateBookPaths() {
  revalidatePath("/dashboard/books");
  revalidatePath("/dashboard/shelves");
  revalidatePath("/");
}

export async function getBooksAction(
  params: BookListParams = {},
): Promise<ActionResult<Paginated<BookSummary>>> {
  return runAction(async () => {
    await requireActionRole();
    const query = bookQuerySchema.parse(params);
    return listBooks(query);
  });
}

export async function getBookStatsAction(): Promise<ActionResult<BookStats>> {
  return runAction(async () => {
    await requireActionRole();
    return getBookStats();
  });
}

export async function getBookDetailAction(id: string): Promise<ActionResult<BookDetail>> {
  return runAction(async () => {
    await requireActionRole();
    const bookId = assertUuid(id, "Buku");
    const detail = await getBook(bookId);
    return {
      ...detail,
      copies: detail.copies.map((c) => ({
        ...c,
        createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt),
        updatedAt: c.updatedAt instanceof Date ? c.updatedAt.toISOString() : String(c.updatedAt),
      })),
    };
  });
}

export async function createBookAction(
  input: BookPayload & { initialCopies: number; isActive?: boolean },
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    await requireActionRole();
    const parsed = createBookSchema.parse(input);
    const created = await createBook(parsed);
    revalidateBookPaths();
    return { id: created.id };
  });
}

export async function updateBookAction(
  id: string,
  input: BookPayload,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    await requireActionRole();
    const bookId = assertUuid(id, "Buku");
    const parsed = bookInputSchema.parse(input);
    const updated = await updateBook(bookId, parsed);
    revalidateBookPaths();
    return { id: updated.id };
  });
}

export async function deleteBookAction(id: string): Promise<ActionResult<{ deleted: boolean }>> {
  return runAction(async () => {
    await requireActionRole();
    const bookId = assertUuid(id, "Buku");
    const result = await deleteBook(bookId);
    revalidateBookPaths();
    return result;
  });
}

export async function setBookActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult<{ id: string; isActive: boolean }>> {
  return runAction(async () => {
    await requireActionRole();
    const bookId = assertUuid(id, "Buku");
    const parsed = bookActiveSchema.parse({ active });
    const result = await setBookActive(bookId, parsed.active);
    revalidateBookPaths();
    return result;
  });
}

export async function addBookCopiesAction(
  id: string,
  input: { count?: number; copyCode?: string | null },
): Promise<ActionResult<BookCopy[]>> {
  return runAction(async () => {
    await requireActionRole();
    const bookId = assertUuid(id, "Buku");
    const parsed = addCopiesSchema.parse(input);
    const copies = await addCopies(bookId, parsed);
    revalidateBookPaths();
    return copies.map((c) => ({
      ...c,
      createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt),
      updatedAt: c.updatedAt instanceof Date ? c.updatedAt.toISOString() : String(c.updatedAt),
    }));
  });
}

export async function setCopyStatusAction(
  copyId: string,
  status: ManualCopyStatus,
): Promise<ActionResult<BookCopy>> {
  return runAction(async () => {
    await requireActionRole();
    const id = assertUuid(copyId, "Eksemplar");
    const parsed = copyStatusSchema.parse({ status });
    const updated = await updateCopyStatus(id, parsed.status);
    revalidateBookPaths();
    return {
      ...updated,
      createdAt: updated.createdAt instanceof Date ? updated.createdAt.toISOString() : String(updated.createdAt),
      updatedAt: updated.updatedAt instanceof Date ? updated.updatedAt.toISOString() : String(updated.updatedAt),
    };
  });
}

export async function deleteBookCopyAction(
  copyId: string,
): Promise<ActionResult<{ deleted: boolean; copyCode: string }>> {
  return runAction(async () => {
    await requireActionRole();
    const id = assertUuid(copyId, "Eksemplar");
    const result = await deleteBookCopy(id);
    revalidateBookPaths();
    return result;
  });
}

export async function importBooksAction(
  rows: Record<string, unknown>[],
  dryRun: boolean,
): Promise<ActionResult<ImportPreview | ImportResult>> {
  return runAction(async () => {
    await requireActionRole();
    const parsed = importRequestSchema.parse({ rows, dryRun });
    if (parsed.dryRun) {
      return previewImport(parsed.rows);
    }
    const result = await commitImport(parsed.rows);
    revalidateBookPaths();
    return result;
  });
}
