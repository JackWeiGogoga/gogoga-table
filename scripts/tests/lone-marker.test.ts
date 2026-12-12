/** 格子里一整行只有 # - * > 1. --- 这类符号：渲染前加反斜杠，照原样显示（B 站 你要相信光哑） */
import assert from "node:assert/strict";
import test from "node:test";
import { literalMarkers } from "../../src/editor/editor";

test("单独的符号加转义", () => {
  const cases: [string, string][] = [
    ["#", "\\#"], ["###", "\\###"], ["-", "\\-"], ["*", "\\*"], ["+", "\\+"], [">", "\\>"], [">>", "\\>>"],
    ["1.", "1\\."], ["2)", "2\\)"], ["---", "\\---"], ["***", "\\***"], ["* * *", "\\* * *"], ["--", "\\--"], ["===", "\\==="],
    ["  -  ", "  \\-"],
  ];
  for (const [a, b] of cases) assert.equal(literalMarkers(a), b, a);
});

test("多行里只转那一行；标题下面的 --- 不会变成大标题", () => {
  assert.equal(literalMarkers("标题\n---"), "标题\n\\---");
  assert.equal(literalMarkers("上面\n-\n下面"), "上面\n\\-\n下面");
});

test("正常的写法不动", () => {
  for (const s of ["- 列表", "# 标题", "> 引用", "1. 第一", "#标签", "**粗**", "-5", "1.5", "a - b", "正文", "", "- [ ] 待办", "```\n-\n```"])
    assert.equal(literalMarkers(s), s, s);
});
