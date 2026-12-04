/** 锁定列宽（注释里的 lock）：开关写进注释、读回来、加列删列不丢 */
import assert from "node:assert/strict";
import test from "node:test";
import { findTables } from "../../src/core/find";
import { deleteCol, insertCol, setColLock, setWidth } from "../../src/core/ops";
import { parseTable, serializeBlock, type Table } from "../../src/core/table";

const load = (md: string): Table => {
  const lines = md.split("\n");
  const b = findTables(lines)[0];
  return parseTable(lines.slice(b.start, b.end), b.meta)!;
};
const SRC = "| 名称 | 数量 |\n| --- | --- |\n| 甲 | 1 |";

test("锁定写进注释，解锁去掉；重复开关不变", () => {
  const t = load(SRC);
  const l = setColLock(setWidth(t, 0, 120), true);
  assert.equal(l.meta.lock, 1);
  const out = serializeBlock(l, []).join("\n");
  assert.ok(out.includes('"lock":1') && out.includes("120"));
  assert.equal(setColLock(l, true), l);
  const u = setColLock(l, false);
  assert.equal(u.meta.lock, undefined);
  assert.equal(setColLock(t, false), t);
});

test("读回来认 lock；加列、删列后还锁着", () => {
  const t = load(SRC + '\n<!-- gogoga-table: {"w":[120,80],"lock":1} -->');
  assert.equal(t.meta.lock, 1);
  assert.equal(insertCol(t, 1).meta.lock, 1);
  assert.equal(deleteCol(t, 1).meta.lock, 1);
});
