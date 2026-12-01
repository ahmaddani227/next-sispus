import { LibraryQueryProvider } from "@/components/library/query-provider";
import { Home } from "@/features/home";

export default function HomePage() {
  return (
    <LibraryQueryProvider>
      <Home />
    </LibraryQueryProvider>
  );
}
