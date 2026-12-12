import type { Metadata } from "next";
import { ShelvesView } from "@/features/shelves";

export const metadata: Metadata = { title: "Rak & Lokasi Buku - SIPUS Ar-Rasyid" };

export default function ShelvesPage() {
  return <ShelvesView />;
}
