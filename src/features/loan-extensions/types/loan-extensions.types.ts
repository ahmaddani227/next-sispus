import type { CirculationSettings } from "@/lib/circulation/circulation-utils";

export interface ExtensionCandidateItem {
  id: string; // loan_transaction_details.id
  loanTransactionId: string;
  transactionCode: string;
  studentId: string;
  ini: string;
  avatarColor: "a1" | "a2" | "a4" | "amber" | "gray";
  nama: string;
  nis: string;
  kelas: string;
  academicYear: string;
  studentStatus: "ACTIVE" | "INACTIVE";
  judul: string;
  author: string;
  kode: string;
  lokasi: string;
  pinjamYmd: string;
  tempoYmd: string;
  used: number;
  maxExtensions: number;
  canExtend: boolean;
  blockReason: string | null;
  processedBy: string;
}

export interface ExtensionHistoryItem {
  id: string; // loan_extensions.id
  loanTransactionDetailId: string;
  waktu: string;
  tanggalLabel: string;
  isToday: boolean;
  nama: string;
  nis: string;
  kelas: string;
  judul: string;
  kode: string;
  lamaYmd: string;
  baruYmd: string;
  plusDays: number;
  reason: string;
  extendedByName: string;
  canModifyOrCancel: boolean;
}

export interface ExtensionStatsSummary {
  extensionsTodayCount: number;
  activeBorrowedCount: number;
  approachingDueCount: number;
  eligibleCount: number;
  maxedCount: number;
}

export interface LoanExtensionsPageData {
  candidates: ExtensionCandidateItem[];
  history: ExtensionHistoryItem[];
  stats: ExtensionStatsSummary;
  settings: CirculationSettings;
}

export interface ExtensionFilterState {
  search: string;
  kuota: "all" | "sisa" | "max";
  tab: "all" | "eligible" | "approaching" | "maxed";
}

export type ExtensionModalType =
  | "detail"
  | "confirm"
  | "form"
  | "editHistory"
  | "cancelHistory"
  | null;

export interface ExtensionModalState {
  type: ExtensionModalType;
  id: string | null;
}
