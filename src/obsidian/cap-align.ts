/**
 * 设置「表格居中」时，表标题、表注跟着表格的左右边框走（B 站 ZhangLe 2026-12-07：字从表格左边框开始，长的在右边框处换行）。
 * 标题、表注是笔记里的普通字（实时预览的 .cm-line、阅读视图的一段），和表格不在一个元素里，只能量出表格的位置、
 * 给那几行加左右内边距（--ggt-cap-l / --ggt-cap-r，styles.css；实时预览里 Obsidian 把每行的外边距钉死成 0）。不居中、撑满页面宽度、表格比正文宽（退回靠左）时边距是 0。
 * 什么时候量：表格挂上或改设置时（host.ts 的 style）、表格大小变了（拖列宽、窗口变宽窄）、实时预览里改了字（标题、表注的行会换）、
 * 阅读视图里标题、表注那一段画出来时
 */

import { RangeSetBuilder, StateEffect, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";

const CAP = ".ggt-cap-title, .ggt-cap-note";
const HOLDER = ".ggt-lp, .ggt-reading";

/** 标题、表注所在的那一块（实时预览是 .cm-content 的一行，阅读视图是 .markdown-preview-section 下面的一段） */
function blockOf(e: HTMLElement): HTMLElement | null {
  if (e.matches(".cm-line")) return e;
  let b: HTMLElement | null = e;
  while (b && !b.parentElement?.matches(".markdown-preview-section, .markdown-rendered")) b = b.parentElement;
  return b;
}

/** 这块里（或它本身）的表格外层 */
function holderIn(b: Element): HTMLElement | null {
  return b.matches(HOLDER) ? (b as HTMLElement) : b.querySelector<HTMLElement>(HOLDER);
}

/** 标题往下找、表注往上找这张表：中间只隔空行、被藏起来的注释行和别的表注行 */
function tableFor(e: HTMLElement): HTMLElement | null {
  const b = blockOf(e);
  if (!b) return null;
  const down = e.matches(".ggt-cap-title");
  let n = down ? b.nextElementSibling : b.previousElementSibling;
  for (let i = 0; n && i < 60; i++) {
    const h = holderIn(n);
    if (h) return h;
    const skip = !n.textContent?.trim() || (!down && n.matches(CAP)) || (!down && n.querySelector(CAP));
    if (!skip) return null;
    n = down ? n.nextElementSibling : n.previousElementSibling;
  }
  return null;
}

/** 这一行要加的左右边距：表格边框和这一行字的左右边的差 */
function insets(e: HTMLElement, holder: HTMLElement): [number, number] {
  const root = holder.querySelector<HTMLElement>(".ggt");
  const t = root?.querySelector("table");
  if (!holder.classList.contains("ggt-center-host") || !root || !t || root.classList.contains("is-full")) return [0, 0];
  // 边距是内边距、整个换掉这一行原来的左右内边距（styles.css），所以直接拿这一行的外框和表格比
  const er = e.getBoundingClientRect(), tr = t.getBoundingClientRect();
  if (!er.width || !tr.width) return [0, 0];
  const left = er.left, right = er.right;
  return [Math.max(0, Math.round(tr.left - left)), Math.max(0, Math.round(right - tr.right))];
}

/**
 * 实时预览：.cm-line 的属性归 CodeMirror 管（直接改 style 会在下次重画时被清掉），边距要走行装饰的 attributes。
 * 这里单独一个字段，只放「第几行加多少边距」，量好了发一个 effect 换掉；改字时跟着改动挪位置，接着再量一遍
 */
type Inset = { pos: number; l: number; r: number };
const setInsets = StateEffect.define<Inset[]>();
const insetDeco = (l: number, r: number) => Decoration.line({ attributes: { style: `--ggt-cap-l: ${l}px; --ggt-cap-r: ${r}px` } });
const insetField = StateField.define<{ list: Inset[]; deco: DecorationSet }>({
  create: () => ({ list: [], deco: Decoration.none }),
  update(v, tr) {
    for (const e of tr.effects) {
      if (!e.is(setInsets)) continue;
      const list = [...e.value].sort((a, b) => a.pos - b.pos);
      const b = new RangeSetBuilder<Decoration>();
      for (const it of list) b.add(it.pos, it.pos, insetDeco(it.l, it.r));
      return { list, deco: b.finish() };
    }
    if (!tr.docChanged || !v.list.length) return v;
    const list = v.list.map((it) => ({ ...it, pos: tr.changes.mapPos(it.pos) }));
    return { list, deco: v.deco.map(tr.changes) };
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v.deco),
});
export const capInsetField = insetField;

/** 量好这一片里所有标题、表注，再一起写（先读后写，不来回触发排版） */
export function alignCaptionsIn(scope: HTMLElement | null): void {
  if (!scope) return;
  const caps = Array.from(scope.querySelectorAll<HTMLElement>(CAP));
  const view = scope.matches(".cm-content") ? EditorView.findFromDOM(scope) : null;
  if (view) {
    if (!view.state.field(insetField, false)) return;
    const list: Inset[] = [];
    for (const e of caps) {
      const h = tableFor(e);
      const [l, r] = h ? insets(e, h) : [0, 0];
      if (!l && !r) continue;
      let pos: number;
      try {
        pos = view.state.doc.lineAt(view.posAtDOM(e)).from;
      } catch {
        continue;
      }
      list.push({ pos, l, r });
    }
    list.sort((a, b) => a.pos - b.pos);
    const cur = view.state.field(insetField).list;
    const same = cur.length === list.length && cur.every((c, i) => c.pos === list[i].pos && c.l === list[i].l && c.r === list[i].r);
    if (!same) view.dispatch({ effects: setInsets.of(list) });
    return;
  }
  if (!caps.length) return;
  const todo = caps.map((e) => {
    const h = tableFor(e);
    return [e, h ? insets(e, h) : ([0, 0] as [number, number])] as const;
  });
  for (const [e, [l, r]] of todo) {
    if (l || r) {
      e.style.setProperty("--ggt-cap-l", `${l}px`);
      e.style.setProperty("--ggt-cap-r", `${r}px`);
    } else {
      e.style.removeProperty("--ggt-cap-l");
      e.style.removeProperty("--ggt-cap-r");
    }
  }
}

/** 表格所在的那一片（整篇的内容区） */
const scopeOf = (el: Element) => el.closest<HTMLElement>(".cm-content, .markdown-preview-sizer, .markdown-rendered");

const pending = new Set<HTMLElement>();
/** 下一帧量这一片（同一帧里多次只量一次） */
export function queueAlign(el: Element | null): void {
  const s = el && scopeOf(el);
  if (!s || pending.has(s)) return;
  pending.add(s);
  window.requestAnimationFrame(() => {
    pending.delete(s);
    alignCaptionsIn(s);
  });
}

/** 刚画出来、还没挂到页面上的（阅读视图的后处理）：等挂上了再量 */
export function queueAlignAttached(el: HTMLElement, tries = 10): void {
  if (el.isConnected) queueAlign(el);
  else if (tries > 0) window.requestAnimationFrame(() => queueAlignAttached(el, tries - 1));
}

let ro: ResizeObserver | null = null;
const watched = new WeakSet<Element>();
const shown = new WeakSet<Element>();
/** 表格大小、所在区域宽窄变了就重新量 */
export function watchTable(holder: HTMLElement): void {
  queueAlign(holder);
  const root = holder.querySelector(".ggt");
  ro ??= new ResizeObserver((entries) => {
    for (const en of entries) {
      // 表格挂上过、又被拿掉了（关笔记、重画）：不再看它。刚开始看时多半还没挂上（实时预览的部件先画好再放进去），那次不算
      if (en.target.isConnected) {
        shown.add(en.target);
        queueAlign(en.target);
      } else if (shown.has(en.target)) ro!.unobserve(en.target);
    }
  });
  for (const el of [holder, root]) {
    if (el && !watched.has(el)) {
      watched.add(el);
      ro.observe(el);
    }
  }
}
