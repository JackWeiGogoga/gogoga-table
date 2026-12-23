import test from "node:test";
import assert from "node:assert/strict";
import {
  canUseScrollDriven,
  FLOATING_NAV_GAP,
  floatingHeaderBottom,
  isScrollDrivenBroken,
  parseTranslateY,
  pickOuterScroller,
  type RectBox,
  shouldRebindOuter,
  stickyTopInset,
} from "../../src/editor/sticky";

test("pickOuterScroller: 空列表返回 -1", () => {
  assert.equal(pickOuterScroller([]), -1);
});

test("pickOuterScroller: 跳过仅横向滚动且带轻微纵向溢出的包装层", () => {
  const idx = pickOuterScroller([
    { scrollHeight: 516, clientHeight: 500, scrollWidth: 1200, clientWidth: 360 },
    { scrollHeight: 2400, clientHeight: 700, scrollWidth: 360, clientWidth: 360, primary: true },
  ]);
  assert.equal(idx, 1);
});

test("pickOuterScroller: 脑图节点等真正能上下滚动的内层容器优先保留", () => {
  const idx = pickOuterScroller([
    { scrollHeight: 900, clientHeight: 480, scrollWidth: 900, clientWidth: 640 },
    { scrollHeight: 3000, clientHeight: 800, scrollWidth: 1200, clientWidth: 800 },
  ]);
  assert.equal(idx, 0);
});

test("pickOuterScroller: 都不能明显上下滚动时优先选主容器，否则选保底或首个", () => {
  assert.equal(
    pickOuterScroller([
      { scrollHeight: 400, clientHeight: 400, scrollWidth: 800, clientWidth: 360 },
      { scrollHeight: 600, clientHeight: 600, scrollWidth: 360, clientWidth: 360, primary: true },
    ]),
    1,
  );
  assert.equal(
    pickOuterScroller([
      { scrollHeight: 410, clientHeight: 400, scrollWidth: 800, clientWidth: 360 },
      { scrollHeight: 600, clientHeight: 600, scrollWidth: 360, clientWidth: 360, primary: true },
    ]),
    0,
  );
  assert.equal(
    pickOuterScroller([
      { scrollHeight: 400, clientHeight: 400, scrollWidth: 360, clientWidth: 360 },
      { scrollHeight: 600, clientHeight: 600, scrollWidth: 360, clientWidth: 360 },
    ]),
    0,
  );
});

test("shouldRebindOuter: 空或纵向溢出不超过 24px 时允许重新绑定", () => {
  assert.equal(shouldRebindOuter(null), true);
  assert.equal(shouldRebindOuter({ scrollHeight: 700, clientHeight: 700, scrollWidth: 390, clientWidth: 390 }), true);
  assert.equal(shouldRebindOuter({ scrollHeight: 724, clientHeight: 700, scrollWidth: 390, clientWidth: 390 }), true);
  assert.equal(shouldRebindOuter({ scrollHeight: 725, clientHeight: 700, scrollWidth: 390, clientWidth: 390 }), false);
});

test("canUseScrollDriven: 仅桌面端、非减弱动画且三项特性都支持时启用", () => {
  const ok = {
    mobile: false,
    reducedMotion: false,
    supportsAnimTimeline: true,
    supportsScrollTimeline: true,
    supportsAnimRangePx: true,
  };
  assert.equal(canUseScrollDriven(ok), true);
  assert.equal(canUseScrollDriven({ ...ok, mobile: true }), false);
  assert.equal(canUseScrollDriven({ ...ok, reducedMotion: true }), false);
  assert.equal(canUseScrollDriven({ ...ok, supportsAnimTimeline: false }), false);
  assert.equal(canUseScrollDriven({ ...ok, supportsScrollTimeline: false }), false);
  assert.equal(canUseScrollDriven({ ...ok, supportsAnimRangePx: false }), false);
});

test("isScrollDrivenBroken: 滚出 24px 以上但位移明显不足时判定失效", () => {
  assert.equal(isScrollDrivenBroken(0, 0), false);
  assert.equal(isScrollDrivenBroken(20, 0), false);
  assert.equal(isScrollDrivenBroken(24, 0), true);
  assert.equal(isScrollDrivenBroken(24, 5.9), true);
  assert.equal(isScrollDrivenBroken(24, 6), false);
  assert.equal(isScrollDrivenBroken(400, 0), true);
  assert.equal(isScrollDrivenBroken(400, 7.9), true);
  assert.equal(isScrollDrivenBroken(400, 8), false);
  assert.equal(isScrollDrivenBroken(400, 390), false);
});

