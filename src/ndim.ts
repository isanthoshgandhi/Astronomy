export type Vector = number[];

export interface Shape {
  dimension: number;
  vertices: Vector[];
  edges: [number, number][];
}

export function rotationMatrix(n: number, i: number, j: number, theta: number): number[][] {
  const m: number[][] = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? 1 : 0))
  );
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  m[i][i] = cos;
  m[j][j] = cos;
  m[i][j] = -sin;
  m[j][i] = sin;
  return m;
}

export function applyMatrix(v: Vector, m: number[][]): Vector {
  return m.map((row) => row.reduce((sum, val, k) => sum + val * v[k], 0));
}

export function rotate(shape: Shape, i: number, j: number, theta: number): Shape {
  const m = rotationMatrix(shape.dimension, i, j, theta);
  return {
    dimension: shape.dimension,
    vertices: shape.vertices.map((v) => applyMatrix(v, m)),
    edges: shape.edges,
  };
}

/**
 * Projects an N-dim shape down to N-1 dimensions by dropping the last axis.
 * Perspective projection scales by distance / (distance - w) to give closer
 * points (higher last-axis value) a larger apparent size, matching how a
 * camera looking down the dropped axis would render depth.
 */
export function project(
  shape: Shape,
  method: 'orthographic' | 'perspective' = 'perspective',
  distance = 3
): Shape {
  const lastAxis = shape.dimension - 1;
  const vertices = shape.vertices.map((v) => {
    const w = v[lastAxis];
    const rest = v.slice(0, lastAxis);
    if (method === 'orthographic') return rest;
    const scale = distance / (distance - w);
    return rest.map((c) => c * scale);
  });
  return {
    dimension: shape.dimension - 1,
    vertices,
    edges: shape.edges,
  };
}

/**
 * Builds an (N+1)-dim prism from an N-dim shape via Cartesian product with a
 * line segment: two copies of the shape at w=-half and w=+half, connected by
 * edges between corresponding vertices. This is how a square becomes a cube,
 * and a cube becomes a tesseract.
 */
export function extrude(shape: Shape, length = 1): Shape {
  const half = length / 2;
  const lower = shape.vertices.map((v) => [...v, -half]);
  const upper = shape.vertices.map((v) => [...v, half]);
  const vertices = [...lower, ...upper];
  const offset = shape.vertices.length;

  const edges: [number, number][] = [
    ...shape.edges,
    ...shape.edges.map(([a, b]) => [a + offset, b + offset] as [number, number]),
    ...shape.vertices.map((_, idx) => [idx, idx + offset] as [number, number]),
  ];

  return { dimension: shape.dimension + 1, vertices, edges };
}

export const point: Shape = { dimension: 0, vertices: [[]], edges: [] };
export const segment: Shape = extrude(point, 1);
export const square: Shape = extrude(segment, 1);
export const cube: Shape = extrude(square, 1);
export const tesseract: Shape = extrude(cube, 1);
