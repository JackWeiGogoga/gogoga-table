import assert from "node:assert/strict";
import test from "node:test";
import { parseLineHeight, tableWidgetCoords } from "../../src/obsidian/widget-coords";

test("parseLineHeight 解析有效值、回退无效值并限制上限", () => {
  assert.equal(parseLineHeight("22.5px"), 22.5);
  assert.equal(parseLineHeight("18"), 18);
  assert.equal(parseLineHeight(20), 20);
  assert.equal(parseLineHeight("normal"), 24);
  assert.equal(parseLineHeight(""), 24);
  assert.equal(parseLineHeight(null), 24);
  assert.equal(parseLineHeight(undefined), 24);
  assert.equal(parseLineHeight(NaN), 24);
  assert.equal(parseLineHeight(0), 24);
  assert.equal(parseLineHeight(-12), 24);
  assert.equal(parseLineHeight(Infinity), 24);
  assert.equal(parseLineHeight("96px"), 48);
  assert.equal(parseLineHeight(120), 48);
});

test("tableWidgetCoords 对零宽/零高/非法矩形返回 null", () => {
  assert.equal(tableWidgetCoords({ left: 10, right: 10, top: 100, bottom: 200, width: 0, height: 100 }, 0), null);
  assert.equal(tableWidgetCoords({ left: 10, right: 410, top: 100, bottom: 100, width: 400, height: 0 }, 0), null);
  assert.equal(tableWidgetCoords({ left: 10, right: 410, top: 200, bottom: 100, width: 400, height: 100 }, 0), null);
  assert.equal(tableWidgetCoords({ left: NaN, right: 410, top: 100, bottom: 200, width: 400, height: 100 }, 0), null);
  assert.equal(tableWidgetCoords({ left: 10, right: 410, top: 100, bottom: Infinity, width: 400, height: 100 }, 10), null);
});

test("长宽表 pos<=0 贴表顶，pos>0 贴表底，水平方向均折叠到左边界", () => {
  const tallWide = { left: 40, right: 1640, top: 100, bottom: 2068, width: 1600, height: 1968 };
  assert.deepEqual(tableWidgetCoords(tallWide, 0, "20px"), { left: 40, right: 40, top: 100, bottom: 120 });
  assert.deepEqual(tableWidgetCoords(tallWide, -3, "20px"), { left: 40, right: 40, top: 100, bottom: 120 });
  assert.deepEqual(tableWidgetCoords(tallWide, 15, "20px"), { left: 40, right: 40, top: 2048, bottom: 2068 });
  assert.deepEqual(tableWidgetCoords(tallWide, 15, "normal"), { left: 40, right: 40, top: 2044, bottom: 2068 });
});

test("矮表（高度小于 lineHeight）两端均钳制在矩形范围内", () => {
  const short = { left: 20, right: 320, top: 50, bottom: 62, width: 300, height: 12 };
  assert.deepEqual(tableWidgetCoords(short, 0, "24px"), { left: 20, right: 20, top: 50, bottom: 62 });
  assert.deepEqual(tableWidgetCoords(short, 8, "24px"), { left: 20, right: 20, top: 50, bottom: 62 });
});
