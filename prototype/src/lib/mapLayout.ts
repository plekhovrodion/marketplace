// Подпись до 164 px, фото до 64 px и место для строки под ним.
const width = 176;
const height = 104;
type Point = [number, number];

/** Выделяем место для каждой метки в экранных координатах. */
export function markerLayout() {
  const cells = new Map<string, Point>();
  function place(x: number, y: number): Point | undefined {
    const col = Math.floor(x / width);
    const row = Math.floor(y / height);
    for (let i = col - 1; i <= col + 1; i++) {
      for (let j = row - 1; j <= row + 1; j++) {
        const other = cells.get(i + "," + j);
        if (other && Math.abs(other[0] - x) < width && Math.abs(other[1] - y) < height) return;
      }
    }
    const point: Point = [x, y];
    cells.set(col + "," + row, point);
    return point;
  }

  return (x: number, y: number): Point => {
    const original = place(x, y);
    if (original) return original;
    // Ищем ближайшее свободное место вокруг адреса, начиная с небольших сдвигов.
    for (let r = 32; ; r += 32) {
      const steps = Math.ceil(2 * Math.PI * r / 32);
      for (let i = 0; i < steps; i++) {
        const angle = i * 2 * Math.PI / steps;
        const point = place(x + r * Math.sin(angle), y + r * Math.cos(angle));
        if (point) return point;
      }
    }
  };
}
