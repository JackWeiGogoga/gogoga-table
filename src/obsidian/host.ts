/** 实时预览、阅读视图共用：用 Obsidian 的能力（Markdown 渲染、图标、设置）拼出编辑器的宿主 */

import { headingCandidates, rankLinkTargets } from "../core/link-rank";
import { type ColorMemory, pushRecent } from "../core/color-palette";
import { type App, Component, type HoverParent, Keymap, MarkdownRenderer, MarkdownView, Menu, Notice, Platform, requestUrl, setIcon, stripHeadingForLink, type TFile } from "obsidian";
import { footnoteDef, footnoteIndex, type FootnoteIndex, hasFootnote, markFootnotes } from "./footnote";
import type { EditorHost, MenuItem, TableEditor } from "../editor/editor";
import { t } from "../editor/i18n";
import { guardEditorHotkeys } from "./keys";
import { dailyNote } from "./daily";
import { confirmBox, makeSecretBox, type SecretSettings } from "./secret";
import type { SecretBox } from "../core/secret-box";
import { cleanPresets, type OptionPreset } from "../core/options";
import { watchTable } from "./cap-align";

export interface TableSettings extends SecretSettings {
  /** 接管 Markdown 表格（关掉就完全是 Obsidian 原生表格） */
  enabled: boolean;
  preset: "default" | "minimal" | "academic" | "theme";
  /** 斑马纹（隔行换色），哪种样式都能加（#28）；以前是 preset 里的 "zebra" */
  zebra: boolean;
  density: "comfortable" | "compact";
  /** 十字高亮：选中（或悬停）格子时整行整列铺一层淡色；默认关 */
  crosshair: "off" | "select" | "hover";
  /** 编辑格子时选中文字浮出格式栏（加粗、颜色、荧光笔……）；默认关 */
  formatBar: boolean;
  /** 编辑格子时直接显示格式（加粗、颜色、荧光笔），标签藏起来；默认关 */
  richEdit: boolean;
  /** 日期列手打的 1/5、2026年1月5日、20260105、今天，提交时换成这一列的写法（默认开） */
  smartDate: boolean;
  /** 单击格子直接编辑（默认关，B 站衣裳IrKeng）：鼠标点一下就进编辑，不用双击 */
  clickEdit: boolean;
  /** 阅读视图里表格只读（默认开）：关掉才能在阅读视图里直接改表格 */
  readingReadonly: boolean;
  /** 没设过列宽的表格撑满页面宽度（默认关）：只改显示，不往文件里写列宽 */
  fullWidth: boolean;
  /** 设过列宽的表格比正文宽时，各列按比例缩到正好放下（默认开）：只改显示，文件里还是原来的列宽 */
  fitCols: boolean;
  /** 表格在页面里居中（默认关，群友提议）：比正文窄的表格放在正中间；比正文宽、撑满页面宽度的照旧 */
  center: boolean;
  /** 实时预览里藏起表格上面那个空行（Markdown 规定表格前要空一行） */
  hideBlankAbove: boolean;
  /** 表头文字加粗（默认开）：关掉表头行、表头列用常规字重（B 站 SunTinG_） */
  headBold: boolean;
  /** 表格四边加行、加列的「+」各自开关（默认都开）：下边那条容易误点（群友 zhiqiang）可以单独关；加行加列还能用菜单、Tab。
   *  上 = 在第一行前加行，下 = 在最后加行，左 = 在第一列前加列，右 = 在最后加列（从右到左的表格左右对调） */
  addTop: boolean;
  addBottom: boolean;
  addLeft: boolean;
  addRight: boolean;
  /** 表格样式优先于主题（默认开）：主题给 table / th / td 写了 !important 的边框、底色、文字颜色也压过去 */
  strictStyle: boolean;
  /** 格子左右内边距（像素，默认 10）：嫌格子两边空得多可以调小（#14）；「紧凑」行距时最多 8 */
  cellPadX: number;
  /** 没设整表文字大小的表格用的文字大小（倍数，1 是正常） */
  fontSize: number;
  /** 没写对齐的列用的对齐方式 */
  align: "left" | "center" | "right";
  /** 更新后右下角提示「已更新到 x.y.z」，带「查看更新内容」按钮（core/whatsnew.ts） */
  whatsNew: boolean;
  /** 上次提示过 / 看过的版本 */
  lastSeenVersion?: string;
  /** 状态列、多选列的选项预设（#31）：把一列设成状态列、多选列时按列标题套用 */
  optionPresets: OptionPreset[];
  /** 格式栏颜色下拉记住的颜色：上次用的、最近使用（按文字颜色 text / 荧光笔 bg 分开） */
  colorMemory?: { last?: Record<string, string>; recent?: Record<string, string[]> };
}

