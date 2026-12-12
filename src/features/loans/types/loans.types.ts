import type { CirculationSettings } from "@/lib/circulation/circulation-utils";

export type LoanDetailStatus = "BORROWED" | "RETURNED" | "DAMAGED" | "LOST";
export type BookCopyStatus = "AVAILABLE" | "BORROWED" | "DAMAGED" | "LOST";
export type StudentStatus = "ACTIVE" | "INACTIVE";
export type ReturnCondition = "GOOD" | "PROBLEM";
export type ReturnProblemType = "DAMAGED" | "LOST";
export type ReplacementType = "REPAIR" | "REPLACE_BOOK";

export interface LoanItem {
  id: string; // loan_transaction_details.id
  loanTransactionId: string;
  transactionCode: string;
  studentId: string;
  studentName: string;
  studentNis: string;
  studentClass: string;
  studentAcademicYear: string;
  studentStatus: StudentStatus;
  studentInitial: string;
  studentAvatarColor: "green" | "blue" | "purple" | "teal" | "amber";
  studentActiveLoansCount: number;
  studentActiveSanctionsCount: number;
  studentLatestSanctionEndDate: string | null;
  studentPendingObligationsCount: number;
  bookId: string;
  bookCopyId: string;
  bookTitle: string;
  bookAuthor: string;
  bookEdition: string;
  bookPublicationYear: number | null;
  copyCode: string;
  bookCopyStatus: BookCopyStatus;
  shelfCode: string;
  shelfName: string;
  loanDateYmd: string;
  dueDateYmd: string;
  loanDateLabel: string;
  dueDateLabel: string;
  returnedAtLabel: string | null;
  remainingDays: number;
  remainingDaysText: string;
  tone: "red" | "orange" | "green" | "neutral";
  status: LoanDetailStatus;
  lateDays: number;
  extensionsCount: number;
  processedBy: string;
}

export interface StudentCandidate {
  id: string;
  nis: string;
  fullName: string;
  classId: string | null;
  className: string;
  status: StudentStatus;
  activeLoansCount: number;
  maxActiveLoans: number;
  activeSanctionsCount: number;
  latestSanctionEndDateYmd: string | null;
  pendingObligationsCount: number;
  canBorrow: boolean;
  blockReasons: string[];
}

export interface BookCopyCandidate {
  id: string;
  bookId: string;
  copyCode: string;
  status: BookCopyStatus;
  title: string;
  author: string;
  edition: string;
  publicationYear: number | null;
  shelfCode: string;
  shelfName: string;
}

export interface ClassOption {
  id: string;
  name: string;
  academicYear: string;
}

export interface LoansStatsSummary {
  todayLoansCount: number;
  todayTransactionsCount: number;
  activeBorrowedCount: number;
  activeBorrowersCount: number;
  dueThisWeekCount: number;
  dueTodayOrOverdueCount: number;
  complianceRateLabel: string;
  overdueCount: number;
}

export interface LoansPageData {
  loans: LoanItem[];
  students: StudentCandidate[];
  availableCopies: BookCopyCandidate[];
  classes: ClassOption[];
  settings: CirculationSettings;
  stats: LoansStatsSummary;
}

export interface LoanFilterState {
  search: string;
  classId: string;
  status: "ALL" | "BORROWED" | "RETURNED" | "PROBLEM";
  duePeriod: "all" | "today" | "week" | "overdue";
}

export interface LoanFormData {
  studentId: string;
  bookCopyIds: string[];
  durationDays: number;
}

export interface LoanEditData {
  detailId: string;
  bookCopyId: string;
  dueDateYmd: string;
}

export interface LoanReturnData {
  detailId: string;
  returnCondition: ReturnCondition;
  problemType?: ReturnProblemType | null;
  replacementType?: ReplacementType | null;
  description?: string;
}

export interface QuickStudentInput {
  nis: string;
  fullName: string;
  classId?: string;
}
