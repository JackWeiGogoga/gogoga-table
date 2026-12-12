import { type App, getLanguage, MarkdownView, Notice, Plugin, PluginSettingTab, requireApiVersion, Setting, type SettingDefinitionItem } from "obsidian";
import type { Extension } from "@codemirror/state";
import { setLanguage, t } from "./editor/i18n";
import { activeTableEditor, TABLE_COMMANDS } from "./editor/editor";
import { emptyTable, serializeTable } from "./core/table";
import { GridModal, insertTableText, textToTable } from "./obsidian/insert";
import { canPasteTableAt, clipToTable, insertTableAtSelection, pastedGrid, pastedSource } from "./obsidian/paste";
import { fillImages, imageSrcToFile } from "./editor/editor";
import { localUrl, saveClipImage } from "./obsidian/host";
import { DEFAULT_SETTINGS, footnoteBackref, makeFactory, type TableHostFactory, type TableSettings } from "./obsidian/host";
import { livePreviewTables } from "./obsidian/live-preview";
import { readingProcessor } from "./obsidian/reading";
import { patchInsertFootnote } from "./obsidian/insert-footnote";
import { changeMasterPassword, forgetMasterPassword, keychain } from "./obsidian/secret";
import type { SecretBox } from "./core/secret-box";
import type { Diag } from "./core/diag";
import { createDiag, diagSettingDefinitions, renderDiagSettings, watchMarkdown } from "./core/diag-host";
import { diagRef } from "./obsidian/diag-ref";
import { initWhatsNew } from "./core/whatsnew";
import { WHATS_NEW } from "./whatsnew-data";
import { cleanPresets, type OptionPreset } from "./core/options";
import { PresetModal } from "./obsidian/presets";

export default class TablePlugin extends Plugin {
  settings: TableSettings = { ...DEFAULT_SETTINGS };
  /** 诊断记录（只在电脑端，见 core/diag.ts）；手机上为 null。gogoga Mind Map 会来看它在不在 */
  diag: Diag | null = null;
  /** 注册给编辑器的扩展：关掉接管时清空，再 updateOptions，Obsidian 会整个重建（原生表格也回来） */
  private readonly extensions: Extension[] = [];
  private livePreview: Extension | null = null;
  private factory: TableHostFactory | null = null;

  /** 加密列的主密码会话：gogoga Mind Map 的节点表格也用这一个（两边共用主密码、一起锁定） */
  get secrets(): SecretBox | null {
    return this.factory?.secrets ?? null;
  }

  /** 按设置里的默认值（文字大小、对齐、样式……）给一张表格套样式：gogoga Mind Map 查看备注时画的表格也调这个，和编辑备注时（这里画的）一样 */
  styleTable(root: HTMLElement): void {
    this.factory?.style(root);
  }

  /** 状态列、多选列的选项预设（#31）：gogoga Mind Map 的节点表格也读这里 */
  get optionPresets(): OptionPreset[] {
    return cleanPresets(this.settings.optionPresets);
  }

  /** 把一组选项存成预设（「编辑选项」面板里的「存为预设」；脑图的节点表格也用） */
  saveOptionPreset(preset: OptionPreset): void {
    this.settings.optionPresets = [...this.optionPresets, preset];
    void this.saveData(this.settings);
  }

  /** 设置页「状态列预设」的编辑窗口 */
  openPresets(): void {
    new PresetModal(this.app, this.optionPresets, (presets) => {
      this.settings.optionPresets = presets;
      void this.saveData(this.settings);
    }).open();
  }

  /** 更改主密码（命令和设置页共用） */
  changeMasterPassword(): void {
    if (this.factory) void changeMasterPassword(this.app, this.factory.secrets, !!this.settings.secretKeychain);
  }

  /** 忘了主密码，重新设置（命令和设置页共用） */
  forgetMasterPassword(): void {
    if (this.factory) void forgetMasterPassword(this.app, this.factory.secrets, !!this.settings.secretKeychain);
  }

