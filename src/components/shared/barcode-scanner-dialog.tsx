"use client";

import { useState, type ReactNode } from "react";
import { ScanLine, Search } from "lucide-react";
import { toast } from "sonner";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface BarcodeScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  inputLabel: string;
  placeholder: string;
  helperText: string;
  quickCodeIcon?: ReactNode;
  quickCodes?: string[];
  successDescription?: string;
  submitLabel?: string;
  footerAction?: ReactNode;
  onScan: (code: string) => void;
}

export function BarcodeScannerDialog({
  open,
  onOpenChange,
  title,
  description,
  inputLabel,
  placeholder,
  helperText,
  quickCodeIcon,
  quickCodes = [],
  successDescription = "Menampilkan data terkait hasil pemindaian.",
  submitLabel = "Cari / Terapkan Barcode",
  footerAction,
  onScan,
}: BarcodeScannerDialogProps) {
  const [barcodeInput, setBarcodeInput] = useState("");

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = barcodeInput.trim();
    if (!value) {
      toast.warning("Silakan masukkan atau scan barcode!");
      return;
    }

    onScan(value);
    onOpenChange(false);
    toast.success(`Barcode berhasil dipindai: ${value}`, {
      description: successDescription,
    });
    setBarcodeInput("");
  };

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={title}
      description={description}
      icon={<ScanLine className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />}
      iconBgClass="bg-emerald-100 dark:bg-emerald-950/80"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs cursor-pointer"
          >
            Tutup
          </Button>
          {footerAction ?? (
            <Button
              type="button"
              size="sm"
              onClick={handleScanSubmit}
              className="text-xs bg-emerald-800 hover:bg-emerald-900 text-white font-bold gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{submitLabel}</span>
            </Button>
          )}
        </div>
      }
    >
      <form onSubmit={handleScanSubmit} className="p-5 space-y-4">
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground">
            {inputLabel}
          </label>
          <div className="relative">
            <Input
              autoFocus
              placeholder={placeholder}
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="h-10 text-xs font-mono font-bold pr-10"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-muted-foreground">
              <ScanLine className="w-4 h-4 animate-pulse text-emerald-600" />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">{helperText}</p>
        </div>

        {quickCodes.length > 0 && (
          <div className="p-3 rounded-lg border border-border bg-muted/40 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              {quickCodeIcon}
              <span>Contoh Kode Cepat Pencarian:</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {quickCodes.map((code) => (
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
        )}

        {footerAction && (
          <Button
            type="submit"
            className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 gap-2 shadow-xs cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{submitLabel}</span>
          </Button>
        )}
      </form>
    </ModalDialog>
  );
}
