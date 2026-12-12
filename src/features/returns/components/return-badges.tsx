import { Badge } from "@/components/ui/badge";
import type { ActiveLoanItem } from "../types/returns.types";

export function DueStatusBadge({ item }: { item: ActiveLoanItem }) {
  if (item.lateDays > 0) {
    return (
      <Badge variant="danger" size="sm" dot>
        Terlambat {item.lateDays} hari
      </Badge>
    );
  }
  if (item.daysLeft === 0) {
    return (
      <Badge variant="warning" size="sm" dot>
        Jatuh tempo hari ini
      </Badge>
    );
  }
  return (
    <Badge variant="success" size="sm" dot>
      Sisa {item.daysLeft} hari
    </Badge>
  );
}
