import type { PlanKind } from "../models/Task";
import { formatMonthLong, message, t } from "../i18n";
import { periodLabel } from "./period";

export function localizedPeriodLabel(kind: PlanKind, key: string): string {
  switch (kind) {
    case "year":
      return message("{n}年计划", { n: key });
    case "quarter": {
      const [year, quarter] = key.split("-Q");
      return message("{year} Q{quarter} 计划", { year, quarter });
    }
    case "month": {
      const [year, month] = key.split("-");
      return message("{year}年{month}月计划", {
        year,
        month: Number(month),
        monthName: formatMonthLong(new Date(Number(year), Number(month) - 1, 1)),
      });
    }
    case "week": {
      const [year, week] = key.split("-W");
      return message("{year} W{week} 周计划", { year, week });
    }
    default:
      return t(periodLabel(kind, key));
  }
}

export function localizedSubGroupLabel(kind: PlanKind, key: string): string {
  switch (kind) {
    case "quarter":
      return message("Q{quarter} 季度计划", { quarter: key.split("-Q")[1] });
    case "week":
      return message("W{week} 周计划", { week: key.split("-W")[1] });
    default:
      return localizedPeriodLabel(kind, key);
  }
}