/** 格式栏的颜色：和 gogoga Mind Map 的默认「常用文字颜色 / 荧光笔颜色」一样 */
export const FORMAT_TEXT_COLORS = ["#e03e3e", "#2f80ed", "#27ae60"];
export const FORMAT_HIGHLIGHT_COLORS = ["#ffd43b99", "#69db7c99", "#ff8fab99"];

export const DEFAULT_SETTINGS: TableSettings = {
  enabled: true,
  preset: "default",
  zebra: false,
  density: "comfortable",
  crosshair: "off",
  formatBar: false,
  richEdit: false,
  smartDate: true,
  clickEdit: false,
  readingReadonly: true,
  fullWidth: false,
  fitCols: true,
  center: false,
  hideBlankAbove: false,
  strictStyle: true,
  headBold: true,
  addTop: true,
  addBottom: true,
  addLeft: true,
  addRight: true,
  cellPadX: 10,
  fontSize: 1,
  align: "left",
  whatsNew: true,
  optionPresets: [],
  secretLock: 15,
  secretKeychain: "",
};

export interface TableHostFactory {
  enabled(): boolean;
  /** 阅读视图里的表格是不是只读 */
  readingReadonly(): boolean;
  /** owner：格子里渲染出来的 Markdown 挂在它下面，编辑器拆掉时一起卸载 */
  host(sourcePath: string, owner: Component, own: Pick<EditorHost, "onChange"> & Partial<EditorHost>): EditorHost;
  /** 把样式预设、行距放到编辑器根元素上 */
  style(root: HTMLElement): void;
  /** 编辑器挂上以后：接管 Obsidian 的编辑器快捷键等。返回拆掉时调的清理 */
  attach(editor: TableEditor): () => void;
  /** 加密列的主密码会话（所有表格共用） */
  secrets: SecretBox;
}

/** Obsidian 自己给链接右键用的菜单（内部方法，没有就不加；有它菜单才和笔记里一模一样） */
function linkContextMenu(app: App, menu: Menu, linktext: string, sourcePath: string): void {
  const ws = app.workspace as unknown as { handleLinkContextMenu?: (menu: Menu, linktext: string, sourcePath: string) => boolean };
  ws.handleLinkContextMenu?.(menu, linktext, sourcePath);
}

/** Obsidian 菜单里别的插件加的项，转成表格菜单的项。读的是 Menu 的内部字段：对不上就当没有（那也不会另弹菜单） */
function foreignMenuItems(menu: Menu): MenuItem[] {
  type Raw = { titleEl?: HTMLElement; iconEl?: HTMLElement; dom?: HTMLElement; disabled?: boolean; checked?: boolean | null; submenu?: unknown; handleEvent?: (ev: MouseEvent) => void };
  const raw = (menu as unknown as { items?: unknown[] }).items;
  if (!Array.isArray(raw)) return [];
  const out: MenuItem[] = [];
  for (const r of raw as Raw[]) {
    const title = r?.titleEl?.textContent?.trim();
    if (!title || r.submenu || typeof r.handleEvent !== "function" || r.dom?.hasClass("is-label")) continue;
    out.push({
      title,
      iconNode: r.iconEl?.firstElementChild ?? undefined,
      disabled: !!r.disabled,
      checked: !!r.checked,
      danger: !!r.dom?.hasClass("is-warning"),
      run: () => r.handleEvent?.(new MouseEvent("click")),
    });
  }
  return out;
}

