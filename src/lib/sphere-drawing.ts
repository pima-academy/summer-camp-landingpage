// The home hero's sphere as a drawing (src/components/Sphere.astro): a snub dodecahedron seen
// from a fixed isometric camera, over a square of grid that takes its orthographic projection
// from above. Given the solid's orientation, `draw` returns every line of one frame; the
// component renders the first frame at build time and its script the following ones.
// Coordinates are in a 1000 × 1000 viewBox. Stroke widths are in CSS px: the component draws
// with non-scaling strokes, so lines keep their weight when the figure is small.
// Kept free of DOM code (and erasable-only TS), like src/lib/slider-step.ts.
import { add, edgeFaces, edges, faces, normals, scale, sub, unit, vertices, type Vec3 } from "./snub-dodecahedron.ts";

/** A 3 × 3 matrix, row by row. */
export type Mat3 = number[];

// The scene, in solid radii: RADIUS px per radius, the solid's centre, the floor FLOOR_DEPTH
// under it, a square of half-side FLOOR_HALF with CELLS grid cells a side. With these numbers
// the floor's four corners and the solid's top stay inside the viewBox.
export const VIEW = 1000;
export const RADIUS = 268;
const CENTRE = [500, 282];
const FLOOR_DEPTH = 1.85;
const FLOOR_HALF = 1.28;
const CELLS = 16;

