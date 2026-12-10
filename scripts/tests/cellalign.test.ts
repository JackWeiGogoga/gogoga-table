/**
 * 单格水平对齐（注释里的 al，yan 2026-12-10）：读写、坏值丢掉、和列一样不写、合并格记左上角、
 * 整列 / 整表设对齐时清掉单格的、插删挪行列和复制行列跟着走、截取一片时带上
 */
import assert from "node:assert/strict";
import test from "node:test";
import { alignAll, cellAlignOf, deleteCol, deleteRow, duplicateCol, duplicateRow, insertCol, insertRow, mergeCells, moveRow, setAlign, setCellAlign, sortRows, subTable } from "../../src/core/ops";
import { parseMetaLine, parseTable, serializeTable } from "../../src/core/table";

const SRC = ["| a | b |", "| --- | :---: |", "| 1 | 2 |", "| 3 | 4 |"];
const parse = (meta?: string) => parseTable(SRC, meta ? parseMetaLine(meta) : null)!;
const metaOf = (lines: string[]) => lines.find((l) => l.startsWith("<!-- gogoga-table")) ?? "";

test("设单格对齐写进 al，分隔行的列对齐不变", () => {
  const t = setCellAlign(parse(), [{ r: 0, c: 0 }, { r: 1, c: 1 }], "center");
  // B 列本来就居中：B2 不单独记
  assert.deepEqual(t.meta.al, { A1: "center" });
  assert.equal(cellAlignOf(t, 0, 0), "center");
  assert.equal(cellAlignOf(t, 1, 0), null);
  assert.equal(cellAlignOf(t, 1, 1), "center");
  const out = serializeTable(t);
  assert.equal(out[1], "| --- | :---: |");
  assert.match(metaOf(out), /"al":\{"A1":"center"\}/);
});

test("改回和列一样（列没设时和默认一样）就去掉", () => {
  let t = setCellAlign(parse(), [{ r: 2, c: 1 }], "left");
  assert.deepEqual(t.meta.al, { B3: "left" });
  t = setCellAlign(t, [{ r: 2, c: 1 }], "center");
  assert.equal(metaOf(serializeTable(t)), "");
  // A 列没设、默认居中：设居中不记，设靠左要记
  assert.equal(setCellAlign(parse(), [{ r: 1, c: 0 }], "center", "center").meta.al, undefined);
  assert.deepEqual(setCellAlign(parse(), [{ r: 1, c: 0 }], "left", "center").meta.al, { A2: "left" });
});

test("读注释：只认 left / center / right 和合法坐标", () => {
  const t = parse('<!-- gogoga-table: {"al":{"A1":"center","B2":"middle","ZZ":"left","x1":"right","A3":"right"}} -->');
  assert.deepEqual(t.meta.al, { A1: "center", A3: "right" });
  assert.equal(parse('<!-- gogoga-table: {"al":["center"]} -->').meta.al, undefined);
});

test("合并的格子：记在左上角，点被盖住的位置也一样", () => {
  const m = mergeCells(parse(), { r1: 1, c1: 0, r2: 1, c2: 1 });
  const t = setCellAlign(m, [{ r: 1, c: 1 }], "right");
  assert.deepEqual(t.meta.al, { A2: "right" });
  assert.equal(cellAlignOf(t, 1, 1), "right");
  assert.equal(cellAlignOf(t, 1, 0), "right");
});

test("整列设对齐清掉这一列的单格对齐，整表的全清", () => {
  const t = setCellAlign(parse(), [{ r: 0, c: 0 }, { r: 1, c: 1 }, { r: 2, c: 0 }], "right");
  assert.deepEqual(t.meta.al, { A1: "right", B2: "right", A3: "right" });
  const col = setAlign(t, 0, "center");
  assert.deepEqual(col.meta.al, { B2: "right" });
  // 列对齐已经是这个值也要清（「整列居中」点完整列都居中）
  assert.deepEqual(setAlign(t, 1, "center").meta.al, { A1: "right", A3: "right" });
  assert.equal(alignAll(t, "left").meta.al, undefined);
});

test("插入、删除、挪动、排序行列：单格对齐跟着格子走", () => {
  const t = setCellAlign(parse(), [{ r: 1, c: 1 }], "right");
  assert.deepEqual(insertRow(t, 1).meta.al, { B3: "right" });
  assert.deepEqual(insertCol(t, 0).meta.al, { C2: "right" });
  assert.deepEqual(deleteRow(t, 1).meta.al ?? {}, {});
  assert.deepEqual(deleteCol(t, 0).meta.al, { A2: "right" });
  assert.deepEqual(moveRow(t, 1, 2).meta.al, { B3: "right" });
  assert.deepEqual(sortRows(t, 0, true).meta.al, { B3: "right" });
});

test("复制行列、截取一片：单格对齐一起带上", () => {
  const t = setCellAlign(parse(), [{ r: 1, c: 1 }], "right");
  assert.deepEqual(duplicateRow(t, 1).meta.al, { B2: "right", B3: "right" });
  assert.deepEqual(duplicateCol(t, 1).meta.al, { B2: "right", C2: "right" });
  assert.deepEqual(subTable(t, { r1: 1, c1: 1, r2: 2, c2: 1 }).meta.al, { A1: "right" });
});
