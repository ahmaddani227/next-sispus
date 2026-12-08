import type { Metadata } from "next";
import { LibraryQueryProvider } from "@/components/library/query-provider";
import { CatalogView } from "@/features/catalog/components/catalog-view";

export const metadata: Metadata = { title: "Katalog Perpustakaan" };

export default function KatalogPage() {
  return (
    <LibraryQueryProvider>
      <CatalogView />
    </LibraryQueryProvider>
  );
}
