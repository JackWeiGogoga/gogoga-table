/** #24 表格里搜索、只显示匹配的行 */
import assert from "node:assert/strict";
import test from "node:test";
import { editCell, insertRow, mergeCells, setCalc, sortRows } from "../../src/core/ops";
import { filterRows, safeWhileFiltered, searchText } from "../../src/core/rowfilter";
import { parseTable } from "../../src/core/table";

const md = (rows: string[][]) => [`| ${rows[0].join(" | ")} |`, `| ${rows[0].map(() => "---").join(" | ")} |`, ...rows.slice(1).map((r) => `| ${r.join(" | ")} |`)];
const tb = (rows: string[][]) => {
  const t = parseTable(md(rows));
  assert.ok(t);
  return t;
};
const T = () =>
  tb([
    ["名称", "状态", "备注"],
    ["苹果", "进行中", "**红色** 水果"],
    ["香蕉", "完成", "[[黄色笔记|黄色]]"],
    ["Cherry", "完成", "[官网](https://cherry.example)"],
    ["土豆", "待办", "%%藏起来的字%%"],
  ]);

test("空的搜索不筛选", () => {
  assert.equal(filterRows(T(), ""), null);
  assert.equal(filterRows(T(), "   "), null);
});

test("任意一列包含就显示，表头一直在，不分大小写", () => {
  assert.deepEqual([...filterRows(T(), "完成")!].sort(), [0, 2, 3]);
  assert.deepEqual([...filterRows(T(), "cherry")!].sort(), [0, 3]);
  assert.deepEqual([...filterRows(T(), "没有这个")!], [0]);
});

test("比的是看得见的字：格式标记不算，链接文字、网址、笔记名都算，注释不算", () => {
  assert.deepEqual([...filterRows(T(), "红色 水果")!].sort(), [0, 1]);
  assert.deepEqual([...filterRows(T(), "**")!], [0]);
  assert.deepEqual([...filterRows(T(), "黄色笔记")!].sort(), [0, 2]);
  assert.deepEqual([...filterRows(T(), "官网")!].sort(), [0, 3]);
  assert.deepEqual([...filterRows(T(), "cherry.example")!].sort(), [0, 3]);
  assert.deepEqual([...filterRows(T(), "藏起来")!], [0]);
  assert.equal(searchText("a\\|b<br>c"), "a|b c");
  assert.equal(searchText("%%🔐γ abc 🔐%%"), "");
});

test("合计行一直显示", () => {
  let t = insertRow(T(), 5);
  t = setCalc(t, 1, "count", { sum: "合计", mixed: "合计" });
  const shown = filterRows(t, "苹果")!;
  assert.ok(shown.has(1));
  assert.ok(shown.has(t.cells.length - 1));
  assert.ok(!shown.has(2));
});

test("上下合并的几行一起显示或隐藏", () => {
  const t = mergeCells(T(), { r1: 1, c1: 1, r2: 2, c2: 1 });
  assert.deepEqual([...filterRows(t, "香蕉")!].sort(), [0, 1, 2]);
  assert.deepEqual([...filterRows(t, "苹果")!].sort(), [0, 1, 2]);
  assert.deepEqual([...filterRows(t, "土豆")!].sort(), [0, 4]);
});

test("筛选时只允许改看得见的行", () => {
  const t = T();
  const shown = filterRows(t, "苹果")!;
  assert.equal(safeWhileFiltered(t, editCell(t, 1, 0, "红苹果"), shown), true);
  assert.equal(safeWhileFiltered(t, editCell(t, 2, 0, "改香蕉"), shown), false);
  assert.equal(safeWhileFiltered(t, insertRow(t, 2), shown), false);
  assert.equal(safeWhileFiltered(t, sortRows(t, 0, true, false), shown), false);
});
