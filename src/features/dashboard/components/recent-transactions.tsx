import Link from "next/link";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { TableCard, TableCardHeader, TableEmptyState } from "@/components/shared/table-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TransactionRecord } from "../types/dashboard.types";
import { cn } from "@/lib/utils";

interface RecentTransactionsProps {
  transactions: TransactionRecord[];
}

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  return (
    <TableCard className="w-full">
      <TableCardHeader
        title="Transaksi & Sirkulasi Terbaru"
        description="Pencatatan real-time peminjaman dan pengembalian siswa dari database"
        actions={
          <Link
            href="/dashboard/transactions"
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline inline-flex items-center gap-1"
          >
            Lihat Semua Riwayat &rarr;
          </Link>
        }
      />

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <TableHead className="px-4 py-3">Siswa Peminjam</TableHead>
              <TableHead className="px-4 py-3">Buku &amp; Kode Eksemplar</TableHead>
              <TableHead className="px-4 py-3">Tgl Pinjam</TableHead>
              <TableHead className="px-4 py-3">Jatuh Tempo</TableHead>
              <TableHead className="px-4 py-3 text-center">Status</TableHead>
              <TableHead className="px-4 py-3 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableEmptyState
                asTableRow
                colSpan={6}
                title="Belum ada transaksi sirkulasi"
                description="Transaksi peminjaman dan pengembalian buku terbaru akan tampil di sini."
              />
            ) : (
              transactions.map((t) => {
                const isOverdue = t.status === "OVERDUE";
                const isReturned = t.status === "RETURNED";
                const isBorrowed = t.status === "BORROWED";
                const isDamaged = t.status === "DAMAGED";
                const isLost = t.status === "LOST";

                return (
                  <TableRow
                    key={t.id}
                    className={cn(isReturned && "bg-slate-50/30 dark:bg-slate-900/30")}
                  >
                    <TableCell className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-foreground">
                        {t.borrower.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-muted-foreground">
                        NIS: <span className="font-data-mono">{t.borrower.nis}</span> •{" "}
                        {t.borrower.classGrade}
                      </p>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">
                        {t.book.title}
                      </p>
                      <p className="font-data-mono text-[11px] text-slate-500 dark:text-muted-foreground">
                        {t.book.copyCode} ({t.book.shelfLocation})
                      </p>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap text-xs">
                      {t.loanDate}
                    </TableCell>

                    <TableCell className="px-4 py-3 whitespace-nowrap text-xs">
                      <span
                        className={cn(
                          "font-semibold",
                          isOverdue
                            ? "text-rose-600 dark:text-rose-400 font-bold"
                            : "text-slate-800 dark:text-slate-200"
                        )}
                      >
                        {t.dueDate}
                      </span>
                      <p className={cn("text-xs", t.dueStatus.colorClass)}>
                        {t.dueStatus.label}
                      </p>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-center whitespace-nowrap">
                      {isOverdue && (
                        <Badge variant="danger" dot>
                          Terlambat
                        </Badge>
                      )}
                      {isBorrowed && (
                        <Badge variant="info" dot>
                          Dipinjam
                        </Badge>
                      )}
                      {isReturned && (
                        <Badge variant="success" dot>
                          Dikembalikan
                        </Badge>
                      )}
                      {isDamaged && (
                        <Badge variant="warning" dot>
                          Rusak
                        </Badge>
                      )}
                      {isLost && (
                        <Badge variant="neutral" dot>
                          Hilang
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right whitespace-nowrap">
                      {isOverdue ? (
                        <Button
                          variant="outline"
                          size="xs"
                          render={<Link href="/dashboard/returns" />}
                          className="hover:border-emerald-600 hover:text-emerald-800 dark:hover:border-emerald-500 dark:hover:text-emerald-400 font-semibold cursor-pointer"
                        >
                          Proses Kembali
                        </Button>
                      ) : isBorrowed ? (
                        <Button
                          variant="outline"
                          size="xs"
                          render={<Link href="/dashboard/loans" />}
                          className="hover:border-emerald-600 hover:text-emerald-800 dark:hover:border-emerald-500 dark:hover:text-emerald-400 font-semibold cursor-pointer"
                        >
                          Detail
                        </Button>
                      ) : (
                        <span className="text-[11px] italic text-slate-400 dark:text-slate-500">
                          Selesai
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-t border-slate-100 dark:border-border bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-xs text-slate-500 dark:text-muted-foreground gap-2">
        <span>
          Menampilkan {transactions.length} aktivitas sirkulasi terkini
        </span>
      </div>
    </TableCard>
  );
}
