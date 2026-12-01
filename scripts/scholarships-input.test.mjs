// The snapshot input of /hoc-bong/ (spec #153, ADR 0008 "One input, three uses"):
// `loadScholarships` reads the snapshot named by SCHOLARSHIPS (a path relative to the repo root,
// or an https: URL fetched at build time), the fixture when it is unset, and fails with a message
// naming the input and the reason. Module tests only; fetch is injected, so no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadScholarships } from "../src/sections/hoc-bong/scholarships.ts";

/** A one-scholarship snapshot, open on its generatedAt, titled `title`. */
function snapshot(title = "Học bổng thử") {
  return {
    schemaVersion: 1,
    generatedAt: "2026-12-01T08:30:00+07:00",
    sources: [{ id: "src", name: "Nguồn", url: "https://example.edu.vn" }],
    scholarships: [
      {
        id: "hoc-bong-thu",
        title,
        deadline: "2026-12-20",
        announcements: [
          { kind: "call", title: "Thông báo", url: "https://example.edu.vn/a", source: "src", publishedAt: "2026-11-01" },
        ],
      },
    ],
  };
}

/** A file holding `text` in a fresh temporary folder; its absolute path. */
function tempFile(text, name = "scholarships.json") {
  const file = join(mkdtempSync(join(tmpdir(), "scholarships-")), name);
  writeFileSync(file, text);
  return file;
}

const titles = (list) => [...list.open, ...list.closed].map((s) => s.title);

test("a file path: the page shows that snapshot", async () => {
  const list = await loadScholarships(tempFile(JSON.stringify(snapshot("Từ tệp"))));
  assert.deepEqual(titles(list), ["Từ tệp"]);
});

test("a path relative to the repo root", async () => {
  const list = await loadScholarships("src/data/scholarship-fixture.json");
  assert.equal(titles(list).length, 8);
});

test("a missing file fails, naming the input and the reason", async () => {
  await assert.rejects(loadScholarships("no/such/snapshot.json"), {
    message: /^SCHOLARSHIPS=no\/such\/snapshot\.json: .*no such file/,
  });
});

test("a file that is not JSON fails, naming the input and the reason", async () => {
  const file = tempFile("{ not json");
  await assert.rejects(loadScholarships(file), (e) => {
    assert.ok(e.message.startsWith(`SCHOLARSHIPS=${file}: not valid JSON`), e.message);
    return true;
  });
});

test("a snapshot that breaks the contract fails, naming the input and the broken field", async () => {
  const file = tempFile(JSON.stringify({ ...snapshot(), schemaVersion: 2 }));
  await assert.rejects(loadScholarships(file), (e) => {
    assert.ok(e.message.startsWith(`SCHOLARSHIPS=${file}: breaks the snapshot contract`), e.message);
    assert.match(e.message, /schemaVersion/);
    return true;
  });
});
