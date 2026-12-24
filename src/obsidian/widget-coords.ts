/**
 * 实时预览 TableWidget 的光标/滚动锚定矩形计算（纯函数，方便单元测试）。
 *
 * CM6 默认会对未覆写 coordsAt 的块级 Widget 回退到整块包围盒：
 * 文首就是超屏表格时，打开笔记触发 scrollIntoView(0) 会把整张表底对齐到视口底边，导致标题被滚出屏幕。
 * 这里按位置把锚点折叠到表格左边界的单行高度上，既避免竖向跳到表底，也避免宽表在 pos > 0 时触发横向右滚。
 */

export interface BoxRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface CaretRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const DEFAULT_LINE_HEIGHT = 24;
const MAX_LINE_HEIGHT = 48;

export function parseLineHeight(raw: string | number | null | undefined): number {
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? parseFloat(raw) : NaN;
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LINE_HEIGHT;
  return Math.min(n, MAX_LINE_HEIGHT);
}

export function tableWidgetCoords(
  rect: BoxRect,
  pos: number,
  lineHeight?: string | number | null,
): CaretRect | null {
  if (
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.top) ||
    !Number.isFinite(rect.bottom) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height)
  ) {
    return null;
  }
  if (rect.width <= 0 || rect.height <= 0 || rect.bottom <= rect.top) return null;
  const lineH = parseLineHeight(lineHeight);
  if (pos <= 0) {
    return {
      left: rect.left,
      right: rect.left,
      top: rect.top,
      bottom: Math.min(rect.bottom, rect.top + lineH),
    };
  }
  return {
    left: rect.left,
    right: rect.left,
    top: Math.max(rect.top, rect.bottom - lineH),
    bottom: rect.bottom,
  };
}
