import { LibraryQueryProvider } from "@/components/library/query-provider";
import { BooksManagement } from "@/features/books/components/BooksManagement";

export default function BooksPage() {
  return (
    <LibraryQueryProvider>
      <BooksManagement />
    </LibraryQueryProvider>
  );
}
