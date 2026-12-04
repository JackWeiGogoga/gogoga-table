/**
 * 设置页「状态列预设」的编辑窗口（#31）：每个预设是「列标题等于 / 包含 某些字」加上一组有顺序、带颜色的选项。
 * 只在把一列设成状态列、多选列时套用，或者在列菜单里手动「套用预设」；不会因为标题对上就把普通列改掉。
 * 每改一下就存（存盘由调用方攒一下再写）
 */
import { type App, Modal, setIcon } from "obsidian";
import { CELL_COLORS, type CellColor } from "../core/table";
import { cleanOptionName, cleanPresets, type OptionPreset } from "../core/options";
import { OPT_COLORS } from "../core/ops";
import { t } from "../editor/i18n";

export class PresetModal extends Modal {
  private presets: OptionPreset[];

  constructor(
    app: App,
    initial: OptionPreset[],
    private readonly save: (presets: OptionPreset[]) => void,
  ) {
    super(app);
    this.presets = cleanPresets(initial);
  }

  onOpen(): void {
    this.titleEl.setText(t("presetTitle"));
    this.modalEl.addClass("ggt-preset-modal");
    this.draw();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private commit(redraw = true): void {
    this.save(this.presets.map((p) => ({ match: p.match, text: p.text, opts: p.opts.map((o) => ({ ...o })) })));
    if (redraw) this.draw();
  }

  private iconButton(parent: HTMLElement, icon: string, label: string, run: () => void, cls = ""): HTMLButtonElement {
    const b = parent.createEl("button", { cls: `clickable-icon ggt-preset-icon ${cls}`.trim(), attr: { type: "button", "aria-label": label } });
    setIcon(b, icon);
    b.addEventListener("click", run);
    return b;
  }

  private draw(): void {
    const { contentEl } = this;
    // 重画前记住焦点在哪个预设的「添加选项」框里，重画后放回去（连着加几个选项不用每次再点）
    const focused = contentEl.querySelector<HTMLInputElement>("input.ggt-preset-add-input:focus")?.dataset.i;
    contentEl.empty();
    contentEl.createDiv({ cls: "ggt-preset-intro", text: t("presetIntro") });
    if (!this.presets.length) contentEl.createDiv({ cls: "ggt-preset-empty", text: t("presetEmpty") });
    this.presets.forEach((p, i) => {
      const card = contentEl.createDiv({ cls: "ggt-preset" });
      const head = card.createDiv({ cls: "ggt-preset-head" });
      const mode = head.createEl("select", { cls: "dropdown ggt-preset-mode" });
      for (const m of ["eq", "has"] as const) mode.createEl("option", { value: m, text: t(m === "eq" ? "presetEq" : "presetHas") });
      mode.value = p.match;
      mode.addEventListener("change", () => {
        p.match = mode.value === "has" ? "has" : "eq";
        this.commit(false);
      });
      const text = head.createEl("input", { cls: "ggt-preset-text", attr: { type: "text", placeholder: t("presetTextPlaceholder"), spellcheck: "false" } });
      text.value = p.text;
      text.addEventListener("change", () => {
        p.text = text.value.trim();
        this.commit(false);
      });
      this.iconButton(head, "trash-2", t("presetDelete"), () => {
        this.presets.splice(i, 1);
        this.commit();
      });
      const list = card.createDiv({ cls: "ggt-preset-opts" });
      p.opts.forEach((o, k) => {
        const row = list.createDiv({ cls: "ggt-preset-opt" });
        const color = row.createEl("select", { cls: "dropdown ggt-preset-color", attr: { "aria-label": t("optColor") } });
        for (const c of CELL_COLORS) color.createEl("option", { value: c, text: t(c) });
        color.value = o.color;
        color.dataset.c = o.color;
        color.addEventListener("change", () => {
          o.color = color.value as CellColor;
          color.dataset.c = o.color;
          this.commit(false);
        });
        const name = row.createEl("input", { cls: "ggt-preset-name", attr: { type: "text", spellcheck: "false" } });
        name.value = o.v;
        name.dataset.c = o.color;
        name.addEventListener("change", () => {
          const v = cleanOptionName(name.value);
          if (!v || p.opts.some((x, j) => j !== k && x.v === v)) {
            name.value = o.v;
            return;
          }
          o.v = v;
          name.value = v;
          this.commit(false);
        });
        const up = this.iconButton(row, "arrow-up", t("presetUp"), () => {
          [p.opts[k - 1], p.opts[k]] = [p.opts[k], p.opts[k - 1]];
          this.commit();
        });
        up.disabled = k === 0;
        const down = this.iconButton(row, "arrow-down", t("presetDown"), () => {
          [p.opts[k + 1], p.opts[k]] = [p.opts[k], p.opts[k + 1]];
          this.commit();
        });
        down.disabled = k === p.opts.length - 1;
        this.iconButton(row, "x", t("optDelete"), () => {
          p.opts.splice(k, 1);
          this.commit();
        });
      });
      const add = card.createDiv({ cls: "ggt-preset-add" });
      const input = add.createEl("input", { cls: "ggt-preset-add-input", attr: { type: "text", placeholder: t("optAddPlaceholder"), spellcheck: "false" } });
      input.dataset.i = String(i);
      const addOpt = () => {
        const v = cleanOptionName(input.value);
        if (!v || p.opts.some((x) => x.v === v)) return;
        const used = new Set(p.opts.map((x) => x.color));
        p.opts.push({ v, color: OPT_COLORS.find((x) => !used.has(x)) ?? OPT_COLORS[p.opts.length % OPT_COLORS.length] });
        input.value = "";
        this.commit();
      };
      input.addEventListener("keydown", (ev) => {
        if (ev.isComposing || ev.key !== "Enter") return;
        ev.preventDefault();
        addOpt();
      });
      add.createEl("button", { text: t("optAddBtn"), attr: { type: "button" } }).addEventListener("click", addOpt);
      if (focused === String(i)) input.focus();
    });
    const foot = contentEl.createDiv({ cls: "ggt-preset-foot" });
    const b = foot.createEl("button", { cls: "mod-cta", text: t("presetAdd"), attr: { type: "button" } });
    b.addEventListener("click", () => {
      this.presets.push({ match: "eq", text: "", opts: [] });
      this.commit();
      contentEl.querySelectorAll<HTMLInputElement>("input.ggt-preset-text").item(this.presets.length - 1)?.focus();
    });
  }
}