const mul = (a: Mat3, b: Mat3): Mat3 => {
  const o = new Array<number>(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[3 * r + c] = a[3 * r] * b[c] + a[3 * r + 1] * b[3 + c] + a[3 * r + 2] * b[6 + c];
  return o;
};
const apply = (m: Mat3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const transpose = (m: Mat3): Mat3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const aboutX = (a: number): Mat3 => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const aboutY = (a: number): Mat3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const about = ([x, y, z]: Vec3, a: number): Mat3 => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
};

// The isometric camera: view = CAMERA · world, x right, y up, z towards the visitor.
const CAMERA = mul(aboutX(Math.atan(Math.SQRT1_2)), aboutY(Math.PI / 4));
const CAMERA_BACK = transpose(CAMERA);
// The idle spin's axis leans off the vertical, so the projection changes shape as the solid turns.
const SPIN_AXIS = unit([0.32, 1, 0.14]);

/** The orientation the solid starts in, and stands in when nothing moves it. */
export const START: Mat3 = mul(aboutX(0.35), aboutY(0.4));

/** The orientation after a turn about the screen's x and y axes (a drag), in radians. */
export const turn = (orientation: Mat3, x: number, y: number): Mat3 =>
  mul(mul(CAMERA_BACK, mul(aboutX(x), aboutY(y))), mul(CAMERA, orientation));

/** The orientation after `angle` radians of the idle spin. */
export const spin = (orientation: Mat3, angle: number): Mat3 => mul(about(SPIN_AXIS, angle), orientation);

/** A world point on screen: x, y in viewBox units, and its depth (> 0 is nearer than the solid's centre). */
const project = (w: Vec3): Vec3 => {
  const p = apply(CAMERA, w);
  return [CENTRE[0] + RADIUS * p[0], CENTRE[1] - RADIUS * p[1], p[2]];
};
const onFloor = (w: Vec3): Vec3 => project([w[0], -FLOOR_DEPTH, w[2]]);

const n1 = (x: number) => x.toFixed(1);
const line = (a: Vec3, b: Vec3) => `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
const points = (loop: Vec3[]) => loop.map((p) => `${n1(p[0])},${n1(p[1])}`).join(" ");
const smoothstep = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The floor, which never moves: its grid lines and its rim, as path data. */
export const floor = (() => {
  const at = (x: number, z: number) => project([x, -FLOOR_DEPTH, z]);
  let grid = "";
  for (let i = 0; i <= CELLS; i++) {
    const t = -FLOOR_HALF + (2 * FLOOR_HALF * i) / CELLS;
    grid += line(at(t, -FLOOR_HALF), at(t, FLOOR_HALF)) + line(at(-FLOOR_HALF, t), at(FLOOR_HALF, t));
  }
  const corners = [at(FLOOR_HALF, -FLOOR_HALF), at(FLOOR_HALF, FLOOR_HALF), at(-FLOOR_HALF, FLOOR_HALF), at(-FLOOR_HALF, -FLOOR_HALF)];
  return { grid, rim: `M${corners.map((c) => `${n1(c[0])} ${n1(c[1])}`).join("L")}Z` };
})();

function convexHull(pts: Vec3[]): Vec3[] {
  const sorted = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = (o: Vec3, a: Vec3, b: Vec3) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Vec3[]) => {
    const out: Vec3[] = [];
    for (const p of list) {
      while (out.length >= 2 && side(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

function inside(x: number, y: number, loop: Vec3[]): boolean {
  let sign = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    const c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (c !== 0) {
      if (sign && Math.sign(c) !== sign) return false;
      sign = Math.sign(c);
    }
  }
  return true;
}

/** The face under a point of the viewBox, among those that look at the visitor; -1 when none. */
export function faceAt(orientation: Mat3, x: number, y: number): number {
  const toView = mul(CAMERA, orientation);
  const screen = vertices.map((p) => project(apply(orientation, p)));
  return faces.findIndex((loop, f) => apply(toView, normals[f])[2] > 0 && inside(x, y, loop.map((i) => screen[i])));
}

/** The two vertices, in the world, whose rays down to the floor are the projection's outermost. */
export function outermost(orientation: Mat3): [Vec3, Vec3] {
  const world = vertices.map((p) => apply(orientation, p));
  const pick = (sign: number) => world.reduce((best, w) => (sign * (w[0] + w[2]) > sign * (best[0] + best[2]) ? w : best));
  return [pick(1), pick(-1)];
}

export interface Edge {
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  /** Stroke opacity, 0 to 1: full in front and on the silhouette, faint behind it. */
  opacity: string;
  /** Stroke width in CSS px: thinner behind the silhouette. */
  width: string;
}

export interface Frame {
  /** The solid's 150 edges, in the order of the solid's `edges`. */
  edges: Edge[];
  /** The projection's outline, as polygon points. */
  outline: string;
  /** In the projection, the edges a viewer above the solid sees, as path data. */
  seen: string;
  /** In the projection, the edges hidden from that viewer, as path data. */
  hidden: string;
  /** The dashed rays from the solid down to its projection, as path data. */
  rays: string;
  /** The marked face on the solid and in the projection, as polygon points; "" when no face is marked. */
  mark: string;
  markOnFloor: string;
}

/**
 * One frame. `marked` is a face to mark (-1 for none): its rays replace the outermost ones.
 * `tips` are the two world points the outermost rays start from: `outermost(orientation)`, or
 * points on their way there when the caller eases them.
 */
export function draw(orientation: Mat3, marked = -1, tips: Vec3[] = outermost(orientation)): Frame {
  const world = vertices.map((p) => apply(orientation, p));
  const screen = world.map(project);
  const shadow = world.map(onFloor);

  // An edge is in front when one of its two faces looks at the visitor, so the edges of the
  // silhouette are as bold as the nearest ones. Past the silhouette an edge fades over a short
  // turn instead of dropping at once.
  const toView = mul(CAMERA, orientation);
  const facing = normals.map((n) => apply(toView, n)[2]);
  const drawn = edges.map(([a, b], i) => {
    const p = screen[a];
    const q = screen[b];
    const near = smoothstep(-0.16, 0, Math.max(facing[edgeFaces[i][0]], facing[edgeFaces[i][1]]));
    return { x1: n1(p[0]), y1: n1(p[1]), x2: n1(q[0]), y2: n1(q[1]), opacity: (0.22 + 0.78 * near).toFixed(3), width: (0.8 + 1.45 * near).toFixed(2) };
  });

  // The projection is the view from above: an edge shows when one of its two faces looks up.
  const up = normals.map((n) => apply(orientation, n)[1] > 0);
  let seen = "";
  let hidden = "";
  edges.forEach(([a, b], i) => {
    const d = line(shadow[a], shadow[b]);
    if (up[edgeFaces[i][0]] || up[edgeFaces[i][1]]) seen += d;
    else hidden += d;
  });

  let rays = "";
  if (marked >= 0) for (const i of faces[marked]) rays += line(screen[i], shadow[i]);
  else for (const w of tips) rays += line(project(w), onFloor(w));

  return {
    edges: drawn,
    outline: points(convexHull(shadow)),
    seen,
    hidden,
    rays,
    mark: marked < 0 ? "" : points(faces[marked].map((i) => screen[i])),
    markOnFloor: marked < 0 ? "" : points(faces[marked].map((i) => shadow[i])),
  };
}

/** `from` moved a share `t` of the way to `to`, point by point: the rays glide between vertices. */
export const ease = (from: Vec3[], to: Vec3[], t: number): Vec3[] => from.map((p, i) => add(p, scale(sub(to[i], p), t)));
