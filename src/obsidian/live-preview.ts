/**
 * 实时预览：把笔记里的表格换成我们的编辑器。
 * 用 StateField 给表格那几行加一个块级替换装饰（范围和原生表格完全一样），优先级最高，盖住 Obsidian 自己的表格；
 * 下面的注释行另外用一个不带内容的块级替换藏起来。改动都走编辑器事务，撤销和 Obsidian 的是同一条历史。
 * 只动顶格写的表格（规则见 core/find.ts），其余照旧由 Obsidian 显示。
 */

import { EditorSelection, EditorState, type Extension, Prec, RangeSetBuilder, StateEffect, StateField, type Text, Transaction, type TransactionSpec } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, keymap, type Rect, WidgetType } from "@codemirror/view";
import { redo, undo } from "@codemirror/commands";
import { Component, editorInfoField, editorLivePreviewField } from "obsidian";
import { blankLine, blockTable, findTables, linePrefix, type TableBlock, writeBlock } from "../core/find";
import { diffText } from "../core/diff";
import { canIndent, indentTable } from "../core/indent";
import { capInsetField, queueAlign } from "./cap-align";
import { canCaption, capHash, capHashLines, captionLines, type CapKind, setCaption } from "../core/caption";
import { metaLine, parseTable, type Table } from "../core/table";
import { clearSearchMark, sameTable, TableEditor } from "../editor/editor";
import type { TableHostFactory } from "./host";
import { diagRef } from "./diag-ref";
import { closeMenus } from "../editor/close-menus";
import { tableWidgetCoords } from "./widget-coords";


/**
 * callout 里的表格在编辑（焦点在表格里）时，别让 Obsidian 把 callout 收起来：它只在编辑器本身有焦点时展开 callout
 * （焦点进了我们的输入框就算没焦点），但 callout 里有搜索高亮时也保持展开。焦点进表格时在表格第一行的头一个字上
 * 加一个搜索高亮（这一行被表格盖着，看不见），焦点离开表格时去掉。
 * 编辑器的焦点变化晚一拍才通知（setTimeout），在 focusin 里加上来得及，Obsidian 重算时已经看到高亮
 */
const HOLD = "obsidian-search-match-highlight";
type HoldEditor = {
  addHighlights?: (ranges: { from: { line: number; ch: number }; to: { line: number; ch: number } }[], cls: string, removePrevious?: boolean, unfold?: boolean) => void;
  removeHighlights?: (cls: string) => void;
  hasHighlight?: (cls: string) => boolean;
};
type HoldDom = HTMLElement & { ggtCallout?: boolean; ggtRelease?: (() => void) | null };

function holdCallout(view: EditorView, wrap: HoldDom): void {
  if (!wrap.ggtCallout) return;
  const editor = view.state.field(editorInfoField, false)?.editor as unknown as HoldEditor | undefined;
  if (!editor?.addHighlights || !editor.removeHighlights) return;
  // 已经按着：高亮还在就不用再加（在表格里换格子时焦点也会进出）；被别人清掉了（关搜索框）就重新加
  if (wrap.ggtRelease) {
    if (editor.hasHighlight?.(HOLD) ?? true) return;
    wrap.ggtRelease();
  }
  let line;
  try {
    line = view.state.doc.lineAt(view.posAtDOM(wrap));
  } catch {
    return;
  }
  if (line.to <= line.from) return;
  // 用户自己的搜索高亮还在（搜索框开着）：去掉时会一起去掉，这时不去，等搜索框关掉时一起清
  const theirs = editor.hasHighlight?.(HOLD) ?? false;
  const n = line.number - 1;
  try {
    editor.addHighlights([{ from: { line: n, ch: 0 }, to: { line: n, ch: 1 } }], HOLD, false, false);
  } catch {
    return;
  }
  // 焦点真的去了别处才放开：编辑器本身、别的表格、菜单弹窗以外的输入框。去了菜单、弹窗，或者哪里都没有（右键菜单、
  // 点了空白处）都还按着，不然右键「合并单元格」时 callout 先收起来，表格没了，菜单点了也没用
  const doc = wrap.ownerDocument;
  const onFocus = (e: FocusEvent) => {
    const t = e.target as HTMLElement | null;
    if (!t || !t.closest || wrap.contains(t)) return;
    const away =
      t.classList.contains("cm-content") ||
      !!t.closest(".ggt-lp, .ggt-reading") ||
      (!!t.closest("input, textarea, [contenteditable='true']") && !t.closest(".ggt-menu, .menu, .modal-container, .popover, .suggestion-container"));
    if (away) wrap.ggtRelease?.();
  };
  doc.addEventListener("focusin", onFocus, true);
  wrap.ggtRelease = () => {
    wrap.ggtRelease = null;
    doc.removeEventListener("focusin", onFocus, true);
    if (!theirs) editor.removeHighlights?.(HOLD);
  };
}

function docLines(doc: Text): string[] {
  const out: string[] = [];
  for (let i = 1; i <= doc.lines; i++) out.push(doc.line(i).text);
  return out;
}

class TableWidget extends WidgetType {
  editor: TableEditor | null = null;
  /** 画出来的元素（toDOM 新建或 updateDOM 沿用的那个） */
  private dom: HTMLElement | null = null;

  constructor(
    readonly table: Table,
    readonly source: string,
    readonly factory: TableHostFactory,
    /** 列表里的表格缩进几层（顶格是 0）：画的时候往右挪，和列表项的文字对齐 */
    readonly depth = 0,
    /** 在几层引用里（不在是 0）：左边画上引用的竖线 */
    readonly quote = 0,
    /** 改动前这张表实际画出来多高（没量过是 -1）：当新表格的估计高度 */
    private readonly lastHeight = -1,
    /** 在 callout 里：光标得留在 callout 里面，出去了 Obsidian 就把整块换成渲染好的样子，表格跟着没了 */
    readonly callout = false,
    /** 下面紧跟着表注：底下的空白收窄（styles.css 的 is-noted） */
    readonly noted = false,
  ) {
    super();
  }

