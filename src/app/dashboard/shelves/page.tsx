import type { Metadata } from "next";
import { LibraryQueryProvider } from "@/components/library/query-provider";
import { ShelvesView } from "@/features/shelves/components/shelves-view";

export const metadata: Metadata = { title: "Rak & Lokasi Buku - SIPUS Ar-Rasyid" };

export default function ShelvesPage() {
  return (
    <LibraryQueryProvider>
      <ShelvesView />
    </LibraryQueryProvider>
  );
}
