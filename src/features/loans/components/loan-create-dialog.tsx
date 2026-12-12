"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  ScanLine,
  CreditCard,
  BookOpen,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  Loader2,
  X,
} from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  addDaysToYmd,
  formatIndonesianYmd,
  getJakartaTodayYmd,
  type CirculationSettings,
} from "@/lib/circulation/circulation-utils";
import type {
  BookCopyCandidate,
  ClassOption,
  LoanFormData,
  QuickStudentInput,
  StudentCandidate,
} from "../types/loans.types";
import { cn } from "@/lib/utils";

interface LoanCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  students: StudentCandidate[];
  availableCopies: BookCopyCandidate[];
  classes: ClassOption[];
  settings: CirculationSettings;
  isSaving: boolean;
  isCreatingStudent: boolean;
  onSave: (data: LoanFormData) => void;
  onQuickCreateStudent: (
    input: QuickStudentInput
  ) => Promise<{ id: string; nis: string; fullName: string } | null>;
}

interface LoanCreateFormProps {
  students: StudentCandidate[];
  availableCopies: BookCopyCandidate[];
  classes: ClassOption[];
  settings: CirculationSettings;
  isSaving: boolean;
  isCreatingStudent: boolean;
  onSave: (data: LoanFormData) => void;
  onQuickCreateStudent: (
    input: QuickStudentInput
  ) => Promise<{ id: string; nis: string; fullName: string } | null>;
  onCancel: () => void;
}

