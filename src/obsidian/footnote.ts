/**
 * 格子里的脚注（gogoga-table#27）：格子是一格一格单独渲染的，看不到笔记底下的脚注定义，
 * `[^1]` 渲染成普通的「1」，`^[…]` 在格子里多出一个脚注列表、编号还从 1 算起。
 * 渲染前把它们换成上标，编号按整篇笔记的顺序算（和阅读视图一样：引用按第一次出现编号，没有定义的不算脚注；
 * 行内脚注每处一个号）。悬停时的内容不写进上标，悬停那一刻再取最新的（见 host.ts 的 footnotePopover）
 */

export interface FootnoteIndex {
  /** 有定义的脚注 id → 编号 */
  ref: Map<string, number>;
  /** 行内脚注，按出现顺序 */
  inline: { text: string; n: number }[];
  /** 脚注 id → 定义的文字（第一行） */
  def: Map<string, string>;
  /** 脚注 id → 定义在第几行（0 起） */
  defLine: Map<string, number>;
  /** 有定义的脚注 id → 每次引用在第几行（0 起，按出现顺序）：算 Obsidian 给第几次引用起的 id（fnref-1-2） */
  occ: Map<string, number[]>;
}

const DEF_RE = /^ {0,3}\[\^([^\]\s]+)\]:[ \t]?(.*)$/;
// 引用 [^id]（后面不是冒号）或行内 ^[…]（里面可以有一层方括号或双链）
const MARK_RE = /\[\^([^\]\s]+)\](?!:)|\^\[((?:[^[\]\n]|\[\[[^\]\n]*\]\]|\[[^\]\n]*\])*)\]/g;
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;

/** 行内代码里的内容换成空格（长度不变），里面的 [^1] 不算脚注 */
function blankCode(line: string): string {
  return line.replace(/(`+)([\s\S]*?)\1/g, (m) => " ".repeat(m.length));
}

export function hasFootnote(md: string): boolean {
  return md.includes("[^") || md.includes("^[");
}

export function footnoteIndex(doc: string): FootnoteIndex {
  const lines = doc.split("\n");
  const def = new Map<string, string>();
  const defLine = new Map<string, number>();
  const body: [number, string][] = [];
  let fence: string | null = null;
  lines.forEach((line, i) => {
    const f = FENCE_RE.exec(line);
    if (fence) {
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
      return;
    }
    if (f) {
      fence = f[1];
      return;
    }
    const d = DEF_RE.exec(line);
    if (d) {
      if (!def.has(d[1])) {
        def.set(d[1], d[2].trim());
        defLine.set(d[1], i);
      }
      return;
    }
    body.push([i, blankCode(line)]);
  });
  const ref = new Map<string, number>();
  const occ = new Map<string, number[]>();
  const inline: { text: string; n: number }[] = [];
  let n = 0;
  for (const [i, line] of body) {
    for (const m of line.matchAll(MARK_RE)) {
      if (m[1] !== undefined) {
        if (!def.has(m[1])) continue;
        if (!ref.has(m[1])) ref.set(m[1], ++n);
        const list = occ.get(m[1]) ?? [];
        list.push(i);
        occ.set(m[1], list);
      } else inline.push({ text: m[2], n: ++n });
    }
  }
  return { ref, inline, def, defLine, occ };
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function sup(n: number | string, attrs: string): string {
  return `<sup class="footnote-ref ggt-fn" data-fn="${n}"${attrs}><a class="footnote-link">[${n}]</a></sup>`;
}

/**
 * 脚注 id 的完整定义（悬停浮窗用）：第一行冒号后面的，加上后面缩进的续行（中间可以隔空行），去掉缩进。
 * 不在代码块里找；没有这个定义返回 null
 */
export function footnoteDef(doc: string, id: string): string | null {
  const line = footnoteIndex(doc).defLine.get(id);
  if (line === undefined) return null;
  const lines = doc.split("\n");
  const out = [DEF_RE.exec(lines[line])?.[2] ?? ""];
  for (let i = line + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^(?: {4}|\t)/.test(l)) out.push(l.replace(/^(?: {4}|\t)/, ""));
    else if (!l.trim() && /^(?: {4}|\t)\S/.test(lines.slice(i + 1).find((x) => x.trim()) ?? "")) out.push("");
    else break;
  }
  return out.join("\n").trim();
}

/** 格子的 Markdown 里的脚注换成上标；行内代码里的不动，没有定义的引用照原样留着 */
export function markFootnotes(md: string, idx: FootnoteIndex): string {
  const code = blankCode(md);
  const used = new Set<number>();
  let out = "";
  let last = 0;
  for (const m of code.matchAll(MARK_RE)) {
    const at = m.index ?? 0;
    let html: string | null = null;
    if (m[1] !== undefined) {
      const n = idx.ref.get(m[1]);
      if (n !== undefined) html = sup(n, ` data-fn-id="${esc(m[1])}"`);
    } else {
      // 同样文字的行内脚注可能有好几处：按顺序取还没用过的那个号
      const hit = idx.inline.find((x) => x.text === m[2] && !used.has(x.n));
      if (hit) used.add(hit.n);
      html = sup(hit ? hit.n : "*", ` data-fn-text="${esc(m[2])}"`);
    }
    if (html === null) continue;
    out += md.slice(last, at) + html;
    last = at + m[0].length;
  }
  return last === 0 ? md : out + md.slice(last);
}

/** 新脚注用的编号：笔记里已有的纯数字脚注 id（定义和引用）里最大的加一，和 Obsidian 的「插入脚注」一样 */
export function nextFootnoteId(doc: string): string {
  const idx = footnoteIndex(doc);
  let max = 0;
  for (const id of [...idx.def.keys(), ...idx.ref.keys()]) if (/^\d+$/.test(id)) max = Math.max(max, Number(id));
  for (const m of doc.matchAll(/\[\^(\d+)\]/g)) max = Math.max(max, Number(m[1]));
  return String(max + 1);
}

/**
 * 格子里的上标补上和 Obsidian 一样的 id、链接（#27 导出 PDF）：上标 id = fnref-编号[-第几次引用]-docId，
 * 链接 = #fn-编号-docId（底下脚注列表那一条）。PDF 里没有脚本，只认这种真链接；阅读视图里 ↩ 也由 Obsidian 自己跳回来。
 * start 是这张表在笔记里的第一行（0 起）：前面引用过几次，格子里的接着往后数
 */
export function anchorFootnotes(el: HTMLElement, idx: FootnoteIndex, start: number, docId: string): void {
  const seen = new Map<string, number>();
  for (const sup of Array.from(el.querySelectorAll<HTMLElement>(".ggt-cell .ggt-fn"))) {
    const n = Number(sup.dataset.fn);
    if (!Number.isFinite(n)) continue;
    const id = sup.dataset.fnId;
    let k = 0;
    if (id !== undefined) {
      if (!seen.has(id)) seen.set(id, (idx.occ.get(id) ?? []).filter((l) => l < start).length);
      k = seen.get(id)!;
      seen.set(id, k + 1);
    }
    const ref = `fnref-${n}${k ? `-${k}` : ""}-${docId}`;
    sup.id = ref;
    sup.setAttribute("data-footnote-id", ref);
    sup.querySelector("a.footnote-link")?.setAttribute("href", `#fn-${n}-${docId}`);
  }
}
