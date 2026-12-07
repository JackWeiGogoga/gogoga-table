/** 格子里的换行渲染前变成强制换行：开着 Obsidian 的「严格换行」也分行 */
import assert from "node:assert/strict";
import test from "node:test";
import { hardBreaks, keepBlankLines, keepLeadSpaces } from "../../src/editor/editor";

test("每行行尾加两个空格，最后一行不加", () => {
  assert.equal(hardBreaks("一\n二\n三"), "一  \n二  \n三");
  assert.equal(hardBreaks("- 一\n- 二"), "- 一  \n- 二");
});

test("没有换行的原样返回；行尾已有的空格不越加越多", () => {
  assert.equal(hardBreaks("一 "), "一 ");
  assert.equal(hardBreaks("一  \n二"), "一  \n二");
  assert.equal(hardBreaks("一\u00a0\n二"), "一\u00a0  \n二");
});

test("代码块不动，代码块前后的照加", () => {
  assert.equal(hardBreaks("前\n```js\na\n\nb\n```\n后\n尾"), "前  \n```js\na\n\nb\n```\n后  \n尾");
  assert.equal(hardBreaks("~~~\na\n~~~"), "~~~\na\n~~~");
});

test("行尾单个反斜杠本来就是强制换行：不加；两个（显示一个反斜杠）照加", () => {
  assert.equal(hardBreaks("一\\\n二"), "一\\\n二");
  assert.equal(hardBreaks("一\\\\\n二"), "一\\\\  \n二");
});

test("和空行的处理一起用：空行那一行也分行", () => {
  assert.equal(hardBreaks(keepBlankLines("上\n\n下")), "上  \n&nbsp;  \n下");
});

test("空行的处理：开头、末尾的换行也各占一行；没换行的、代码块里的不动", () => {
  assert.equal(keepBlankLines("一"), "一");
  assert.equal(keepBlankLines("一\n二"), "一\n二");
  assert.equal(keepBlankLines("一\n"), "一\n&#8203;");
  assert.equal(keepBlankLines("一\n\n"), "一\n&nbsp;\n&#8203;");
  assert.equal(keepBlankLines("\n一"), "&nbsp;\n一");
  assert.equal(keepBlankLines("```\na\n\nb\n```\n"), "```\na\n\nb\n```\n&#8203;");
  assert.equal(hardBreaks(keepBlankLines("一\n")), "一  \n&#8203;");
});

test("列表、引用后面空一行再写顶格的段落：先断开列表再占位，段落不缩进进上一项", () => {
  assert.equal(keepBlankLines("1. 甲\n2. 乙\n\n计划：\n1h"), "1. 甲\n2. 乙\n\n&nbsp;\n计划：\n1h");
  assert.equal(keepBlankLines("- 知\n  - 1.\n\n计划："), "- 知\n  - 1.\n\n&nbsp;\n计划：");
  assert.equal(keepBlankLines("> 引\n\n正文"), "> 引\n\n&nbsp;\n正文");
  assert.equal(keepBlankLines("- 甲\n\n\n正文"), "- 甲\n\n&nbsp;\n&nbsp;\n正文");
  assert.equal(keepBlankLines("- 甲\n"), "- 甲\n\n&#8203;");
});

test("列表里空一行接着写下一项或缩进的续行：还在列表里，照旧占位", () => {
  assert.equal(keepBlankLines("- 甲\n\n- 乙"), "- 甲\n&nbsp;\n- 乙");
  assert.equal(keepBlankLines("- 甲\n\n  续"), "- 甲\n&nbsp;\n  续");
  // 列表断开以后的普通段落再空行：不再加
  assert.equal(keepBlankLines("- 甲\n\n正文\n\n后文"), "- 甲\n\n&nbsp;\n正文\n&nbsp;\n后文");
});

test("换行后行首的空格换成不换行空格（渲染出来还在）", () => {
  assert.equal(keepLeadSpaces("一\n  二\n\t三"), "一\n&#8203;&nbsp;&nbsp;二\n&#8203;&nbsp;&nbsp;&nbsp;&nbsp;三");
  assert.equal(keepLeadSpaces("  只有一行"), "  只有一行");
  assert.equal(keepLeadSpaces("一\n   \n二"), "一\n   \n二");
});

test("列表的子项、续行和代码块里的缩进不动", () => {
  assert.equal(keepLeadSpaces("- 一\n  - 子项\n  续行"), "- 一\n  - 子项\n  续行");
  assert.equal(keepLeadSpaces("- 一\n顶格续行\n  还是续行"), "- 一\n顶格续行\n  还是续行");
  assert.equal(keepLeadSpaces("- 一\n\n段落\n  缩进"), "- 一\n\n段落\n&#8203;&nbsp;&nbsp;缩进");
  assert.equal(keepLeadSpaces("前\n```\n  代码\n```\n  后"), "前\n```\n  代码\n```\n&#8203;&nbsp;&nbsp;后");
  assert.equal(keepLeadSpaces("> 引用\n  续"), "> 引用\n  续");
});