  eq(other: TableWidget): boolean {
    return other.source === this.source && other.depth === this.depth && other.quote === this.quote && other.callout === this.callout && other.noted === this.noted;
  }

  toDOM(view: EditorView): HTMLElement {
    const wrap = document.createElement("div");
    wrap.className = "ggt-lp";
    this.dom = wrap;
    this.place(wrap);
    // 捕获阶段先关掉开着的菜单（下面拦住了冒泡的 mousedown，菜单自己收不到，见 closeMenus）
    wrap.addEventListener("pointerdown", closeMenus, true);
    // 表格里的事件不往编辑器上冒：我们的格子也是 <td>/<th>，Obsidian 自己的表格逻辑看到会把整张表重新排版
    for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "contextmenu", "keydown", "keyup", "keypress", "beforeinput", "input", "compositionstart", "compositionupdate", "compositionend", "focusin", "focusout", "paste", "copy", "cut", "dragstart", "drop"]) {
      wrap.addEventListener(type, (ev) => ev.stopPropagation());
    }
    // callout 里的：焦点在表格里时 callout 保持展开（见 holdCallout）
    wrap.addEventListener("focusin", () => holdCallout(view, wrap));
    const owner = new Component();
    owner.load();
    (wrap as HTMLElement & { ggtOwner?: Component }).ggtOwner = owner;
    // 笔记路径每次现取：笔记改名、移动后表格不重建，记着建表格时的路径会一直是旧的（全屏标题、脚注、链接都会错）
    const editor = new TableEditor(wrap, this.table, this.factory.host(() => view.state.field(editorInfoField, false)?.file?.path ?? "", owner, {
      onChange: (next) => writeBack(view, wrap, next),
      undo: () => historyKeepingPlace(view, wrap, undo),
      redo: () => historyKeepingPlace(view, wrap, redo),
      onLeave: (where) => leave(view, wrap, where),
      onDeleteTable: () => removeTable(view, wrap),
      indentTable: (dir) => indentAt(view, wrap, dir),
      canIndentTable: (dir) => {
        const at = blockAt(view, wrap);
        return !!at && canIndent(docLines(view.state.doc), at.block, dir);
      },
      captions: () => {
        const at = blockAt(view, wrap);
        if (!at || !canCaption(at.block)) return null;
        const c = captionLines(docLines(view.state.doc), at.block);
        return { title: c.title !== null, note: c.note !== null };
      },
      setCaption: (kind, on, text) => captionAt(view, wrap, kind, on, text),
    }));
    this.factory.style(editor.root);
    (wrap as HTMLElement & { ggtCleanup?: () => void }).ggtCleanup = this.factory.attach(editor);
    this.editor = editor;
    (wrap as HTMLElement & { ggtEditor?: TableEditor }).ggtEditor = editor;
    return wrap;
  }

  /** 内容变了但还是这张表：沿用原来的编辑器，只换数据（不丢焦点、不闪） */
  updateDOM(dom: HTMLElement): boolean {
    const editor = (dom as HTMLElement & { ggtEditor?: TableEditor }).ggtEditor;
    if (!editor) return false;
    // 沿用的元素可能是别的缩进层数的表格留下的（比如换了笔记，同一位置原来是顶格的表）：缩进跟着这一张走
    this.place(dom);
    editor.update(this.table);
    this.editor = editor;
    this.dom = dom;
    return true;
  }

  /** 列表里的往右挪，引用里的画竖线 */
  private place(dom: HTMLElement): void {
    dom.classList.toggle("is-in-list", this.depth > 0);
    if (this.depth) dom.style.setProperty("--ggt-depth", String(this.depth));
    else dom.style.removeProperty("--ggt-depth");
    dom.classList.toggle("is-noted", this.noted);
    dom.classList.toggle("is-in-quote", this.quote > 0);
    dom.querySelectorAll(":scope > .ggt-quote-bar").forEach((x) => x.remove());
    for (let i = 0; i < this.quote; i++) {
      const bar = dom.createDiv({ cls: "ggt-quote-bar", prepend: true });
      bar.style.setProperty("--ggt-bar", String(i));
    }
    if (this.quote) dom.style.setProperty("--ggt-quote", String(this.quote));
    else dom.style.removeProperty("--ggt-quote");
    (dom as HoldDom).ggtCallout = this.callout;
  }

  destroy(dom: HTMLElement): void {
    const d = dom as HTMLElement & { ggtEditor?: TableEditor; ggtOwner?: Component; ggtCleanup?: () => void } & HoldDom;
    // 拿下来时还按着 callout：放到下一拍去掉（这时可能在编辑器更新里，不能再发更新）
    const release = d.ggtRelease;
    if (release) window.setTimeout(release, 0);
    d.ggtCleanup?.();
    d.ggtEditor?.destroy();
    d.ggtOwner?.unload();
  }

  ignoreEvent(): boolean {
    return true;
  }

  /**
   * 块级表格未覆写 coordsAt 时，CM6 会回退到整张表的包围盒：文首超屏表格在打开笔记时收到 scrollIntoView(0)，
   * 会因空选区 side=+1 把表底对齐视口底边，导致标题滚出屏幕。这里统一折到左边界的单行高度上
   */
  coordsAt(dom: HTMLElement, pos: number): Rect | null {
    return tableWidgetCoords(dom.getBoundingClientRect(), pos, dom.win.getComputedStyle(dom).lineHeight);
  }

  /** 现在画出来多高；还没画、已经拿下来的话用改动前量到的 */
  measuredHeight(): number {
    const h = this.dom?.isConnected ? this.dom.offsetHeight : 0;
    return h > 0 ? h : this.lastHeight;
  }

  /**
   * 编辑器按这个高度先排版，量到真实高度前都用它。改格子、勾选时表格会换成新的部件：只按行数估，多行格子的大表格会估得矮很多，
   * 这时再来一次更新，编辑器按估矮的高度找滚动锚点，就锚到了表格下面的行，量完把那一行挪回原处，画面一下跳到笔记底部
   * （群友反馈：表格在笔记最后、底下有反向链接时，改字、点勾选后跳到底部）。所以沿用改动前量到的高度
   */
  get estimatedHeight(): number {
    return this.lastHeight > 0 ? this.lastHeight : 38 * this.table.cells.length + 40;
  }
}

