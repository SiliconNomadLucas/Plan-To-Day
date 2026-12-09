import { describe, expect, it, vi } from "vitest";
import { AIRecommendationView } from "../src/views/AIRecommendationView";
import { logger } from "../src/utils/logger";
import { TestElement } from "./mocks/obsidian";

function recommendation(id: string, title: string) {
  return { id, title, note: "", listId: "", tags: [], isImportant: false, durationMinutes: 30 };
}

describe("AIRecommendationView", () => {
  it("renders every generated card and offers no refresh control", () => {
    const root = new TestElement();
    const view = new AIRecommendationView({} as never, root as unknown as HTMLElement);

    view.open([
      recommendation("first", "First task"),
      recommendation("second", "Second task"),
    ], async () => undefined);

    expect(root.querySelectorAll(".todo-ai-card-title").map((element) => element.textContent))
      .toEqual(["First task", "Second task"]);
    expect(root.find((element) => element.className.includes("todo-ai-refresh-button"))).toBeUndefined();
  });

  it("reports a failed accept and re-enables the card action", async () => {
    const root = new TestElement();
    const error = new Error("save failed");
    const log = vi.spyOn(logger, "error").mockImplementation(() => undefined);
    const view = new AIRecommendationView({} as never, root as unknown as HTMLElement);
    view.open([recommendation("candidate", "Try again")], async () => { throw error; });

    const accept = root.find((element) => element.title === "加入")!;
    accept.trigger("click");

    await vi.waitFor(() => expect(log).toHaveBeenCalledWith(
      "Failed to AIRecommendationView interaction:", error,
    ));
    expect(Reflect.get(accept, "disabled")).toBe(false);
    expect(root.find((element) => element.className.includes("todo-ai-card-title"))).toBeDefined();
  });

  it("removes a card after it is accepted without regenerating the list", async () => {
    const root = new TestElement();
    const onAccept = vi.fn(async () => undefined);
    const view = new AIRecommendationView({} as never, root as unknown as HTMLElement);
    view.open([
      recommendation("first", "First task"),
      recommendation("second", "Second task"),
    ], onAccept);

    await root.find((element) => element.title === "加入")!.triggerAsync("click");

    expect(onAccept).toHaveBeenCalledOnce();
    expect(root.querySelectorAll(".todo-ai-card-title").map((element) => element.textContent))
      .toEqual(["Second task"]);
  });
});