/** 把格子里显示的图片复制到剪贴板（转成 PNG，剪贴板只认这个） */
async function copyImage(app: App, img: HTMLImageElement, file: TFile | null): Promise<boolean> {
  try {
    const doc = img.ownerDocument;
    const win = doc.defaultView ?? window;
    const src = img.currentSrc || img.src;
    const toPng = (source: CanvasImageSource, w: number, h: number) => {
      const canvas = doc.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")?.drawImage(source, 0, 0);
      return new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/png"));
    };
    // 原图：库里的图片按文件读，网络图片用 Obsidian 的 requestUrl 取（不受跨域限制）；
    // 都不是（data: 这类）的直接画页面上那张（页面上画出来的 app:// 和跨域图片会被当成跨域，转不成 PNG，所以前两种不走这条）
    let blob: Blob | null = null;
    if (file) blob = new Blob([await app.vault.readBinary(file)], { type: file.extension.toLowerCase() === "png" ? "image/png" : "" });
    else if (/^https?:/i.test(src)) {
      const res = await requestUrl({ url: src });
      blob = new Blob([res.arrayBuffer], { type: res.headers["content-type"] ?? "" });
    }
    let png: Blob;
    if (blob?.type === "image/png") png = blob;
    else if (blob) {
      const bmp = await win.createImageBitmap(blob);
      png = await toPng(bmp, bmp.width, bmp.height);
    } else {
      await img.decode();
      png = await toPng(img, img.naturalWidth, img.naturalHeight);
    }
    await win.navigator.clipboard.write([new win.ClipboardItem({ "image/png": png })]);
    return true;
  } catch (e) {
    new Notice((e as Error).message);
    return false;
  }
}

/** 右键格子里的双链、图片时弹出的菜单：点表格里别处时要替它收起来（#9） */
let shownMenu: Menu | null = null;
function keepMenu(menu: Menu): void {
  shownMenu = menu;
  menu.onHide(() => {
    if (shownMenu === menu) shownMenu = null;
  });
}

/** 打开着这篇笔记的视图（先找当前的） */
function viewOf(app: App, sourcePath: string): MarkdownView | null {
  const active = app.workspace.getActiveViewOfType(MarkdownView);
  if (active?.file?.path === sourcePath) return active;
  for (const leaf of app.workspace.getLeavesOfType("markdown")) {
    const v = leaf.view;
    if (v instanceof MarkdownView && v.file?.path === sourcePath) return v;
  }
  return null;
}

let lastIndex: { text: string; idx: FootnoteIndex } | null = null;
/** 格子里有脚注时，按整篇笔记的顺序换成上标（#27）；拿不到笔记内容就照原样 */
export function withFootnotes(app: App, sourcePath: string, md: string): string {
  if (!hasFootnote(md)) return md;
  const v = viewOf(app, sourcePath);
  const text = v ? (v.getMode() === "source" ? v.editor.getValue() : v.data) : null;
  if (typeof text !== "string") return md;
  if (lastIndex?.text !== text) lastIndex = { text, idx: footnoteIndex(text) };
  return markFootnotes(md, lastIndex.idx);
}

