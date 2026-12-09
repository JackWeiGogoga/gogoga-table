/**
 * 冻结多列（freeze 写列数）、行高（rh，按行号记）、文字截断（trunc，按列记）、选区统计（rangeStats）：
 * 读写、坏值丢掉、插删挪行列时跟着走、截取一片时跟着平移
 */
import assert from "node:assert/strict";
import test from "node:test";
import { findTables } from "../../src/core/find";
import {
  deleteCol,
  deleteRow,
  duplicateCol,
  duplicateRow,
  frozenCols,
  insertCol,
  insertRow,
  moveRow,
  rangeStats,
  rowHeightOf,
  setColType,
  setFreeze,
  setRowHeight,
  setTableLook,
  setTrunc,
  sortRows,
  subTable,
  truncOf,
} from "../../src/core/ops";
import { parseMetaLine, parseTable, serializeBlock, type Table } from "../../src/core/table";

const SRC = `| 名称 | A | B | C |
| --- | --- | --- | --- |
| 一 | 1 | 10 | x |
| 二 | 2 | 20 | y |
| 三 | 3 | 30 | z |
| 四 | 4 | 40 | w |`;
const load = (md = SRC): Table => {
  const lines = md.split("\n");
  const b = findTables(lines)[0];
  return parseTable(lines.slice(b.start, b.end), b.meta)!;
};
const out = (t: Table) => serializeBlock(t, []).join("\n");

test("读：freeze 认正整数，rh 认行号键和数，trunc 认 1；坏的丢掉", () => {
  const m = parseMetaLine('<!-- gogoga-table: {"freeze":3,"rh":{"2":60,"x":5,"0":40,"3":"a","4":5,"5":99999},"trunc":[null,1,2,true]} -->')!;
  assert.equal(m.freeze, 3);
  // 太矮、太高的按范围收进来
  assert.deepEqual(m.rh, { "2": 60, "4": 20, "5": 2000 });
  assert.deepEqual(m.trunc, [null, 1, null, null]);
  for (const bad of ['{"freeze":0}', '{"freeze":1.5}', '{"freeze":"2"}', '{"freeze":true}']) assert.equal(parseMetaLine(`<!-- gogoga-table: ${bad} -->`)?.freeze, undefined, bad);
  assert.equal(parseMetaLine('<!-- gogoga-table: {"rh":[60]} -->')?.rh, undefined);
  assert.equal(parseMetaLine('<!-- gogoga-table: {"trunc":[0,null]} -->')?.trunc, undefined);
});

test("写：设了才写，去掉后注释里不留空的键；表格本身还是普通 GFM", () => {
  let t = load();
  t = setFreeze(t, 2);
  t = setRowHeight(t, [2], 56);
  t = setTrunc(t, [1], true);
  const md = out(t);
  assert.ok(md.includes('"freeze":2'));
  assert.ok(md.includes('"rh":{"3":56}'));
  assert.ok(md.includes('"trunc":[null,1]'));
  assert.ok(md.startsWith("| 名称 | A | B | C |\n| --- | --- | --- | --- |\n| 一 | 1 | 10 | x |"));
  // 读回来一样
  const back = load(md);
  assert.equal(back.meta.freeze, 2);
  assert.equal(rowHeightOf(back, 2), 56);
  assert.equal(truncOf(back, 1), true);
  t = setFreeze(setRowHeight(setTrunc(t, [1], false), [2], null), null);
  assert.ok(!out(t).includes("<!--"), out(t));
});

test("冻结：最后一列不能冻结，写多了按「除了最后一列」算；标题列开关和它配合", () => {
  const t = load();
  assert.equal(frozenCols(t), 0);
  assert.equal(setFreeze(t, 9).meta.freeze, 3);
  assert.equal(frozenCols({ ...t, meta: { freeze: 10 } }), 3);
  assert.equal(setFreeze(t, 0).meta.freeze, undefined);
  const two = setFreeze(t, 2);
  assert.equal(setFreeze(two, 2), two);
  // 冻结不再要求标题列开着
  assert.equal(frozenCols(two), 2);
  // 关标题列：只去掉「冻结标题列」（1 列），冻结了好几列的不动
  const hc = setTableLook(setTableLook(t, { headerCol: true }), { freeze: true });
  assert.equal(hc.meta.freeze, 1);
  assert.equal(setTableLook(hc, { headerCol: false }).meta.freeze, undefined);
  const hc3 = setFreeze(hc, 3);
  assert.equal(setTableLook(hc3, { headerCol: false }).meta.freeze, 3);
  // 删到只剩冻结的列：实际冻结数跟着收
  let n = setFreeze(t, 3);
  n = deleteCol(n, 3);
  assert.equal(frozenCols(n), 2);
});

