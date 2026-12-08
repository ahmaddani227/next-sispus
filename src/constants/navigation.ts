import { NavSection } from "@/types/navigation";

export const adminNavSections: NavSection[] = [
  {
    title: "Utama",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: "layout-dashboard",
      },
    ],
  },
  {
    title: "Data Master",
    items: [
      {
        label: "Data Master",
        href: "/dashboard/master-data",
        icon: "database",
      },
      {
        label: "Data Buku",
        href: "/dashboard/books",
        icon: "book-open",
      },
      {
        label: "Rak & Lokasi",
        href: "/dashboard/shelves",
        icon: "map-pin",
      },
      {
        label: "Import Buku",
        href: "/dashboard/books/import",
        icon: "file-up"
      },
      {
        label: "Data Siswa",
        href: "/dashboard/students",
        icon: "users",
      },
      {
        label: "Data Kelas",
        href: "/dashboard/classes",
        icon: "database",
      },
      {
        label: "Manajemen Petugas",
        href: "/dashboard/users",
        icon: "users",
        roles: ["ADMIN"],
      },
    ],
  },
  {
    title: "Transaksi",
    items: [
      {
        label: "Peminjaman",
        href: "/dashboard/loans",
        icon: "arrow-up-right",
      },
      {
        label: "Pengembalian",
        href: "/dashboard/returns",
        icon: "arrow-down-left",
      },
      {
        label: "Perpanjangan",
        href: "/dashboard/loan-extensions",
        icon: "refresh-cw",
      },
      {
        label: "Riwayat Transaksi",
        href: "#riwayat",
        icon: "history",
      },
    ],
  },
  {
    title: "Kasus & Sanksi",
    items: [
      {
        label: "Manajemen Kasus",
        href: "/dashboard/cases",
        icon: "alert-triangle",
      },
    ],
  },
  {
    title: "Laporan",
    items: [
      {
        label: "Laporan Sirkulasi",
        href: "#laporan",
        icon: "file-text",
      },
    ],
  },
  {
    title: "Konfigurasi",
    items: [
      {
        label: "Sistem Manajemen",
        href: "/dashboard/settings",
        icon: "settings",
        roles: ["ADMIN"],
      },
    ],
  },
];
