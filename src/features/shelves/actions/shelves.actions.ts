"use server";

import { revalidatePath } from "next/cache";
import { requireActionRole } from "@/lib/auth/guard";
import { assertUuid, runAction, type ActionResult } from "@/lib/action-result";
import { shelfInputSchema } from "../schemas/shelves.schema";
import { createShelf, deleteShelf, listShelves, updateShelf } from "../services/shelves.service";
import type { ShelfItem, ShelfPayload } from "../types/shelves.types";

function revalidateShelfPaths() {
  revalidatePath("/dashboard/shelves");
  revalidatePath("/dashboard/books");
  revalidatePath("/");
}

export async function getShelvesAction(): Promise<ActionResult<ShelfItem[]>> {
  return runAction(async () => {
    await requireActionRole();
    return listShelves();
  });
}

export async function createShelfAction(input: ShelfPayload): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    await requireActionRole();
    const parsed = shelfInputSchema.parse(input);
    const created = await createShelf(parsed);
    revalidateShelfPaths();
    return { id: created.id };
  });
}

export async function updateShelfAction(
  id: string,
  input: ShelfPayload,
): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => {
    await requireActionRole();
    const shelfId = assertUuid(id, "Rak");
    const parsed = shelfInputSchema.parse(input);
    const updated = await updateShelf(shelfId, parsed);
    revalidateShelfPaths();
    return { id: updated.id };
  });
}

export async function deleteShelfAction(
  id: string,
): Promise<ActionResult<{ deleted: boolean; affectedBooks: number }>> {
  return runAction(async () => {
    await requireActionRole();
    const shelfId = assertUuid(id, "Rak");
    const result = await deleteShelf(shelfId);
    revalidateShelfPaths();
    return result;
  });
}
