import zhCustomList from "../../assets/guide/zh/custom-list-edit-name-icon-tags.webp";
import zhLifeGoals from "../../assets/guide/zh/plan-life-goals-by-age.webp";
import zhSplit from "../../assets/guide/zh/plan-year-split-goal-into-quarters.webp";
import zhAddTasks from "../../assets/guide/zh/my-day-add-weekly-tasks.webp";
import zhMyDay from "../../assets/guide/zh/my-day-hourly-tasks.webp";
import zhSchedule from "../../assets/guide/zh/schedule-week-timeline.webp";
import zhStatistics from "../../assets/guide/zh/statistics-week.webp";
import enCustomList from "../../assets/guide/en/custom-list-edit-name-icon-tags.webp";
import enLifeGoals from "../../assets/guide/en/plan-life-goals-by-age.webp";
import enSplit from "../../assets/guide/en/plan-year-split-goal-into-quarters.webp";
import enAddTasks from "../../assets/guide/en/my-day-add-weekly-tasks.webp";
import enMyDay from "../../assets/guide/en/my-day-hourly-tasks.webp";
import enSchedule from "../../assets/guide/en/schedule-week-timeline.webp";
import enStatistics from "../../assets/guide/en/statistics-week.webp";
import type { TodoLanguage } from "../i18n";

/**
 * Screenshots shown by the quick guide. They are bundled as data URLs (see the
 * `loader` entry in esbuild.config.mjs) so the plugin never touches the network
 * and works in every vault, offline included.
 *
 * The source images are the README screenshots; `scripts/build-guide-images.py`
 * downscales them into `assets/guide/<lang>/`.
 */
export type OnboardingImageId =
  | "myDay"
  | "addTasks"
  | "lifeGoals"
  | "splitGoal"
  | "schedule"
  | "statistics"
  | "lists";

const IMAGES: Record<"zh" | "en", Record<OnboardingImageId, string>> = {
  zh: {
    myDay: zhMyDay,
    addTasks: zhAddTasks,
    lifeGoals: zhLifeGoals,
    splitGoal: zhSplit,
    schedule: zhSchedule,
    statistics: zhStatistics,
    lists: zhCustomList,
  },
  en: {
    myDay: enMyDay,
    addTasks: enAddTasks,
    lifeGoals: enLifeGoals,
    splitGoal: enSplit,
    schedule: enSchedule,
    statistics: enStatistics,
    lists: enCustomList,
  },
};

/** Chinese readers get the Chinese screenshots, everyone else the English ones. */
export function onboardingImage(id: OnboardingImageId, language: TodoLanguage): string {
  return IMAGES[language === "zh" || language === "zh-TW" ? "zh" : "en"][id];
}
