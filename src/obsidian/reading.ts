/**
 * 阅读视图：把 Obsidian 渲染出来的表格换成我们的编辑器，改了写回文件。
 *
 * 写回时不用渲染那一刻记下的行号：阅读视图会复用没变的段落，表格上面的内容改过之后行号就过时了。
 * 每次写回都在文件里按内容重新找这张表（编辑器改之前显示的样子），找到唯一的一处（有几处一样的就取离这一段最近的）才写；
 * 一处都找不到说明文件在别处改过，不写，并把编辑器换回文件里现在的内容，免得两边对不上。
 */

import { withFootnotes } from "./host";
import { anchorFootnotes, footnoteIndex, type FootnoteIndex, hasFootnote } from "./footnote";
import { type App, MarkdownRenderChild, type MarkdownPostProcessorContext, MarkdownRenderer, MarkdownView, TFile } from "obsidian";
import { blankLine, blockTable, findTables, linePrefix, type TableBlock, writeBlock } from "../core/find";
import type { EditorView } from "@codemirror/view";
import { parseRef, type Table } from "../core/table";
import { merges } from "../core/ops";
import { canIndent, indentTable } from "../core/indent";
import { canCaption, captionLines } from "../core/caption";
import { queueAlignAttached } from "./cap-align";
import { type EditorHost, sameTable, TableEditor } from "../editor/editor";
import type { TableHostFactory } from "./host";

class TableChild extends MarkdownRenderChild {
  editor: TableEditor | null = null;
  /** 换下来的原生表格（或列表项那一段）：卸载时（关掉插件、重新加载）放回去，缓存着的段落不会变成空白 */
  original: HTMLElement | null = null;
  /** 列表项那一段被拆成了「前半段、表格、后半段」：卸载时这几块一起换回原来的一段 */
  extra: HTMLElement[] = [];
  /** 包着表格的 .el-table：接管期间加 ggt-el-table（样式里放开它的横向滚动，见 styles.css），卸载时去掉 */
  wrap: HTMLElement | null = null;
  onunload(): void {
    this.editor?.destroy();
    if (this.original) {
      for (const e of this.extra) e.remove();
      this.containerEl.replaceWith(this.original);
    }
    // 重新渲染时新表格先放进同一层、旧的后卸载：这层里还有接管的表格就留着类名
    if (this.wrap && !this.wrap.querySelector(":scope > .ggt-reading")) this.wrap.removeClass("ggt-el-table");
  }
}

/** 表格直接放在 Obsidian 的 .el-table 里时给这层加 ggt-el-table（样式里放开它的横向滚动），卸载时去掉 */
function markWrap(child: TableChild, holder: HTMLElement): void {
  const wrap = holder.parentElement;
  if (!wrap?.hasClass("el-table")) return;
  wrap.addClass("ggt-el-table");
  child.wrap = wrap;
}

/**
 * 段落 p 里第 first 行起的 count 行（行之间是 <br>）换成 holder：p 拆成前半段、holder、后半段。
 * 返回原来的段落（克隆）供卸载时放回；行数对不上返回 null，不动
 */
function spliceLines(p: HTMLElement, first: number, count: number, holder: HTMLElement): HTMLElement | null {
  const nodes = Array.from(p.childNodes);
  // 每行的节点：按 <br> 切开（<br> 后面紧跟的换行文本归下一行，去掉）
  const rows: ChildNode[][] = [[]];
  for (const n of nodes) {
    if (n.nodeName === "BR") rows.push([]);
    else rows[rows.length - 1].push(n);
  }
  if (rows.length < first + count) return null;
  const original = p.cloneNode(true) as HTMLElement;
  const after = p.ownerDocument.createElement("p");
  const rest = rows.slice(first + count);
  // 表格下面接着写的文字留在后半段（第一行前面那个换行去掉）
  rest.forEach((row, i) => {
    if (i > 0) after.appendChild(p.ownerDocument.createElement("br"));
    for (const n of row) after.appendChild(n);
  });
  // 前半段：表格前面的几行，去掉最后一个 <br>
  p.replaceChildren();
  rows.slice(0, first).forEach((row, i) => {
    if (i > 0) p.appendChild(p.ownerDocument.createElement("br"));
    for (const n of row) p.appendChild(n);
  });
  p.after(holder);
  const hasRest = Array.from(after.childNodes).some((n) => n.nodeName !== "#comment" && (n.textContent ?? "").trim() !== "");
  if (hasRest) holder.after(after);
  (holder as HTMLElement & { ggtSplit?: HTMLElement[] }).ggtSplit = [p, ...(hasRest ? [after] : [])];
  return original;
}

/**
 * 列表项自己的那段文字：松散列表在 <p> 里；紧凑列表（脑图存的就是这种）直接写在 <li> 里，
 * 把子列表前面的文字节点包进一个 span 再按行切（项目符号、折叠箭头一起包进去，算第一行）
 */
