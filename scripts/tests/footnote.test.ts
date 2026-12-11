import assert from "node:assert/strict";
import test from "node:test";
import { footnoteDef, footnoteIndex, hasFootnote, markFootnotes, nextFootnoteId } from "../../src/obsidian/footnote";

const DOC = [
  "正文[^a]。",
  "",
  "| 名 | 说明 |",
  "| --- | --- |",
  "| 甲 | 引用[^1]，再引用[^a] |",
  "| 乙 | 行内^[这是行内的] |",
  "| 丙 | 没定义[^x]，代码 `[^1]` |",
  "",
  "```",
  "[^1] 代码块里不算",
  "```",
  "[^1]: 第一条",
  "[^a]: 正文脚注",
].join("\n");

test("编号按整篇的顺序：引用按第一次出现，没定义的不算，行内每处一个号，代码里的不算", () => {
  const idx = footnoteIndex(DOC);
  assert.deepEqual([...idx.ref], [["a", 1], ["1", 2]]);
  assert.deepEqual(idx.inline, [{ text: "这是行内的", n: 3 }]);
  assert.equal(idx.def.get("1"), "第一条");
  assert.equal(idx.defLine.get("a"), 12);
});

test("格子里的脚注换成上标，悬停显示内容", () => {
  const idx = footnoteIndex(DOC);
  const out = markFootnotes("引用[^1]，再引用[^a]", idx);
  assert.match(out, /^引用<sup class="footnote-ref ggt-fn" data-fn="2" data-fn-id="1"><a class="footnote-link">\[2\]<\/a><\/sup>，再引用<sup[^>]*data-fn="1"/);
  const inl = markFootnotes("行内^[这是行内的]", idx);
  assert.match(inl, /data-fn="3"[^>]*data-fn-text="这是行内的">.*\[3\]/);
});

test("没定义的引用、行内代码里的照原样留着", () => {
  const idx = footnoteIndex(DOC);
  assert.equal(markFootnotes("没定义[^x]，代码 `[^1]`", idx), "没定义[^x]，代码 `[^1]`");
  assert.equal(markFootnotes("没有脚注", idx), "没有脚注");
  assert.equal(hasFootnote("a^b"), false);
});

test("提示里的引号、尖括号转义；行内脚注里可以有双链", () => {
  const idx = footnoteIndex('x^[见 [[笔记]] 和 "<b>"]');
  assert.deepEqual(idx.inline, [{ text: '见 [[笔记]] 和 "<b>"', n: 1 }]);
  assert.match(markFootnotes('^[见 [[笔记]] 和 "<b>"]', idx), /data-fn-text="见 \[\[笔记\]\] 和 &quot;&lt;b&gt;&quot;"/);
});

test("完整定义：第一行加上缩进的续行（可以隔空行），去掉缩进；代码块里的不算", () => {
  const doc = "正文[^a]\n\n[^a]: 第一行 **粗**\n    第二行\n\n    第三段\n下一段\n\n```\n[^b]: 代码里\n```\n[^c]: 单行";
  assert.equal(footnoteDef(doc, "a"), "第一行 **粗**\n第二行\n\n第三段");
  assert.equal(footnoteDef(doc, "c"), "单行");
  assert.equal(footnoteDef(doc, "b"), null);
  assert.equal(footnoteDef(doc, "x"), null);
});

test("新脚注编号：已有纯数字 id 里最大的加一，字母 id 不算", () => {
  assert.equal(nextFootnoteId("正文[^a]\n\n[^a]: x\n"), "1");
  assert.equal(nextFootnoteId("一[^1] 二[^3]\n\n[^1]: x\n[^3]: y\n"), "4");
  assert.equal(nextFootnoteId("格子[^7]，还没写定义\n"), "8");
});

test("引用位置：同一个脚注每次引用在第几行，代码块和定义行不算", () => {
  const idx = footnoteIndex("a[^x]\n```\n[^x]\n```\n| b[^x] | c[^x] |\n\n[^x]: 定义\n");
  assert.deepEqual(idx.occ.get("x"), [0, 4, 4]);
});
