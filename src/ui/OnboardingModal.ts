import { App, Modal, Notice, Setting } from "obsidian";
import type { TodoLanguage } from "../i18n";
import { getLanguage, t } from "../i18n";
import { getOnboardingContent } from "./onboarding-content";
import { onboardingImage } from "./onboarding-images";

/** Everything the guide needs from the plugin; kept small so tests can fake it. */
export interface OnboardingHost {
  getDataFolder(): string;
  getBirthday(): string;
  getAutoOpenOnStartup(): boolean;
  /** Persists birthday/auto-open without touching the data folder. */
  saveBasics(values: { birthday: string; autoOpenOnStartup: boolean }): Promise<void>;
  /** Migrates the data folder; resolves `false` when the switch was rejected. */
  changeDataFolder(folder: string): Promise<boolean>;
}

/**
 * Multi-step quick guide shown the first time the user opens the main view.
 * The last step collects the three basics new users usually get wrong: the data
 * folder, the birthday used to lay out life goals, and auto-open on startup.
 */
export class OnboardingModal extends Modal {
  private stepIndex = 0;
  private completed = false;
  private readonly language: TodoLanguage;
  private readonly onFinish: () => void | Promise<void>;
  private readonly host: OnboardingHost;

  private folder = "";
  private birthday = "";
  private autoOpen = false;
  private statusEl: HTMLElement | null = null;

  constructor(app: App, host: OnboardingHost, onFinish: () => void | Promise<void>) {
    super(app);
    this.host = host;
    this.onFinish = onFinish;
    this.language = getLanguage();
  }

  onOpen(): void {
    this.modalEl.addClass("todo-onboarding-modal");
    this.contentEl.addClass("todo-onboarding");
    this.folder = this.host.getDataFolder();
    this.birthday = this.host.getBirthday();
    this.autoOpen = this.host.getAutoOpenOnStartup();
    this.renderStep();
  }

  onClose(): void {
    this.finish();
  }

  private get steps() {
    return getOnboardingContent(this.language);
  }

  private get totalSteps(): number {
    return this.steps.steps.length + 1;
  }

  private renderStep(): void {
    this.contentEl.empty();
    this.contentEl.scrollTop = 0;
    this.statusEl = null;
    this.contentEl.createDiv({ cls: "todo-onboarding-brand", text: t("欢迎使用 Plan to Day") });
    this.contentEl.createDiv({
      cls: "todo-onboarding-progress",
      text: `${t("步骤")} ${this.stepIndex + 1} / ${this.totalSteps}`,
    });

    if (this.stepIndex < this.steps.steps.length) {
      this.renderTourStep();
    } else {
      this.renderBasicsStep();
    }
  }

  private renderTourStep(): void {
    const step = this.steps.steps[this.stepIndex];
    if (step.image) {
      this.contentEl.createEl("img", {
        cls: "todo-onboarding-image",
        attr: { src: onboardingImage(step.image, this.language), alt: step.title },
      });
    }
    this.contentEl.createEl("h2", { cls: "todo-onboarding-title", text: step.title });
    this.contentEl.createDiv({ cls: "todo-onboarding-body", text: step.body });
    this.renderActions(false);
  }

  private renderBasicsStep(): void {
    this.contentEl.createEl("h2", { cls: "todo-onboarding-title", text: this.steps.basicsTitle });
    this.contentEl.createDiv({ cls: "todo-onboarding-body", text: this.steps.basicsBody });

    new Setting(this.contentEl)
      .setName(t("数据存储文件夹"))
      .setDesc(this.steps.folderDescription)
      .addText((text) => {
        text.setValue(this.folder).onChange((value) => {
          this.folder = value;
        });
      });

    new Setting(this.contentEl)
      .setName(t("生日"))
      .setDesc(this.steps.birthdayDescription)
      .addText((text) => {
        text.inputEl.type = "date";
        text.setValue(this.birthday).onChange((value) => {
          this.birthday = value;
        });
      });

    new Setting(this.contentEl)
      .setName(t("启动时自动打开"))
      .setDesc(this.steps.autoOpenDescription)
      .addToggle((toggle) =>
        toggle.setValue(this.autoOpen).onChange((value) => {
          this.autoOpen = value;
        }),
      );

    this.statusEl = this.contentEl.createDiv({ cls: "todo-onboarding-status" });
    this.contentEl.createDiv({ cls: "todo-onboarding-hint", text: this.steps.settingsHint });
    this.renderActions(true);
  }

  private renderActions(isLastStep: boolean): void {
    const actions = this.contentEl.createDiv({ cls: "todo-onboarding-actions" });
    actions
      .createEl("button", { text: t("跳过引导"), cls: "todo-onboarding-skip" })
      .addEventListener("click", () => this.close());

    const navigation = actions.createDiv({ cls: "todo-onboarding-navigation" });
    if (this.stepIndex > 0) {
      navigation.createEl("button", { text: t("上一步") }).addEventListener("click", () => {
        this.stepIndex--;
        this.renderStep();
      });
    }

    const primary = navigation.createEl("button", {
      text: t(isLastStep ? "完成引导" : "下一步"),
      cls: "mod-cta",
    });
    primary.addEventListener("click", () => void this.goNext(isLastStep));
  }

  private async goNext(isLastStep: boolean): Promise<void> {
    if (isLastStep) {
      if (!(await this.saveBasics())) return;
      this.close();
      return;
    }
    this.stepIndex++;
    this.renderStep();
  }

  private async saveBasics(): Promise<boolean> {
    const folder = this.folder.trim();
    if (!folder) {
      new Notice(t("数据文件夹路径不能为空。"));
      return false;
    }
    await this.host.saveBasics({ birthday: this.birthday, autoOpenOnStartup: this.autoOpen });
    if (folder !== this.host.getDataFolder()) {
      const changed = await this.host.changeDataFolder(folder);
      if (!changed) return false;
    }
    if (this.statusEl) this.statusEl.setText(t("已保存"));
    return true;
  }

  private finish(): void {
    if (this.completed) return;
    this.completed = true;
    void Promise.resolve(this.onFinish()).catch((error) => {
      console.error("Failed to save onboarding state:", error);
    });
  }
}
