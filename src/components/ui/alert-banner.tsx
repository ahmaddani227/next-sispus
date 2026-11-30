"use client";

import * as React from "react";
import { CheckCircle2, X } from "lucide-react";
import { Alert, AlertDescription, AlertAction } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

interface AlertBannerProps {
  message: string | null;
  onClose: () => void;
  className?: string;
}

export function AlertBanner({ message, onClose, className }: AlertBannerProps) {
  if (!message) return null;

  return (
    <div
      className={cn(
        "transition-all duration-300 animate-in fade-in-50",
        className
      )}
    >
      <Alert variant="success" className="rounded-xl shadow-2xs">
        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
        <AlertDescription className="text-xs font-semibold leading-relaxed">
          {message}
        </AlertDescription>
        <AlertAction>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100/60 transition-colors cursor-pointer"
          >
            <X className="size-4" />
            <span className="sr-only">Tutup notifikasi</span>
          </button>
        </AlertAction>
      </Alert>
    </div>
  );
}
