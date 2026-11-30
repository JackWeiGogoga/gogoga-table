/** 格子里的换行渲染前变成强制换行：开着 Obsidian 的「严格换行」也分行 */
import assert from "node:assert/strict";
import test from "node:test";
import { hardBreaks, keepBlankLines } from "../../src/editor/editor";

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
