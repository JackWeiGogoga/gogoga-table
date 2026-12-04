/** 状态列、多选列的选项编辑和预设（#31） */
import assert from "node:assert/strict";
import test from "node:test";
import { findTables } from "../../src/core/find";
import { normalize, optionsOf, setColKind } from "../../src/core/ops";
import { addOption, applyPreset, cleanPresets, moveOption, optionEntries, optionUsage, presetFor, presetFromColumn, presetMatches, recolorOption, removeOption, renameOption, type OptionPreset } from "../../src/core/options";
import { parseTable, serializeBlock, type Table } from "../../src/core/table";

const load = (md: string): Table => {
  const lines = md.split("\n");
  const b = findTables(lines)[0];
  return parseTable(lines.slice(b.start, b.end), b.meta)!;
};
const out = (t: Table) => serializeBlock(t, []).join("\n");

const STATUS = '| 任务 | 状态 |\n| --- | --- |\n| 甲 | 进行中 |\n| 乙 | 完成 |\n| 丙 | 进行中 |\n<!-- gogoga-table: {"opts":[null,{"进行中":"blue","完成":"green","搁置":"gray"}]} -->';
const MULTI = '| 任务 | 标签 |\n| --- | --- |\n| 甲 | 前端, 紧急 |\n| 乙 | 后端 |\n<!-- gogoga-table: {"opts":[null,{"前端":"blue","紧急":"red","后端":"green"}],"ty":[null,{"t":"multi"}]} -->';

test("用量：数据行里每个值用了几格；多选每个标签各算", () => {
  const u = optionUsage(load(STATUS), 1);
  assert.equal(u.get("进行中"), 2);
  assert.equal(u.get("完成"), 1);
  assert.equal(u.get("搁置"), undefined);
  const m = optionUsage(load(MULTI), 1);
  assert.equal(m.get("前端"), 1);
  assert.equal(m.get("后端"), 1);
});

test("加选项：放最后、分一个没用过的颜色；重复、空名不变；竖线换成全角", () => {
  const t = load(STATUS);
  const n = addOption(t, 1, " 待定 ");
  assert.deepEqual(optionsOf(n, 1), ["进行中", "完成", "搁置", "待定"]);
  assert.ok(!["blue", "green", "gray"].includes(optionEntries(n, 1)[3].color));
  assert.equal(addOption(t, 1, "完成"), t);
  assert.equal(addOption(t, 1, "  "), t);
  assert.deepEqual(optionsOf(addOption(t, 1, "a|b"), 1).at(-1), "a｜b");
  // 多选里逗号是分隔符
  assert.equal(optionsOf(addOption(load(MULTI), 1, "设计,评审"), 1).at(-1), "设计 评审");
  // 不是状态列不加
  assert.equal(addOption(t, 0, "x"), t);
});

test("删没人用的选项：整理表格后不会再回来；格子不动", () => {
  const t = load(STATUS);
  const n = normalize(removeOption(t, 1, "搁置"));
  assert.deepEqual(optionsOf(n, 1), ["进行中", "完成"]);
  assert.deepEqual(n.cells, t.cells);
  // 还有格子在用的删了也会被加回来（所以编辑面板不让删）
  assert.ok(optionsOf(normalize(removeOption(t, 1, "完成")), 1).includes("完成"));
});

test("排序决定顺序，写进注释、读回来一样", () => {
  const n = moveOption(load(STATUS), 1, 2, 0);
  assert.deepEqual(optionsOf(n, 1), ["搁置", "进行中", "完成"]);
  assert.deepEqual(optionsOf(load(out(n)), 1), ["搁置", "进行中", "完成"]);
  assert.equal(moveOption(n, 1, 0, 9), n);
});

test("改名：整列格子一起改，位置颜色不变", () => {
  const n = renameOption(load(STATUS), 1, "进行中", "做着");
  assert.deepEqual(optionsOf(n, 1), ["做着", "完成", "搁置"]);
  assert.equal(optionEntries(n, 1)[0].color, "blue");
  assert.deepEqual(n.cells.map((r) => r[1]), ["状态", "做着", "完成", "做着"]);
  // 表头里同名的字不改
  const h = renameOption(load(STATUS.replace("| 任务 | 状态 |", "| 任务 | 完成 |")), 1, "完成", "好了");
  assert.equal(h.cells[0][1], "完成");
  assert.equal(h.cells[2][1], "好了");
});

