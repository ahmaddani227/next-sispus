export type SanctionStatus = "ACTIVE" | "COMPLETED";
export type ObligationStatus = "PENDING" | "RESOLVED" | "CANCELLED";
export type ObligationType = "REPAIR" | "REPLACE_BOOK";
export type BookCopyStatus = "AVAILABLE" | "BORROWED" | "DAMAGED" | "LOST";

export interface SanctionItem {
  id: string;
  studentName: string;
  nis: string;
  className: string | null;
  bookTitle: string;
  copyCode: string;
  lateDays: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: SanctionStatus;
}

export interface ObligationItem {
  id: string;
  studentName: string;
  nis: string;
  className: string | null;
  bookTitle: string;
  copyCode: string;
  copyStatus: BookCopyStatus;
  type: ObligationType;
  problemType: "DAMAGED" | "LOST" | null;
  description: string | null;
  verificationNotes: string | null;
  verifiedByName: string | null;
  status: ObligationStatus;
  createdAt: string; // YYYY-MM-DD
  resolvedAt: string | null; // YYYY-MM-DD
}

export interface CasesData {
  sanctions: SanctionItem[];
  obligations: ObligationItem[];
  /** Jumlah siswa unik yang saat ini tidak boleh meminjam. */
  blockedStudentCount: number;
}

export type CasesTab = "sanctions" | "obligations";

export interface ResolveObligationValues {
  verificationNotes?: string;
  newCopyCode?: string;
}