test("stickyTopInset: 仅移动端且容器伸入安全区或浮动导航时返回避让距离并限幅", () => {
  assert.equal(stickyTopInset(false, 0, 700, 59), 0);
  assert.equal(stickyTopInset(false, 0, 700, 24, 72), 0);
  assert.equal(stickyTopInset(true, 0, 0, 59), 0);
  assert.equal(stickyTopInset(true, -10, 700, 59), 0);
  assert.equal(stickyTopInset(true, 0, 700, 59), 59);
  assert.equal(stickyTopInset(true, 20, 700, 59), 39);
  assert.equal(stickyTopInset(true, 80, 700, 59), 0);
  assert.equal(stickyTopInset(true, 0, 700, 0), 0);
  assert.equal(stickyTopInset(true, 0, 700, -10), 0);
  assert.equal(stickyTopInset(true, 0, 700, Number.NaN), 0);
  assert.equal(stickyTopInset(true, 0, 700, 200), 120);
  assert.equal(stickyTopInset(true, 0, 700, 24, 72.4), 72.4);
  assert.equal(stickyTopInset(true, 20, 700, 24, 72), 52);
  assert.equal(stickyTopInset(true, 0, 700, 59, 40), 59);
  assert.equal(stickyTopInset(true, 72, 700, 24, 72), 0);
  assert.equal(stickyTopInset(true, 80, 700, 24, 72), 0);
  assert.equal(stickyTopInset(true, 0, 700, 0, 400), 240);
  assert.equal(stickyTopInset(true, 0, 200, 0, 150), 100);
  assert.equal(stickyTopInset(true, 0, 700, 24, Number.NaN), 24);
  assert.equal(stickyTopInset(true, 0, 700, 24, -20), 24);
});

const box = (top: number, bottom: number, left = 0, right = 390): RectBox => ({
  top,
  bottom,
  left,
  right,
  width: right - left,
  height: bottom - top,
});

test("parseTranslateY: 解析 matrix / matrix3d 的纵向位移并忽略非法值", () => {
  assert.equal(parseTranslateY(""), 0);
  assert.equal(parseTranslateY("none"), 0);
  assert.equal(parseTranslateY("matrix(1, 0, 0, 1, 0, -56)"), -56);
  assert.equal(parseTranslateY("matrix(1, 0, 0, 1, 12.5, 24.25)"), 24.25);
  assert.equal(parseTranslateY("matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -68.5, 0, 1)"), -68.5);
  assert.equal(parseTranslateY("matrix(1, 0, 0, 1, 0, NaN)"), 0);
  assert.equal(parseTranslateY("matrix(1, 0, 0)"), 0);
  assert.equal(parseTranslateY("translateY(-40px)"), 0);
});

test("floatingHeaderBottom: 识别覆盖顶部的固定/浮动导航栏及子按钮并处理过渡态", () => {
  const outer = box(0, 800, 0, 390);
  const baseHeader = {
    rect: box(24, 68.4, 0, 390),
    position: "fixed",
    display: "flex",
    visibility: "visible",
    opacity: 1,
    translateY: 0,
    controls: [box(24, 68, 12, 56), box(24, 68, 290, 378)],
  };
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: baseHeader, extraGap: FLOATING_NAV_GAP }), 72.4);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: baseHeader }), 68.4);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, position: "absolute" } }), 68.4);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, position: "sticky" } }), 68.4);
  // 桌面端、自动隐藏、无顶栏（全屏弹窗）、常规流均返回 0
  assert.equal(floatingHeaderBottom({ mobile: false, hiddenNav: false, outer, header: baseHeader }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: true, outer, header: baseHeader }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: null }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, position: "static" } }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, position: "relative" } }), 0);
  // display / visibility / 零尺寸
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, display: "none" } }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, visibility: "hidden" } }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, rect: box(24, 24, 0, 390) } }), 0);
  // 完全透明且无过渡位移 -> 视为隐藏；刚取消 is-hidden-nav 时（opacity=0 且 translateY=-56）-> 扣除位移算出目标位置
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, opacity: 0, translateY: 0 } }), 0);
  assert.equal(
    floatingHeaderBottom({
      mobile: true,
      hiddenNav: false,
      outer,
      header: {
        ...baseHeader,
        rect: box(-32, 12.4, 0, 390),
        opacity: 0,
        translateY: -56,
        controls: [box(-32, 12, 12, 56)],
      },
      extraGap: FLOATING_NAV_GAP,
    }),
    72.4,
  );
  // 子按钮伸出顶栏下沿 -> 取按钮底边
  assert.equal(
    floatingHeaderBottom({
      mobile: true,
      hiddenNav: false,
      outer,
      header: { ...baseHeader, controls: [box(24, 74, 12, 56), box(24, 90, 500, 540)] },
      extraGap: 4,
    }),
    78,
  );
  // 水平不重叠、位于容器上方、位于容器下半区 -> 返回 0
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer: box(0, 800, 400, 800), header: baseHeader }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer: box(70, 800, 0, 390), header: baseHeader }), 0);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: { ...baseHeader, rect: box(450, 500, 0, 390), controls: [] } }), 0);
  // extraGap 限幅到 [0, 24]
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: baseHeader, extraGap: -10 }), 68.4);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: baseHeader, extraGap: 100 }), 92.4);
  assert.equal(floatingHeaderBottom({ mobile: true, hiddenNav: false, outer, header: baseHeader, extraGap: Number.NaN }), 68.4);
});
