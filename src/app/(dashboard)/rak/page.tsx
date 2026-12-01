import { LibraryQueryProvider } from "@/components/library/query-provider";
import { ShelvesView } from "@/features/shelves/components/shelves-view";

export default function RakPage() {
  return (
    <LibraryQueryProvider>
      <ShelvesView />
    </LibraryQueryProvider>
  );
}