function leadText(li: HTMLElement): HTMLElement | null {
  const p = Array.from(li.children).find((c): c is HTMLElement => c.tagName === "P");
  if (p) return p;
  const lead: ChildNode[] = [];
  for (const n of Array.from(li.childNodes)) {
    if (n.nodeName === "UL" || n.nodeName === "OL") break;
    lead.push(n);
  }
  if (!lead.some((n) => n.nodeName === "BR")) return null;
  const span = li.ownerDocument.createElement("span");
  span.className = "ggt-li-text";
  lead[0].before(span);
  span.append(...lead);
  return span;
}

/** 文件里和 base 内容一样的表格（引用里的只找同样几层引用的），按离 near 行的远近排 */
function locate(lines: string[], base: Table, near: number, quote: number): { from: number; to: number; block: TableBlock }[] {
  return findTables(lines, { quotes: true })
    .filter((b) => {
      if (b.quote !== quote) return false;
      const t = blockTable(lines, b);
      return t && sameTable(t, base);
    })
    .map((b) => ({ from: b.start, to: b.stop, block: b, dist: Math.abs(b.start - near) }))
    .sort((a, b) => a.dist - b.dist);
}

/**
 * 这一段所在笔记的原文。Obsidian 给的 getSectionInfo().text 偶尔是空字符串（2026-11-09 在用户库里遇到：
 * 行号是对的、原文为空，阅读视图里的表格就全没接管），这时从打开着这篇笔记的视图里取，再不行读文件
 */
async function sectionText(app: App, ctx: MarkdownPostProcessorContext, text: string): Promise<string> {
  if (text) return text;
  let found = "";
  app.workspace.iterateAllLeaves((leaf) => {
    if (!found && leaf.view instanceof MarkdownView && leaf.view.file?.path === ctx.sourcePath) found = leaf.view.data;
  });
  if (found) return found;
  const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
  return file instanceof TFile ? app.vault.cachedRead(file) : "";
}

/**
 * 嵌入别的笔记里的一段（![[笔记#^id]]、![[笔记#标题]]）：Obsidian 只给这一段的文字，行号从 0 算，
 * 表格下面的注释（合并、颜色）不在里面（B站 ZhangLe 引用表格）。这时到原笔记里按表格的内容找到同一张，
 * 用原笔记的行和块：显示带上注释，改了以后写回也不会把注释丢掉。不是片段（整篇）时返回 null，不多读文件
 */
async function embedSource(
  app: App,
  ctx: MarkdownPostProcessorContext,
  lines: string[],
  blocks: TableBlock[],
): Promise<{ lines: string[]; blocks: TableBlock[] } | null> {
  const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
  if (!(file instanceof TFile)) return null;
  const sections = app.metadataCache.getFileCache(file)?.sections;
  const last = sections?.length ? sections[sections.length - 1].position.end.line : -1;
  if (last < lines.length) return null;
  const full = (await app.vault.cachedRead(file)).split("\n");
  const all = findTables(full, { quotes: true });
  const key = (ls: string[], b: TableBlock) => ls.slice(b.start, b.end).join("\n");
  const mapped: TableBlock[] = [];
  for (const b of blocks) {
    const k = key(lines, b);
    const same = all.filter((a) => key(full, a) === k);
    const hit = same.find((a) => a.meta) ?? same[0];
    if (hit && !mapped.includes(hit)) mapped.push(hit);
  }
  return mapped.length ? { lines: full, blocks: mapped } : null;
}

/** 笔记里有没有表标题、表注（先粗看一眼，没有就不用每段都找一遍表格） */
const mayHaveCaption = (text: string) => text.includes('"title":"') || text.includes('"note":"');

/** 阅读视图里这一段是表标题、表注的那一行：加上样式（core/caption.ts） */
function markCaption(el: HTMLElement, lines: string[], lineStart: number): void {
  for (const b of findTables(lines)) {
    if (!canCaption(b) || b.start - 2 > lineStart + 1) continue;
    const c = captionLines(lines, b);
    if (c.title === lineStart) el.addClass("ggt-cap-title");
    if (c.note === lineStart) el.addClass("ggt-cap-note");
    if (c.title === lineStart || c.note === lineStart) queueAlignAttached(el);
  }
}

/** 导出 PDF：表格前后那一段是表标题、表注时加上样式（整篇一块，按表格在页面上的位置找前后的段落、再核对文字） */
function markExportCaption(root: HTMLElement, tableEl: HTMLElement, lines: string[], block: TableBlock): void {
  if (!canCaption(block)) return;
  const c = captionLines(lines, block);
  if (c.title === null && c.note === null) return;
  let top: HTMLElement = tableEl;
  while (top.parentElement && top.parentElement !== root) top = top.parentElement;
  const same = (e: Element | null, line: number, end = line) => !!e && squash(e.textContent ?? "") === plainText(lines.slice(line, end + 1).join(""));
  if (c.title !== null && same(top.previousElementSibling, c.title)) top.previousElementSibling!.addClass("ggt-cap-title");
  if (c.note !== null) {
    let n = top.nextElementSibling;
    while (n && !n.textContent?.trim() && !n.querySelector("img, table")) n = n.nextElementSibling;
    if (same(n, c.note, c.noteEnd!)) n!.addClass("ggt-cap-note");
  }
}

