import type { PlanKind } from "../models/Task";
import { formatSpanishDate, isSpanish, message, t } from "../i18n";
import { periodLabel, subGroupLabel } from "./period";

export function localizedPeriodLabel(kind: PlanKind, key: string, english: boolean): string {
  if (isSpanish()) return spanishPeriodLabel(kind, key);
  if (!english) return periodLabel(kind, key);

  switch (kind) {
    case "year":
      return `${key} Year Plan`;
    case "quarter": {
      const [year, quarter] = key.split("-Q");
      return `${year} Q${quarter} Quarter Plan`;
    }
    case "month": {
      const [year, month] = key.split("-");
      const date = new Date(Number(year), Number(month) - 1, 1);
      const monthName = new Intl.DateTimeFormat("en-US", { month: "long" }).format(date);
      return `${monthName} ${year} Month Plan`;
    }
    case "week": {
      const [year, week] = key.split("-W");
      return `${year} W${week} Week Plan`;
    }
    default:
      return periodLabel(kind, key);
  }
}

export function localizedSubGroupLabel(kind: PlanKind, key: string, english: boolean): string {
  if (isSpanish()) return spanishSubGroupLabel(kind, key);
  if (!english) return subGroupLabel(kind, key);

  switch (kind) {
    case "quarter":
      return `Q${key.split("-Q")[1]} Quarter Plan`;
    case "week":
      return `W${key.split("-W")[1]} Week Plan`;
    default:
      return localizedPeriodLabel(kind, key, english);
  }
}

function spanishPeriodLabel(kind: PlanKind, key: string): string {
  switch (kind) {
    case "year":
      return message("{n}年计划", { n: key });
    case "quarter": {
      const [year, quarter] = key.split("-Q");
      return message("{year} Q{quarter} 计划", { year, quarter });
    }
    case "month": {
      const [year, month] = key.split("-").map(Number);
      return message("{month} 月度计划", { month: formatSpanishDate(new Date(year, month - 1, 1), { month: "long", year: "numeric" }) });
    }
    case "week": {
      const [year, week] = key.split("-W");
      return message("{year} W{week} 周计划", { year, week });
    }
    default:
      return t(periodLabel(kind, key));
  }
}

function spanishSubGroupLabel(kind: PlanKind, key: string): string {
  if (kind === "quarter") return message("Q{quarter} 季度计划", { quarter: key.split("-Q")[1] });
  if (kind === "week") return message("W{week} 周计划", { week: key.split("-W")[1] });
  return spanishPeriodLabel(kind, key);
}
