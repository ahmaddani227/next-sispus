import { LibraryQueryProvider } from "@/components/library/query-provider";
import { ImportView } from "@/features/books/components/import-view";

export default function ImportBukuPage() {
  return (
    <LibraryQueryProvider>
      <ImportView />
    </LibraryQueryProvider>
  );
}