/** 搜索、跳转把选区放进了表格（随后被挪出来）：原来选中的是文档里 [from, to]，所在表格从 tableFrom 开始 */
const revealEffect = StateEffect.define<{ tableFrom: number; from: number; to: number }>();
/** 光标落进表格又要滚动时（被挪出表格之前）想看的位置：表格自己把那一行滚进视野 */
const rowEffect = StateEffect.define<{ tableFrom: number; pos: number }>();

/** 表格第 r 行滚进编辑器视野（已经看得见就不动）；表格还没画出来返回 false */
function scrollRowIntoView(view: EditorView, tableFrom: number, r: number): boolean {
  let node: Node | null = null;
  try {
    node = view.domAtPos(tableFrom + 1).node;
  } catch {
    return false;
  }
  const el = node.instanceOf(HTMLElement) ? node : node.parentElement;
  const wrap = el?.closest(".ggt-lp") ?? el?.querySelector(".ggt-lp") ?? null;
  const cell = wrap?.querySelector<HTMLElement>(`.ggt-cell[data-r="${r}"]`) ?? wrap?.querySelector<HTMLElement>(".ggt-cell");
  if (!cell) return false;
  const box = view.scrollDOM.getBoundingClientRect();
  const c = cell.getBoundingClientRect();
  // 上面留出吸顶表头的高度
  const head = r > 0 ? (wrap?.querySelector("thead")?.getBoundingClientRect().height ?? 0) : 0;
  if (c.top < box.top + head) view.scrollDOM.scrollTop -= box.top + head - c.top + 8;
  else if (c.bottom > box.bottom) view.scrollDOM.scrollTop += c.bottom - box.bottom + 8;
  return true;
}

/**
 * 文档里 [from, to] 落在表格的哪一格、是这格里第几处这段字（按源码数）。表头是第 0 行，分隔行不算；
 * 跨了格子、落在分隔行上返回 null
 */
function cellOfRange(doc: Text, tableFrom: number, from: number, to: number): { r: number; c: number; text: string; k: number } | null {
  const first = doc.lineAt(tableFrom).number;
  const line = doc.lineAt(from);
  if (to > line.to) return null;
  const idx = line.number - first;
  if (idx === 1) return null;
  const r = idx === 0 ? 0 : idx - 1;
  const t = line.text;
  const off = from - line.from;
  const lead = linePrefix(t).length;
  let pipes = 0;
  let cellStart = lead;
  for (let i = lead; i < off; i++) {
    if (t[i] === "\\") {
      i++;
      continue;
    }
    if (t[i] === "|") {
      pipes++;
      cellStart = i + 1;
    }
  }
  for (let i = off; i < to - line.from; i++) if (t[i] === "|" && t[i - 1] !== "\\") return null;
  const c = t.startsWith("|", lead) ? pipes - 1 : pipes;
  if (c < 0) return null;
  const text = doc.sliceString(from, to);
  const before = t.slice(cellStart, off);
  let k = 0;
  for (let i = before.indexOf(text); i >= 0; i = before.indexOf(text, i + text.length)) k++;
  return { r, c, text, k };
}

/** 这个编辑器所在标签页的查找框（在文件中查找）开着没有 */
function findBarOpen(view: EditorView): boolean {
  const box = view.dom.closest(".workspace-leaf-content")?.querySelector<HTMLElement>(".document-search-container");
  return !!box && box.offsetParent !== null;
}

/**
 * 搜索标出的那一处要是落在某张表格里，返回它：查找框开着时是当前这一处（obsidian-search-match-highlight 装饰），
 * 从全局搜索点进来时是闪一下的那一处（is-flashing 装饰）
 */
function findBarMatch(view: EditorView, tables: DecorationSet | undefined): { tableFrom: number; from: number; to: number } | null {
  if (!tables || tables.size === 0) return null;
  const want = findBarOpen(view) ? ["obsidian-search-match-highlight", "is-flashing"] : ["is-flashing"];
  const sources = view.state.facet(EditorView.decorations).map((d) => (typeof d === "function" ? d(view) : d));
  let out: { tableFrom: number; from: number; to: number } | null = null;
  tables.between(0, view.state.doc.length, (tFrom, tTo, value) => {
    if (!(value.spec as { widget?: unknown }).widget) return undefined;
    for (const set of sources) {
      set.between(tFrom, tTo, (from, to, d) => {
        const cls = (d.spec as { class?: string }).class ?? "";
        if (from >= tFrom && to <= tTo && to > from && want.some((w) => cls.split(/\s+/).includes(w))) {
          out = { tableFrom: tFrom, from, to };
          return false;
        }
        return undefined;
      });
      if (out) return false;
    }
    return undefined;
  });
  return out;
}

/** 诊断：表格往编辑器里写了一次（改格子、缩进、删表）。只记哪篇、哪种、改了几处，不记内容 */
function noteTableWrite(view: EditorView, kind: string, changes: number): void {
  const d = diagRef.diag;
  if (!d?.on) return;
  d.log("table-write", { file: view.state.field(editorInfoField, false)?.file?.path, kind, changes, len: view.state.doc.length });
}

/**
 * 表格写笔记都走这里。Obsidian 在背后还留着自己的表格：笔记从外面换了内容（同步、别的软件或插件改文件）、光标正好在表格附近时，
 * 它会把光标放进自己的格子里，打开一个看不见的格子编辑框。这时我们改同一格，它会拦下这次改动、晚一点再交给那个编辑框写，
 * 结果光标位置超出范围报错，改动就丢了，我们也收不到错误（cellSanitizerPlugin，1.15.1）。
 * 所以写之前先把它关掉；关不掉就不经过拦截直接写。不能等拦下了再补写：它晚一点可能又写一次，内容就重复了
 */
