import { formatDate, formatMonthLong, formatNumericDate, isChinese, message } from "../i18n";
import { getISOWeekNumber, getISOWeekRange, getISOWeekYear } from "./period";

export type ReviewMode = "day" | "week" | "month" | "year";

export interface ReviewDateState {
  year: number;
  month: number;
  date: number;
}

export interface ReviewRange {
  start: string;
  end: string;
  weekYear?: number;
  week?: number;
}

export function normalizeReviewDate(state: ReviewDateState): ReviewDateState {
  const date = new Date(state.year, state.month, state.date);
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    date: date.getDate(),
  };
}

export function shiftReviewDate(state: ReviewDateState, mode: ReviewMode, amount: number): ReviewDateState {
  if (mode === "year") return { ...state, year: state.year + amount };
  if (mode === "month") {
    const date = new Date(state.year, state.month + amount, 1);
    return { year: date.getFullYear(), month: date.getMonth(), date: 1 };
  }

  const date = new Date(state.year, state.month, state.date);
  date.setDate(date.getDate() + (mode === "week" ? amount * 7 : amount));
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    date: date.getDate(),
  };
}

export function reviewDateToString(state: ReviewDateState): string {
  return `${state.year}-${String(state.month + 1).padStart(2, "0")}-${String(state.date).padStart(2, "0")}`;
}

export function getReviewRange(state: ReviewDateState, mode: ReviewMode): ReviewRange {
  const selected = new Date(state.year, state.month, state.date);
  if (mode === "day") {
    const date = reviewDateToString(state);
    return { start: date, end: date };
  }
  if (mode === "month") {
    return {
      start: isoDate(new Date(state.year, state.month, 1)),
      end: isoDate(new Date(state.year, state.month + 1, 0)),
    };
  }
  if (mode === "year") {
    return { start: `${state.year}-01-01`, end: `${state.year}-12-31` };
  }

  const weekYear = getISOWeekYear(selected);
  const week = getISOWeekNumber(selected);
  const range = getISOWeekRange(weekYear, week);
  return {
    start: isoDate(range.start),
    end: isoDate(range.end),
    weekYear,
    week,
  };
}

export function formatReviewTitle(state: ReviewDateState, mode: ReviewMode): string {
  const selected = new Date(state.year, state.month, state.date);
  if (mode === "day") {
    return formatDate(selected, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }
  if (mode === "week") {
    const range = getReviewRange(state, mode);
    const start = new Date(`${range.start}T00:00:00`);
    const end = new Date(`${range.end}T00:00:00`);
    const formatSpanDate = (date: Date): string =>
      isChinese() ? `${date.getMonth() + 1}.${date.getDate()}` : formatNumericDate(date);
    const span = `${formatSpanDate(start)} - ${formatSpanDate(end)}`;
    return message("{year}年第{week}周 ({range})", { year: range.weekYear!, week: range.week!, range: span });
  }
  if (mode === "month") {
    return message("{year}年{month}月", {
      year: state.year,
      month: state.month + 1,
      monthName: formatMonthLong(new Date(state.year, state.month, 1)),
    });
  }
  return message("{year}年", { year: state.year });
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
