import { expect, it } from "vitest";
import { markerLayout } from "@/lib/mapLayout";

it("сохраняет свободные позиции и разносит фотографии вместе с подписями", () => {
  const place = markerLayout();
  const positions = [place(0, 0), place(-200, 0), place(36, -19), place(32, -85), place(0, 0)];
  expect(positions.slice(0, 2)).toEqual([[0, 0], [-200, 0]]);
  for (const [i, [x, y]] of positions.entries()) {
    for (const [left, top] of positions.slice(0, i)) {
      expect(Math.abs(x - left) >= 176 || Math.abs(y - top) >= 104).toBe(true);
    }
  }
});