function writeDoc(view: EditorView, spec: TransactionSpec): void {
  const info = view.state.field(editorInfoField, false);
  const native = (info?.editor as { editorComponent?: { tableCell?: unknown; destroyTableCell?: () => void } } | undefined)?.editorComponent;
  if (native?.tableCell) {
    try {
      native.destroyTableCell?.();
    } catch (e) {
      console.error("gogoga-table: close native table cell failed", e);
    }
  }
  view.dispatch(native?.tableCell ? { ...spec, filter: false } : spec);
}

/** 在笔记最后补一段（「插入脚注」的定义，#27）：和写表格一样走 writeDoc */
export function appendToDoc(view: EditorView, text: string): void {
  writeDoc(view, { changes: { from: view.state.doc.length, insert: text } });
}

/** 这个编辑器现在在文件里哪几行：按它在文档里的位置找回所在的表格 */
function blockAt(view: EditorView, dom: HTMLElement): { block: TableBlock; from: number; to: number } | null {
  let pos: number;
  try {
    pos = view.posAtDOM(dom);
  } catch {
    return null;
  }
  const doc = view.state.doc;
  const line = doc.lineAt(Math.min(pos, doc.length)).number - 1;
  const block = findTables(docLines(doc), { quotes: true }).find((b) => b.start <= line && line < b.end);
  if (!block) return null;
  const from = doc.line(block.start + 1).from;
  const to = doc.line(block.stop).to;
  return { block, from, to };
}

function writeBack(view: EditorView, dom: HTMLElement, table: Table): void {
  const at = blockAt(view, dom);
  if (!at) return;
  const text = writeBlock(table, at.block).join("\n");
  const old = view.state.sliceDoc(at.from, at.to);
  if (old === text) return;
  cursorBesideTable(view, at);
  // 只写回变了的那几个字：Obsidian 背后的原生表格才走局部更新，不整张重建（大表上差几倍）
  const changes = diffText(old, text, at.from);
  writeDoc(view, { changes, userEvent: "input.table" });
  noteTableWrite(view, "cell", changes.length);
}

/**
 * callout 里的表格：表格下面那一行已经不在 callout 里（引用层数变少）时，放到表格上面一行的末尾，
 * 光标还在 callout 里，Obsidian 不会把整块收起来。其他情况照旧放到 pos（不在 callout 里返回 null）
 */
function stayInCallout(doc: Text, tableFrom: number, pos: number, callout: boolean): number | null {
  if (!callout || tableFrom === 0) return null;
  const depth = (l: string) => linePrefix(l).split(">").length - 1;
  const below = pos <= doc.length ? doc.lineAt(pos).text : "";
  return depth(below) < depth(doc.lineAt(tableFrom).text) ? tableFrom - 1 : null;
}

/** 光标从 tableFrom 开始的表格出来，放到 pos 那一行的哪里：引用里的表格，放到那一行的 > 后面（放在 > 前面打字，引用就断了） */
function besideTable(doc: Text, tableFrom: number, pos: number): number {
  const line = doc.lineAt(pos);
  if (!linePrefix(doc.lineAt(tableFrom).text).includes(">")) return line.from;
  const p = linePrefix(line.text);
  return p.includes(">") ? line.from + p.length : line.from;
}

/**
 * 表格改动写进文档之前，把编辑器光标放到表格旁边（不进撤销历史）。
 * ⌘Z 撤回时编辑器把光标恢复到「改之前」的位置并滚过去；在表格里编辑时编辑器自己的光标一直停在别处
 * （刚打开笔记时是文档开头），不先挪过来，撤回就跳到文档顶部（用户反馈）
 */
function cursorBesideTable(view: EditorView, at: { from: number; to: number; block?: TableBlock }): void {
  const doc = view.state.doc;
  const head = view.state.selection.main.head;
  if (view.state.selection.ranges.length === 1 && head >= at.from - 1 && head <= at.to + 1) return;
  // 表格下面一行的开头；表格在最后时放到上一行末尾（放在表格后面没有行，挪出表格的守卫会补一个空行）
  const below = at.to < doc.length ? besideTable(doc, at.from, at.to + 1) : at.from > 0 ? at.from - 1 : -1;
  const pos = below >= 0 ? (stayInCallout(doc, at.from, below, !!at.block?.callout) ?? below) : -1;
  if (pos < 0) return;
  view.dispatch({ selection: { anchor: pos }, annotations: Transaction.addToHistory.of(false) });
}

/**
 * 表格里按 ⌘Z / ⌘⇧Z：撤回的是这张表的改动（撤回后光标在表格旁边）时，画面留在原地，不滚到光标那里；
 * 撤回的是别处的改动就照常滚过去
 */
function historyKeepingPlace(view: EditorView, dom: HTMLElement, cmd: (v: EditorView) => boolean): void {
  const snap = typeof view.scrollSnapshot === "function" ? view.scrollSnapshot() : null;
  if (!cmd(view) || !snap) return;
  const at = blockAt(view, dom);
  const head = view.state.selection.main.head;
  if (at && head >= at.from - 1 && head <= at.to + 1) view.dispatch({ effects: snap });
}

/** 整张表往里缩 / 移出列表：按行算出新文件，只改变了的那几处；走编辑器事务，⌘Z 能撤回 */
function indentAt(view: EditorView, dom: HTMLElement, dir: 1 | -1): void {
  const at = blockAt(view, dom);
  if (!at) return;
  const doc = view.state.doc;
  const next = indentTable(docLines(doc), at.block, dir);
  if (!next) return;
  cursorBesideTable(view, at);
  const changes = diffText(doc.toString(), next.join("\n"));
  writeDoc(view, { changes, userEvent: "input.table" });
  noteTableWrite(view, dir > 0 ? "indent" : "outdent", changes.length);
}

