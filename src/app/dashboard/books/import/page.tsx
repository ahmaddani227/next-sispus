import type { Metadata } from "next";
import { LibraryQueryProvider } from "@/components/library/query-provider";
import { ImportView } from "@/features/books/components/import-view";

export const metadata: Metadata = {
  title: "Import Data Buku - SIPUS Ar-Rasyid",
  description: "Import data buku lama dari Excel/CSV dengan pratinjau dan validasi.",
};

export default function ImportBooksPage() {
  return (
    <LibraryQueryProvider>
      <ImportView />
    </LibraryQueryProvider>
  );
}
