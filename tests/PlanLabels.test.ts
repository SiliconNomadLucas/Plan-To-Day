import { afterEach, describe, expect, it } from "vitest";
import { setLanguage } from "../src/i18n";
import { localizedPeriodLabel, localizedSubGroupLabel } from "../src/utils/plan-labels";

describe("plan labels", () => {
  afterEach(() => setLanguage("zh"));

  it("formats Chinese labels through the existing period helpers", () => {
    expect(localizedPeriodLabel("quarter", "2026-Q2")).toBe("2026 Q2 计划");
    expect(localizedSubGroupLabel("week", "2026-W09")).toBe("W09 周计划");
  });

  it("formats English labels without putting locale logic in the view", () => {
    setLanguage("en");
    expect(localizedPeriodLabel("month", "2026-11")).toBe("November 2026 Month Plan");
    expect(localizedSubGroupLabel("quarter", "2026-Q2")).toBe("Q2 Quarter Plan");
  });

  it("formats Spanish, French and Japanese labels", () => {
    setLanguage("es");
    expect(localizedPeriodLabel("month", "2026-12")).toBe("Plan mensual de diciembre de 2026");
    expect(localizedSubGroupLabel("week", "2026-W09")).toBe("Plan de la semana 09");
    setLanguage("fr");
    expect(localizedPeriodLabel("month", "2026-12")).toBe("Plan mensuel de décembre 2026");
    setLanguage("ja");
    expect(localizedPeriodLabel("quarter", "2026-Q2")).toBe("2026年 Q2 四半期計画");
  });
});
