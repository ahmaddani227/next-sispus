import { LibraryQueryProvider } from "@/components/library/query-provider";
import { BooksView } from "@/features/books/components/books-view";

export default function BukuPage() {
  return (
    <LibraryQueryProvider>
      <BooksView />
    </LibraryQueryProvider>
  );
}
