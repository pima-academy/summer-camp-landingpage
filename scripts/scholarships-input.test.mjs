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
        listings: [{ source: "src", deadline: "2026-12-20" }],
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
  assert.equal(titles(list).length, 10);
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

// ---- An https: URL, fetched at build time ----------------------------------------------------

const RAW = "https://raw.githubusercontent.com/pima-academy/scholarship-data/0123abc/scholarships.json";

/** A stand-in for `fetch` that answers every request with `response()` and records the URLs. */
function fakeFetch(response) {
  const urls = [];
  const fetch = async (url) => {
    urls.push(String(url));
    return response();
  };
  return Object.assign(fetch, { urls });
}

test("an https: URL: the page shows the snapshot fetched from it", async () => {
  const fetch = fakeFetch(() => new Response(JSON.stringify(snapshot("Từ URL"))));
  const list = await loadScholarships(RAW, fetch);
  assert.deepEqual(fetch.urls, [RAW]);
  assert.deepEqual(titles(list), ["Từ URL"]);
});

test("a URL that is not https: fails without being fetched", async () => {
  for (const url of ["http://example.com/scholarships.json", "file:///tmp/scholarships.json"]) {
    const fetch = fakeFetch(() => new Response(JSON.stringify(snapshot())));
    await assert.rejects(loadScholarships(url, fetch), (e) => {
      assert.ok(e.message.startsWith(`SCHOLARSHIPS=${url}: `), e.message);
      assert.match(e.message, /https:/);
      return true;
    });
    assert.deepEqual(fetch.urls, []);
  }
});

test("a fetch answered with an error status fails, naming the URL and the status", async () => {
  const fetch = fakeFetch(() => new Response("404: Not Found", { status: 404, statusText: "Not Found" }));
  await assert.rejects(loadScholarships(RAW, fetch), (e) => {
    assert.ok(e.message.startsWith(`SCHOLARSHIPS=${RAW}: `), e.message);
    assert.match(e.message, /404 Not Found/);
    return true;
  });
});

test("a fetch that cannot reach the server fails, naming the URL and the reason", async () => {
  const fetch = fakeFetch(() => {
    throw new TypeError("fetch failed", { cause: new Error("getaddrinfo ENOTFOUND raw.githubusercontent.com") });
  });
  await assert.rejects(loadScholarships(RAW, fetch), (e) => {
    assert.ok(e.message.startsWith(`SCHOLARSHIPS=${RAW}: `), e.message);
    assert.match(e.message, /ENOTFOUND/);
    return true;
  });
});

test("a fetched snapshot that is not JSON fails, naming the URL", async () => {
  const fetch = fakeFetch(() => new Response("<html>not json</html>"));
  await assert.rejects(loadScholarships(RAW, fetch), { message: new RegExp(`^SCHOLARSHIPS=${RAW}: not valid JSON`) });
});
