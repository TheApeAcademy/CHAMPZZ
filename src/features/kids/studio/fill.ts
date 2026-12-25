/**
 * Fill from one point, stopping at the drawn lines and at any other colour.
 * paint and lines are RGBA pixels of the same size. Returns false when there is nothing to do.
 */
export function fill(paint: Uint8ClampedArray, lines: Uint8ClampedArray | null, w: number, h: number, x: number, y: number, rgb: [number, number, number]): boolean {
  x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return false;
  const at = (y * w + x) * 4, r = paint[at]!, g = paint[at + 1]!, b = paint[at + 2]!, wall = (i: number) => lines !== null && lines[i * 4 + 3]! > 110; if (wall(y * w + x)) return false;
  if (Math.abs(r - rgb[0]) + Math.abs(g - rgb[1]) + Math.abs(b - rgb[2]) < 6) return false;
  const same = (i: number) => { const j = i * 4; return Math.abs(paint[j]! - r) + Math.abs(paint[j + 1]! - g) + Math.abs(paint[j + 2]! - b) < 90; }, done = new Uint8Array(w * h), todo = [y * w + x]; done[y * w + x] = 1;
  const put = (i: number) => { const j = i * 4; paint[j] = rgb[0]; paint[j + 1] = rgb[1]; paint[j + 2] = rgb[2]; paint[j + 3] = 255; };
  while (todo.length) {
    const i = todo.pop()!, cx = i % w; put(i);
    for (const [j, ok] of [[i + 1, cx < w - 1], [i - 1, cx > 0], [i + w, i + w < w * h], [i - w, i >= w]] as const) if (ok && !done[j]) { done[j] = 1; if (wall(j)) put(j); else if (same(j)) todo.push(j); else put(j); } // colour runs just under the edge, so no white rim is left
  }
  return true;
}
