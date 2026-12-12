export type DashboardMetricBadgeVariant =
  | "success"
  | "neutral"
  | "info"
  | "warning"
  | "danger";

export interface DashboardMetricItem {
  id: string;
  title: string;
  value: string;
  unit: string;
  badgeText: string;
  badgeVariant: DashboardMetricBadgeVariant;
  description: string;
  iconName:
    | "book-open"
    | "layers"
    | "check-circle"
    | "arrow-left-right"
    | "alert-triangle"
    | "x-circle"
    | "clock"
    | "shield-alert"
    | "file-check";
  highlightColor?: string;
}

export type TransactionStatus =
  | "RETURNED"
  | "BORROWED"
  | "OVERDUE"
  | "DAMAGED"
  | "LOST";

export interface TransactionRecord {
  id: string;
  borrower: {
    name: string;
    nis: string;
    classGrade: string;
  };
  book: {
    title: string;
    copyCode: string;
    shelfLocation: string;
  };
  loanDate: string;
  dueDate: string;
  dueStatus: {
    label: string;
    isOverdue: boolean;
    isDueToday?: boolean;
    colorClass: string;
  };
  status: TransactionStatus;
  statusLabel: string;
}

export interface DashboardStats {
  totalBorrowedCopies: number;
  totalOverdueLoans: number;
  recentCount: number;
}

export interface DashboardData {
  metrics: DashboardMetricItem[];
  transactions: TransactionRecord[];
  stats: DashboardStats;
}