test("行高跟着行走：插入、删除、挪动、排序、复制行", () => {
  let t = setRowHeight(load(), [2], 50); // 第 3 行（二）
  t = setRowHeight(t, [0], 40); // 表头
  assert.deepEqual(insertRow(t, 1).meta.rh, { "1": 40, "4": 50 });
  assert.deepEqual(insertRow(t, 3).meta.rh, { "1": 40, "3": 50 });
  assert.deepEqual(deleteRow(t, 2).meta.rh, { "1": 40 });
  assert.deepEqual(deleteRow(t, 1).meta.rh, { "1": 40, "2": 50 });
  assert.deepEqual(moveRow(t, 2, 4).meta.rh, { "1": 40, "5": 50 });
  // 倒序排（四三二一）：二从第 3 行排到第 4 行
  const s = sortRows(t, 1, true);
  assert.equal(s.cells[3][0], "二");
  assert.deepEqual(s.meta.rh, { "1": 40, "4": 50 });
  const d = duplicateRow(t, 2);
  assert.equal(d.cells[3][0], "二");
  assert.deepEqual(d.meta.rh, { "1": 40, "3": 50, "4": 50 });
  // 删掉唯一的表头行：下一行变表头，行高跟着上去
  assert.deepEqual(deleteRow(t, 0).meta.rh, { "2": 50 });
});

test("截断跟着列走：插入、删除、复制列；截取一片时行高、截断、冻结一起平移", () => {
  const t = setFreeze(setRowHeight(setTrunc(load(), [2], true), [3], 70), 2);
  assert.deepEqual(insertCol(t, 0).meta.trunc, [null, null, null, 1, null]);
  assert.ok(!deleteCol(t, 2).meta.trunc?.some(Boolean));
  assert.deepEqual(duplicateCol(t, 2).meta.trunc, [null, null, 1, 1, null]);
  const a = subTable(t, { r1: 2, c1: 0, r2: 4, c2: 2 });
  assert.deepEqual(a.meta.rh, { "2": 70 });
  assert.deepEqual(a.meta.trunc, [null, null, 1]);
  assert.equal(a.meta.freeze, 2);
  const b = subTable(t, { r1: 0, c1: 1, r2: 2, c2: 3 });
  assert.equal(b.meta.rh, undefined);
  assert.equal(b.meta.freeze, undefined);
  assert.deepEqual(b.meta.trunc, [null, 1, null]);
  const c = subTable(t, { r1: 0, c1: 0, r2: 4, c2: 0 });
  assert.equal(c.meta.freeze, 1);
});

test("选区统计：求和、平均、计数、最大、最小，同一列里的几行（小红书反馈的用法）", () => {
  const t = load();
  const col = (c: number, rows: number[]) => rows.map((r) => ({ r, c }));
  const a = rangeStats(t, col(1, [1, 2, 3, 4]));
  assert.deepEqual(a, { count: 4, nums: 4, sum: "10", avg: "2.50", min: "1", max: "4" });
  const b = rangeStats(t, col(1, [3, 4]));
  assert.equal(b.sum, "7");
  // 文字、空格子：计数算不空的，数只算读得出的
  const c = rangeStats(t, [...col(3, [1, 2]), ...col(2, [1])]);
  assert.deepEqual(c, { count: 3, nums: 1, sum: "10", avg: "10", min: "10", max: "10" });
  assert.equal(rangeStats(t, col(3, [1, 2])).nums, 0);
  assert.equal(rangeStats(t, col(0, [0])).sum, "");
});

test("选区统计：小数位、百分数、千分位和货币；整列是数字列时按它的格式写", () => {
  const md = `| 项 | 金额 | 比例 |
| --- | --- | --- |
| a | ¥1,200.5 | 10% |
| b | 300 | 15.5% |`;
  const t = load(md);
  const s = rangeStats(t, [
    { r: 1, c: 1 },
    { r: 2, c: 1 },
  ]);
  assert.equal(s.sum, "1500.5");
  const p = rangeStats(t, [
    { r: 1, c: 2 },
    { r: 2, c: 2 },
  ]);
  assert.equal(p.sum, "25.5%");
  const typed = setColType(t, 1, { t: "num", g: 1, u: "¥", d: 2 });
  const q = rangeStats(typed, [
    { r: 1, c: 1 },
    { r: 2, c: 1 },
  ]);
  assert.equal(q.sum, "¥1,500.50");
});