/** 点格子里的脚注：阅读视图滚到底下脚注列表里那一条；实时预览跳到脚注定义那一行（行内脚注没有定义，不跳） */
export function openFootnote(app: App, sourcePath: string, n: number, id: string | null): void {
  const v = viewOf(app, sourcePath);
  if (!v) return;
  if (v.getMode() === "preview") {
    const item = () => v.containerEl.querySelectorAll<HTMLElement>(".markdown-reading-view .footnotes li")[n - 1];
    const hit = item();
    if (hit) {
      hit.scrollIntoView({ block: "center" });
      return;
    }
    // 阅读视图只画看得见的那一段：脚注列表在笔记最后，先按行号滚过去，等画出来再对准那一条
    const text = v.data;
    const line = (id ? footnoteIndex(text).defLine.get(id) : undefined) ?? text.split("\n").length - 1;
    (v.previewMode as unknown as { applyScroll?: (line: number) => void }).applyScroll?.(line);
    let tries = 0;
    const again = () => {
      const el = item();
      if (el) el.scrollIntoView({ block: "center" });
      else if (++tries < 20) window.setTimeout(again, 50);
    };
    window.setTimeout(again, 50);
    return;
  }
  if (!id) return;
  const text = v.editor.getValue();
  const line = (lastIndex?.text === text ? lastIndex.idx : footnoteIndex(text)).defLine.get(id);
  if (line === undefined) return;
  v.editor.setCursor({ line, ch: 0 });
  v.editor.scrollIntoView({ from: { line, ch: 0 }, to: { line, ch: 0 } }, true);
  v.editor.focus();
}

/**
 * 格子里脚注的悬停浮窗（#27 Bin-T）：以前把定义的第一行放进 aria-label，显示成原文的提示条，加粗、HTML 都不渲染；
 * 阅读视图只重画 HTML 变了的段，改了脚注内容、表格那段的 HTML 不变（还是「[1]」），提示里一直是旧的。
 * 现在悬停那一刻取最新的内容：阅读视图里直接拿底下脚注列表里渲染好的那一条；拿不到（实时预览、列表还没画出来）
 * 就从笔记现在的原文里取定义（连同缩进的续行）、行内脚注取格子里的文字，渲染后放进浮窗。
 * 鼠标移进浮窗不收，离开上标和浮窗 300ms 后收
 */
function pagePreviewOn(app: App): boolean {
  const ip = (app as unknown as { internalPlugins?: { getEnabledPluginById?(id: string): unknown } }).internalPlugins;
  return !!ip?.getEnabledPluginById?.("page-preview");
}