/** 渲染出来的原生表格有几行几列（表头算一行） */
function domSize(tableEl: HTMLTableElement): [number, number] {
  const rows = Array.from(tableEl.rows);
  return [rows.length, rows[0]?.cells.length ?? 0];
}

/**
 * 导出 PDF：Obsidian 把整篇笔记一次渲染成一大块再调后处理，getSectionInfo 一律是 null，拿不到行号。
 * 这时读整篇原文，把顶格（或列表里前面空一行）的表格按顺序和页面上的原生表格对上：
 * 引用块、callout 里的另外按内容对（pairQuotes）；行数列数对不上的那张不换，保持原生，不会把别的表的样式套上去。
 * 只读：不写回、没有手柄。格子里的 Markdown 异步渲染，把等待交给 Obsidian（ctx.promises），印之前会等它们画完
 */
async function exportProcessor(
  app: App,
  factory: TableHostFactory,
  el: HTMLElement,
  ctx: MarkdownPostProcessorContext,
  strict = false,
): Promise<void> {
  const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
  if (!(file instanceof TFile)) return;
  const tables = Array.from(el.querySelectorAll<HTMLTableElement>("table")).filter((t) => !t.closest(`blockquote, .callout, ${OTHERS}`));
  if (!el.querySelector("table")) return;
  const lines = (await app.vault.cachedRead(file)).split("\n");
  const quoted = pairQuotes(el, lines, findTables(lines, { quotes: true }));
  const blocks = findTables(lines).filter((b) => !b.indent || lines[b.start - 1]?.trim() === "");
  const promises = (ctx as MarkdownPostProcessorContext & { promises?: Promise<unknown>[] }).promises;
  const local: Promise<unknown>[] = [];
  const sized: TableEditor[] = [];
  // 先全部对一遍再换：strict（别的插件的渲染）时有一张对不上就整篇都不换，免得把片段里的表套错
  const pairs: [HTMLTableElement, Table, number][] = [];
  const caps = mayHaveCaption(lines.join("\n"));
  let bi = 0;
  for (const tableEl of tables) {
    const [rows, cols] = domSize(tableEl);
    // 往后找第一张行列数一样的；中间对不上的（Obsidian 没当成表格的写法）跳过
    let hit = -1;
    for (let j = bi; j < blocks.length; j++) {
      const t = blockTable(lines, blocks[j]);
      if (t && t.cells.length === rows && (t.cells[0]?.length ?? 0) === cols && (!strict || headerLooksSame(tableEl, t))) {
        hit = j;
        break;
      }
    }
    const table = hit < 0 ? null : blockTable(lines, blocks[hit]);
    if (!table) {
      if (strict) return;
      continue;
    }
    bi = hit + 1;
    if (caps) markExportCaption(el, tableEl, lines, blocks[hit]);
    pairs.push([tableEl, table, blocks[hit].start]);
  }
  for (const [tableEl, block] of quoted) pairs.push([tableEl, blockTable(lines, block)!, block.start]);
  const docId = (ctx as MarkdownPostProcessorContext & { docId?: string }).docId;
  let fnIdx: FootnoteIndex | null = null;
  for (const [tableEl, table, start] of pairs) {
    const holder = createDiv({ cls: "ggt-reading" });
    tableEl.replaceWith(holder);
    const child = new TableChild(holder);
    child.original = tableEl;
    markWrap(child, holder);
    ctx.addChild(child);
    const host = factory.host(ctx.sourcePath, child, { onChange: () => {}, readonly: true });
    if (host.renderMarkdown) {
      host.renderMarkdown = (cell, md) => {
        let p = MarkdownRenderer.render(app, withFootnotes(app, ctx.sourcePath, md), cell, ctx.sourcePath, child);
        // 格子里的脚注上标补上真链接（PDF 里能和底下的脚注互相跳）
        if (docId && hasFootnote(md)) p = p.then(() => anchorFootnotes(holder, (fnIdx ??= footnoteIndex(lines.join("\n"))), start, docId));
        local.push(p);
        promises?.push(p);
        return p;
      };
    }
    const editor = new TableEditor(holder, table, host);
    child.editor = editor;
    factory.style(editor.root);
    if (table.meta.w?.some((w) => w)) {
      // 页面外的渲染量不出宽度，而且 Export Image 是把渲染结果复制一份去截图（复制件上没有我们的脚本）：
      // 直接按存着的列宽换成百分比写进去，复制过去也能缩到页面宽
      if (strict) fitStoredWidths(editor.root, table.meta.w);
      else sized.push(editor);
    }
  }
  if (!sized.length) return;
  await Promise.all(local);
  for (const editor of sized) fitWidths(editor.root);
}

