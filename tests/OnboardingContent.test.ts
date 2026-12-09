import { describe, expect, it } from "vitest";
import { SUPPORTED_LANGUAGES, setLanguage } from "../src/i18n";
import { getOnboardingContent } from "../src/ui/onboarding-content";
import { onboardingImage } from "../src/ui/onboarding-images";

const IMAGE_IDS = ["myDay", "addTasks", "lifeGoals", "splitGoal", "schedule", "statistics", "lists"] as const;

describe("quick guide content", () => {
  it("covers every supported language with the same steps", () => {
    setLanguage("zh");
    const chinese = getOnboardingContent("zh");
    for (const language of SUPPORTED_LANGUAGES) {
      const content = getOnboardingContent(language);
      expect(content.steps.map((step) => step.id), language).toEqual(chinese.steps.map((step) => step.id));
      expect(content.steps.map((step) => step.image), language).toEqual(chinese.steps.map((step) => step.image));
      expect(content.basicsTitle.trim(), language).not.toBe("");
      expect(content.basicsBody.trim(), language).not.toBe("");
      expect(content.folderDescription.trim(), language).not.toBe("");
      expect(content.birthdayDescription.trim(), language).not.toBe("");
      expect(content.autoOpenDescription.trim(), language).not.toBe("");
      for (const step of content.steps) {
        expect(step.title.trim(), `${language}: ${step.id}`).not.toBe("");
        expect(step.body.trim(), `${language}: ${step.id}`).not.toBe("");
      }
    }
  });

  it("introduces the main features shown by the README", () => {
    setLanguage("zh");
    const ids = getOnboardingContent("zh").steps.map((step) => step.id);
    expect(ids).toEqual(["welcome", "my-day", "plans", "breakdown", "schedule", "review", "lists"]);
  });

  it("leaves no Chinese in the English, Spanish and French guide", () => {
    const han = /[\u3400-\u9fff]/;
    for (const language of ["en", "es", "fr"] as const) {
      const content = getOnboardingContent(language);
      const texts = [
        content.basicsTitle,
        content.basicsBody,
        content.folderDescription,
        content.birthdayDescription,
        content.autoOpenDescription,
        content.settingsHint,
        ...content.steps.flatMap((step) => [step.title, step.body]),
      ];
      for (const text of texts) expect(han.test(text), `${language}: ${text}`).toBe(false);
    }
  });

  it("bundles a screenshot for every image id in both languages", () => {
    for (const id of IMAGE_IDS) {
      for (const language of ["zh", "en"] as const) {
        // The data-URL prefix is produced by the esbuild loader; vitest resolves the
        // import to its asset path, so only non-emptiness is asserted here.
        expect(onboardingImage(id, language), `${language}: ${id}`).toBeTruthy();
      }
    }
  });
});