let fnPop: { el: HTMLElement; anchor: HTMLElement; comp: Component; timer: number } | null = null;
function hideFootnote(): void {
  if (!fnPop) return;
  window.clearTimeout(fnPop.timer);
  fnPop.comp.unload();
  fnPop.el.remove();
  fnPop = null;
}
function footnotePopover(app: App, sourcePath: string, sup: HTMLElement | null, ev?: MouseEvent, hoverParent?: HoverParent): void {
  // 有定义的脚注（[^1]）：交给 Obsidian 自己的脚注浮窗（#27 Bin-T），和正文里的一样能直接改定义、字号也一样。
  // 「页面预览」核心插件关着时没有这个浮窗，用下面自己画的
  const id = sup?.dataset.fnId;
  if (sup && id && ev && hoverParent && pagePreviewOn(app)) {
    hideFootnote();
    ev.stopPropagation();
    app.workspace.trigger("hover-link", { event: ev, source: "preview", hoverParent, targetEl: sup, linktext: `#[^${id}]`, sourcePath });
    return;
  }
  if (!sup) {
    if (fnPop) {
      const p = fnPop;
      window.clearTimeout(p.timer);
      p.timer = window.setTimeout(() => fnPop === p && hideFootnote(), 300);
    }
    return;
  }
  if (fnPop?.anchor === sup) {
    window.clearTimeout(fnPop.timer);
    return;
  }
  hideFootnote();
  const n = Number(sup.dataset.fn);
  const v = viewOf(app, sourcePath);
  const doc = sup.ownerDocument;
  const el = doc.body.createDiv({ cls: "popover hover-popover ggt-fn-pop" });
  const body = el.createDiv({ cls: "markdown-preview-view markdown-rendered ggt-fn-pop-body" });
  const comp = new Component();
  comp.load();
  const li = v && v.getMode() === "preview" && Number.isFinite(n) ? v.containerEl.querySelectorAll<HTMLElement>(".markdown-reading-view .footnotes li")[n - 1] : undefined;
  if (li) {
    const copy = li.cloneNode(true) as HTMLElement;
    copy.querySelectorAll(".footnote-backref").forEach((b) => b.remove());
    body.append(...Array.from(copy.childNodes));
  } else {
    const text = v ? (v.getMode() === "source" ? v.editor.getValue() : v.data) : "";
    const md = id ? footnoteDef(text, id) : (sup.dataset.fnText ?? null);
    if (!md) {
      comp.unload();
      el.remove();
      return;
    }
    void MarkdownRenderer.render(app, md, body, sourcePath, comp);
  }
  const p = { el, anchor: sup, comp, timer: 0 };
  fnPop = p;
  el.addEventListener("mouseenter", () => window.clearTimeout(p.timer));
  el.addEventListener("mouseleave", () => footnotePopover(app, sourcePath, null));
  const place = () => {
    const r = sup.getBoundingClientRect();
    const vw = doc.documentElement.clientWidth;
    const vh = doc.documentElement.clientHeight;
    const pr = el.getBoundingClientRect();
    el.style.left = `${Math.max(8, Math.min(r.left, vw - pr.width - 8))}px`;
    el.style.top = `${r.bottom + 6 + pr.height > vh - 8 ? Math.max(8, r.top - 6 - pr.height) : r.bottom + 6}px`;
  };
  place();
  // 渲染是异步的，画完高度会变
  window.setTimeout(() => fnPop === p && place(), 60);
}

/**
 * 阅读视图底下脚注列表的 ↩（#27 Bin-T）：它链到 Obsidian 给正文里脚注标记起的 id（#fnref-2-…），
 * 格子里的上标是插件画的，没有这个 id，点了不动。目标不在时改成滚到表格里同号的上标，闪一下
 */
export function footnoteBackref(ev: MouseEvent): void {
  const a = (ev.target as HTMLElement | null)?.closest?.<HTMLAnchorElement>("a.footnote-backref");
  const href = a?.getAttribute("href") ?? "";
  const m = /^#fnref-(\d+)[-:]/.exec(href);
  if (!a || !m) return;
  // 只在这个阅读视图里找：同一个标签页里还藏着实时预览那份，找到它会滚到看不见的地方
  const scope = a.closest<HTMLElement>(".markdown-reading-view, .markdown-preview-view") ?? a.ownerDocument.body;
  if (scope.querySelector(`[id="${CSS.escape(href.slice(1))}"]`)) return;
  const sup = Array.from(scope.querySelectorAll<HTMLElement>(`.ggt .ggt-fn[data-fn="${m[1]}"]`)).find((e) => e.offsetParent !== null);
  if (!sup) return;
  ev.preventDefault();
  ev.stopPropagation();
  sup.scrollIntoView({ block: "center" });
  sup.classList.remove("is-flash");
  void sup.offsetWidth;
  sup.classList.add("is-flash");
  window.setTimeout(() => sup.classList.remove("is-flash"), 1600);
}

/** 本地时间的 YYYYMMDDHHmmss（和 Obsidian 粘贴图片的文件名一样） */
/**
 * 粘贴的图片存起来，返回嵌入链接：装了 gogoga Image 并开着「接管粘贴」时按它的命名模板、格式、文件夹存（B 站反馈：粘到表格里的图没改名），
 * 否则按 Obsidian 的附件设置存，名字和 Obsidian 自己粘贴的一样
 */