/**
 * 设了列宽的表格：列宽加起来可能比纸宽（列宽在编辑器里是按像素定的，屏幕上能横向滚动，纸上不行）。
 * 量出每列现在的宽度，换成百分比，表格宽度取「原来的总宽」和「页面宽」里小的那个，各列按比例缩
 */
function fitWidths(root: HTMLElement): void {
  const tableEl = root.querySelector<HTMLTableElement>("table.ggt-table");
  const cols = tableEl ? Array.from(tableEl.querySelectorAll<HTMLElement>("colgroup > col")) : [];
  if (!tableEl || !cols.length) return;
  const widths = cols.map((_, c) => {
    let w = 0;
    tableEl.querySelectorAll<HTMLTableCellElement>(`.ggt-cell[data-c="${c}"]`).forEach((cell) => {
      if (cell.colSpan === 1) w = Math.max(w, cell.getBoundingClientRect().width);
    });
    return w;
  });
  const total = widths.reduce((a, b) => a + b, 0);
  if (!total || widths.some((w) => !w)) return;
  applyFit(tableEl, cols, widths, total);
}

/** 各列按比例的宽度、表格总宽写成 CSS 变量，加 ggt-fitted 类：样式里换成固定布局，表格宽度取总宽和页面宽里小的（styles.css） */
function applyFit(tableEl: HTMLElement, cols: HTMLElement[], widths: number[], total: number): void {
  cols.forEach((col, c) => col.setCssProps({ "--ggt-fit-col": `${((widths[c] / total) * 100).toFixed(3)}%` }));
  tableEl.setCssProps({ "--ggt-fit-w": `${Math.ceil(total)}px` });
  tableEl.addClass("ggt-fitted");
}

const squash = (s: string) => s.replace(/\s+/g, "");

/** 表头每格显示的文字都能在原文那一格里找到（公式、图片、链接这类显示和原文对不上的格子不比） */
function headerLooksSame(tableEl: HTMLTableElement, table: Table): boolean {
  const head = tableEl.rows[0];
  if (!head) return false;
  return Array.from(head.cells).every((cell, c) => {
    const shown = squash(cell.textContent ?? "");
    if (!shown || cell.querySelector(".math, img, .internal-embed, a")) return true;
    return squash(table.cells[0]?.[c] ?? "").includes(shown);
  });
}

