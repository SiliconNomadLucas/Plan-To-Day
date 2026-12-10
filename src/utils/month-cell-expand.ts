/** 月视图「某天任务装不下」时单元格原地展开的几何计算，便于单独测试。 */

export interface MonthCellRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MonthCellBoxSize {
  width: number;
  height: number;
}

export interface MonthCellExpandGeometry {
  /** 展开面板相对网格左上角的坐标与尺寸。 */
  left: number;
  top: number;
  width: number;
  height: number;
  /**
   * 日期数字在面板内的左边距。面板靠右生长时等于单元格内边距，
   * 靠左生长时变大，让日期在屏幕上停在与单元格完全相同的位置。
   */
  headerLeft: number;
}

/** 展开宽度相对单元格的倍数。 */
export const MONTH_CELL_EXPAND_RATIO = 1.9;
/** 不低于这个宽度，否则长标题折得太碎。 */
const MIN_EXPAND_WIDTH = 220;
/** 与单元格自身 padding 对齐，展开面板贴住网格边时留出的缝。 */
const EDGE_GAP = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** 单元格内容溢出才值得展开；能装下就不打扰。 */
export function monthCellNeedsExpand(scrollHeight: number, clientHeight: number): boolean {
  return scrollHeight > clientHeight + 1;
}

/** 展开面板的目标宽度：约 1.9 格，但不小于可读下限、不超过网格可用宽度。 */
export function monthCellExpandWidth(cellWidth: number, gridWidth: number): number {
  const wanted = Math.max(cellWidth * MONTH_CELL_EXPAND_RATIO, MIN_EXPAND_WIDTH);
  const available = Math.max(cellWidth, gridWidth - EDGE_GAP * 2);
  return Math.min(wanted, available);
}

/**
 * 面板默认以单元格左上角为原点向右下生长；碰到网格右边或下边时改成向左/向上，
 * 并且始终停在网格范围内。高度会先被网格高度夹一道，超出部分由列表滚动。
 */
export function monthCellExpandGeometry(
  cell: MonthCellRect,
  grid: MonthCellBoxSize,
  content: MonthCellBoxSize,
): MonthCellExpandGeometry {
  const width = Math.min(
    Math.max(content.width, cell.width),
    Math.max(cell.width, grid.width - EDGE_GAP * 2),
  );
  const height = Math.min(
    Math.max(content.height, cell.height),
    Math.max(cell.height, grid.height - EDGE_GAP * 2),
  );

  const openedLeft = cell.left + width > grid.width - EDGE_GAP;
  const left = clamp(
    openedLeft ? cell.left + cell.width - width : cell.left,
    0,
    Math.max(0, grid.width - width),
  );

  const openedUp = cell.top + height > grid.height - EDGE_GAP;
  const top = clamp(
    openedUp ? cell.top + cell.height - height : cell.top,
    0,
    Math.max(0, grid.height - height),
  );

  return { left, top, width, height, headerLeft: cell.left - left + EDGE_GAP };
}