/** 加上 / 去掉表标题、表注（core/caption.ts）：加的时候选中占位文字，直接打字换掉；走编辑器事务，⌘Z 能撤回 */
function captionAt(view: EditorView, dom: HTMLElement, kind: CapKind, on: boolean, text: string): void {
  const at = blockAt(view, dom);
  if (!at) return;
  const doc = view.state.doc;
  const next = setCaption(docLines(doc), at.block, kind, on, text);
  if (!next) return;
  const newText = next.lines.join("\n");
  const changes = diffText(doc.toString(), newText);
  let selection: { anchor: number; head?: number } | undefined;
  if (next.select !== null) {
    let off = 0;
    for (let i = 0; i < next.select; i++) off += next.lines[i].length + 1;
    selection = { anchor: off, head: off + next.lines[next.select].length };
  } else cursorBesideTable(view, at);
  writeDoc(view, { changes, selection, scrollIntoView: !!selection, userEvent: "input.table" });
  noteTableWrite(view, `caption-${kind}-${on ? "on" : "off"}`, changes.length);
  if (selection) view.focus();
}

/**
 * 在编辑器里改表标题、表注那一行字：同一次改动里把注释里的指纹跟着改（不然改了字就不算标题了）。
 * 标题只管改动落在那一行里面、改完还是一行的；表注是一段，回车接着写也跟着改；我们自己写表格（input.table）、注释行本身也被改了（撤销重做）时不管
 */
function syncCaptions(tr: Transaction): TransactionSpec | readonly TransactionSpec[] {
  if (!tr.docChanged || tr.isUserEvent("input.table") || tr.isUserEvent("delete.table")) return tr;
  const old = tr.startState.doc;
  const lines = docLines(old);
  const touches = (from: number, to: number) => {
    let hit = false;
    tr.changes.iterChangedRanges((fa, ta) => {
      if (fa <= to && ta >= from) hit = true;
    });
    return hit;
  };
  const extra: { from: number; to: number; insert: string }[] = [];
  for (const b of findTables(lines)) {
    if (!b.meta || b.metaLine === null || (b.meta.title === undefined && b.meta.note === undefined)) continue;
    const cap = captionLines(lines, b);
    const meta = { ...b.meta };
    let changed = false;
    for (const kind of ["title", "note"] as const) {
      const at = cap[kind];
      if (at === null) continue;
      const l = old.line(at + 1);
      // 表注连着它下面紧挨的那一行空行一起看：回车后在新的一行打字，Markdown 里还是同一段
      let lTo = l.to;
      if (kind === "note") {
        lTo = old.line(cap.noteEnd! + 1).to;
        if (cap.noteEnd! + 2 <= old.lines && old.line(cap.noteEnd! + 2).text.trim() === "") lTo = old.line(cap.noteEnd! + 2).to;
      }
      if (!touches(l.from, lTo)) continue;
      const nl = tr.newDoc.lineAt(tr.changes.mapPos(l.from, -1));
      const last = tr.newDoc.lineAt(tr.changes.mapPos(lTo, 1)).number;
      let h: string;
      if (kind === "title") {
        // 标题拆成了几行（在中间按了回车）、和别的行连在一起：不跟（不再算标题）
        if (last !== nl.number) continue;
        h = capHash(nl.text);
      } else {
        // 表注是一段，可以好几行（B 站 ZhangLe）：在表注里回车接着写还是表注；回车出一个空行，后面的就是新的一段了
        const ls = [nl.text];
        for (let n = nl.number + 1; n <= last; n++) {
          const t = tr.newDoc.line(n).text;
          if (t.trim() === "") break;
          ls.push(t);
        }
        h = capHashLines(ls);
      }
      if (h !== meta[kind]) {
        meta[kind] = h;
        changed = true;
      }
    }
    if (!changed) continue;
    const ml = old.line(b.metaLine + 1);
    if (touches(ml.from, ml.to)) continue;
    extra.push({ from: tr.changes.mapPos(ml.from, 1), to: tr.changes.mapPos(ml.to, -1), insert: metaLine(meta) });
  }
  return extra.length ? [tr, { changes: extra, sequential: true }] : tr;
}

/** 表格旁边的空行；引用里的表格，只有 > 的行也算 */
function emptyBeside(block: TableBlock, line: string): boolean {
  return block.quote ? blankLine(line) && line.includes(">") : line.trim() === "";
}

/** 删掉整张表（连同下面的注释），表格前后多出来的一个空行也去掉；走编辑器事务，⌘Z 能撤回 */
function removeTable(view: EditorView, dom: HTMLElement): void {
  const at = blockAt(view, dom);
  if (!at) return;
  const doc = view.state.doc;
  let from = at.from;
  let to = at.to;
  // 吃掉后面的换行；表格在最后一行时吃掉前面的换行
  if (to < doc.length) to += 1;
  else if (from > 0) from -= 1;
  // 前后都是空行时再去掉一个，别留下两个空行
  const before = from > 0 ? doc.lineAt(from - 1) : null;
  const after = to < doc.length ? doc.lineAt(to) : null;
  if (before && after && emptyBeside(at.block, before.text) && emptyBeside(at.block, after.text)) to = Math.min(doc.length, after.to + 1);
  writeDoc(view, { changes: { from, to, insert: "" }, selection: { anchor: from }, userEvent: "delete.table" });
  noteTableWrite(view, "remove", 1);
  view.focus();
}

/** 从表格里出来：光标放到表格上面或下面一行 */
function leave(view: EditorView, dom: HTMLElement, where: "above" | "below" | "escape"): void {
  const at = blockAt(view, dom);
  if (!at) return;
  const doc = view.state.doc;
  // 表格在笔记第一行：上面没有地方放光标（会落回表格里，B 站反馈「顶行的表格上面加不了字」），
  // 和 Notion、飞书一样在上面补一行，光标放进去；⌘Z 能撤回。补两个换行：Markdown 规定表格上面要空一行，
  // 只补一个的话一打字 Obsidian 也会自己再补一个
  if (where === "above" && at.from === 0) {
    writeDoc(view, { changes: { from: 0, insert: "\n\n" }, selection: { anchor: 0 }, scrollIntoView: true, userEvent: "input.table" });
    view.focus();
    return;
  }
  const pos = where === "above" ? Math.max(0, at.from - 1) : Math.min(doc.length, at.to + 1);
  // Esc 出来：callout 里的表格下面已经出了 callout 时，放到表格上面一行（往下走出来就是离开 callout，照旧）
  const stay = where === "escape" ? stayInCallout(doc, at.from, pos, !!at.block.callout) : null;
  const anchor = stay ?? (where === "above" || (at.block.quote && at.to < doc.length) ? besideTable(doc, at.from, pos) : pos);
  view.dispatch({ selection: { anchor }, scrollIntoView: true });
  view.focus();
}

