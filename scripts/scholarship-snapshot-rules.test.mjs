// The scholarship snapshot contract's rules (spec #153, issue #157): `parseSnapshot` from
// src/lib/scholarship-snapshot.ts, imported directly, accepts the fixture and rejects each kind
// of broken snapshot with one error that names every problem's path and, inside a scholarship,
// its id. Needs no build.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseSnapshot } from "../src/lib/scholarship-snapshot.ts";
import { root } from "./test-lib.mjs";

/** The fixture the build reads when SCHOLARSHIPS is unset, as parsed JSON. */
const fixture = JSON.parse(readFileSync(join(root, "src/data/scholarship-fixture.json"), "utf8"));

/** A valid snapshot: two sources, two scholarships with one listing each, sharing one result. */
function valid() {
  return {
    schemaVersion: 1,
    generatedAt: "2026-12-01T08:30:00+07:00",
    sources: [
      { id: "truong-a", name: "Trường A", url: "https://a.edu.vn" },
      { id: "quy-b", name: "Quỹ B", url: "https://b.org.vn" },
    ],
    scholarships: [
      {
        id: "hoc-bong-dai-hoc",
        title: "Học bổng B cho sinh viên đại học",
        provider: "Quỹ B",
        listings: [
          {
            source: "truong-a",
            deadline: "2026-12-15",
            amount: "15.000.000 VNĐ",
            eligibility: "Sinh viên năm hai trở lên.",
            schools: ["Trường A"],
            level: "undergraduate",
            study: ["in-vietnam", "short-abroad"],
            hardship: "partly",
          },
        ],
        announcements: [
          { kind: "call", title: "Thông báo học bổng B", url: "https://a.edu.vn/news/b", source: "truong-a", publishedAt: "2026-11-01" },
          { kind: "result", title: "Kết quả học bổng B", url: "https://b.org.vn/ket-qua", source: "quy-b", publishedAt: "2026-12-20" },
        ],
      },
      {
        id: "hoc-bong-cao-hoc",
        title: "Học bổng B cho học viên cao học",
        listings: [{ source: "quy-b" }],
        announcements: [
          { kind: "call", title: "Thông báo học bổng B cao học", url: "https://b.org.vn/cao-hoc", source: "quy-b", publishedAt: "2026-11-02" },
          { kind: "result", title: "Kết quả học bổng B", url: "https://b.org.vn/ket-qua", source: "quy-b", publishedAt: "2026-12-20" },
        ],
      },
    ],
  };
}

/** `valid()` changed by `edit`. */
function broken(edit) {
  const snapshot = valid();
  edit(snapshot);
  return snapshot;
}

/** Has `quy-b` call for the first scholarship too, with its own deadline. */
function addSecondCall({ scholarships: [scholarship] }) {
  scholarship.listings.push({ source: "quy-b", deadline: "2026-12-10" });
  scholarship.announcements.push({
    kind: "call",
    title: "Học bổng B",
    url: "https://b.org.vn/dai-hoc",
    source: "quy-b",
    publishedAt: "2026-10-30",
  });
}

/** Asserts `parseSnapshot` throws one error whose message holds every one of `parts`. */
function rejects(snapshot, ...parts) {
  assert.throws(
    () => parseSnapshot(snapshot),
    (error) => {
      for (const part of parts) assert.ok(error.message.includes(part), `"${part}" missing from:\n${error.message}`);
      return true;
    },
  );
}

test("the fixture is a valid snapshot", () => {
  assert.doesNotThrow(() => parseSnapshot(fixture));
});

test("a snapshot with no scholarships is valid, as the one published on 2/12/2026", () => {
  const published = { schemaVersion: 1, generatedAt: "2026-12-02T09:36:00+07:00", sources: [], scholarships: [] };
  assert.deepEqual(parseSnapshot(published), published);
});

test("a result shared by two scholarships is valid", () => {
  assert.equal(parseSnapshot(valid()).scholarships.length, 2);
});

test("an http: announcement URL is rejected, naming the scholarship's id and the path", () => {
  rejects(
    broken((s) => (s.scholarships[1].announcements[0].url = "http://b.org.vn/cao-hoc")),
    "scholarships[1].announcements[0].url",
    '"hoc-bong-cao-hoc"',
  );
});

test("an http: source URL is rejected, naming the path", () => {
  rejects(
    broken((s) => (s.sources[1].url = "http://b.org.vn")),
    "sources[1].url",
  );
});

test("a javascript: URL is rejected", () => {
  rejects(
    broken((s) => (s.scholarships[0].announcements[1].url = "javascript:alert(1)")),
    "scholarships[0].announcements[1].url",
    '"hoc-bong-dai-hoc"',
  );
});

test("a scholarship two sources called for is valid, with a listing and a call each", () => {
  assert.doesNotThrow(() => parseSnapshot(broken(addSecondCall)));
});