  async onload(): Promise<void> {
    setLanguage(getLanguage());
    // 诊断尽早建好：加载、更新插件那一刻也要记进去。Markdown 视图那边的存盘 / 外部改动由表格插件看（脑图见它在就不看）
    this.diag = createDiag(this.app, this, "table");
    diagRef.diag = this.diag;
    this.register(() => (diagRef.diag = null));
    if (this.diag) watchMarkdown(this.app, this, this.diag, () => true);
    const saved = (await this.loadData()) as Partial<TableSettings> | null;
    this.settings = { ...DEFAULT_SETTINGS, ...saved };
    // 0.45.1 开发中短暂有过一个总开关 addButtons：关着的换成四边都关
    const legacyAdd = (saved as { addButtons?: boolean } | null)?.addButtons;
    if (legacyAdd !== undefined) {
      if (legacyAdd === false) Object.assign(this.settings, { addTop: false, addBottom: false, addLeft: false, addRight: false });
      delete (this.settings as Partial<TableSettings> & { addButtons?: boolean }).addButtons;
      await this.saveData(this.settings);
    }
    // 以前「样式」里有斑马纹：换成默认样式 + 斑马纹开关（#28）
    if ((this.settings.preset as string) === "zebra") {
      this.settings.preset = "default";
      this.settings.zebra = true;
      await this.saveData(this.settings);
    }
    // 脚注列表的 ↩ 跳回格子里的上标（#27）：捕获阶段，赶在 Obsidian 处理链接之前；弹出的窗口里也要
    this.registerDomEvent(activeDocument, "click", footnoteBackref, { capture: true });
    this.registerEvent(this.app.workspace.on("window-open", (_w, win) => this.registerDomEvent(win.document, "click", footnoteBackref, { capture: true })));
    initWhatsNew(this, {
      name: "gogoga Table",
      icon: "table",
      notes: WHATS_NEW,
      changelogUrl: {
        zh: "https://github.com/JackWeiGogoga/gogoga-table/blob/main/CHANGELOG.zh-CN.md",
        en: "https://github.com/JackWeiGogoga/gogoga-table/blob/main/CHANGELOG.md",
      },
      enabled: () => this.settings.whatsNew,
      lastSeen: () => this.settings.lastSeenVersion,
      setLastSeen: async (v) => {
        this.settings.lastSeenVersion = v;
        await this.saveData(this.settings);
      },
      // 之前没存过设置 = 新装：只记版本不弹
      fresh: saved == null,
    });
    const factory = makeFactory(this.app, () => this.settings, () => {
      // 连着挑颜色时攒一下再写
      if (this.persistTimer !== null) window.clearTimeout(this.persistTimer);
      this.persistTimer = window.setTimeout(() => {
        this.persistTimer = null;
        void this.saveData(this.settings);
      }, 1000);
    });
    this.factory = factory;
    this.livePreview = livePreviewTables(factory);
    if (this.settings.enabled) this.extensions.push(this.livePreview);
    this.registerEditorExtension(this.extensions);
    this.registerMarkdownPostProcessor(readingProcessor(this.app, factory));
    this.addSettingTab(new TableSettingTab(this.app, this));
    // 新建表格、文字转表格
    this.addCommand({
      id: "insert-table",
      name: t("cmd_insertTable"),
      icon: "table",
      editorCallback: (editor) => new GridModal(this.app, (r, c) => insertTableText(editor, serializeTable(emptyTable(r, c)))).open(),
    });
    this.addCommand({
      id: "text-to-table",
      name: t("cmd_textToTable"),
      editorCheckCallback: (checking, editor) => {
        const table = textToTable(editor.getSelection());
        if (!table) return false;
        if (!checking) editor.replaceSelection(serializeTable(table).join("\n"));
        return true;
      },
    });
    // 正文里粘贴 Excel、网页上的表格：直接生成表格（#1）。表格里面的粘贴由表格自己处理，不会走到这里
    this.registerEvent(
      this.app.workspace.on("editor-paste", (evt, editor, info) => {
        if (evt.defaultPrevented || !this.settings.enabled || !evt.clipboardData) return;
        // 从我们的表格复制来的：表格连同颜色、列宽、合并原样贴上（#8）
        const source = pastedSource(evt.clipboardData);
        const clip = source ? null : pastedGrid(evt.clipboardData, activeDocument);
        if (!(source ?? clip) || !canPasteTableAt(editor)) return;
        evt.preventDefault();
        if (source) return insertTableAtSelection(editor, source);
        if (!clip) return;
        // 表里有嵌在网页里、在电脑上的图（#36）：先存成附件，再插表
        if (!clip.images.length) return insertTableAtSelection(editor, serializeTable(clipToTable(clip)));
        const sourcePath = info.file?.path ?? "";
        void (async () => {
          const links: (string | null)[] = [];
          for (const src of clip.images) {
            const file = await imageSrcToFile(src, localUrl);
            links.push(file && sourcePath ? await saveClipImage(this.app, file, sourcePath) : null);
          }
          insertTableAtSelection(editor, serializeTable(clipToTable({ ...clip, grid: fillImages(clip.grid, clip.images, links) })));
        })();
      }),
    );
    // 加密列：马上锁上（忘掉主密码和解开的内容）
    this.addCommand({
      id: "lock-encrypted",
      name: t("encLock"),
      icon: "lock",
      checkCallback: (checking) => {
        if (!factory.secrets.unlocked) return false;
        if (!checking) factory.secrets.lock();
        return true;
      },
    });
    this.addCommand({
      id: "change-master-password",
      name: t("encRekey"),
      icon: "key-round",
      callback: () => this.changeMasterPassword(),
    });
    this.addCommand({
      id: "forget-master-password",
      name: t("encForget"),
      icon: "key-square",
      checkCallback: (checking) => {
        if (!this.settings.secretCheck) return false;
        if (!checking) this.forgetMasterPassword();
        return true;
      },
    });
    // 表格操作：作用在最近选中格子的那张表上，可以绑快捷键
    for (const id of TABLE_COMMANDS) {
      this.addCommand({
        id,
        name: t(`cmd_${id.replace(/-/g, "_")}` as Parameters<typeof t>[0]),
        checkCallback: (checking) => {
          const ed = activeTableEditor();
          if (!ed) return false;
          if (!checking) ed.runCommand(id);
          return true;
        },
      });
    }
    // 打开着的笔记重画一遍：已经渲染好的阅读视图不会自己再跑一遍后处理
    this.app.workspace.onLayoutReady(() => {
      // 选中格子时「插入脚注」插进格子（#27）
      this.register(patchInsertFootnote(this.app));
      this.refresh();
      // styles.css 没加载（手动安装漏了这个文件、同步盘没同步过来）时，表格下面会冒出一排按钮、每行很高（B站反馈）：提示一下
      const timer = window.setTimeout(() => {
        if (!getComputedStyle(document.body).getPropertyValue("--ggt-styles-loaded").trim()) new Notice(t("stylesMissing").replace("{dir}", this.manifest.dir ?? ""), 0);
      }, 3000);
      this.register(() => window.clearTimeout(timer));
    });
  }

