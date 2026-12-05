// The snub dodecahedron of the home hero's sphere (src/lib/snub-dodecahedron.ts) is the solid
// itself, not a look-alike (docs/brand.md, "Graphic motifs": a solid is drawn from its vertices).
import { test } from "node:test";
import assert from "node:assert/strict";
import { dot, edgeFaces, edges, faces, length, normals, sub, vertices } from "../src/lib/snub-dodecahedron.ts";

const close = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, `${message}: ${a} vs ${b}`);

test("60 vertices on the unit sphere, 150 edges, 12 pentagons and 80 triangles", () => {
  assert.equal(vertices.length, 60);
  for (const v of vertices) close(length(v), 1, "circumradius");
  assert.equal(edges.length, 150);
  assert.deepEqual(faces.map((f) => f.length), [...Array(12).fill(5), ...Array(80).fill(3)]);
  // Euler: V − E + F = 2.
  assert.equal(vertices.length - edges.length + faces.length, 2);
});

test("every edge has the same length, the snub dodecahedron's: circumradius / edge = 2.15583…", () => {
  const lengths = edges.map(([a, b]) => length(sub(vertices[a], vertices[b])));
  for (const l of lengths) close(l, lengths[0], "edge length");
  close(1 / lengths[0], 2.155837375115640, "circumradius over edge");
});

test("each vertex joins a pentagon and four triangles; each edge has two faces", () => {
  for (let v = 0; v < vertices.length; v++) {
    const around = faces.filter((f) => f.includes(v)).map((f) => f.length).sort();
    assert.deepEqual(around, [3, 3, 3, 3, 5], `vertex ${v}`);
  }
  for (const [i, pair] of edgeFaces.entries()) {
    assert.ok(pair[0] >= 0 && pair[1] >= 0 && pair[0] !== pair[1], `edge ${i}`);
  }
});

test("every face is flat, with its normal pointing out", () => {
  faces.forEach((loop, f) => {
    const heights = loop.map((i) => dot(vertices[i], normals[f]));
    for (const h of heights) close(h, heights[0], `face ${f}`);
    assert.ok(heights[0] > 0, `face ${f} looks out`);
  });
});
