import type { Shape } from './ndim';

const NEIGHBORS: [number, number][] = [
  [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1],
]; // N, NE, E, SE, S, SW, W, NW - clockwise

function toGrayscale(data: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }
  return gray;
}

function boxBlur3x3(gray: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          sum += gray[ny * w + nx];
          count++;
        }
      }
      out[y * w + x] = sum / count;
    }
  }
  return out;
}

const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

function sobelMagnitude(gray: Uint8ClampedArray, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let gx = 0;
      let gy = 0;
      let k = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = Math.min(w - 1, Math.max(0, x + dx));
          const ny = Math.min(h - 1, Math.max(0, y + dy));
          const v = gray[ny * w + nx];
          gx += v * SOBEL_X[k];
          gy += v * SOBEL_Y[k];
          k++;
        }
      }
      out[y * w + x] = Math.hypot(gx, gy);
    }
  }
  return out;
}

function normalizeTo8bit(values: Float32Array): Uint8ClampedArray {
  const max = Math.max(...values) || 1;
  return Uint8ClampedArray.from(values, (v) => (v / max) * 255);
}

function dilate(mask: boolean[], w: number, h: number): boolean[] {
  const out = mask.slice();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (const [dx, dy] of NEIGHBORS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) out[ny * w + nx] = true;
      }
    }
  }
  return out;
}

function otsuThreshold(gray: Uint8ClampedArray): number {
  const histogram = new Array(256).fill(0);
  for (const v of gray) histogram[v]++;
  const total = gray.length;

  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * histogram[t];

  let sumB = 0;
  let weightB = 0;
  let maxVariance = 0;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    weightB += histogram[t];
    if (weightB === 0) continue;
    const weightF = total - weightB;
    if (weightF === 0) break;

    sumB += t * histogram[t];
    const meanB = sumB / weightB;
    const meanF = (sum - sumB) / weightF;
    const variance = weightB * weightF * (meanB - meanF) ** 2;

    if (variance > maxVariance) {
      maxVariance = variance;
      threshold = t;
    }
  }
  return threshold;
}

function largestComponent(mask: boolean[], w: number, h: number): boolean[] {
  const visited = new Uint8Array(w * h);
  let bestComponent: number[] = [];

  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || visited[start]) continue;

    const queue = [start];
    visited[start] = 1;
    const component: number[] = [];

    while (queue.length) {
      const idx = queue.pop()!;
      component.push(idx);
      const x = idx % w;
      const y = Math.floor(idx / w);
      for (const [dx, dy] of NEIGHBORS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (mask[nIdx] && !visited[nIdx]) {
          visited[nIdx] = 1;
          queue.push(nIdx);
        }
      }
    }

    if (component.length > bestComponent.length) bestComponent = component;
  }

  const result = new Array(w * h).fill(false);
  for (const idx of bestComponent) result[idx] = true;
  return result;
}

function traceBoundary(mask: boolean[], w: number, h: number): [number, number][] {
  const isFg = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x];

  let start: [number, number] | null = null;
  for (let i = 0; i < mask.length && !start; i++) {
    if (mask[i]) start = [i % w, Math.floor(i / w)];
  }
  if (!start) return [];

  const boundary: [number, number][] = [start];
  let backtrackDir = 6; // W - valid since `start` is the first foreground pixel in row-major scan
  let current = start;
  const maxIterations = w * h * 4;

  for (let iter = 0; iter < maxIterations; iter++) {
    let moved = false;
    for (let k = 1; k <= 8; k++) {
      const dir = (backtrackDir + k) % 8;
      const [dx, dy] = NEIGHBORS[dir];
      const nx = current[0] + dx;
      const ny = current[1] + dy;
      if (isFg(nx, ny)) {
        current = [nx, ny];
        backtrackDir = (dir + 4) % 8;
        boundary.push(current);
        moved = true;
        break;
      }
    }
    if (!moved) break; // isolated pixel
    if (current[0] === start[0] && current[1] === start[1]) break;
  }
  return boundary;
}

function perpendicularDistance(
  p: [number, number],
  a: [number, number],
  b: [number, number]
): number {
  const [x, y] = p;
  const [x1, y1] = a;
  const [x2, y2] = b;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(x - x1, y - y1);
  const t = ((x - x1) * dx + (y - y1) * dy) / lenSq;
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(x - projX, y - projY);
}

function douglasPeucker(points: [number, number][], epsilon: number): [number, number][] {
  if (points.length < 3) return points;
  let maxDist = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const dist = perpendicularDistance(points[i], points[0], points[points.length - 1]);
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = douglasPeucker(points.slice(0, index + 1), epsilon);
    const right = douglasPeucker(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [points[0], points[points.length - 1]];
}

function simplifyToTarget(points: [number, number][], targetCount: number): [number, number][] {
  let epsilon = 0.5;
  let result = points;
  for (let i = 0; i < 20; i++) {
    result = douglasPeucker(points, epsilon);
    if (result.length <= targetCount) break;
    epsilon *= 1.5;
  }
  return result;
}

export interface ExtractOutlineOptions {
  maxDimension?: number;
  targetPoints?: number;
}

export function extractOutline(
  image: HTMLImageElement,
  options: ExtractOutlineOptions = {}
): Shape {
  const { maxDimension = 160, targetPoints = 24 } = options;

  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const w = Math.max(1, Math.round(image.width * scale));
  const h = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);

  const gray = toGrayscale(imageData.data, w, h);
  const blurred = boxBlur3x3(gray, w, h);
  const magnitude = normalizeTo8bit(sobelMagnitude(blurred, w, h));
  const edgeThreshold = otsuThreshold(magnitude);
  const edgeMask = Array.from(magnitude, (v) => v > edgeThreshold);
  const mask = largestComponent(dilate(edgeMask, w, h), w, h);
  const boundary = traceBoundary(mask, w, h);

  if (boundary.length < 3) {
    throw new Error('No clear shape outline found in this image.');
  }

  const simplified = simplifyToTarget(boundary, targetPoints);

  const xs = simplified.map((p) => p[0]);
  const ys = simplified.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const extent = Math.max(maxX - minX, maxY - minY) || 1;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const vertices = simplified.map(([x, y]) => [
    (x - cx) / extent,
    -(y - cy) / extent, // flip y: image rows grow downward, our model grows upward
  ]);

  const edges: [number, number][] = vertices.map((_, i) => [i, (i + 1) % vertices.length]);

  return { dimension: 2, vertices, edges };
}