  onunload(): void {
    this.factory?.secrets.lock();
    // 关掉插件：阅读视图换回原生表格
    window.setTimeout(() => this.refresh(), 0);
  }

  private persistTimer: number | null = null;

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    this.refresh();
  }

  /** 设置改了：打开着的笔记重新画一遍表格（阅读视图只重画正在显示的，藏着的重画会变成空白） */
  refresh(): void {
    this.extensions.length = 0;
    if (this.settings.enabled && this.livePreview) this.extensions.push(this.livePreview);
    this.app.workspace.updateOptions();
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof MarkdownView)) return;
      // 样式、行距：屏幕上已有的表格直接换
      leaf.view.containerEl.querySelectorAll<HTMLElement>(".ggt").forEach((root) => this.factory?.style(root));
      if (leaf.view.getMode() === "preview") leaf.view.previewMode.rerender(true);
    });
  }
}

/** 设置页的一项：开关或下拉框，值存在 plugin.settings[key] 里（下拉框的值是字符串，数字设置读写时换算） */
interface SettingSpec {
  key: keyof TableSettings;
  name: string;
  desc?: string;
  type: "toggle" | "dropdown" | "secret" | "edges";
  options?: Record<string, string>;
}

/** 加行、加列的「+」四边各自开关：一行里四个能多选的按钮（上 下 左 右），亮着的就是显示 */
const ADD_EDGES = ["addTop", "addBottom", "addLeft", "addRight"] as const;

