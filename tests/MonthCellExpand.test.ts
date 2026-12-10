import { describe, expect, it } from "vitest";
import {
  MONTH_CELL_EXPAND_RATIO,
  monthCellExpandGeometry,
  monthCellExpandWidth,
  monthCellNeedsExpand,
} from "../src/utils/month-cell-expand";

describe("monthCellNeedsExpand", () => {
  it("expands only when the day really overflows the cell", () => {
    expect(monthCellNeedsExpand(240, 80)).toBe(true);
    expect(monthCellNeedsExpand(80, 80)).toBe(false);
    // 1px 余量留给亚像素取整，差 1px 不算溢出
    expect(monthCellNeedsExpand(81, 80)).toBe(false);
    expect(monthCellNeedsExpand(82, 80)).toBe(true);
  });
});

describe("monthCellExpandWidth", () => {
  it("keeps the 1.9 cell ratio when that is already readable", () => {
    expect(monthCellExpandWidth(300, 1000)).toBe(300 * MONTH_CELL_EXPAND_RATIO);
  });

  it("falls back to a readable minimum for narrow cells", () => {
    expect(monthCellExpandWidth(100, 1000)).toBe(220);
  });

  it("never exceeds the grid width", () => {
    expect(monthCellExpandWidth(700, 1000)).toBe(992);
  });

  it("shrinks to the grid when the grid itself is narrow", () => {
    expect(monthCellExpandWidth(100, 200)).toBe(192);
  });
});

describe("monthCellExpandGeometry", () => {
  const grid = { width: 700, height: 500 };

  it("grows right and down from the cell's top-left corner", () => {
    const cell = { left: 100, top: 100, width: 100, height: 80 };
    expect(monthCellExpandGeometry(cell, grid, { width: 220, height: 300 })).toEqual({
      left: 100,
      top: 100,
      width: 220,
      height: 300,
      headerLeft: 4,
    });
  });

  it("grows leftwards near the right edge but keeps the date pinned in place", () => {
    const cell = { left: 600, top: 100, width: 100, height: 80 };
    const box = monthCellExpandGeometry(cell, grid, { width: 220, height: 300 });
    expect(box.left).toBe(480);
    // 日期要停在单元格原来的横坐标上：600 - 480 + 4 = 124
    expect(box.headerLeft).toBe(124);
  });

  it("grows upwards near the bottom edge", () => {
    const cell = { left: 100, top: 430, width: 100, height: 80 };
    const box = monthCellExpandGeometry(cell, grid, { width: 220, height: 300 });
    expect(box.top).toBe(200);
    expect(box.left).toBe(100);
  });

  it("clamps a panel taller than the grid to the grid height", () => {
    const cell = { left: 100, top: 100, width: 100, height: 80 };
    const box = monthCellExpandGeometry(cell, grid, { width: 220, height: 900 });
    expect(box.height).toBe(492);
    expect(box.top).toBe(0);
  });

  it("clamps a panel wider than the grid", () => {
    const cell = { left: 100, top: 100, width: 100, height: 80 };
    const box = monthCellExpandGeometry(cell, grid, { width: 900, height: 200 });
    expect(box.width).toBe(692);
    expect(box.left).toBe(0);
  });

  it("never shrinks below the cell it replaces", () => {
    const cell = { left: 100, top: 100, width: 100, height: 80 };
    const box = monthCellExpandGeometry(cell, grid, { width: 0, height: 0 });
    expect(box.width).toBe(100);
    expect(box.height).toBe(80);
  });
});