function LoanCreateForm({
  students,
  availableCopies,
  classes,
  settings,
  isSaving,
  isCreatingStudent,
  onSave,
  onQuickCreateStudent,
  onCancel,
}: LoanCreateFormProps) {
  const [nisSearch, setNisSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students.find((s) => s.canBorrow)?.id ?? students[0]?.id ?? ""
  );
  const [selectedBookId, setSelectedBookId] = useState<string>(
    availableCopies[0]?.bookId ?? ""
  );
  const [selectedCopyIds, setSelectedCopyIds] = useState<string[]>([]);
  const durationDays = settings.DEFAULT_LOAN_DAYS;

  // Quick student form toggle
  const [showQuickStudent, setShowQuickStudent] = useState(
    students.length === 0
  );
  const [newNis, setNewNis] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newClassId, setNewClassId] = useState(classes[0]?.id ?? "");

  const filteredStudents = useMemo(() => {
    const q = nisSearch.toLowerCase().trim();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.nis.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
    );
  }, [students, nisSearch]);

  const currentStudent = useMemo(
    () =>
      students.find((s) => s.id === selectedStudentId) ??
      filteredStudents[0] ??
      null,
    [students, filteredStudents, selectedStudentId]
  );

  // Kelompokkan eksemplar AVAILABLE berdasarkan judul buku
  const bookGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        bookId: string;
        title: string;
        author: string;
        shelfName: string;
        copies: BookCopyCandidate[];
      }
    >();
    for (const copy of availableCopies) {
      const existing = map.get(copy.bookId);
      if (existing) {
        existing.copies.push(copy);
      } else {
        map.set(copy.bookId, {
          bookId: copy.bookId,
          title: copy.title,
          author: copy.author,
          shelfName: copy.shelfName,
          copies: [copy],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.title.localeCompare(b.title));
  }, [availableCopies]);

  const activeBookGroup = useMemo(
    () => bookGroups.find((g) => g.bookId === selectedBookId) ?? bookGroups[0] ?? null,
    [bookGroups, selectedBookId]
  );

  const selectedCopiesList = useMemo(
    () =>
      selectedCopyIds
        .map((id) => availableCopies.find((c) => c.id === id))
        .filter((c): c is BookCopyCandidate => Boolean(c)),
    [selectedCopyIds, availableCopies]
  );

  const remainingQuota = currentStudent
    ? Math.max(
        0,
        currentStudent.maxActiveLoans - currentStudent.activeLoansCount
      )
    : 0;

  const toggleCopy = (copyId: string) => {
    setSelectedCopyIds((prev) => {
      if (prev.includes(copyId)) {
        return prev.filter((id) => id !== copyId);
      }
      if (remainingQuota > 0 && prev.length >= remainingQuota) {
        return [...prev.slice(1), copyId];
      }
      return [...prev, copyId];
    });
  };

  const todayYmd = getJakartaTodayYmd();
  const dueYmd = addDaysToYmd(todayYmd, Math.max(1, durationDays));

  const canSubmit =
    Boolean(currentStudent) &&
    Boolean(currentStudent?.canBorrow) &&
    selectedCopyIds.length > 0 &&
    selectedCopyIds.length <= remainingQuota &&
    !isSaving;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent || !canSubmit) return;
    onSave({
      studentId: currentStudent.id,
      bookCopyIds: selectedCopyIds,
      durationDays,
    });
  };

  const handleCreateStudentSubmit = async () => {
    if (!newNis.trim() || !newFullName.trim()) return;
    const created = await onQuickCreateStudent({
      nis: newNis.trim(),
      fullName: newFullName.trim(),
      classId: newClassId || undefined,
    });
    if (created) {
      setNisSearch("");
      setSelectedStudentId(created.id);
      setNewNis("");
      setNewFullName("");
      setShowQuickStudent(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5">
      {/* SECTION 1: IDENTIFIKASI SISWA */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-xs font-bold tracking-wider text-slate-700 dark:text-slate-300 uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            1. IDENTIFIKASI SISWA / PEMINJAM (SCAN NIS)
          </h4>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowQuickStudent((v) => !v)}
            className="h-7 px-2.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-400 hover:bg-emerald-50 gap-1"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{showQuickStudent ? "Tutup Form Siswa" : "+ Daftarkan Siswa Cepat"}</span>
          </Button>
        </div>

        {showQuickStudent && (
          <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2.5">
            <div className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
              Pendaftaran Siswa Baru ke Database
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Input
                value={newNis}
                onChange={(e) => setNewNis(e.target.value)}
                placeholder="NIS (mis. 202407099)"
                className="h-8 text-xs font-mono"
              />
              <Input
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="Nama Lengkap Siswa"
                className="h-8 text-xs"
              />
              <div className="flex gap-1.5">
                <select
                  value={newClassId}
                  onChange={(e) => setNewClassId(e.target.value)}
                  className="flex-1 h-8 px-2 text-xs bg-white dark:bg-card border border-border rounded-lg"
                >
                  <option value="">Tanpa Kelas</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  disabled={isCreatingStudent || !newNis.trim() || !newFullName.trim()}
                  onClick={handleCreateStudentSubmit}
                  className="h-8 px-3 text-xs bg-emerald-800 hover:bg-emerald-900 text-white font-bold shrink-0"
                >
                  {isCreatingStudent ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    "Simpan"
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <div className="sm:col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
              <ScanLine className="w-3.5 h-3.5" />
            </div>
            <Input
              value={nisSearch}
              onChange={(e) => {
                const val = e.target.value;
                setNisSearch(val);
                const exact = students.find(
                  (s) => s.nis.toLowerCase() === val.trim().toLowerCase()
                );
                if (exact) {
                  setSelectedStudentId(exact.id);
                }
              }}
              placeholder="Scan/ketik NIS atau nama..."
              className="h-9 pl-8 text-xs font-mono"
            />
          </div>

          <div className="sm:col-span-7 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
              <CreditCard className="w-4 h-4" />
            </div>
            <select
              value={currentStudent?.id ?? ""}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-xs font-medium text-foreground bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-border rounded-lg focus:outline-hidden focus:ring-1 focus:ring-emerald-700 cursor-pointer"
            >
              {filteredStudents.length === 0 ? (
                <option value="">Tidak ada data siswa ditemukan</option>
              ) : (
                filteredStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.nis} — {st.fullName} ({st.className})
                    {!st.canBorrow ? " [TERBLOKIR]" : ""}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* Eligibility Card sesuai PRD 4.3 */}
        {currentStudent ? (
          <div
            className={cn(
              "p-3.5 rounded-xl border space-y-2.5",
              currentStudent.canBorrow
                ? "border-slate-200 dark:border-border bg-slate-50/70 dark:bg-slate-900/40"
                : "border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30"
            )}
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <div className="text-[10.5px] text-muted-foreground mb-1">
                  Status Siswa
                </div>
                <Badge
                  variant={currentStudent.status === "ACTIVE" ? "success" : "danger"}
                  dot
                  className="text-[10.5px] px-2 py-0.5"
                >
                  {currentStudent.status}
                </Badge>
              </div>
              <div>
                <div className="text-[10.5px] text-muted-foreground mb-1">
                  Status Skorsing
                </div>
                <div className="text-xs font-bold text-foreground">
                  {currentStudent.activeSanctionsCount === 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Bebas Sanksi
                    </span>
                  ) : (
                    <span className="text-rose-600 dark:text-rose-400">
                      Skorsing s.d.{" "}
                      {formatIndonesianYmd(
                        currentStudent.latestSanctionEndDateYmd || ""
                      )}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] text-muted-foreground mb-1">
                  Kewajiban Buku
                </div>
                <div className="text-xs font-bold text-foreground">
                  {currentStudent.pendingObligationsCount === 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Nihil (0 PENDING)
                    </span>
                  ) : (
                    <span className="text-rose-600 dark:text-rose-400">
                      {currentStudent.pendingObligationsCount} PENDING
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] text-muted-foreground mb-1">
                  Kuota Pinjam Aktif
                </div>
                <div className="text-xs font-bold text-foreground">
                  {currentStudent.activeLoansCount} / {currentStudent.maxActiveLoans}{" "}
                  <span className="text-[10.5px] font-medium text-muted-foreground">
                    (Sisa {remainingQuota})
                  </span>
                </div>
              </div>
            </div>

            {!currentStudent.canBorrow && (
              <div className="flex items-start gap-2 pt-2 border-t border-rose-200 dark:border-rose-800/80 text-xs text-rose-700 dark:text-rose-300 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <b>Peminjaman ditolak sesuai aturan PRD:</b>{" "}
                  {currentStudent.blockReasons.join(" ")}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 text-xs text-amber-800">
            Silakan daftarkan minimal 1 data siswa terlebih dahulu melalui tombol{" "}
            <b>+ Daftarkan Siswa Cepat</b> di atas.
          </div>
        )}
      </div>

      {/* SECTION 2: PILIHAN JUDUL & EKSEMPLAR BUKU FISIK */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-bold tracking-wider text-slate-700 dark:text-slate-300 uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            2. PILIHAN JUDUL &amp; EKSEMPLAR BUKU FISIK (STATUS AVAILABLE)
          </h4>
          <span className="text-[11px] font-semibold text-muted-foreground">
            Dipilih: <b className="text-emerald-700">{selectedCopyIds.length}</b> /{" "}
            {remainingQuota} maks
          </span>
        </div>

        {/* Langkah 2a: Pilih Judul Buku */}
        <div className="space-y-1">
          <label className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 block">
            Pilih Judul Buku:
          </label>
          <SearchableSelect
            value={activeBookGroup?.bookId ?? ""}
            onChange={(val) => setSelectedBookId(val)}
            options={bookGroups.map((g) => ({
              value: g.bookId,
              label: g.title,
              sublabel: `${g.author} • ${g.copies.length} eksemplar tersedia • Rak ${g.shelfName}`,
            }))}
            placeholder="Cari dan pilih judul buku yang tersedia..."
            searchPlaceholder="Ketik judul buku atau pengarang..."
            emptyText="Tidak ada judul buku berstatus AVAILABLE."
          />
        </div>

        {/* Langkah 2b: Pilih Eksemplar Fisik dari Judul Terpilih */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
              <span>
                Eksemplar Tersedia
                {activeBookGroup ? ` — ${activeBookGroup.title}` : ""}:
              </span>
            </label>
            {activeBookGroup && (
              <span className="text-[11px] text-muted-foreground">
                {activeBookGroup.copies.length} eksemplar siap pinjam
              </span>
            )}
          </div>

          <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-border divide-y divide-border bg-white dark:bg-card">
            {!activeBookGroup || activeBookGroup.copies.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground">
                Tidak ada eksemplar buku berstatus AVAILABLE.
              </div>
            ) : (
              activeBookGroup.copies.map((bk) => {
                const checked = selectedCopyIds.includes(bk.id);
                return (
                  <label
                    key={bk.id}
                    onClick={() => toggleCopy(bk.id)}
                    className={cn(
                      "flex items-center justify-between gap-3 p-2.5 cursor-pointer transition-colors",
                      checked
                        ? "bg-emerald-50/80 dark:bg-emerald-950/40"
                        : "hover:bg-slate-50 dark:hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => {}}
                        className="pointer-events-none"
                      />
                      <div className="min-w-0 flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded">
                          {bk.copyCode}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Rak: {bk.shelfName}
                        </span>
                      </div>
                    </div>
                    <Badge variant="success" size="sm" className="text-[10px] shrink-0">
                      AVAILABLE
                    </Badge>
                  </label>
                );
              })
            )}
          </div>
        </div>

        {/* Ringkasan Eksemplar Terpilih */}
        {selectedCopiesList.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] font-semibold text-muted-foreground mr-1">
              Terpilih:
            </span>
            {selectedCopiesList.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-1 text-[11px] text-emerald-900 dark:text-emerald-200"
              >
                <span className="font-mono font-bold">{c.copyCode}</span>
                <span className="max-w-[160px] truncate text-emerald-700 dark:text-emerald-300">
                  {c.title}
                </span>
                <button
                  type="button"
                  onClick={() => toggleCopy(c.id)}
                  className="rounded p-0.5 hover:bg-emerald-200/70 dark:hover:bg-emerald-800/70 cursor-pointer"
                  aria-label={`Hapus ${c.copyCode}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 3: DURASI & JADWAL SIRKULASI */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold tracking-wider text-slate-700 dark:text-slate-300 uppercase flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          3. DURASI &amp; JADWAL SIRKULASI
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Tanggal Pinjam:
            </label>
            <div className="h-9 px-3 rounded-lg border border-slate-200 dark:border-border bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between text-xs font-medium text-foreground">
              <span>{formatIndonesianYmd(todayYmd, false)}</span>
              <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
          </div>

          <div>
            <label className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Durasi Pinjam (Default):
            </label>
            <div className="h-9 px-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <span>{durationDays} Hari</span>
              <span className="text-[10px] font-semibold text-emerald-700/80 dark:text-emerald-400">
                Standar Sistem
              </span>
            </div>
          </div>

          <div>
            <label className="text-[11.5px] font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Tanggal Jatuh Tempo:
            </label>
            <div className="h-9 px-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 flex items-center justify-between text-xs font-bold text-rose-700 dark:text-rose-300">
              <span>{formatIndonesianYmd(dueYmd, false)}</span>
              <span className="text-[10px] font-semibold">({durationDays} Hari)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions inside form */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Disimpan ke PostgreSQL secara atomik</span>
        </div>
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSaving}
            className="text-xs h-9 px-4 border-border"
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={!canSubmit}
            className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 px-5 gap-2 shadow-xs cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>
              {isSaving ? "Menyimpan..." : "Simpan & Terbitkan Peminjaman"}
            </span>
          </Button>
        </div>
      </div>
    </form>
  );
}

export function LoanCreateDialog({
  open,
  onOpenChange,
  students,
  availableCopies,
  classes,
  settings,
  isSaving,
  isCreatingStudent,
  onSave,
  onQuickCreateStudent,
}: LoanCreateDialogProps) {
  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Transaksi Peminjaman Buku Baru"
      description="Pencatatan sirkulasi peminjaman buku perpustakaan tervalidasi dengan aturan PRD."
      icon={<Plus className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />}
      iconBgClass="bg-emerald-100 dark:bg-emerald-950/80"
      headerBadge={
        <Badge variant="success" size="sm" className="font-bold text-[10.5px]">
          Formulir Sirkulasi
        </Badge>
      }
    >
      {open && (
        <LoanCreateForm
          students={students}
          availableCopies={availableCopies}
          classes={classes}
          settings={settings}
          isSaving={isSaving}
          isCreatingStudent={isCreatingStudent}
          onSave={onSave}
          onQuickCreateStudent={onQuickCreateStudent}
          onCancel={() => onOpenChange(false)}
        />
      )}
    </ModalDialog>
  );
}
