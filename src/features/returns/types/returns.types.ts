export type ReturnCondition = "GOOD" | "PROBLEM";
export type ReturnProblemType = "DAMAGED" | "LOST";
export type ReplacementType = "REPAIR" | "REPLACE_BOOK";

/** Satu eksemplar buku yang masih berstatus BORROWED. */
export interface ActiveLoanItem {
  id: string; // loan_transaction_details.id
  studentName: string;
  nis: string;
  className: string | null;
  bookTitle: string;
  bookAuthor: string | null;
  copyCode: string;
  loanDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  /** Keterlambatan per hari ini (WIB); 0 jika belum lewat jatuh tempo. */
  lateDays: number;
  /** Selisih hari ke jatuh tempo; negatif jika sudah lewat. */
  daysLeft: number;
  extensionCount: number;
}

export interface ActiveLoansResult {
  items: ActiveLoanItem[];
  /** Tanggal server (WIB) saat data dimuat, YYYY-MM-DD. */
  today: string;
}

export type ReturnFilterStatus = "all" | "late" | "due-today" | "on-time";

export interface ReturnFilterState {
  searchQuery: string;
  status: ReturnFilterStatus;
}

export interface ReturnFormValues {
  condition: ReturnCondition;
  problemType?: ReturnProblemType;
  followUp?: ReplacementType;
  notes?: string;
}

export interface ReturnResultSummary {
  lateDays: number;
  sanctionEndDate: string | null;
  obligationCreated: boolean;
}