test("a listing whose source has no call is rejected", () => {
  rejects(
    broken((s) => {
      addSecondCall(s);
      s.scholarships[0].announcements.pop();
    }),
    "(1 problem)",
    "scholarships[0].listings[1] (",
    '"hoc-bong-dai-hoc"',
    'exactly one announcement of kind "call" from "quy-b", has 0',
  );
});

test("a listing whose source has two calls is rejected", () => {
  rejects(
    broken((s) => {
      addSecondCall(s);
      s.scholarships[0].announcements.at(-1).source = "truong-a";
      s.scholarships[0].listings.pop();
    }),
    "(1 problem)",
    "scholarships[0].listings[0] (",
    '"hoc-bong-dai-hoc"',
    'exactly one announcement of kind "call" from "truong-a", has 2',
  );
});

test("a scholarship without a listing is rejected", () => {
  rejects(broken((s) => (s.scholarships[1].listings = [])), "scholarships[1].listings (", '"hoc-bong-cao-hoc"');
  rejects(broken((s) => delete s.scholarships[1].listings), "scholarships[1].listings (", '"hoc-bong-cao-hoc"');
});

test("two listings of one source are rejected", () => {
  rejects(
    broken((s) => s.scholarships[0].listings.push({ source: "truong-a", deadline: "2026-12-20" })),
    "(1 problem)",
    "scholarships[0].listings[1].source",
    '"hoc-bong-dai-hoc"',
    '"truong-a"',
  );
});

test("a call or an update from a source without a listing is rejected, a result is not", () => {
  const withKind = (kind) => broken((s) => (s.scholarships[0].announcements[1].kind = kind));
  for (const kind of ["call", "update"]) {
    rejects(withKind(kind), "(1 problem)", "scholarships[0].announcements[1].source", '"hoc-bong-dai-hoc"', '"quy-b"');
  }
  assert.doesNotThrow(() => parseSnapshot(withKind("result")));
});

test("an announcement whose source is not in sources is rejected", () => {
  rejects(
    broken((s) => (s.scholarships[1].announcements[1].source = "truong-c")),
    "scholarships[1].announcements[1].source",
    '"hoc-bong-cao-hoc"',
    '"truong-c"',
  );
});

test("a listing whose source is not in sources is rejected", () => {
  rejects(
    broken((s) => {
      s.scholarships[1].listings[0].source = "truong-c";
      s.scholarships[1].announcements[0].source = "truong-c";
    }),
    "scholarships[1].listings[0].source",
    '"hoc-bong-cao-hoc"',
    '"truong-c" is not the id of an entry of sources',
  );
});

test("a duplicate scholarship id is rejected", () => {
  rejects(
    broken((s) => (s.scholarships[1].id = "hoc-bong-dai-hoc")),
    "scholarships[1].id",
    '"hoc-bong-dai-hoc"',
  );
});

test("a source id other than a-z, 0-9 and - is rejected, like a scholarship's", () => {
  rejects(
    broken((s) => (s.sources[0].id = "Trường A")),
    "sources[0].id",
  );
});

test("a duplicate source id is rejected", () => {
  rejects(
    broken((s) => (s.sources[1].id = "truong-a")),
    "sources[1].id",
    '"truong-a"',
  );
});

test("an unknown field is rejected, at every level", () => {
  rejects(broken((s) => (s.scholarships[1].dealine = "2026-12-15")), "scholarships[1]", '"hoc-bong-cao-hoc"', "dealine");
  rejects(broken((s) => (s.scholarships[0].listings[0].provider = "Quỹ B")), "scholarships[0].listings[0]", '"hoc-bong-dai-hoc"', '"provider"');
  rejects(broken((s) => (s.scholarships[0].announcements[0].date = "2026-11-01")), "scholarships[0].announcements[0]", '"date"');
  rejects(broken((s) => (s.sources[0].logo = "https://a.edu.vn/logo.png")), "sources[0]", '"logo"');
  rejects(broken((s) => (s.version = 2)), '"version"');
});

test("a fact of a listing is rejected on the scholarship itself", () => {
  const facts = { deadline: "2026-12-15", amount: "15.000.000 VNĐ", eligibility: "Sinh viên.", schools: ["Trường A"], level: "graduate", study: ["in-vietnam"], hardship: "required" };
  for (const [name, value] of Object.entries(facts)) {
    rejects(broken((s) => (s.scholarships[1][name] = value)), "scholarships[1]", '"hoc-bong-cao-hoc"', `"${name}"`);
  }
});

test("an unknown schemaVersion is rejected", () => {
  rejects(broken((s) => (s.schemaVersion = 2)), "schemaVersion");
});

test("a malformed date is rejected", () => {
  rejects(broken((s) => (s.scholarships[0].listings[0].deadline = "15/12/2026")), "scholarships[0].listings[0].deadline", '"hoc-bong-dai-hoc"');
  rejects(broken((s) => (s.scholarships[0].listings[0].deadline = "2026-02-30")), "scholarships[0].listings[0].deadline");
  rejects(broken((s) => (s.scholarships[1].announcements[0].publishedAt = "2026-11-2")), "scholarships[1].announcements[0].publishedAt");
  rejects(broken((s) => (s.generatedAt = "2026-12-01T08:30:00")), "generatedAt");
});

