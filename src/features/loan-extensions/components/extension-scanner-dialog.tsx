"use client";

import { useState } from "react";
import { ScanLine, Search, BookOpen } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ExtensionScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSearchBarcode: (code: string) => void;
}

export function ExtensionScannerDialog({
  open,
  onOpenChange,
  onSearchBarcode,
}: ExtensionScannerDialogProps) {
  const [barcodeInput, setBarcodeInput] = useState("");

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) {
      toast.warning("Silakan masukkan atau scan barcode!");
      return;
    }

    const value = barcodeInput.trim();
    onSearchBarcode(value);
    onOpenChange(false);
    toast.success(`Barcode berhasil dipindai: ${value}`, {
      description: "Menampilkan data eksemplar terkait perpanjangan.",
    });
    setBarcodeInput("");
  };

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Pindai Barcode Buku / Kartu Siswa"
      description="Gunakan pemindai barcode USB atau ketik kode eksemplar fisik secara manual."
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
            onClick={handleScanSubmit}
            className="text-xs bg-emerald-800 hover:bg-emerald-900 text-white font-bold gap-1.5"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Cari Eksemplar</span>
          </Button>
        </div>
      }
    >
      <form onSubmit={handleScanSubmit} className="p-5 space-y-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground">
            Kode Barcode Eksemplar atau NIS/NIP
          </label>
          <div className="relative">
            <Input
              autoFocus
              placeholder="Contoh: BK-BHS-0012 atau 0098412911..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="h-10 text-xs font-mono font-bold pr-10"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted-foreground">
              <ScanLine className="w-4 h-4 animate-pulse text-emerald-600" />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Arahkan scanner USB ke label barcode pada halaman depan buku fisik atau kartu anggota.
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-muted/40 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-foreground">
            <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
            <span>Contoh Kode Cepat Pencarian:</span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["BC-0211-02", "BC-0098-02", "202407018", "202407029"].map((code) => (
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
      </form>
    </ModalDialog>
  );
}