/** 缩进算几层：一个 tab 一层，空格按 4 个一层 */
function depthOf(indent: string): number {
  let w = 0;
  for (const ch of indent) w += ch === "\t" ? 4 : 1;
  return Math.round(w / 4);
}

/** prev：改动前的表格（已按这次改动映射过），新表格从重叠的旧表格拿实际高度 */
function build(state: EditorState, factory: TableHostFactory, prev?: DecorationSet): DecorationSet {
  if (!factory.enabled() || !state.field(editorLivePreviewField, false)) return Decoration.none;
  const doc = state.doc;
  const lines = docLines(doc);
  const builder = new RangeSetBuilder<Decoration>();
  for (const b of findTables(lines, { quotes: true })) {
    const table = blockTable(lines, b);
    if (!table) continue;
    const from = doc.line(b.start + 1).from;
    const to = doc.line(b.end).to;
    const source = lines.slice(b.start, b.stop).join("\n");
    let lastHeight = -1;
    prev?.between(from, to, (_f, _t, value) => {
      const w = (value.spec as { widget?: unknown }).widget;
      if (w instanceof TableWidget) {
        lastHeight = w.measuredHeight();
        return false;
      }
      return undefined;
    });
    // 表标题、表注那一行加样式（字还是普通的字，照常编辑）
    const cap = canCaption(b) ? captionLines(lines, b) : { title: null, note: null, noteEnd: null };
    if (cap.title !== null) builder.add(doc.line(cap.title + 1).from, doc.line(cap.title + 1).from, Decoration.line({ class: "ggt-cap-title" }));
    builder.add(from, to, Decoration.replace({ block: true, widget: new TableWidget(table, source, factory, depthOf(/^[ \t]*/.exec(b.indent)![0]), b.quote, lastHeight, !!b.callout, cap.note !== null) }));
    if (b.metaLine !== null) {
      const m = doc.line(b.metaLine + 1);
      builder.add(m.from, m.to, Decoration.replace({ block: true }));
    }
    if (cap.note !== null) for (let n = cap.note; n <= cap.noteEnd!; n++) builder.add(doc.line(n + 1).from, doc.line(n + 1).from, Decoration.line({ class: "ggt-cap-note" }));
  }
  return builder.finish();
}