/** 设置项清单：Obsidian 1.13 起交给它的声明式设置（设置里能搜到），更早的版本照这份清单自己画 */
function settingSpecs(hasKeychain: boolean): SettingSpec[] {
  const zh = getLanguage().startsWith("zh");
  return [
    {
      key: "enabled",
      name: zh ? "接管 Markdown 表格" : "Enhance Markdown tables",
      desc: zh ? "关掉后完全恢复 Obsidian 原生表格；文件里的注释留着，不影响显示。" : "Turn off to go back to Obsidian's own tables. Comments already in your notes stay and do no harm.",
      type: "toggle",
    },
    {
      key: "preset",
      name: zh ? "样式" : "Style",
      desc: zh ? "「跟随主题」：表头底色、文字颜色、表头下的线和边框用主题（或 CSS 片段、Style Settings）给 Obsidian 表格设的样式。" : "Follow theme: the header background, text color, the line under the header and the borders come from what your theme (or a CSS snippet, or Style Settings) sets for Obsidian tables.",
      type: "dropdown",
      options: zh ? { default: "默认", minimal: "极简线", academic: "三线表", theme: "跟随主题" } : { default: "Default", minimal: "Minimal", academic: "Three-line", theme: "Follow theme" },
    },
    {
      key: "zebra",
      name: zh ? "斑马纹" : "Zebra stripes",
      desc: zh ? "隔行换一种淡底色，哪种样式都能加。单张表可以在表格左上角菜单里另外开关。" : "Shade every other row, on top of any style. Turn it on or off for a single table from its table menu.",
      type: "toggle",
    },
    {
      key: "cellPadX",
      name: zh ? "格子左右内边距" : "Cell side padding",
      desc: zh ? "格子里文字离左右边框多远。嫌格子两边空得多可以调小；行距选「紧凑」的表格最多 8。" : "How far text sits from a cell's left and right borders. Lower it if cells feel too roomy; Compact tables use at most 8.",
      type: "dropdown",
      options: zh ? { "4": "4（很窄）", "6": "6", "8": "8", "10": "10（默认）" } : { "4": "4 (tight)", "6": "6", "8": "8", "10": "10 (default)" },
    },
    {
      key: "density",
      name: zh ? "行距" : "Row spacing",
      type: "dropdown",
      options: zh ? { comfortable: "舒适", compact: "紧凑" } : { comfortable: "Comfortable", compact: "Compact" },
    },
    {
      key: "fontSize",
      name: zh ? "文字大小" : "Text size",
      desc: zh
        ? "表格默认的文字大小。在表格左上角菜单里单独设过「整表文字大小」的表格不受影响。只改显示，不往笔记里写东西。"
        : "Default text size for tables. Tables with their own Table text size (set from the table menu) keep it. Display only — nothing is written to your notes.",
      type: "dropdown",
      options: zh
        ? { "0.75": "很小", "0.85": "小", "1": "正常", "1.15": "大", "1.3": "很大" }
        : { "0.75": "Smallest", "0.85": "Small", "1": "Normal", "1.15": "Large", "1.3": "Largest" },
    },
    {
      key: "align",
      name: zh ? "对齐方式" : "Alignment",
      desc: zh
        ? "没设过对齐的列默认怎么对齐。单独设过对齐的列不受影响。只改显示，不往笔记里写东西；没装插件时这些列还是左对齐。"
        : "How columns without their own alignment are aligned. Columns you've aligned keep their alignment. Display only — nothing is written to your notes, so without the plugin these columns are left-aligned.",
      type: "dropdown",
      options: zh ? { left: "左对齐", center: "居中", right: "右对齐" } : { left: "Left", center: "Center", right: "Right" },
    },
    {
      key: "headBold",
      name: zh ? "表头文字加粗" : "Bold header text",
      desc: zh
        ? "表头行（和设成表头的第一列）的文字加粗。关掉就是常规字重，表头底色照旧；在表头里自己加了 **粗体** 的字还是粗的。只改显示，不往笔记里写东西。"
        : "Header rows (and a first column set as a header) use bold text. Turn off for regular weight; the header background stays, and text you made **bold** yourself stays bold. Display only — nothing is written to your notes.",
      type: "toggle",
    },
    {
      key: "fullWidth",
      name: zh ? "表格默认撑满页面宽度" : "Tables fill the page width",
      desc: zh
        ? "没拖过列宽的表格铺满正文宽度，各列按内容多少分；拖过列宽的表格还按设的宽度。只改显示，不往笔记里写东西。单张表也可以用表格左上角菜单里的「撑满页面宽度」。"
        : "Tables whose column widths you haven't set stretch to the page width, with columns sized by their content; tables with set widths keep them. Display only — nothing is written to your notes. For a single table you can also use Fit to page width in its table menu.",
      type: "toggle",
    },
    {
      key: "center",
      name: zh ? "表格居中" : "Center tables",
      desc: zh
        ? "比正文窄的表格放在页面正中间（阅读视图和实时预览都是），默认靠左。比正文还宽、要左右滑动的表格和撑满页面宽度的表格照旧。只改显示，不往笔记里写东西。"
        : "Tables narrower than the page sit in the middle of it, in Reading view and Live Preview, instead of on the left. Tables wider than the page (which scroll sideways) and tables that fill the page width stay as they are. Display only — nothing is written to your notes.",
      type: "toggle",
    },
    {
      key: "addTop",
      name: zh ? "加行、加列的「+」" : "+ buttons for adding rows and columns",
      desc: zh
        ? "表格四边的加行、加列按钮，亮着的那边显示，点一下切换。嫌下面那条容易误点，就只关「下」；关掉后还能用行列菜单加，或在最后一格按 Tab 加一行。"
        : "The add row / add column buttons along a table's edges. Highlighted edges show them; click to switch. Turn off just Bottom if you keep hitting it by accident; you can still add from the row and column menus, or press Tab in the last cell.",
      type: "edges",
    },
    {
      key: "hideBlankAbove",
      name: zh ? "隐藏表格上方的空行" : "Hide the blank line above tables",
      desc: zh
        ? "Markdown 规定表格前面要空一行，实时预览里这一行会留出一截空白。打开后藏起来，表格紧贴着上面的文字；光标移到这一行时照常显示。只改显示，笔记里的空行还在。"
        : "Markdown needs a blank line before a table, which leaves a gap in Live Preview. On: that line is hidden so the table sits right under the text above; it shows again when the cursor is on it. Display only — the blank line stays in your notes.",
      type: "toggle",
    },
    {
      key: "strictStyle",
      name: zh ? "表格样式优先于主题" : "Table style over theme",
      desc: zh
        ? "有的主题（OnePage、Minimal、Blue Topaz、Border、phycat 等）会用 !important 改表格的边框、表头底色和文字颜色，把表格插件的样式盖掉。打开后表格按插件自己的样式画（边框、表头、极简线和三线表这些样式），关掉就让主题的表格样式生效。"
        : "Some themes (OnePage, Minimal, Blue Topaz, Border, phycat and others) restyle table borders, header backgrounds and text colors with !important, overriding this plugin. On: tables keep this plugin's look (borders, header, the Minimal and Three-line styles). Off: the theme's table style wins.",
      type: "toggle",
    },
    {
      key: "fitCols",
      name: zh ? "列宽按比例缩放" : "Scale column widths to fit",
      desc: zh
        ? "拖过列宽的表格比正文宽时（比如打开了侧栏），各列按比例缩小到正好放下，不出横向滚动条；正文变宽后恢复原来的宽度。只改显示，笔记里还是原来的列宽。列太多、缩到很窄时照样横向滚动。"
        : "When a table with set column widths is wider than the page (say, with a sidebar open), its columns shrink proportionally to fit instead of scrolling sideways, and grow back when there's room. Display only — your notes keep the original widths. Tables with too many columns still scroll.",
      type: "toggle",
    },
    {
      key: "readingReadonly",
      name: zh ? "阅读视图里表格只读" : "Read-only tables in Reading view",
      desc: zh
        ? "和 Obsidian 的阅读视图一致：表格只看不改，点格子不会进入编辑，没有手柄和加号，链接照常能点。关掉后在阅读视图里也能直接改表格。"
        : "Like the rest of Reading view: tables are view-only, clicking a cell doesn't start editing, and there are no handles or add buttons; links still work. Turn off to edit tables directly in Reading view.",
      type: "toggle",
    },
    {
      key: "clickEdit",
      name: zh ? "单击格子直接编辑" : "Edit a cell with a single click",
      desc: zh
        ? "用鼠标点一下格子就进入编辑，不用双击。点链接、勾选框、图片照常；拖动选一片、按住 Shift 或 ⌘ 点照常是选格子。手机、平板上本来就是轻点进编辑。"
        : "Clicking a cell with the mouse starts editing it, no double-click needed. Links, checkboxes and images work as before; dragging, or clicking with Shift or ⌘ held, still selects cells. On phones and tablets a tap already starts editing.",
      type: "toggle",
    },
    {
      key: "crosshair",
      name: zh ? "十字高亮" : "Crosshair highlight",
      desc: zh ? "选中格子时，把它所在的整行和整列铺一层淡色，看大表格不容易串行。「悬停时」跟着鼠标走，鼠标离开表格后回到选中的格子。" : "Tint the whole row and column of the selected cell so large tables are easier to follow. On hover follows the mouse, falling back to the selected cell when the mouse leaves the table.",
      type: "dropdown",
      options: zh ? { off: "关", select: "选中格子时", hover: "选中和悬停时" } : { off: "Off", select: "On the selected cell", hover: "On selected and hovered cells" },
    },
    {
      key: "richEdit",
      name: zh ? "编辑格子时直接显示格式" : "Show formatting while editing a cell",
      desc: zh
        ? "编辑格子时，加粗、斜体、文字颜色、荧光笔、下划线直接显示效果，<span style=…> 这类标签藏起来，删字时标签保持成对，和 gogoga Mind Map 的节点编辑一样。关掉时显示原始的 Markdown 和 HTML。"
        : "While editing a cell, bold, italic, text colors, highlighter colors and underline show as formatted, with tags like <span style=…> hidden and kept paired when you delete text, as in gogoga Mind Map's node editor. When off, the raw Markdown and HTML are shown.",
      type: "toggle",
    },
    {
      key: "formatBar",
      name: zh ? "编辑格子时选中文字显示格式栏" : "Format bar when selecting text in a cell",
      desc: zh
        ? "编辑格子时选中一段文字，上方浮出一排按钮：加粗、斜体、删除线、下划线、高亮、文字颜色、荧光笔和清除，和 gogoga Mind Map 的格式栏一样。不打开也能用快捷键：⌘B、⌘I、⌘U、⌘⇧X、⌘⇧H。"
        : "While editing a cell, selecting text shows a bar above it: bold, italic, strikethrough, underline, highlight, text colors, highlighter colors and clear, the same as in gogoga Mind Map. Without it, use the shortcuts: Mod+B, Mod+I, Mod+U, Mod+Shift+X, Mod+Shift+H.",
      type: "toggle",
    },
    {
      key: "smartDate",
      name: zh ? "日期列自动识别日期写法" : "Recognize dates typed in date columns",
      desc: zh
        ? "在日期列里打 1/5、11-17、2026年1月5日、20260105、今天、明天、昨天，按 Enter 后换成这一列的写法（比如 2026-01-05，或日记链接 [[2026-01-05]]）；没写年的算今年。关掉时只统一 2026-1-5 这种写法，别的原样保存。"
        : "In date columns, typing 1/5, 11-17, 2026年1月5日, 20260105, today, tomorrow or yesterday becomes the column's date style when you press Enter (such as 2026-01-05, or a daily note link [[2026-01-05]]). Dates without a year use the current year. When off, only dates like 2026-1-5 are tidied and everything else is kept as typed.",
      type: "toggle",
    },
    {
      key: "whatsNew",
      name: zh ? "更新后显示更新内容" : "Show what's new after updating",
      desc: zh
        ? "插件更新后，右下角提示一下更新到了哪个版本，带「查看更新内容」按钮，点了才打开，不打断手上的事。命令面板里的「查看更新内容」随时能看。"
        : "After the plugin updates, a notice in the bottom right says which version it is now, with a button to see what changed. It won't interrupt you. You can also run \"Show what's new\" from the command palette at any time.",
      type: "toggle",
    },
    {
      key: "secretLock",
      name: zh ? "加密列自动锁定" : "Lock encrypted columns after",
      desc: zh
        ? "输入主密码后，多久不用就自动锁上，忘掉主密码和解开的内容。也可以用命令「锁定加密内容」马上锁。"
        : "How long encrypted columns stay unlocked when not in use. Locking forgets the master password and anything decrypted. You can also lock right away with the Lock encrypted content command.",
      type: "dropdown",
      options: zh ? { "5": "5 分钟", "15": "15 分钟", "60": "1 小时", "0": "不自动锁（关掉 Obsidian 时忘掉）" } : { "5": "5 minutes", "15": "15 minutes", "60": "1 hour", "0": "Never (forgotten when Obsidian closes)" },
    },
    ...(hasKeychain
      ? [
          {
            key: "secretKeychain" as const,
            name: zh ? "主密码存在钥匙串里" : "Master password from the keychain",
            desc: zh
              ? "钥匙串只是替你记住主密码，不会设置或改掉主密码：主密码是第一次加密时设的那个，所有表格共用一个。在 Obsidian 钥匙串里存一项和它一样的密码再选上，加密、查看时就不用再输（每台设备各自设置）；存的不一样就用不上。和 Meld Encrypt 选同一项，整篇加密、行内加密和表格的加密列就共用一个主密码。不选就每次手动输入。"
              : "The keychain only remembers your master password; it doesn't set or change it. The master password is the one you set when you first encrypted something, shared by every table. Save the same password as an entry in the Obsidian keychain and pick it here, so encrypting and viewing don't ask for it (set this on each device). A different password won't be used. Pick the same entry in Meld Encrypt to share one master password between whole-note encryption, inline encryption and encrypted columns. Leave empty to type it each time.",
            type: "secret" as const,
          },
        ]
      : []),
  ];
}

class TableSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: TablePlugin,
  ) {
    super(app, plugin);
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    // 声明式设置的钥匙串选择框 1.13.2 才有
    const items: SettingDefinitionItem[] = settingSpecs(!!keychain(this.app) && requireApiVersion("1.13.2")).map((x) => ({
      name: x.name,
      desc: x.desc,
      ...(x.type === "edges"
        ? { aliases: ["+", "add row", "add column", "加号", "加行", "加列", "误触"], render: (row: Setting) => this.renderEdges(row) }
        : { control: x.type === "toggle" ? { type: "toggle", key: x.key } : x.type === "secret" ? { type: "secret", key: x.key } : { type: "dropdown", key: x.key, options: x.options ?? {} } }),
    }));
    // 状态列预设放在加密那几项前面
    const at = items.findIndex((x) => "control" in x && x.control?.key === "secretLock");
    items.splice(at < 0 ? items.length : at, 0, { name: t("presetSetting"), desc: t("presetSettingDesc"), action: () => this.plugin.openPresets() });
    const r = this.rekeyRow();
    items.push({ name: r.name, desc: r.desc, action: () => r.run(), disabled: () => !r.ready() });
    const f = this.forgetRow();
    items.push({ name: f.name, desc: f.desc, action: () => f.run(), disabled: () => !f.ready() });
    // 诊断（只在电脑端）
    const diag = diagSettingDefinitions(this.app, this.plugin.diag);
    if (diag.length) items.push({ type: "group", heading: getLanguage().toLowerCase().startsWith("zh") ? "诊断" : "Diagnostics", items: diag });
    return items;
  }

  /** 「更改主密码」：命令面板里有，设置页也放一行（群友找不到）。还没设过主密码时不能点 */
  private rekeyRow() {
    const zh = t("encRekey") !== "Change master password";
    return {
      name: t("encRekey"),
      desc: zh
        ? "用新的主密码重新加密所有表格的加密格子（和 Meld Encrypt 用同一个密码加密的行内内容）。要先输一次现在的主密码。还没加密过任何内容时不能用。"
        : "Re-encrypt every encrypted table cell (and Meld Encrypt inline text using the same password) with a new master password. You'll be asked for the current one first. Not available until something has been encrypted.",
      ready: () => !!this.plugin.settings.secretCheck,
      run: () => this.plugin.changeMasterPassword(),
    };
  }

  /** 「忘记主密码，重新设置」：同样还没设过主密码时不能点 */
  private forgetRow() {
    const zh = t("encRekey") !== "Change master password";
    return {
      name: t("encForget"),
      desc: zh
        ? "想不起现在的主密码时用：不用输旧密码，直接设一个新的。用旧主密码加密的内容会原样留在笔记里，但再也解不开。"
        : "If you can't remember the current master password, set a new one without it. Anything encrypted with the old password stays in your notes but can't be decrypted anymore.",
      ready: () => !!this.plugin.settings.secretCheck,
      run: () => this.plugin.forgetMasterPassword(),
    };
  }

  /** 「上 下 左 右」四个按钮：亮着（mod-cta）的那边显示加号，点一下切换、马上存 */
  private renderEdges(row: Setting): void {
    const zh = getLanguage().startsWith("zh");
    const label: Record<(typeof ADD_EDGES)[number], string> = zh
      ? { addTop: "上", addBottom: "下", addLeft: "左", addRight: "右" }
      : { addTop: "Top", addBottom: "Bottom", addLeft: "Left", addRight: "Right" };
    // 四个按钮包成一组横排（直接加在 controlEl 上，设置页窄时会一个一个竖着堆）
    const seg = row.controlEl.createDiv({ cls: "ggt-edge-seg" });
    for (const key of ADD_EDGES) {
      const b = seg.createEl("button", { text: label[key], attr: { type: "button", "data-edge": key } });
      const paint = () => {
        const on = this.plugin.settings[key];
        b.toggleClass("is-on", on);
        b.setAttr("aria-pressed", String(on));
      };
      paint();
      b.addEventListener("click", () => {
        this.plugin.settings[key] = !this.plugin.settings[key];
        paint();
        void this.plugin.saveSettings();
      });
    }
  }

  getControlValue(key: string): unknown {
    const v = this.plugin.settings[key as keyof TableSettings];
    return typeof v === "number" ? String(v) : v;
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const k = key as keyof TableSettings;
    const s = this.plugin.settings as unknown as Record<string, unknown>;
    s[k] = typeof DEFAULT_SETTINGS[k] === "number" ? Number(value) : value;
    await this.plugin.saveSettings();
  }

  /** Obsidian 1.13 以前没有声明式设置：照同一份清单画 */
  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    for (const x of settingSpecs(!!keychain(this.app))) {
      if (x.key === "secretLock")
        new Setting(containerEl)
          .setName(t("presetSetting"))
          .setDesc(t("presetSettingDesc"))
          .addButton((b) => b.setButtonText(t("presetManage")).onClick(() => this.plugin.openPresets()));
      const row = new Setting(containerEl).setName(x.name);
      if (x.desc) row.setDesc(x.desc);
      if (x.type === "edges") this.renderEdges(row);
      else if (x.type === "secret") row.addText((tx) => tx.setValue(this.getControlValue(x.key) as string).onChange((v) => this.setControlValue(x.key, v.trim())));
      else if (x.type === "toggle") row.addToggle((tg) => tg.setValue(this.getControlValue(x.key) as boolean).onChange((v) => this.setControlValue(x.key, v)));
      else row.addDropdown((dd) => dd.addOptions(x.options ?? {}).setValue(this.getControlValue(x.key) as string).onChange((v) => this.setControlValue(x.key, v)));
    }
    const r = this.rekeyRow();
    new Setting(containerEl)
      .setName(r.name)
      .setDesc(r.desc)
      .addButton((b) => b.setButtonText(r.name).setDisabled(!r.ready()).onClick(() => r.run()));
    const f = this.forgetRow();
    new Setting(containerEl)
      .setName(f.name)
      .setDesc(f.desc)
      .addButton((b) => b.setButtonText(t("encForgetGo")).setDisabled(!f.ready()).onClick(() => f.run()));
    if (this.plugin.diag) {
      new Setting(containerEl).setName(getLanguage().toLowerCase().startsWith("zh") ? "诊断" : "Diagnostics").setHeading();
      renderDiagSettings(this.app, this.plugin.diag, containerEl);
    }
  }
}