/** 比对用：去掉空白、格式标记、反斜杠和 HTML 标签 */
function plainText(s: string): string {
  return squash(s.replace(/<[^>]*>/g, "").replace(/[*_~=`\\]/g, ""));
}

/** 整张表一模一样：行列数、每一格的文字（显示和原文本来就对不上的不比：链接、图片、公式、标签、注释、实体、脚注） */
function looksSame(tableEl: HTMLTableElement, table: Table): boolean {
  const [rows, cols] = domSize(tableEl);
  if (rows !== table.cells.length || cols !== (table.cells[0]?.length ?? 0)) return false;
  return table.cells.every((row, r) =>
    row.every((src, c) => {
      if (/\[|\]|\$|%%|https?:|&[#\w]+;|#\S|:\w+:/.test(src)) return true;
      return plainText(tableEl.rows[r]?.cells[c]?.textContent ?? "") === plainText(src);
    }),
  );
}

/** 在引用或 callout 里、又不在嵌入里的原生表格，引用有几层（callout 也是一层） */
function quoteDepthOf(tableEl: HTMLElement, root: HTMLElement): number {
  let n = 0;
  for (let p = tableEl.parentElement; p && p !== root.parentElement; p = p.parentElement) if (p.tagName === "BLOCKQUOTE" || p.classList.contains("callout")) n++;
  return n;
}

const OTHERS = ".ggt, .internal-embed, .markdown-embed";

/**
 * 引用里的表格和页面上的对上。有的写法我们不管（前缀不一致），Obsidian 照样画成表格，不能按第几张来对：
 * 引用层数、行列数、每一格的文字都一样才算。一样的有好几张时，页面上和原文里得一样多、按顺序对；
 * 不一样多就分不清是哪张（编辑会写到另一张上），都保持原生
 */
function pairQuotes(root: HTMLElement, lines: string[], blocks: TableBlock[]): [HTMLTableElement, TableBlock][] {
  const tables = Array.from(root.querySelectorAll<HTMLTableElement>("blockquote table, .callout table")).filter((t) => !t.closest(OTHERS));
  if (!tables.length) return [];
  const depths = new Map(tables.map((t) => [t, quoteDepthOf(t, root)]));
  const found = blocks.flatMap((block) => {
    const table = block.quote ? blockTable(lines, block) : null;
    return table ? [{ block, els: tables.filter((t) => depths.get(t) === block.quote && looksSame(t, table)) }] : [];
  });
  return found.flatMap(({ block, els }): [HTMLTableElement, TableBlock][] => {
    // 能对上同样这几张的表格，我是第几个
    const twins = found.filter((f) => f.els.some((t) => els.includes(t)));
    if (twins.length !== els.length || twins.some((f) => f.els.length !== els.length)) return [];
    return [[els[twins.findIndex((f) => f.block === block)], block]];
  });
}

/**
 * 拿不到行号、也不在页面上的渲染：Export Image 这类插件把整篇笔记用 MarkdownRenderer 重新渲染到一块没挂上页面的元素里再截图（#7）。
 * 后处理是一段一段调的，单看一段不知道是第几张表，等这一轮渲染完（各段都放进了同一个容器）再按整篇对一次。
 * 挂在页面上、但在 Obsidian 界面之外的看不见的容器（Advanced PDF Export、Beautiful PDF 导出 PDF，B站反馈合并单元格丢了）：
 * 它们拿渲染结果的 HTML 去新窗口打印、只带自己的样式，换成我们的表格反而乱（按钮、颜色都靠我们的样式表），所以只在原生表格上补合并和颜色
 */
const pendingDetached = new Map<HTMLElement, MarkdownPostProcessorContext>();
let detachedTimer = 0;
let detachedDone: Promise<void> | null = null;
function queueDetached(app: App, factory: TableHostFactory, el: HTMLElement, ctx: MarkdownPostProcessorContext): Promise<void> {
  pendingDetached.set(el, ctx);
  if (detachedTimer && detachedDone) return detachedDone;
  detachedDone = new Promise<void>((resolve) => {
    detachedTimer = window.setTimeout(() => {
      detachedTimer = 0;
      const roots = new Map<HTMLElement, MarkdownPostProcessorContext>();
      const hosts = new Map<HTMLElement, MarkdownPostProcessorContext>();
      for (const [sec, c] of pendingDetached) {
        let root = sec;
        while (root.parentElement) root = root.parentElement;
        if (!root.isConnected) {
          if (!roots.has(root)) roots.set(root, c);
          continue;
        }
        // 实时预览里光标不在 callout 里时，Obsidian 把整块 callout 渲染好再放进编辑器：里面的表格按编辑器里的原文换
        if (sec.closest(".cm-callout")) {
          liveCallout(app, factory, sec, c);
          continue;
        }
        // 挂上页面了：只管 Obsidian 界面之外的看不见的容器（悬停预览、弹窗这些照旧不管）
        const host = offPageHost(sec);
        if (host && !hosts.has(host)) hosts.set(host, c);
      }
      pendingDetached.clear();
      const jobs: Promise<void>[] = [];
      for (const [root, c] of roots) jobs.push(exportProcessor(app, factory, root, c, true));
      for (const [host, c] of hosts) jobs.push(patchOffPage(app, host, c));
      void Promise.all(jobs).finally(() => resolve());
    }, 0);
  });
  return detachedDone;
}

/**
 * 实时预览里渲染好的 callout（光标在外面时）：里面的原生表格换成插件的表格（只读，合并、颜色、列宽都在）。
 * 按编辑器里的原文对（可能还没存盘），只和这一块 callout 里的表格比。点表格：光标放进 callout 里表格上面一行，
 * Obsidian 把 callout 展开成源码，表格变成能编辑的那张
 */
function liveCallout(app: App, factory: TableHostFactory, sec: HTMLElement, ctx: MarkdownPostProcessorContext): void {
  const box = sec.closest<HTMLElement>(".cm-callout");
  let view: EditorView | null = null;
  app.workspace.iterateAllLeaves((leaf) => {
    const cm = leaf.view instanceof MarkdownView ? (leaf.view.editor as unknown as { cm?: EditorView }).cm : undefined;
    if (box && cm?.contentDOM.contains(box)) view = cm;
  });
  const ev = view as EditorView | null;
  if (!box || !ev) return;
  const doc = ev.state.doc;
  let start: number;
  try {
    start = doc.lineAt(ev.posAtDOM(box)).number - 1;
  } catch {
    return;
  }
  const lines = doc.toString().split("\n");
  let end = start + 1;
  while (end < lines.length && linePrefix(lines[end]).includes(">")) end++;
  const blocks = findTables(lines, { quotes: true }).filter((b) => b.callout && b.start > start && b.start < end);
  for (const [tableEl, block] of pairQuotes(sec, lines, blocks)) {
    const table = blockTable(lines, block);
    if (!table) continue;
    const holder = createDiv({ cls: "ggt-reading" });
    tableEl.replaceWith(holder);
    const child = new TableChild(holder);
    child.original = tableEl;
    markWrap(child, holder);
    ctx.addChild(child);
    const editor = new TableEditor(holder, table, factory.host(ctx.sourcePath, child, { onChange: () => {}, readonly: true }));
    child.editor = editor;
    factory.style(editor.root);
    // 表格自己把鼠标事件拦下了（不让 Obsidian 当成它的表格），callout 收不到点击：这里替它把光标放进 callout
    holder.addEventListener(
      "mousedown",
      (e) => {
        if (e.button !== 0) return;
        const at = doc.line(block.start).to;
        if (at > ev.state.doc.length) return;
        e.preventDefault();
        ev.dispatch({ selection: { anchor: at } });
        ev.focus();
      },
      true,
    );
  }
}

/** body 下面直接挂着的、不是 Obsidian 界面（主窗口、悬停预览、弹窗、菜单、打印）的那一层；别的插件为导出临时建的容器 */
function offPageHost(el: HTMLElement): HTMLElement | null {
  const body = el.doc.body;
  let top: HTMLElement = el;
  while (top.parentElement && top.parentElement !== body) top = top.parentElement;
  if (top.parentElement !== body) return null;
  if (top.matches(".app-container, .popover, .hover-popover, .modal-container, .menu, .print, .tooltip, .notice-container, .workspace")) return null;
  return top;
}

const BG_ALPHA: Record<string, number> = { gray: 0.07, red: 0.14, orange: 0.15, yellow: 0.18, green: 0.14, blue: 0.13, purple: 0.13 };

/** 别的插件的导出：原生表格按原文对上后，合并写成 rowspan/colspan（被盖住的格子去掉），底色、文字颜色写成行内样式 */
async function patchOffPage(app: App, host: HTMLElement, ctx: MarkdownPostProcessorContext): Promise<void> {
  const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
  if (!(file instanceof TFile)) return;
  const tables = Array.from(host.querySelectorAll<HTMLTableElement>("table")).filter(
    (t) => !t.closest(`blockquote, .callout, ${OTHERS}`) && !t.dataset.ggtPatched,
  );
  if (!host.querySelector("table")) return;
  const lines = (await app.vault.cachedRead(file)).split("\n");
  const quoted = pairQuotes(host, lines, findTables(lines, { quotes: true })).filter(([t]) => !t.dataset.ggtPatched);
  const blocks = findTables(lines).filter((b) => !b.indent || lines[b.start - 1]?.trim() === "");
  const pairs: [HTMLTableElement, Table][] = [];
  let bi = 0;
  for (const tableEl of tables) {
    const [rows, cols] = domSize(tableEl);
    let hit = -1;
    for (let j = bi; j < blocks.length; j++) {
      const t = blockTable(lines, blocks[j]);
      if (t && t.cells.length === rows && (t.cells[0]?.length ?? 0) === cols && headerLooksSame(tableEl, t)) {
        hit = j;
        break;
      }
    }
    // 有一张对不上就整篇都不动，免得把别的表的合并套上去
    if (hit < 0) return;
    bi = hit + 1;
    pairs.push([tableEl, blockTable(lines, blocks[hit])!]);
  }
  for (const [tableEl, block] of quoted) pairs.push([tableEl, blockTable(lines, block)!]);
  const css = getComputedStyle(host.doc.body);
  const v = (name: string) => css.getPropertyValue(name).trim();
  for (const [tableEl, table] of pairs) {
    tableEl.dataset.ggtPatched = "1";
    const grid = Array.from(tableEl.rows).map((row) => Array.from(row.cells));
    const paint = (ref: string, color: string, kind: "bg" | "fg") => {
      const at = parseRef(ref);
      const cell = at && grid[at.r]?.[at.c];
      if (!cell) return;
      if (kind === "bg") {
        const rgb = color === "gray" ? v("--mono-rgb-100") : v(`--color-${color}-rgb`);
        if (rgb) cell.style.setProperty("background-color", `rgba(${rgb}, ${BG_ALPHA[color] ?? 0.14})`);
      } else {
        const c = color === "gray" ? v("--text-muted") : v(`--color-${color}`);
        if (c) cell.style.setProperty("color", c);
      }
    };
    for (const [ref, color] of Object.entries(table.meta.bg ?? {})) paint(ref, color, "bg");
    for (const [ref, color] of Object.entries(table.meta.fg ?? {})) paint(ref, color, "fg");
    for (const m of merges(table)) {
      const first = grid[m.r1]?.[m.c1];
      if (!first) continue;
      first.rowSpan = m.r2 - m.r1 + 1;
      first.colSpan = m.c2 - m.c1 + 1;
      for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) if (r !== m.r1 || c !== m.c1) grid[r]?.[c]?.remove();
    }
  }
}

/** 按存着的列宽（像素，没拖过的列是 0）换成百分比：没拖过的列按拖过的平均宽度算；表格宽度取总宽和页面宽里小的 */
function fitStoredWidths(root: HTMLElement, stored: (number | null)[]): void {
  const tableEl = root.querySelector<HTMLTableElement>("table.ggt-table");
  const cols = tableEl ? Array.from(tableEl.querySelectorAll<HTMLElement>("colgroup > col")) : [];
  if (!tableEl || !cols.length) return;
  const set = stored.filter((w): w is number => !!w && w > 0);
  const avg = set.reduce((a, b) => a + b, 0) / set.length;
  const widths = cols.map((_, c) => stored[c] || avg);
  const total = widths.reduce((a, b) => a + b, 0);
  applyFit(tableEl, cols, widths, total);
}

/** 阅读视图里接管了的表格：外层 → 编辑器。表格下面的注释那一段单独重画时，按它找上面那张表（refreshAbove） */
const mounted = new WeakMap<HTMLElement, TableEditor>();

/** 行列、对齐、每格原文都一样（不比注释里的设置） */
const sameCells = (a: Table, b: Table) => JSON.stringify([a.cells, a.align]) === JSON.stringify([b.cells, b.align]);

/**
 * 表格和下面的注释在阅读视图里是两段。只改了注释（在实时预览里拖列宽、改状态颜色……）时表格那段文字没变，
 * Obsidian 直接复用以前画好的那段，显示的还是旧设置：列宽、颜色对不上，状态标签被截掉（表格 #32）。
 * 注释那段文字变了会重画、会调到这里：把紧挨在上面的那张表换成文件里现在的样子
 */
function refreshAbove(el: HTMLElement, lines: string[], lineStart: number, lineEnd: number): void {
  const block = findTables(lines, { quotes: true }).find((b) => b.metaLine !== null && b.metaLine >= lineStart && b.metaLine <= lineEnd && b.start < lineStart);
  const table = block && blockTable(lines, block);
  if (!table) return;
  const run = (tries: number) => {
    // 后处理调到这里时这一段可能还没放进页面：等它挂上再往上找
    if (!el.isConnected) {
      if (tries > 0) window.requestAnimationFrame(() => run(tries - 1));
      return;
    }
    for (let s = el.previousElementSibling; s; s = s.previousElementSibling) {
      const holders = Array.from(s.querySelectorAll<HTMLElement>(".ggt-reading")).reverse();
      for (const h of holders) {
        const editor = mounted.get(h);
        if (editor && sameCells(editor.getTable(), table)) {
          editor.update(table);
          return;
        }
      }
      // 最近的那段表格不是这一张（文件在别处改过）：不动
      if (holders.length || s.querySelector("table")) return;
    }
  };
  run(10);
}

/**
 * 阅读视图里格子的脚注上标补上和 Obsidian 一样的 id、链接（见 footnote.ts anchorFootnotes）：
 * 格子是一格一格异步渲染的，有脚注的格子画完后把整张表的上标重新编一遍（同一拍里只编一次）
 */
function anchored(host: EditorHost, holder: HTMLElement, lines: string[], start: number, ctx: MarkdownPostProcessorContext): EditorHost {
  const docId = (ctx as MarkdownPostProcessorContext & { docId?: string }).docId;
  const render = host.renderMarkdown?.bind(host);
  if (!docId || !render) return host;
  let idx: FootnoteIndex | null = null;
  let queued = false;
  const run = () => {
    queued = false;
    anchorFootnotes(holder, (idx ??= footnoteIndex(lines.join("\n"))), start, docId);
  };
  host.renderMarkdown = (cell, md) => {
    const p = render(cell, md);
    if (hasFootnote(md))
      void Promise.resolve(p).then(() => {
        if (queued) return;
        queued = true;
        queueMicrotask(run);
      });
    return p;
  };
  return host;
}

export function readingProcessor(app: App, factory: TableHostFactory) {
  return async (el: HTMLElement, ctx: MarkdownPostProcessorContext): Promise<void> => {
    if (!factory.enabled()) return;
    const info = ctx.getSectionInfo(el);
    if (!info) {
      // 导出 PDF 时整篇一次渲染，el 是整篇的容器（带 markdown-preview-view）
      if (el.closest(".print")) await exportProcessor(app, factory, el, ctx);
      // 别的插件把笔记渲染到页面外（导出图片）：等这一轮渲染完按整篇对；页面上拿不到行号的照旧不管
      // 别的插件为导出 PDF 渲染到页面上一块看不见的容器：同样等这一轮渲染完按整篇对，只在原生表格上补合并和颜色。
      // 交给 ctx.promises，等着后处理的渲染（MarkdownRenderer.render）会等它补完
      else if (el.querySelector("table") && (!el.isConnected || offPageHost(el))) {
        const p = queueDetached(app, factory, el, ctx);
        (ctx as MarkdownPostProcessorContext & { promises?: Promise<unknown>[] }).promises?.push(p);
        await p;
      }
      return;
    }
    // 原文正常拿得到时同步处理（不多等一拍，免得先闪一下原生表格）
    const text = info.text || (await sectionText(app, ctx, info.text));
    if (!text) return;
    let lines = text.split("\n");
    if (mayHaveCaption(text)) markCaption(el, lines, info.lineStart);
    let blocks = findTables(lines, { quotes: true }).filter((b) => b.start >= info.lineStart && b.start <= info.lineEnd);
    // 嵌入的一段：换成原笔记里的同一张表（带注释），行号也按原笔记
    const embed = blocks.length && info.lineStart === 0 ? await embedSource(app, ctx, lines, blocks) : null;
    if (embed) ({ lines, blocks } = embed);
    if (!blocks.length) {
      if (text.includes("gogoga-table")) refreshAbove(el, lines, info.lineStart, info.lineEnd);
      return;
    }
    // Obsidian 自己画成 <table> 的：顶格的，和列表里前面空一行的。按顺序和渲染出来的 <table> 对上；
    // 引用、callout 里的不算在里面（不然后面的全对错），引用里的另外按内容对
    const native = blocks.filter((b) => !b.quote && (!b.indent || lines[b.start - 1]?.trim() === ""));
    const tables = Array.from(el.querySelectorAll<HTMLTableElement>("table")).filter((t) => !t.closest("blockquote, .callout"));
    const slots: { block: TableBlock; mount: (holder: HTMLElement) => HTMLElement | null }[] = [];
    const swap = (tableEl: HTMLTableElement, block: TableBlock) =>
      slots.push({
        block,
        mount: (holder) => {
          tableEl.replaceWith(holder);
          return tableEl;
        },
      });
    native.forEach((block, i) => {
      const tableEl = tables[i];
      if (tableEl && !tableEl.closest(".ggt")) swap(tableEl, block);
    });
    for (const [tableEl, block] of pairQuotes(el, lines, blocks)) swap(tableEl, block);
    // 列表项下面紧跟着写的：Obsidian 当成这一项的文字续行（每行一个 <br>），把这几行摘出来换成表格
    for (const block of blocks) {
      if (embed || native.includes(block) || block.quote || block.owner === null) continue;
      const li = el.querySelector<HTMLElement>(`li[data-line="${block.owner - info.lineStart}"]`);
      if (!li || li.closest(".ggt")) continue;
      const owner = block.owner;
      slots.push({
        block,
        mount: (holder) => {
          const p = leadText(li);
          return p ? spliceLines(p, block.start - owner, block.end - block.start, holder) : null;
        },
      });
    }
    for (const { block, mount } of slots) {
      const table = blockTable(lines, block);
      if (!table) continue;
      const holder = createDiv({ cls: "ggt-reading" });
      const original = mount(holder);
      if (!original) continue;
      const child = new TableChild(holder);
      child.original = original;
      markWrap(child, holder);
      child.extra = (holder as HTMLElement & { ggtSplit?: HTMLElement[] }).ggtSplit ?? [];
      ctx.addChild(child);
      const editor = new TableEditor(holder, table, anchored(factory.host(ctx.sourcePath, child, {
        // 设置「阅读视图里表格只读」（默认开）：和 Obsidian 的阅读视图一致，点格子不进编辑、没有手柄和加号
        readonly: factory.readingReadonly(),
        onChange: (next, prev) => {
          const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
          if (!(file instanceof TFile)) return;
          const near = embed ? block.start : (ctx.getSectionInfo(el)?.lineStart ?? block.start);
          let written = false;
          void app.vault
            .process(file, (data) => {
              const all = data.split("\n");
              const at = locate(all, prev, near, block.quote)[0];
              if (!at) return data;
              all.splice(at.from, at.to - at.from, ...writeBlock(next, at.block));
              written = true;
              return all.join("\n");
            })
            .then(() => {
              // 没写成（文件在别处改过）：换回改之前的样子，和文件对得上
              if (!written) {
                editor.update(prev);
                return;
              }
              // 写成了：Obsidian 会给新内容重新渲染一段，这一段被换下来后按原来的文字缓存着，以后可能被复用。
              // 换下来以后把它恢复成原来的文字对应的样子，复用时显示的就和文件一致
              window.setTimeout(() => {
                if (!holder.isConnected) editor.update(prev);
              }, 800);
            });
        },
        // 往里缩 / 移出列表：按现在显示的这张在文件里找到，算出新文件
        indentTable: (dir) => {
          const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
          if (!(file instanceof TFile)) return;
          const near = embed ? block.start : (ctx.getSectionInfo(el)?.lineStart ?? block.start);
          const base = editor.getTable();
          void app.vault.process(file, (data) => {
            const all = data.split("\n");
            const at = locate(all, base, near, block.quote)[0];
            const next = at && indentTable(all, at.block, dir);
            return next ? next.join("\n") : data;
          });
        },
        canIndentTable: (dir) => canIndent(lines, block, dir),
        // 删除整张表：按现在显示的这张在文件里找到，连同注释删掉；前后都是空行时多删一个
        onDeleteTable: () => {
          const file = app.vault.getAbstractFileByPath(ctx.sourcePath);
          if (!(file instanceof TFile)) return;
          const near = embed ? block.start : (ctx.getSectionInfo(el)?.lineStart ?? block.start);
          const base = editor.getTable();
          void app.vault.process(file, (data) => {
            const all = data.split("\n");
            const at = locate(all, base, near, block.quote)[0];
            if (!at) return data;
            let { from, to } = at;
            const empty = (l: string | undefined) => (block.quote ? !!l?.includes(">") && blankLine(l) : (l ?? "").trim() === "");
            if (empty(all[from - 1]) && empty(all[to]) && to < all.length) to += 1;
            all.splice(from, to - from);
            return all.join("\n");
          });
        },
      }), holder, lines, block.start, ctx));
      child.editor = editor;
      mounted.set(holder, editor);
      factory.style(editor.root);
      child.register(factory.attach(editor));
    }
  };
}
