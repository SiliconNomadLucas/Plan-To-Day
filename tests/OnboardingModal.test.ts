import { afterEach, describe, expect, it, vi } from "vitest";
import { setLanguage } from "../src/i18n";
import type { OnboardingHost } from "../src/ui/OnboardingModal";
import { OnboardingModal } from "../src/ui/OnboardingModal";
import { TestElement } from "./mocks/obsidian";

function fakeHost(overrides: Partial<OnboardingHost> = {}): OnboardingHost {
  return {
    getDataFolder: () => "todo",
    getBirthday: () => "",
    getAutoOpenOnStartup: () => false,
    saveBasics: vi.fn(async () => undefined),
    changeDataFolder: vi.fn(async () => true),
    ...overrides,
  };
}

function openGuide(host: OnboardingHost, onFinish: () => void = () => undefined): TestElement {
  const modal = new OnboardingModal({} as never, host, onFinish);
  modal.open();
  return modal.contentEl as unknown as TestElement;
}

function progress(content: TestElement): string | undefined {
  return content.find((element) => element.className === "todo-onboarding-progress")?.textContent;
}

function button(content: TestElement, text: string): TestElement | undefined {
  return content.find((element) => element.tag === "button" && element.textContent === text);
}

/** Lets `goNext()`'s awaited host calls settle before asserting. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function goToBasics(content: TestElement): void {
  for (let step = 0; step < 7; step++) {
    button(content, "下一步")!.trigger("click");
  }
}

describe("OnboardingModal", () => {
  afterEach(() => {
    setLanguage("zh");
  });

  it("shows a picture on every tour step and finishes with the settings form", () => {
    setLanguage("zh");
    const content = openGuide(fakeHost());

    expect(progress(content)).toBe("步骤 1 / 8");
    for (let step = 1; step <= 7; step++) {
      expect(progress(content)).toBe(`步骤 ${step} / 8`);
      expect(content.querySelectorAll("img")).toHaveLength(1);
      expect(content.querySelectorAll("input")).toHaveLength(0);
      button(content, "下一步")!.trigger("click");
    }

    expect(progress(content)).toBe("步骤 8 / 8");
    expect(content.querySelectorAll("img")).toHaveLength(0);
    expect(content.querySelectorAll("input")).toHaveLength(3);
    expect(button(content, "完成引导")).toBeDefined();
    expect(button(content, "下一步")).toBeUndefined();
  });

  it("saves the basics and asks the plugin to switch the data folder", async () => {
    setLanguage("zh");
    const host = fakeHost();
    const onFinish = vi.fn();
    const content = openGuide(host, onFinish);
    goToBasics(content);

    const [folder, birthday, autoOpen] = content.querySelectorAll("input");
    folder.value = "plan";
    folder.trigger("change");
    birthday.value = "1990-05-04";
    birthday.trigger("change");
    autoOpen.value = "true";
    autoOpen.trigger("change");

    button(content, "完成引导")!.trigger("click");
    await settle();

    expect(host.saveBasics).toHaveBeenCalledWith({ birthday: "1990-05-04", autoOpenOnStartup: true });
    expect(host.changeDataFolder).toHaveBeenCalledWith("plan");
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it("finishes without touching the folder when it did not change", async () => {
    setLanguage("zh");
    const host = fakeHost();
    const onFinish = vi.fn();
    const content = openGuide(host, onFinish);
    goToBasics(content);

    button(content, "完成引导")!.trigger("click");
    await settle();

    expect(host.changeDataFolder).not.toHaveBeenCalled();
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it("stays open when the folder switch is rejected", async () => {
    setLanguage("zh");
    const host = fakeHost({ changeDataFolder: vi.fn(async () => false) });
    const onFinish = vi.fn();
    const content = openGuide(host, onFinish);
    goToBasics(content);

    const [folder] = content.querySelectorAll("input");
    folder.value = "plan";
    folder.trigger("change");

    button(content, "完成引导")!.trigger("click");
    await settle();

    expect(host.changeDataFolder).toHaveBeenCalledWith("plan");
    expect(onFinish).not.toHaveBeenCalled();
    expect(content.find((element) => element.className === "todo-onboarding-status")?.textContent).toBe("");
  });

  it("saves completion when the guide is skipped", () => {
    setLanguage("zh");
    const onFinish = vi.fn();
    const content = openGuide(fakeHost(), onFinish);

    button(content, "跳过引导")!.trigger("click");

    expect(onFinish).toHaveBeenCalledOnce();
  });
});
