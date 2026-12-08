import { Badge } from "@/components/ui/badge";
import type {
  ObligationStatus,
  ObligationType,
  SanctionStatus,
} from "../types/cases.types";

export function SanctionStatusBadge({ status }: { status: SanctionStatus }) {
  return status === "ACTIVE" ? (
    <Badge variant="danger" size="sm" dot>
      Aktif
    </Badge>
  ) : (
    <Badge variant="neutral" size="sm" dot>
      Selesai
    </Badge>
  );
}

export function ObligationStatusBadge({ status }: { status: ObligationStatus }) {
  if (status === "PENDING") {
    return (
      <Badge variant="warning" size="sm" dot>
        Menunggu
      </Badge>
    );
  }
  if (status === "RESOLVED") {
    return (
      <Badge variant="success" size="sm" dot>
        Selesai
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" size="sm" dot>
      Dibatalkan
    </Badge>
  );
}

export function ObligationTypeBadge({
  type,
  problemType,
}: {
  type: ObligationType;
  problemType: "DAMAGED" | "LOST" | null;
}) {
  const problem = problemType === "LOST" ? "Hilang" : "Rusak";
  const action = type === "REPAIR" ? "Perbaikan" : "Penggantian";
  return (
    <Badge variant={problemType === "LOST" ? "danger" : "purple"} size="sm">
      {problem} · {action}
    </Badge>
  );
}
