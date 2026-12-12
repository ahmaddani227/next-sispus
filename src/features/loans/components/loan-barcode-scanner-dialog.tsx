"use client";

import { useState } from "react";
import { ScanLine, Search, Plus, UserCheck } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface LoanBarcodeScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSearchNIS: (nis: string) => void;
  onOpenCreate: () => void;
}

export function LoanBarcodeScannerDialog({
  open,
  onOpenChange,
  onSearchNIS,
  onOpenCreate,
}: LoanBarcodeScannerDialogProps) {
  const [barcodeInput, setBarcodeInput] = useState("");

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) {
      toast.warning("Silakan masukkan atau scan barcode!");
      return;
    }

    const value = barcodeInput.trim();
    onSearchNIS(value);
    onOpenChange(false);
    toast.success(`Barcode berhasil dipindai: ${value}`, {
      description: "Menampilkan data transaksi sirkulasi terkait.",
    });
    setBarcodeInput("");
  };

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Pindai Kartu Siswa / Barcode Buku"
      description="Gunakan pemindai barcode USB atau ketik NIS siswa secara manual."
      icon={<ScanLine className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />}
      iconBgClass="bg-emerald-100 dark:bg-emerald-950/80"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs"
          >
            Tutup
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onOpenCreate();
            }}
            className="text-xs bg-emerald-800 hover:bg-emerald-900 text-white font-bold gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat Peminjaman Baru</span>
          </Button>
        </div>
      }
    >
      <form onSubmit={handleScanSubmit} className="p-5 space-y-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground">
            Nomor Induk Siswa (NIS) atau Kode Eksemplar
          </label>
          <div className="relative">
            <Input
              autoFocus
              placeholder="Contoh: 202407001 atau BC-0182-03..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="h-10 text-xs font-mono font-bold pr-10"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted-foreground">
              <ScanLine className="w-4 h-4 animate-pulse text-emerald-600" />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Arahkan laser scanner USB ke barcode kartu pelajar siswa atau ketik langsung dengan keyboard.
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-muted/40 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Contoh Kode Cepat Pencarian:</span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["202407001", "202405014", "COPY-001", "BC-0211-02"].map((code) => (
              <Badge
                key={code}
                variant="outline"
                className="cursor-pointer font-mono text-[10px] hover:bg-emerald-50 hover:border-emerald-300"
                onClick={() => setBarcodeInput(code)}
              >
                {code}
              </Badge>
            ))}
          </div>
        </div>

        <Button
          type="submit"
          className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 gap-2 shadow-xs cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Cari / Terapkan Barcode</span>
        </Button>
      </form>
    </ModalDialog>
  );
}