test("an id outside [a-z0-9-] is rejected", () => {
  rejects(broken((s) => (s.scholarships[0].id = "Hoc bong")), "scholarships[0].id", '"Hoc bong"');
});

test("an empty string is rejected, wherever it is", () => {
  rejects(broken((s) => (s.scholarships[1].title = "")), "scholarships[1].title", '"hoc-bong-cao-hoc"');
  rejects(broken((s) => (s.scholarships[0].listings[0].amount = "")), "scholarships[0].listings[0].amount", '"hoc-bong-dai-hoc"');
  rejects(broken((s) => (s.scholarships[0].listings[0].schools[0] = "")), "scholarships[0].listings[0].schools[0]");
  rejects(broken((s) => (s.scholarships[0].announcements[1].title = "")), "scholarships[0].announcements[1].title");
  rejects(broken((s) => (s.sources[0].name = "")), "sources[0].name");
});

test("an empty schools is rejected", () => {
  rejects(broken((s) => (s.scholarships[0].listings[0].schools = [])), "scholarships[0].listings[0].schools", '"hoc-bong-dai-hoc"');
});

test("study is one or more of its values, each once", () => {
  const withStudy = (study) => broken((s) => (s.scholarships[0].listings[0].study = study));
  for (const study of [["in-vietnam"], ["degree-abroad"], ["short-abroad"], ["short-abroad", "degree-abroad", "in-vietnam"]]) {
    assert.deepEqual(parseSnapshot(withStudy(study)).scholarships[0].listings[0].study, study);
  }
  const at = "scholarships[0].listings[0].study";
  rejects(withStudy([]), at, '"hoc-bong-dai-hoc"');
  rejects(withStudy("in-vietnam"), at);
  rejects(withStudy(["abroad"]), `${at}[0]`);
  rejects(withStudy(["in-vietnam", "short-abroad", "in-vietnam"]), "(1 problem)", `${at}[2]`, '"in-vietnam" is given twice');
});

test("level is one of its values", () => {
  const withLevel = (level) => broken((s) => (s.scholarships[0].listings[0].level = level));
  for (const level of ["undergraduate", "graduate", "both"]) assert.doesNotThrow(() => parseSnapshot(withLevel(level)));
  for (const level of ["all", ["undergraduate", "graduate"]]) rejects(withLevel(level), "scholarships[0].listings[0].level", '"hoc-bong-dai-hoc"');
});

test("hardship is one of its values", () => {
  const withHardship = (hardship) => broken((s) => (s.scholarships[0].listings[0].hardship = hardship));
  for (const hardship of ["required", "partly", "not-required"]) assert.doesNotThrow(() => parseSnapshot(withHardship(hardship)));
  for (const hardship of ["none", true, ["required"]]) rejects(withHardship(hardship), "scholarships[0].listings[0].hardship", '"hoc-bong-dai-hoc"');
});

test("two problems in two scholarships are reported in one error", () => {
  rejects(
    broken((s) => {
      s.scholarships[0].announcements[0].url = "http://a.edu.vn/news/b";
      s.scholarships[1].announcements[1].url = "http://b.org.vn/ket-qua";
    }),
    "scholarships[0].announcements[0].url",
    '"hoc-bong-dai-hoc"',
    "scholarships[1].announcements[1].url",
    '"hoc-bong-cao-hoc"',
  );
});

test("a broken field and a broken rule are reported in one error", () => {
  rejects(
    broken((s) => {
      s.scholarships[0].dealine = "2026-12-15";
      s.scholarships[1].announcements[1].source = "truong-c";
    }),
    "dealine",
    "scholarships[1].announcements[1].source",
  );
});

test("a missing field, an unknown kind or schemaVersion does not hide a broken rule elsewhere", () => {
  rejects(
    broken((s) => {
      s.schemaVersion = 2;
      delete s.scholarships[0].title;
      s.scholarships[0].announcements[1].kind = "ket-qua";
      s.sources[1].id = "truong-a";
      s.scholarships[1].id = "hoc-bong-dai-hoc";
    }),
    "schemaVersion",
    "scholarships[0].title",
    "scholarships[0].announcements[1].kind",
    "sources[1].id",
    "scholarships[1].id",
  );
});

test("a snapshot that is not an object, or whose lists are not lists, is rejected without a crash", () => {
  rejects(null, "(the snapshot)");
  rejects(broken((s) => (s.sources = "truong-a")), "sources");
  rejects(broken((s) => (s.scholarships = {})), "scholarships");
  rejects(broken((s) => (s.scholarships[0] = "hoc-bong")), "scholarships[0]");
  rejects(broken((s) => (s.scholarships[1].listings = null)), "scholarships[1].listings", '"hoc-bong-cao-hoc"');
  rejects(broken((s) => (s.scholarships[1].announcements = null)), "scholarships[1].announcements", '"hoc-bong-cao-hoc"');
});
