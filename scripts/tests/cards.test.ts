/** 卡片视图（#33）：注释读写、标题 / 封面 / 字段怎么选、合并列不进卡片、跟着列走 */
import assert from "node:assert/strict";
import test from "node:test";
import { autoCover, cardLabels, cardLayout, isImageCell, setCardCover, setCardField, setCardView, setCardWidth, vMergedCols } from "../../src/core/cards";
import { findTables } from "../../src/core/find";
import { deleteCol, insertCol, moveCol } from "../../src/core/ops";
import { parseTable, serializeBlock, type Table } from "../../src/core/table";

const load = (md: string): Table => {
  const lines = md.split("\n");
  const b = findTables(lines)[0];
  return parseTable(lines.slice(b.start, b.end), b.meta)!;
};
const out = (t: Table) => serializeBlock(t, []).join("\n");
const WIDE = "| 名称 | 价格 | 产地 | 颜色 | 尺寸 | 备注 |\n| --- | --- | --- | --- | --- | --- |\n| 苹果 | 5 | 山东 | 红 | 大 | 甜 |\n| 梨 | 3 | 河北 | 黄 | 中 | 脆 |";

test("view / cw / cv 写进注释、读回来；坏值丢掉", () => {
  let t = setCardView(load(WIDE), true);
  t = setCardWidth(t, 300);
  t = setCardField(t, 5, true);
  const s = out(t);
  assert.ok(s.includes('"view":"card"') && s.includes('"cw":300') && s.includes('"cv":[null,null,null,null,null,1]'), s);
  const back = load(s);
  assert.equal(back.meta.view, "card");
  assert.equal(back.meta.cw, 300);
  assert.deepEqual(back.meta.cv, [null, null, null, null, null, 1]);
  const bad = load(WIDE + '\n<!-- gogoga-table: {"view":"grid","cw":5,"cv":[7,"x"]} -->');
  assert.equal(bad.meta.view, undefined);
  assert.equal(bad.meta.cw, undefined);
  assert.equal(bad.meta.cv, undefined);
  // 关掉卡片视图、宽度回默认：键去掉
  assert.ok(!out(setCardWidth(setCardView(setCardWidth(setCardView(load(WIDE), true), 300), false), 240)).includes("gogoga-table"));
});

test("默认：第一列当标题，后面取 3 列", () => {
  const lay = cardLayout(load(WIDE));
  assert.equal(lay.title, 0);
  assert.equal(lay.cover, -1);
  assert.deepEqual(lay.fields, [1, 2, 3]);
  assert.deepEqual(lay.rows, [1, 2]);
});

test("显示 / 隐藏字段；隐藏标题列后下一列当标题", () => {
  let t = setCardField(load(WIDE), 5, true);
  assert.deepEqual(cardLayout(t).fields, [1, 2, 3, 5]);
  t = setCardField(t, 2, false);
  assert.deepEqual(cardLayout(t).fields, [1, 3, 4, 5]);
  t = setCardField(t, 0, false);
  assert.equal(cardLayout(t).title, 1);
  // 已经是这样的不改
  assert.equal(setCardField(t, 0, false), t);
});

test("有上下合并的列不进卡片；左右合并不算", () => {
  const md = "| 分组 | 名称 | 价格 |\n| --- | --- | --- |\n| 水果 | 苹果 | 5 |\n|  | 梨 | 3 |\n| 蔬菜 | 菜 | 2 |\n" + '<!-- gogoga-table: {"merge":["A2:A3","B4:C4"]} -->';
  const t = load(md);
  assert.deepEqual([...vMergedCols(t)], [0]);
  const lay = cardLayout(t);
  assert.equal(lay.title, 1);
  assert.deepEqual(lay.fields, [2]);
});

test("图片列自动当封面；手动指定、不要封面", () => {
  const md = "| 名称 | 图 | 价格 |\n| --- | --- | --- |\n| 甲 | ![[a.png]] | 1 |\n| 乙 | ![](https://x.com/b.jpg) | 2 |\n| 丙 |  | 3 |";
  const t = load(md);
  assert.ok(isImageCell("![[a b.png|200]]"));
  assert.ok(!isImageCell("看 ![[a.png]]"));
  assert.equal(autoCover(t), 1);
  const lay = cardLayout(t);
  assert.equal(lay.cover, 1);
  assert.equal(lay.title, 0);
  assert.deepEqual(lay.fields, [2]);
  const none = setCardCover(t, "none");
  assert.equal(cardLayout(none).cover, -1);
  assert.deepEqual(cardLayout(none).fields, [1, 2]);
  assert.equal(cardLayout(setCardCover(none, "auto")).cover, 1);
  const manual = setCardCover(t, 2);
  assert.equal(cardLayout(manual).cover, 2);
  assert.equal(cardLayout(setCardCover(manual, "auto")).cover, 1);
});

test("合计行不出卡片；多行表头用最下面一行当列名", () => {
  const md = "| 大类 | 大类 | 小计 |\n| --- | --- | --- |\n| 名称 | 价格 |  |\n| 甲 | 1 | 1 |\n| 合计 | 1 | 1 |\n" + '<!-- gogoga-table: {"head":2,"calc":[null,"sum",null]} -->';
  const t = load(md);
  assert.deepEqual(cardLayout(t).rows, [2]);
  assert.deepEqual(cardLabels(t), ["名称", "价格", "小计"]);
});

test("cv 跟着列插入、删除、移动", () => {
  const t = setCardField(load(WIDE), 5, true);
  assert.deepEqual(insertCol(t, 0).meta.cv?.slice(5, 7), [null, 1]);
  assert.equal(deleteCol(t, 5).meta.cv?.some((x) => x !== null) ?? false, false);
  assert.equal(moveCol(t, 5, 0).meta.cv?.[0], 1);
});