export async function saveClipImage(app: App, file: File, sourcePath: string): Promise<string | null> {
  const image = (app as unknown as { plugins?: { plugins?: Record<string, { api?: { savePasted?: (f: File, p: string) => Promise<string | null> } }> } }).plugins?.plugins?.["gogoga-image"];
  const viaImage = await image?.api?.savePasted?.(file, sourcePath).catch(() => null);
  if (viaImage) return viaImage;
  try {
    const ext = (file.type.split("/")[1] || "png").replace("jpeg", "jpg").replace(/\+.*$/, "");
    const name = file.name && file.name !== "image.png" ? file.name : `Pasted image ${stamp()}.${ext}`;
    const path = await app.fileManager.getAvailablePathForAttachment(name, sourcePath);
    const saved = await app.vault.createBinary(path, await file.arrayBuffer());
    return `![[${app.metadataCache.fileToLinktext(saved, sourcePath)}]]`;
  } catch (e) {
    new Notice((e as Error).message);
    return null;
  }
}

/** file:///… → Obsidian 的资源地址（app://…），网页里直接用 file:// 读不了；手机上没有这种文件，返回 null */
export function localUrl(fileUrl: string): string | null {
  if (!Platform.isDesktopApp) return null;
  let path: string;
  try {
    path = decodeURIComponent(new URL(fileUrl).pathname);
  } catch {
    return null;
  }
  // Windows：file:///C:/… 的 pathname 是 /C:/…
  if (/^\/[A-Za-z]:\//.test(path)) path = path.slice(1);
  const enc = encodeURI(path).replace(/#/g, "%23").replace(/\?/g, "%3F");
  const prefix = Platform.resourcePathPrefix;
  return prefix.endsWith("/") && enc.startsWith("/") ? prefix + enc.slice(1) : prefix + enc;
}

function stamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function makeFactory(app: App, settings: () => TableSettings, persist: () => void = () => {}): TableHostFactory {
  const secrets = makeSecretBox(app, settings, persist);
  // 格式栏颜色下拉记住的颜色，所有表格共用一份，存在设置里（只写 data.json，不重画表格）
  const colorMemory: ColorMemory = {
    last: (k) => settings().colorMemory?.last?.[k] ?? null,
    recent: (k) => settings().colorMemory?.recent?.[k] ?? [],
    remember: (k, c) => {
      const m = (settings().colorMemory ??= {});
      m.last = { ...(m.last ?? {}), [k]: c };
      m.recent = { ...(m.recent ?? {}), [k]: pushRecent(m.recent?.[k] ?? [], c) };
      persist();
    },
  };
  const factory: TableHostFactory = {
    secrets,
    enabled: () => settings().enabled,
    readingReadonly: () => settings().readingReadonly,
    host: (sourcePath, owner, own) => {
      // 悬停预览挂在这里（Obsidian 把弹出的预览记在 hoverPopover 上）
      const hoverParent: HoverParent = { hoverPopover: null };
      return {
        // 卡片视图（#33）：笔记里的表格都认注释里的 view
        cards: true,
        renderMarkdown: (el, md) => MarkdownRenderer.render(app, withFootnotes(app, sourcePath, md), el, sourcePath, owner),
        openFootnote: (n, id) => {
          hideFootnote();
          openFootnote(app, sourcePath, n, id);
        },
        hoverFootnote: (el, ev) => footnotePopover(app, sourcePath, el, ev, hoverParent),
        setIcon: (el, name) => setIcon(el, name),
        notice: (message) => new Notice(message),
        // 格子里的双链：照 Obsidian 的习惯，⌘/Ctrl 点在新标签打开，⌘⌥ 点在右侧分屏
        openLink: (href, ev) => {
          void app.workspace.openLinkText(href, sourcePath, Keymap.isModEvent(ev));
        },
        // 悬停预览：和 Obsidian 自己的表格一样，格子里的链接按「预览模式」算（默认不用按 ⌘/Ctrl，按「页面预览」设置）。
        // Obsidian 在外层也会给渲染出来的链接弹一次，不拦住就弹出两个叠在一起
        hoverLink: (event, linktext, targetEl) => {
          event.stopPropagation();
          app.workspace.trigger("hover-link", {
            event,
            source: "preview",
            hoverParent,
            targetEl,
            linktext,
            sourcePath,
          });
        },
        // 右键格子里的双链：和笔记里一样的原生菜单（新标签页打开、重命名、移动、在访达中显示……，别的插件加的项也在）
        // 用 Menu.forEvent：这次右键只有一个菜单，别的插件（比如 adjustable-media）往同一个右键事件里加的项也进这个菜单。
        // 自己 new Menu() 的话，别的插件会另弹一个菜单把这个顶掉，开着「原生菜单」时就什么都看不到（#9）。它会在下一刻自己弹出来
        linkMenu: (ev, href) => {
          const menu = Menu.forEvent(ev);
          keepMenu(menu);
          linkContextMenu(app, menu, href, sourcePath);
        },
        // 右键格子里的图片：复制图片 + 原生的文件菜单 + 删除图片（删文件前用 Obsidian 自己的确认框，删了再把格子里的嵌入去掉）
        imageMenu: (ev, img, link, remove) => {
          const menu = Menu.forEvent(ev);
          keepMenu(menu);
          const file = link ? app.metadataCache.getFirstLinkpathDest(link, sourcePath) : null;
          menu.addItem((item) =>
            item
              .setSection("action")
              .setTitle(t("copyImage"))
              .setIcon("copy")
              .onClick(() => void copyImage(app, img, file).then((ok) => ok && new Notice(t("copiedImage")))),
          );
          if (link && file) linkContextMenu(app, menu, link, sourcePath);
          if (file && remove)
            menu.addItem((item) =>
              item
                .setSection("danger")
                .setTitle(t("deleteImage"))
                .setIcon("trash-2")
                .setWarning(true)
                .onClick(async () => {
                  if (await app.fileManager.promptForDeletion(file)) remove();
                }),
            );
        },
        dismissMenus: () => shownMenu?.hide(),
        // 右键普通格子：表格弹的是自己画的菜单。别的插件用 Menu.forEvent 往这次右键里加项，Obsidian 会另弹一个只有那几项的菜单
        // （开着「原生菜单」时还盖在表格菜单上面，#9）。这里先认领这次右键的菜单，不让它弹，把里面的项交给表格菜单
        eventMenuItems: (ev, take) => {
          const menu = Menu.forEvent(ev);
          menu.showAtMouseEvent = () => {
            take(foreignMenuItems(menu));
            return menu;
          };
        },
        // 粘贴的图片：见 saveClipImage
        saveImage: (file) => saveClipImage(app, file, sourcePath),
        localUrl,
        richEdit: () => settings().richEdit,
        smartDate: () => settings().smartDate,
        secrets: () => secrets,
        confirm: (message, ok) => confirmBox(app, message, ok),
        // 设置「编辑格子时选中文字显示格式栏」打开才出；在 gogoga Mind Map 的备注编辑框里不看设置，一直出：
        // 那里正文选中文字一直有格式栏，表格里没有就像是坏了（群友反馈「备注表格里的高亮还是不行」）
        formatColors: (root) =>
          settings().formatBar || root?.closest(".mm-note-live") ? { text: FORMAT_TEXT_COLORS, highlight: FORMAT_HIGHLIGHT_COLORS } : null,
        colorMemory: () => colorMemory,
        optionPresets: () => cleanPresets(settings().optionPresets),
        saveOptionPreset: (pr) => {
          settings().optionPresets = [...cleanPresets(settings().optionPresets), pr];
          persist();
        },
        dailyNote: () => dailyNote(app),
        // [[ 补全：排序和脑图一样（core/link-rank.ts），笔记排在图片等附件前面；插的是 Obsidian 生成的最短链接
        suggestLinks: (query) => {
          const files = app.vault
            .getFiles()
            .sort((a, b) => b.stat.mtime - a.stat.mtime)
            .map((f) => ({ file: f, name: f.extension === "md" ? f.basename : f.name, folder: f.parent && f.parent.path !== "/" ? f.parent.path : "", isNote: f.extension === "md" }));
          return rankLinkTargets(files, query, 12).map((x) => app.metadataCache.fileToLinktext(x.file, sourcePath, true));
        },
        // [[笔记# 补全：标题从 Obsidian 的缓存里取，链接用它自己的方法生成，和正文里补全出来的一样
        suggestHeadings: (path) => {
          const file = app.metadataCache.getFirstLinkpathDest(path, sourcePath);
          return headingCandidates((file && app.metadataCache.getFileCache(file)?.headings) ?? [], stripHeadingForLink);
        },
        // # 补全：库里已有的标签
        suggestTags: (query) => {
          const q = query.toLowerCase();
          const all = Object.keys(
            (
              app.metadataCache as unknown as {
                getTags?: () => Record<string, number>;
              }
            ).getTags?.() ?? {},
          ).map((x) => x.replace(/^#/, ""));
          return all
            .filter((x) => x.toLowerCase().includes(q))
            .sort((a, b) => Number(b.toLowerCase().startsWith(q)) - Number(a.toLowerCase().startsWith(q)) || a.length - b.length)
            .slice(0, 12);
        },
        docTitle: () => (sourcePath.split("/").pop() ?? "").replace(/\.md$/i, ""),
        // 全屏层里那一张：样式、快捷键和笔记里的一样
        fullscreen: (twin) => {
          factory.style(twin.root);
          return factory.attach(twin);
        },
        ...own,
      };
    },
    attach: (editor) => guardEditorHotkeys(app, editor),
    // 设置里的是默认值：表格自己在注释里定了样式就用表格的（编辑器收到 ggt-restyle 后重新套）
    style: (root) => {
      root.dataset.defPreset = settings().preset;
      root.dataset.defZebra = settings().zebra ? "1" : "";
      root.dataset.defDensity = settings().density;
      root.dataset.defFs = String(settings().fontSize);
      root.dataset.defAlign = settings().align;
      root.dataset.cross = settings().crosshair;
      root.dataset.clickEdit = settings().clickEdit ? "1" : "";
      root.dataset.defFull = settings().fullWidth ? "1" : "";
      root.dataset.defFit = settings().fitCols ? "1" : "";
      root.dataset.defStrict = settings().strictStyle ? "1" : "";
      root.toggleClass("is-head-plain", !settings().headBold);
      root.toggleClass("is-no-add-top", !settings().addTop);
      root.toggleClass("is-no-add-bottom", !settings().addBottom);
      root.toggleClass("is-no-add-left", !settings().addLeft);
      root.toggleClass("is-no-add-right", !settings().addRight);
      // 居中要排的是装表格的那层（实时预览的 .ggt-lp、阅读视图的 .ggt-reading），表格自己的外框跟着表格宽度走、贴左放
      const holder = root.parentElement;
      if (holder?.matches(".ggt-lp, .ggt-reading")) {
        holder.toggleClass("ggt-center-host", settings().center);
        // 居中时表标题、表注跟着表格边框走（cap-align.ts）
        watchTable(holder);
      }
      if (holder?.matches(".ggt-lp")) holder.toggleClass("ggt-hide-blank-above", settings().hideBlankAbove);
      const pad = settings().cellPadX;
      if (pad !== 10 && [4, 6, 8].includes(pad)) root.style.setProperty("--ggt-pad-user", `${pad}px`);
      else root.style.removeProperty("--ggt-pad-user");
      root.dispatchEvent(new Event("ggt-restyle"));
    },
  };
  return factory;
}
