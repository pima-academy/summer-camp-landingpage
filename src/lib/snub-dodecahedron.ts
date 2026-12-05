// The snub dodecahedron, the solid of PiMA's symbol (docs/brand.md, "Logo"), from its
// construction: the 12 pentagons of a regular dodecahedron are pushed out along their normals
// and turned about them until the gaps between them close with 80 equilateral triangles.
// 60 vertices on a sphere of radius 1, 150 edges of one length, 92 faces.
// Kept free of DOM code (and erasable-only TS) so node can unit-test it
// (scripts/snub-dodecahedron.test.mjs) and both the build and the browser can draw from it.

export type Vec3 = [number, number, number];

const PHI = (1 + Math.sqrt(5)) / 2;
/** Edge length of the dodecahedron below, which the pentagons keep. */
const EDGE = 2 / PHI;
// The one distance and the one turn at which every edge has the same length, found by solving
// "the three edges that leave a pentagon's corner are as long as its sides" to machine precision.
// The turn's sign picks one of the solid's two mirror forms.
const PENTAGON_DISTANCE = 1.9809159472818409 * EDGE;
const PENTAGON_TURN = 0.22874989202203308;

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec3): Vec3 => scale(a, 1 / length(a));

/** The dodecahedron's 12 faces: unit normal and the five spokes from the face's centre to its corners, counter-clockwise seen from outside. */
function pentagons(): { normal: Vec3; spokes: Vec3[] }[] {
  const corners: Vec3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push([x, y, z]);
  for (const a of [-1 / PHI, 1 / PHI]) for (const b of [-PHI, PHI]) corners.push([0, a, b], [a, b, 0], [b, 0, a]);
  const normals: Vec3[] = [];
  for (const a of [-1, 1]) for (const b of [-PHI, PHI]) normals.push([0, b, a], [a, 0, b], [b, a, 0]);
  return normals.map((raw) => {
    const normal = unit(raw);
    const top = Math.max(...corners.map((c) => dot(c, normal)));
    const centre = scale(normal, top);
    const own = corners.filter((c) => top - dot(c, normal) < 1e-9).map((c) => sub(c, centre));
    const u = unit(own[0]);
    const w = cross(normal, u);
    const angle = (p: Vec3) => Math.atan2(dot(p, w), dot(p, u));
    return { normal, spokes: own.sort((p, q) => angle(p) - angle(q)) };
  });
}

/** The 60 vertices, on the unit sphere: pentagon i's corner j is vertex 5i + j. */
export const vertices: Vec3[] = (() => {
  const c = Math.cos(PENTAGON_TURN);
  const s = Math.sin(PENTAGON_TURN);
  const out: Vec3[] = [];
  for (const { normal, spokes } of pentagons())
    for (const p of spokes) out.push(add(scale(normal, PENTAGON_DISTANCE), add(scale(p, c), scale(cross(normal, p), s))));
  const radius = length(out[0]);
  return out.map((p) => scale(p, 1 / radius));
})();

/** The 150 edges as vertex pairs: the pairs one edge length apart. */
export const edges: [number, number][] = (() => {
  const edge = length(sub(vertices[0], vertices[1]));
  const out: [number, number][] = [];
  for (let a = 0; a < vertices.length; a++)
    for (let b = a + 1; b < vertices.length; b++) if (Math.abs(length(sub(vertices[a], vertices[b])) - edge) < 1e-6) out.push([a, b]);
  return out;
})();

/** The 92 faces as vertex loops, counter-clockwise seen from outside: the 12 pentagons, then the 80 triangles. */
export const faces: number[][] = (() => {
  const out: number[][] = [];
  for (let i = 0; i < 12; i++) out.push([0, 1, 2, 3, 4].map((j) => 5 * i + j));
  const next = vertices.map(() => new Set<number>());
  for (const [a, b] of edges) {
    next[a].add(b);
    next[b].add(a);
  }
  // The pentagons have no chord, so every triple of joined vertices is a triangle of the solid.
  for (let a = 0; a < vertices.length; a++)
    for (const b of next[a])
      if (b > a)
        for (const c of next[b])
          if (c > b && next[a].has(c)) {
            const outward = dot(cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a])), vertices[a]) > 0;
            out.push(outward ? [a, b, c] : [a, c, b]);
          }
  return out;
})();

/** Each face's unit normal (its centre's direction: every face is regular). */
export const normals: Vec3[] = faces.map((loop) => unit(loop.reduce<Vec3>((sum, i) => add(sum, vertices[i]), [0, 0, 0])));

/** The two faces that meet at each edge, in the order of `edges`. */
export const edgeFaces: [number, number][] = edges.map(([a, b]) => {
  const pair: number[] = [];
  faces.forEach((loop, f) => {
    if (loop.includes(a) && loop.includes(b)) pair.push(f);
  });
  return [pair[0], pair[1]];
});