export function livePreviewTables(factory: TableHostFactory): Extension {
  const field = StateField.define<DecorationSet>({
    create: (state) => build(state, factory),
    update(deco, tr) {
      const lpChanged = tr.startState.field(editorLivePreviewField, false) !== tr.state.field(editorLivePreviewField, false);
      if (tr.docChanged || lpChanged) return build(tr.state, factory, lpChanged ? undefined : deco.map(tr.changes));
      return deco;
    },
    provide: (f) => Prec.highest(EditorView.decorations.from(f)),
  });
  /**
   * 编辑器的光标不能停在我们接管的表格里：光标一进表格那几行，Obsidian 自己的表格逻辑就会把整张表按它的格式重排
   * （补空格对齐，中文宽度还算错）。恢复上次位置、搜索跳转、链接跳到标题、撤销都可能把光标放进去，
   * 这里在同一次更新里挪到表格后面一行（表格在最后时挪到前面）
   */
  const keepCursorOut = Prec.highest(
    EditorState.transactionFilter.of((tr) => {
      if (!tr.selection && !tr.docChanged) return tr;
      const deco = tr.state.field(field, false);
      if (!deco || deco.size === 0) return tr;
      const doc = tr.state.doc;
      let moved = false;
      // 表格（连同注释）在笔记最后、用户点了表格下面：笔记末尾补一个换行，光标放到那里（#5）
      let append = false;
      const pointer = !tr.docChanged && tr.isUserEvent("select.pointer");
      // 搜索、跳转（没标用户操作）选中了表格里的一段字：挪出去之前记下来，交给表格标出来（#15）
      let reveal: { tableFrom: number; from: number; to: number } | null = null;
      const main = tr.state.selection.main;
      if (!tr.docChanged && !main.empty && !tr.annotation(Transaction.userEvent)) {
        deco.between(main.from, main.from, (from, to, value) => {
          if ((value.spec as { widget?: unknown }).widget && main.from >= from && main.to <= to) {
            reveal = { tableFrom: from, from: main.from, to: main.to };
            return false;
          }
          return undefined;
        });
      }
      const ranges = tr.state.selection.ranges.map((r) => {
        let head = r.head;
        let anchor = r.anchor;
        // 表格和下面的注释是相邻的两段，挪出一段可能落进下一段：一直挪到不在任何一段里。
        // 往后挪到了笔记末尾就改成往前，并且一路往前跨过相邻的段：只退到注释前面会落在表格最后一行的行尾，
        // 光标还在表格里，按回车就把表格和注释拆开，注释露出来、颜色列宽全丢（#5）
        const out = (pos: number): number => {
          let res = pos;
          let back = false;
          // 表格下面的注释是另一段（没有部件）：从 callout 里的表格挪进注释那一段，还按 callout 里的算
          let callout = false;
          for (let guard = 0; guard < 8; guard++) {
            let hit: { from: number; to: number; callout: boolean } | null = null;
            deco.between(res, res, (from, to, value) => {
              if (res >= from && res <= to) {
                const w = (value.spec as { widget?: unknown }).widget;
                hit = { from, to, callout: w instanceof TableWidget && w.callout };
                return false;
              }
              return undefined;
            });
            if (!hit) break;
            const h: { from: number; to: number; callout: boolean } = hit;
            moved = true;
            callout ||= h.callout;
            const inside = !back && h.to < doc.length ? stayInCallout(doc, h.from, h.to + 1, callout) : null;
            if (inside !== null) {
              back = true;
              res = inside;
            } else if (!back && h.to < doc.length) res = besideTable(doc, h.from, h.to + 1);
            else {
              if (!back && pointer && r.empty && pos >= h.from && !callout) {
                append = true;
                return doc.length + 1;
              }
              back = true;
              if (h.from === 0) return 0;
              res = h.from - 1;
            }
          }
          return res;
        };
        head = out(head);
        anchor = r.empty ? head : out(anchor);
        return EditorSelection.range(anchor, head);
      });
      if (!moved) return tr;
      // 要滚动的话，滚到原来想去的地方（表格里），别滚到挪出去的光标：表格比窗口高时，光标在表格下面一行，
      // 一滚就跳到表格底部（B 站反馈：大表格中下部改完格子，画面跳到底部）
      // 表格是一整块，交给编辑器滚只会对齐到整块的顶或底：记下要看的那一行，由表格自己滚（已经看得见就不动）
      const scroll: StateEffect<unknown>[] = [];
      if (append || tr.scrollIntoView) {
        deco.between(main.head, main.head, (from, to, value) => {
          if ((value.spec as { widget?: unknown }).widget && main.head >= from && main.head <= to) {
            scroll.push(rowEffect.of({ tableFrom: from, pos: main.head }));
            return false;
          }
          return undefined;
        });
      }
      if (append) {
        return {
          changes: { from: doc.length, insert: "\n" },
          selection: EditorSelection.create(ranges, tr.state.selection.mainIndex),
          effects: [...tr.effects, ...scroll],
          annotations: [Transaction.userEvent.of("input.table")],
        };
      }
      // 整个换掉这次更新（不是在后面追加一次）：别的扩展从头到尾都看不到光标在表格里
      return {
        changes: tr.changes,
        selection: EditorSelection.create(ranges, tr.state.selection.mainIndex),
        effects: reveal ? [...tr.effects, revealEffect.of(reveal), ...scroll] : [...tr.effects, ...scroll],
        annotations: tr.annotation(Transaction.userEvent) ? [Transaction.userEvent.of(tr.annotation(Transaction.userEvent) as string)] : [],
      };
    }),
  );
  /**
   * 挡住 Obsidian 对我们表格的重排：它在背后还留着自己的表格对象，光标一碰到表格就会异步把整张表按它的格式重写
   * （placeCursorInCell → dispatchTable）。不是我们发起的、并且改完内容 / 对齐 / 设置都没变的改动，就是纯排版，丢掉。
   * 真正改了内容的照常放过；源码模式、关掉接管时我们没有装饰，这里什么都不管
   */
  const blockReformat = Prec.highest(
    EditorState.transactionFilter.of((tr) => {
      if (!tr.docChanged || tr.isUserEvent("input.table") || tr.isUserEvent("undo") || tr.isUserEvent("redo")) return tr;
      const deco = tr.startState.field(field, false);
      if (!deco || deco.size === 0) return tr;
      const oldDoc = tr.startState.doc;
      const newDoc = tr.newDoc;
      let reformat = false;
      let other = false;
      tr.changes.iterChangedRanges((fromA, toA) => {
        let inTable = false;
        deco.between(fromA, toA, (from, to, value) => {
          if (!((value.spec as { widget?: unknown }).widget instanceof TableWidget)) return;
          if (toA < from || fromA > to) return;
          inTable = true;
          // 改动超出了表格这几行（比如外部改文件时连表格后面的注释、正文一起换掉）：不是重排，放过。
          // 以前这里只比较表格本身，表格在笔记最后时整次外部更新都会被丢掉，编辑器和磁盘不一致
          if (fromA < from || toA > to) {
            other = true;
            return;
          }
          const before = parseAt(oldDoc, from, to);
          const nf = tr.changes.mapPos(from, -1);
          const nt = tr.changes.mapPos(to, 1);
          const after = parseAt(newDoc, nf, nt);
          // 前面的缩进、引用的 > 变了就不是重排：丢掉的话，外部只改了它们时编辑器和磁盘就不一致
          if (before && after && before.prefix === after.prefix && sameTable(before.table, after.table)) reformat = true;
          else other = true;
        });
        if (!inTable) other = true;
      });
      if (reformat && !other) return [];
      return tr;
    }),
  );
  /**
   * 搜索跳进了表格，在对应那张表里把那一处标出来（#15）：
   * - 在文件中查找（⌘F）不动选区，只给当前这一处加一个 obsidian-search-match-highlight 装饰：查找框开着时在表格范围里找它；
   * - 全局搜索点进来是把选区放到那里（随后被挪出表格）：看 revealEffect。
   * 当前这一处挪到表格外面、选区换到别处，就去掉
   */
  let shown = "";
  // 标出来的是查找框的当前这一处：查找框关了（Esc、点 ×）就去掉
  let fromBar = false;
  clearSearchMark();
  const revealListener = EditorView.updateListener.of((u) => {
    let hit: { tableFrom: number; from: number; to: number } | null = null;
    for (const tr of u.transactions) for (const e of tr.effects) if (e.is(revealEffect)) hit = e.value;
    const bar = findBarOpen(u.view);
    if (!hit) hit = findBarMatch(u.view, u.state.field(field, false));
    if (!hit) {
      if (shown && (u.selectionSet || u.docChanged || bar || fromBar)) {
        shown = "";
        clearSearchMark();
      }
      return;
    }
    const key = `${hit.from}:${hit.to}`;
    if (key === shown && !u.docChanged) return;
    shown = key;
    fromBar = bar;
    const where = cellOfRange(u.state.doc, hit.tableFrom, hit.from, hit.to);
    if (!where) return;
    const view = u.view;
    const at = hit.tableFrom;
    // 等这次更新画完（表格可能刚滚进视野、才建出来）
    view.dom.win.requestAnimationFrame(() => {
      let node: Node | null = null;
      try {
        node = view.domAtPos(at + 1).node;
      } catch {
        return;
      }
      const el = node.instanceOf(HTMLElement) ? node : node.parentElement;
      const wrap: (HTMLElement & { ggtEditor?: TableEditor }) | null = el?.closest(".ggt-lp") ?? el?.querySelector(".ggt-lp") ?? null;
      wrap?.ggtEditor?.showMatch(where.r, where.c, where.text, where.k);
    });
  });
  const rowListener = EditorView.updateListener.of((u) => {
    let hit: { tableFrom: number; pos: number } | null = null;
    for (const tr of u.transactions) for (const e of tr.effects) if (e.is(rowEffect)) hit = e.value;
    if (!hit) return;
    const { tableFrom, pos } = hit;
    const doc = u.state.doc;
    const idx = doc.lineAt(pos).number - doc.lineAt(tableFrom).number;
    const r = idx <= 1 ? 0 : idx - 1;
    const view = u.view;
    // 等这次更新画完；表格不在视野里（还没建出来）就先把表格开头滚过来，再找那一行
    view.dom.win.requestAnimationFrame(() => {
      if (scrollRowIntoView(view, tableFrom, r)) return;
      view.dispatch({ effects: EditorView.scrollIntoView(tableFrom, { y: "start" }) });
      view.dom.win.requestAnimationFrame(() => view.dom.win.requestAnimationFrame(() => scrollRowIntoView(view, tableFrom, r)));
    });
  });
  /**
   * Obsidian 自己的表格格子编辑器（editorComponent.tableCell）有时在后台开着：比如文件被外部改写、
   * 光标恰好在表格附近。它藏在我们接管的表格后面看不见，却会接走正文里按的回车，
   * 把整张表按它的格式重排（补空格、插 <br>）还把光标拽进表格。表格都归我们管时，看到它开着就关掉。
   * 有我们没接管的原生表格还在（.cm-table-widget）就不动，那可能是用户正在编辑的格子
   */
  const nativeCellListener = EditorView.updateListener.of((u) => {
    const deco = u.state.field(field, false);
    if (!deco || deco.size === 0) return;
    const native = (u.state.field(editorInfoField, false)?.editor as { editorComponent?: { tableCell?: unknown; destroyTableCell?: () => void } } | undefined)?.editorComponent;
    if (!native?.tableCell) return;
    const view = u.view;
    // 不能在这次更新里改编辑器，等它结束
    queueMicrotask(() => {
      if (!native.tableCell || view.dom.querySelector(".cm-table-widget")) return;
      try {
        native.destroyTableCell?.();
      } catch (e) {
        console.error("gogoga-table: close native table cell failed", e);
      }
    });
  });
  const captionSync = EditorState.transactionFilter.of((tr) => (factory.enabled() ? syncCaptions(tr) : tr));
  // 居中时表标题、表注跟着表格边框走（cap-align.ts）：改了字、换了行、滚出新的一屏，那几行可能换了，重新量
  const capAlign = EditorView.updateListener.of((u) => {
    if (factory.enabled() && (u.docChanged || u.geometryChanged || u.viewportChanged)) queueAlign(u.view.contentDOM);
  });
  /**
   * 表格下一行的行首按 Backspace：编辑器默认会把这一行接到表格最后一行（或注释）后面，改坏表格。
   * 改成像 Notion 删块：先把整张表选中（标红），再按一次 Backspace 删表（B 站反馈「删除表格蛮麻烦」）
   */
  /** 光标在表格下一行行首按 Backspace、上一行行尾按 Delete：选中整张表（标红），再按一次删表 */
  const selectTableBeside = (view: EditorView, back: boolean): boolean => {
    if (!factory.enabled() || !view.state.field(editorLivePreviewField, false)) return false;
    const sel = view.state.selection;
    if (sel.ranges.length !== 1 || !sel.main.empty) return false;
    const doc = view.state.doc;
    const line = doc.lineAt(sel.main.head);
    if (sel.main.head !== (back ? line.from : line.to)) return false;
    // 行号 0 起：Backspace 找结束在这一行前面的表格（stop 是表格块后面那一行），Delete 找从下一行开始的
    const n = line.number - 1;
    const block = findTables(docLines(doc), { quotes: true }).find((b) => (back ? b.stop === n : b.start === n + 1));
    if (!block) return false;
    const tableFrom = doc.line(block.start + 1).from;
    for (const el of Array.from(view.contentDOM.querySelectorAll<HTMLElement>(".ggt-lp"))) {
      const at = blockAt(view, el);
      if (!at || at.from !== tableFrom) continue;
      (el as HTMLElement & { ggtEditor?: TableEditor }).ggtEditor?.selectWhole(true);
      return true;
    }
    // 表格还没画出来：也别让默认的删除把这一行和表格接到一起、改坏表格
    return true;
  };
  /**
   * 编辑器默认会把表格下一行接到表格最后一行（或注释）后面、把上一行接上表头，改坏表格。
   * 改成像 Notion 删块：先选中整张表，再按一次删表（B 站反馈「删除表格蛮麻烦」）
   */
  const deleteBeside = Prec.highest(
    keymap.of([
      { key: "Backspace", run: (view) => selectTableBeside(view, true) },
      { key: "Delete", run: (view) => selectTableBeside(view, false) },
    ]),
  );
  return [field, keepCursorOut, blockReformat, revealListener, rowListener, nativeCellListener, captionSync, capInsetField, capAlign, deleteBeside];
}

/** 文档里 [from, to] 这几行当成一张表解析，连同每行前面的缩进和 >（解析不了返回 null） */
function parseAt(doc: Text, from: number, to: number): { table: Table; prefix: string } | null {
  const a = doc.lineAt(Math.max(0, Math.min(from, doc.length))).number;
  const b = doc.lineAt(Math.max(0, Math.min(to, doc.length))).number;
  const lines: string[] = [];
  const prefixes: string[] = [];
  // 列表里、引用里的表格每行前面有缩进和 >：去掉再解析
  for (let i = a; i <= b; i++) {
    const text = doc.line(i).text;
    const prefix = linePrefix(text);
    prefixes.push(prefix);
    lines.push(text.slice(prefix.length));
  }
  const table = parseTable(lines, null);
  return table && { table, prefix: prefixes.join("\n") };
}