test("改成已有的名字：并进那个选项", () => {
  const n = normalize(renameOption(load(STATUS), 1, "进行中", "完成"));
  assert.deepEqual(optionsOf(n, 1), ["完成", "搁置"]);
  assert.equal(optionEntries(n, 1)[0].color, "green");
  assert.deepEqual(n.cells.slice(1).map((r) => r[1]), ["完成", "完成", "完成"]);
});

test("多选改名：只换那个标签，换完重复的去掉", () => {
  const t = load(MULTI);
  const n = renameOption(t, 1, "紧急", "重要");
  assert.equal(n.cells[1][1], "前端, 重要");
  const m = normalize(renameOption(t, 1, "紧急", "前端"));
  assert.equal(m.cells[1][1], "前端");
  assert.deepEqual(optionsOf(m, 1), ["前端", "后端"]);
});

test("换颜色", () => {
  const n = recolorOption(load(STATUS), 1, "完成", "purple");
  assert.equal(optionEntries(n, 1)[1].color, "purple");
  assert.ok(out(n).includes('"完成":"purple"'));
});

const PRESETS: OptionPreset[] = [
  { match: "eq", text: "状态, Status", opts: [{ v: "未开始", color: "gray" }, { v: "进行中", color: "orange" }, { v: "完成", color: "green" }] },
  { match: "has", text: "标签", opts: [{ v: "紧急", color: "red" }] },
];

test("预设匹配：等于（逗号写几个、不分大小写、去掉加粗）、包含", () => {
  assert.ok(presetMatches(PRESETS[0], "状态"));
  assert.ok(presetMatches(PRESETS[0], "**STATUS**"));
  assert.ok(!presetMatches(PRESETS[0], "状态 2"));
  assert.ok(presetMatches(PRESETS[1], "任务标签"));
  assert.ok(!presetMatches({ match: "has", text: "", opts: [] }, "x"));
  const t = load(STATUS);
  assert.equal(presetFor(PRESETS, t, 1), PRESETS[0]);
  assert.equal(presetFor(PRESETS, t, 0), null);
});

test("套用预设：预设的顺序和颜色在前，原来有的接在后面", () => {
  const n = applyPreset(load(STATUS), 1, PRESETS[0]);
  assert.deepEqual(optionEntries(n, 1), [
    { v: "未开始", color: "gray" },
    { v: "进行中", color: "orange" },
    { v: "完成", color: "green" },
    { v: "搁置", color: "gray" },
  ]);
  assert.equal(applyPreset(n, 1, PRESETS[0]), n);
  // 普通列不套
  const plain = load("| 状态 |\n| --- |\n| 甲 |");
  assert.equal(applyPreset(plain, 0, PRESETS[0]), plain);
});

test("普通列设成状态列后套预设：格子里的值都还在", () => {
  const plain = load("| 名称 | 状态 |\n| --- | --- |\n| 甲 | 完成 |\n| 乙 | 等人 |");
  const s = setColKind(plain, 1, "status");
  const n = normalize(applyPreset(s, 1, presetFor(PRESETS, s, 1)!));
  assert.deepEqual(optionsOf(n, 1), ["未开始", "进行中", "完成", "等人"]);
});

test("从列存成预设；读设置时丢掉坏项", () => {
  const p = presetFromColumn(load(STATUS), 1);
  assert.equal(p.text, "状态");
  assert.equal(p.opts.length, 3);
  const c = cleanPresets([p, null, { match: "x", text: 1, opts: [{ v: "a", color: "pink" }, { v: "a", color: "red" }, { v: 2 }] }]);
  assert.equal(c.length, 2);
  assert.deepEqual(c[1], { match: "eq", text: "", opts: [{ v: "a", color: "gray" }] });
  assert.deepEqual(cleanPresets("x"), []);
});
