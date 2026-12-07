import { test } from "node:test";
import assert from "node:assert/strict";
import { capHash, captionLines, setCaption } from "../../src/core/caption";
import { findTables } from "../../src/core/find";

// 表标题、表注（ZhangLe、大脑袋范同学）：普通一行字 + 注释里记指纹
const L = (s: string) => s.split("\n");
const T = "| 月份 | 金额 |\n| --- | --- |\n| 1 月 | 100 |";
const first = (lines: string[]) => findTables(lines)[0];

test("加表标题：表格上面一行字、空一行，注释里记指纹；选中标题那一行", () => {
  const lines = L(`开头\n\n${T}\n\n正文`);
  const r = setCaption(lines, first(lines), "title", true, "表标题")!;
  assert.deepEqual(r.lines, L(`开头\n\n表标题\n\n${T}\n<!-- gogoga-table: {"title":"${capHash("表标题")}"} -->\n\n正文`));
  assert.equal(r.lines[r.select!], "表标题");
  assert.equal(captionLines(r.lines, first(r.lines)).title, 2);
});

test("表格紧贴在标题行下面：标题前面补空行", () => {
  const lines = L(`# 小节\n${T}`);
  const r = setCaption(lines, first(lines), "title", true, "表标题")!;
  assert.deepEqual(r.lines.slice(0, 4), ["# 小节", "", "表标题", ""]);
});

test("加表注：紧贴在注释下面；注释下面原来紧贴着字时表注后面空一行", () => {
  const lines = L(`${T}\n<!-- gogoga-table: {"w":[100]} -->\n紧贴的字`);
  const r = setCaption(lines, first(lines), "note", true, "表注")!;
  assert.deepEqual(r.lines, L(`${T}\n<!-- gogoga-table: {"w":[100],"note":"${capHash("表注")}"} -->\n表注\n\n紧贴的字`));
  assert.equal(r.lines[r.select!], "表注");
  assert.equal(captionLines(r.lines, first(r.lines)).note, 4);
});

test("去掉：连同那一行字删掉，另一种留着；都去掉时注释也去掉", () => {
  const h1 = capHash("表 1 销售"), h2 = capHash("来源：财务");
  const lines = L(`开头\n\n表 1 销售\n\n${T}\n<!-- gogoga-table: {"title":"${h1}","note":"${h2}"} -->\n来源：财务\n\n正文`);
  const a = setCaption(lines, first(lines), "title", false, "")!;
  assert.deepEqual(a.lines, L(`开头\n\n${T}\n<!-- gogoga-table: {"note":"${h2}"} -->\n来源：财务\n\n正文`));
  const b = setCaption(a.lines, first(a.lines), "note", false, "")!;
  assert.deepEqual(b.lines, L(`开头\n\n${T}\n\n正文`));
});

test("指纹对不上不算：标题那行连同空行被删了，上面的正文不会被当成标题、也不会被删", () => {
  const lines = L(`一段正文\n\n${T}\n<!-- gogoga-table: {"title":"${capHash("表标题")}"} -->`);
  assert.equal(captionLines(lines, first(lines)).title, null);
  assert.equal(setCaption(lines, first(lines), "title", false, ""), null);
});

test("标题那行上面紧贴着别的字（是一段话的最后一行）：不算", () => {
  const lines = L(`上一行\n表标题\n\n${T}\n<!-- gogoga-table: {"title":"${capHash("表标题")}"} -->`);
  assert.equal(captionLines(lines, first(lines)).title, null);
});

test("列表、引用里的表格不给加", () => {
  const lines = L(`- 一项\n\n\t${T.split("\n").join("\n\t")}`);
  const b = first(lines);
  assert.ok(b && b.owner !== null);
  assert.equal(setCaption(lines, b, "title", true, "表标题"), null);
});

// B 站 ZhangLe 2026-12-07：表注能写多行（紧贴注释下面的一整段），指纹记整段
test("多行表注：紧贴注释下面的一整段都算，noteEnd 是最后一行", () => {
  const h = capHash("来源：财务\n单位：万元");
  const lines = L(`${T}\n<!-- gogoga-table: {"note":"${h}"} -->\n来源：财务\n单位：万元\n\n正文`);
  const c = captionLines(lines, first(lines));
  assert.equal(c.note, 4);
  assert.equal(c.noteEnd, 5);
});

test("老笔记：表注下面紧贴着别的字，指纹只对得上第一行：只算第一行", () => {
  const lines = L(`${T}\n<!-- gogoga-table: {"note":"${capHash("来源：财务")}"} -->\n来源：财务\n紧贴的字`);
  const c = captionLines(lines, first(lines));
  assert.equal(c.note, 4);
  assert.equal(c.noteEnd, 4);
});

test("去掉多行表注：整段一起删", () => {
  const h = capHash("来源：财务\n单位：万元");
  const lines = L(`${T}\n<!-- gogoga-table: {"note":"${h}"} -->\n来源：财务\n单位：万元\n\n正文`);
  const r = setCaption(lines, first(lines), "note", false, "")!;
  assert.deepEqual(r.lines, L(`${T}\n\n正文`));
});
