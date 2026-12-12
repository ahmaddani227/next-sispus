export type TransactionRawStatus = "BORROWED" | "RETURNED" | "DAMAGED" | "LOST";

export type TransactionDisplayStatus =
  | "BORROWED"
  | "OVERDUE"
  | "RETURNED"
  | "DAMAGED"
  | "LOST";

export type TransactionReturnCondition = "GOOD" | "PROBLEM" | null;
export type TransactionProblemType = "DAMAGED" | "LOST" | null;

export interface TransactionHistoryItem {
  id: string;
  loanTransactionId: string;
  transactionCode: string;
  studentName: string;
  studentNis: string;
  studentInitials: string;
  className: string;
  bookTitle: string;
  bookAuthor: string;
  copyCode: string;
  shelfLabel: string;
  loanDateYmd: string;
  loanDateLabel: string;
  dueDateYmd: string;
  dueDateLabel: string;
  returnedAtYmd: string | null;
  returnedAtLabel: string | null;
  returnedTimeWib: string | null;
  rawStatus: TransactionRawStatus;
  displayStatus: TransactionDisplayStatus;
  returnCondition: TransactionReturnCondition;
  problemType: TransactionProblemType;
  lateDays: number;
  isLate: boolean;
  extensionsCount: number;
  sanctionsCount: number;
  obligationsCount: number;
  processedBy: string;
  canDelete: boolean;
  deleteBlockedReason: string | null;
}

export interface TransactionExtensionEntry {
  id: string;
  previousDueDateLabel: string;
  newDueDateLabel: string;
  reason: string | null;
  extendedBy: string;
  createdAtLabel: string;
}

export interface TransactionSanctionEntry {
  id: string;
  type: "LATE_RETURN" | "OTHER";
  status: "ACTIVE" | "COMPLETED";
  lateDays: number;
  startDateLabel: string;
  endDateLabel: string;
  reason: string | null;
}

export interface TransactionObligationEntry {
  id: string;
  type: "REPAIR" | "REPLACE_BOOK";
  status: "PENDING" | "RESOLVED" | "CANCELLED";
  description: string | null;
  verificationNotes: string | null;
  verifiedBy: string | null;
  resolvedAtLabel: string | null;
}

export interface TransactionHistoryDetail extends TransactionHistoryItem {
  academicYear: string | null;
  bookEdition: string | null;
  bookPublicationYear: number | null;
  copyStatus: string;
  createdAtLabel: string;
  extensions: TransactionExtensionEntry[];
  sanctions: TransactionSanctionEntry[];
  obligations: TransactionObligationEntry[];
}

export interface TransactionHistoryStats {
  totalRecords: number;
  returnedCount: number;
  activeCount: number;
  overdueCount: number;
  problemCount: number;
}

export interface TransactionHistoryPageData {
  items: TransactionHistoryItem[];
  stats: TransactionHistoryStats;
  classes: string[];
}
