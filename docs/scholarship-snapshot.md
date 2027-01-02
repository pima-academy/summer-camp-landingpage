# The scholarship snapshot

This document is the contract between the **aggregator** and the scholarships page of pimavn.com (`/hoc-bong/`). The aggregator writes one file, `scholarships.json`, the **scholarship snapshot**; the website reads it at build time and shows it. It is written for the aggregator's authors and their agents, and stands on its own.

The website owns the contract. Its source is a schema in the website's repository, `pima-academy/summer-camp-landingpage`, from which three files are published:

| File in the website's repository | What it is |
|---|---|
| `docs/scholarship-snapshot.md` | This document. |
| `docs/scholarship-snapshot.schema.json` | The JSON Schema (draft 2020-12) of the snapshot, generated from the website's schema. It checks the shape; the rules it cannot hold are listed under [Rules beyond the JSON Schema](#rules-beyond-the-json-schema). |
| `src/data/scholarship-fixture.json` | A valid snapshot of fourteen scholarships, written by hand from real announcements of two sources; a field is left out only where its announcement does not state the fact. Schools that two listings name are written one way, whatever each announcement wrote. One date is corrected: the ctsv-hcmus call for Mitsubishi UFJ 2026-2027, posted on 28/10/2026, gives its deadline as 04/11/2025, and the fixture has 2026. It covers open and closed scholarships, one without a deadline, two that both sources called for (one with different deadlines, one with the same), an update, a result shared by two scholarships, two listings naming the same school, every value of `level`, of `study` and of `hardship`, a listing with neither, and every optional field left out. It is an example, never data to publish: it holds outdated rounds and one deliberate markup-like string. |

The aggregator's repository keeps copies of all three (see [Copying the contract](#copying-the-contract)). The current contract is `schemaVersion` 1.

## Terms

**Scholarship**: one round (a year, a term) of a funding programme that learners apply for, granted by an organization outside PiMA Academy ("học bổng"), such as Học bổng Vallet 2026. Each round is a scholarship of its own: Vallet 2025 and Vallet 2026 are two scholarships, and so are two rounds of one year for different levels. A scholarship PiMA Academy grants, or one awarded without an application, is not one.

**Announcement**: one post on a scholarship source about a scholarship ("bài đăng"): its **call** for applications, an **update** (an extension, a further call) or a **result** (provisional or final results, the award ceremony). Each source that called for a scholarship has exactly one call for it; its later posts about the round are updates or results. An update or a result may belong to several scholarships (one results list for two rounds). A result may come from a source that never called for the scholarship; a result whose call nobody gathered, from any source, belongs to none.

**Listing**: one scholarship as one scholarship source gives it: the deadline, amount, eligibility, schools, level, kind of study and hardship condition that source states, opened by that source's call. A scholarship has one listing per source that called for it. Only its title and provider are shared; nothing is merged between listings, and an update changes the facts of its own source's listing only.

**Provider**: the organization that grants or funds a scholarship ("đơn vị cấp học bổng"), such as AmCham Việt Nam. It is often not the scholarship source that announces it.

**Deadline**: the last day to apply for a scholarship through one source, in Vietnam time. It belongs to a listing: schools that post the same round each keep their own, and an extension moves only that of the source that posted it. A scholarship's **earliest** and **latest deadline** are the first and the last its listings state; they are derived from the listings, never stored in the snapshot. A scholarship is open until its latest deadline ends and closed after; it counts as open when no listing states a deadline.

**Scholarship snapshot**: everything the aggregator hands the website in one run: every scholarship to show at that moment, with the sources it comes from. Each snapshot replaces the previous one whole; a scholarship missing from it is gone from the website.

**Aggregator**: the process outside the website that reads every scholarship source and hands the website all current scholarships, in the format this document sets ("bộ tổng hợp"). It decides what counts as a scholarship and gathers one round seen in several sources under one scholarship, with a listing for each; the website shows what it hands over.

**Scholarship source**: a website the aggregator reads scholarships from, such as a university's student affairs office (ctsv.hcmus.edu.vn) ("nguồn học bổng").

## The file

One JSON file, `scholarships.json`, encoded in UTF-8. Text values are in the language of the source (Vietnamese) and the website shows them as given; it does not translate, reformat or parse them.

### Example

Two sources and two scholarships, as of the morning of 1 December 2026 in Vietnam. The first is open and has two listings, one per source that called for it, each with its own deadline; the first listing sets every optional field, and an extension its source posted moved its deadline. The second scholarship is closed, has one listing and leaves most optional fields out. The domains are made up.

```json
{
  "schemaVersion": 1,
  "generatedAt": "2026-12-01T08:30:00+07:00",
  "sources": [
    {
      "id": "ctsv-truong-a",
      "name": "Phòng Công tác Sinh viên, Trường Đại học A",
      "url": "https://ctsv.truong-a.example"
    },
    {
      "id": "quy-b",
      "name": "Quỹ Học bổng B",
      "url": "https://quy-b.example"
    }
  ],
  "scholarships": [
    {
      "id": "quy-b-dai-hoc-2026",
      "title": "Học bổng Quỹ B 2026 dành cho sinh viên đại học",
      "provider": "Quỹ Học bổng B",
      "listings": [
        {
          "source": "ctsv-truong-a",
          "deadline": "2026-12-15",
          "amount": "15.000.000 VNĐ",
          "eligibility": "Sinh viên năm hai trở lên có điểm trung bình từ 3,2/4.",
          "schools": ["Trường Đại học A", "Trường Đại học C"],
          "level": "undergraduate",
          "study": ["in-vietnam"],
          "hardship": "not-required"
        },
        {
          "source": "quy-b",
          "deadline": "2026-12-20",
          "amount": "15.000.000 VNĐ"
        }
      ],
      "announcements": [
        {
          "kind": "call",
          "title": "Thông báo Học bổng Quỹ B năm 2026",
          "url": "https://ctsv.truong-a.example/news/hoc-bong-quy-b-2026",
          "source": "ctsv-truong-a",
          "publishedAt": "2026-11-02"
        },
        {
          "kind": "update",
          "title": "Gia hạn nộp hồ sơ Học bổng Quỹ B năm 2026",
          "url": "https://ctsv.truong-a.example/news/gia-han-hoc-bong-quy-b-2026",
          "source": "ctsv-truong-a",
          "publishedAt": "2026-11-25"
        },
        {
          "kind": "call",
          "title": "Học bổng Quỹ B 2026 cho sinh viên đại học",
          "url": "https://quy-b.example/dai-hoc-2026",
          "source": "quy-b",
          "publishedAt": "2026-11-05"
        }
      ]
    },
    {
      "id": "quy-b-cao-hoc-2026",
      "title": "Học bổng Quỹ B 2026 dành cho học viên cao học",
      "listings": [
        {
          "source": "quy-b",
          "deadline": "2026-11-20",
          "level": "graduate"
        }
      ],
      "announcements": [
        {
          "kind": "call",
          "title": "Học bổng Quỹ B 2026 cho học viên cao học",
          "url": "https://quy-b.example/cao-hoc-2026",
          "source": "quy-b",
          "publishedAt": "2026-11-05"
        },
        {
          "kind": "result",
          "title": "Kết quả Học bổng Quỹ B năm 2026",
          "url": "https://quy-b.example/ket-qua-2026",
          "source": "quy-b",
          "publishedAt": "2026-11-30"
        }
      ]
    }
  ]
}
```

### The snapshot

| Field | Type | Meaning |
|---|---|---|
| `schemaVersion` | the number `1` | The version of this contract the file follows. Any other value is rejected. |
| `generatedAt` | string, required | When the aggregator made this snapshot: an ISO 8601 date-time with seconds and an offset, `2026-12-01T08:30:00+07:00` or `2026-12-01T01:30:00Z` (fractional seconds allowed). A time without an offset is rejected. The page shows it as "Cập nhật lần cuối", and its date in Vietnam time decides which scholarships are open when the page is built (see [How the page reads the snapshot](#how-the-page-reads-the-snapshot)). |
| `sources` | array of sources, required | Every scholarship source a listing or an announcement of this snapshot comes from. May be empty. |
| `scholarships` | array of scholarships, required | Every scholarship to show. May be empty; the page then says no scholarship is open. |

### A source

| Field | Type | Meaning |
|---|---|---|
| `id` | string of `a-z`, `0-9` and `-`, required | The aggregator's name for the source, which listings and announcements refer to: `ctsv-hcmus`. Unique among the sources. |
| `name` | string, required | The source's name as the page shows it, at the head of the source's entry in a scholarship's unfolded row: "Phòng Công tác Sinh viên, Trường ĐH Khoa học Tự nhiên, ĐHQG-HCM". |
| `url` | `https:` URL, required | The source's home page. |

### A scholarship

| Field | Type | Meaning |
|---|---|---|
| `id` | string of `a-z`, `0-9` and `-`, required | Names the scholarship, unique in the snapshot and stable across runs: the same round keeps its id in every snapshot. |
| `title` | string, required | Names the round, not the programme: "Học bổng Vallet 2026", not "Học bổng Vallet". |
| `provider` | string, optional | Who grants or funds the scholarship (the provider), when the announcements say. |
| `listings` | array of listings, at least one, required | One per source that called for the scholarship. |
| `announcements` | array of announcements, required | Every announcement of the scholarship, from every source; exactly one call per listing (so never empty). |

Every other fact is in a listing: a `deadline`, `amount`, `eligibility`, `schools`, `level`, `study` or `hardship` on the scholarship itself is rejected.

### A listing

Each fact is as this source's own announcements state it, never taken from another source's.

| Field | Type | Meaning |
|---|---|---|
| `source` | string, required | The `id` of the entry of `sources` that states these facts. Unique among the scholarship's listings. |
| `deadline` | date `YYYY-MM-DD`, optional | The last day to apply, in Vietnam time; after an extension by this source, the latest one. Left out when this source gives none. |
| `amount` | string, optional | What the scholarship is worth, in the source's own words: "15.000.000 VNĐ", "Toàn phần học phí". Never converted into a number. |
| `eligibility` | string, optional | Who may apply, in one or two sentences. |
| `schools` | array of strings, at least one, optional | The only schools whose students may apply. Left out when the source names none, that is, when students of any school may apply. One school is written the same way in every listing of every snapshot, so the strings can be compared. A limit to a group of schools ("sinh viên ĐHQGHN") is not here but in `eligibility`. |
| `level` | `"undergraduate"`, `"graduate"` or `"both"`, optional | The level of study the scholarship is for; `both` when learners of either level may apply. Left out when the source does not say. `both` is new (2027-01): until the aggregator writes it, a listing for both levels leaves `level` out too, so a missing `level` can still mean both. Every snapshot written that way stays valid. |
| `study` | array of `"in-vietnam"`, `"degree-abroad"`, `"short-abroad"`, at least one, each at most once, optional | The study the scholarship is for, by where the learner studies (see [Values of `study` and `hardship`](#values-of-study-and-hardship)). A scholarship with parts in several carries each value. Left out when the source does not say. |
| `hardship` | `"required"`, `"partly"` or `"not-required"`, optional | Whether a learner has to be in hardship to apply (see [Values of `study` and `hardship`](#values-of-study-and-hardship)). Left out when the source does not state who may apply, that is, exactly when `eligibility` is. |

#### Values of `study` and `hardship`

| `study` | Meaning |
|---|---|
| `in-vietnam` | Study or research in Vietnam: an award or tuition toward the degree the learner follows, or is admitted to, at a school in Vietnam; a short programme held in Vietnam. |
| `degree-abroad` | A whole degree at a school abroad: a bachelor's, a master's, a doctorate. |
| `short-abroad` | A stay abroad shorter than a degree, the learner staying enrolled at home: an exchange term, a summer school, a research stay, a trip to a conference or a forum. |

Hardship is a family in economic difficulty, a poor or near-poor household, an orphan, a disability.

| `hardship` | Meaning |
|---|---|
| `required` | Only learners in hardship may apply. |
| `partly` | One part is only for learners in hardship and another for the others, or the source asks for hardship or something else. |
| `not-required` | Hardship is no condition. |

### An announcement

| Field | Type | Meaning |
|---|---|---|
| `kind` | `"call"`, `"update"` or `"result"`, required | What the post is: the call for applications; an update (an extension, a further call, a change); a result (provisional or final results, the award ceremony). |
| `title` | string, required | The post's title, as the source gives it. |
| `url` | `https:` URL, required | The post on its source. The page links to it. |
| `source` | string, required | The `id` of the entry of `sources` the post is on. |
| `publishedAt` | date `YYYY-MM-DD`, required | The day the source posted it. |

One post can appear under several scholarships, with the same `url`, for example one results list for two rounds.

## Rules

### What the JSON Schema checks

Every rule of this section is in `scholarship-snapshot.schema.json`, so any JSON Schema validator (draft 2020-12) checks it:

- Unknown fields are rejected at every level, so a misspelt field (`dealine`) fails instead of hiding a fact.
- `schemaVersion` is `1`.
- Required fields are present, and every value has its type; `kind`, `level`, `hardship` and the entries of `study` take only the values listed above.
- Every string is non-empty. `listings` has at least one entry, and so do `schools` and `study` when present. `study` holds each value at most once (`uniqueItems`). Leave an optional field out rather than writing `""` or `[]`.
- Every URL, the sources' own included, starts with `https://` (lowercase) followed by a host, and holds no whitespace. `http:`, `javascript:` and relative URLs are rejected.
- `deadline` and `publishedAt` are real calendar dates in `YYYY-MM-DD` (`2026-02-30` is rejected); `generatedAt` is a date-time as described above. These are checked by a `pattern` as well as a `format`, so a validator that ignores `format` still checks them.
- A source's `id` and a scholarship's `id` match `^[a-z0-9-]+$`.

### Rules beyond the JSON Schema

The website also enforces these, which a JSON Schema cannot express. Check them in the aggregator before writing the file:

1. A scholarship has at most one listing per source.
2. Every listing's `source` has exactly one announcement of kind `call` under the scholarship: none, or two, is rejected.
3. The `source` of every announcement of kind `call` or `update` has a listing in the scholarship. A `result` may come from a source without one.
4. Every listing's and every announcement's `source` is the `id` of an entry of `sources`.
5. Scholarship ids are unique in the snapshot.
6. Source ids are unique in the snapshot.

The website's build is the final judge. It checks every rule above and, when the snapshot breaks any, fails with one error listing every problem, each with its path and, inside a scholarship, that scholarship's `id`:

```text
The scholarship snapshot breaks the contract (2 problems):
- scholarships[0].listings[0] (scholarship "quy-b-dai-hoc-2026"): needs exactly one announcement of kind "call" from "ctsv-truong-a", has 2
- scholarships[1].announcements[1].source (scholarship "quy-b-cao-hoc-2026"): "quy-c" is not the id of an entry of sources
```

A snapshot that breaks the contract never reaches the page: the deploy fails and the last good page stays live.

## How the page reads the snapshot

The aggregator does not need any of this to write a valid snapshot; it explains what readers see.

- **Today** is the calendar date of `generatedAt` in Vietnam time (UTC+7), never the date of the build. `2026-12-01T18:00:00Z` is already 2 December in Vietnam. When a reader opens the page later than that, a script takes the real date in Vietnam: it closes the scholarships that ended since, puts the open ones in that day's order, moves the calendar's line of today, its countdowns and its colours and the list's countdowns, and shows the week of that day. It does the same on every later date on which the page is still open.
- A scholarship is **open** when no listing states a `deadline` or the latest one stated is on or after today, and **closed** otherwise. A listing without a deadline is ignored when another states one.
- Open scholarships come first, by the nearest of their deadlines that is on or after today, those without a deadline last. Closed ones follow by their latest deadline, latest first. Ties go by `title`.
- **Filters** stand at the top, above the calendar, and hold for the calendar and the list alike. A filter shows only when the snapshot has something to tell apart by it: its listings state two of its options or more, and not every listing that states one states them all. At 767 px and below they fold under one button, "Bộ lọc", which counts the filters chosen ("2 đang chọn").
  - "Nơi học", by `study`: "Việt Nam" (`in-vietnam`), "Nước ngoài, ngắn hạn" (`short-abroad`), "Nước ngoài, toàn khóa" (`degree-abroad`).
  - "Bậc học", by `level`: "Đại học" (`undergraduate` and `both`), "Sau đại học" (`graduate` and `both`).
  - "Trường đang học", by `schools`: a menu of the schools whose student-affairs pages the aggregator reads all year, whether or not a listing names them, each written as the aggregator's school list writes it (`SCHOOLS` in `src/lib/scholarship-filter.ts`, a copy kept by hand), then "Trường khác" for a reader of any other school. It shows once one listing names a school.
  - "Yêu cầu hoàn cảnh khó khăn", by `hardship`: "Có" (`required` and `partly`), "Không" (`partly` and `not-required`). While "Có" is chosen, a line below the filters says that a reader in hardship may apply for the scholarships without the condition too.
- A scholarship shows when one of its listings passes every filter chosen. What a listing that leaves a fact out passes is set per filter, and "Tất cả" always shows it:
  - without `study`, no option: nothing says where the study is.
  - without `level`, both options, as `both` does.
  - without `schools`, every school and "Trường khác": it is open to all of them.
  - without `hardship`, "Không" only. "Có" shows only what a source states is for learners in hardship; the unfolded row says that this source does not state who may apply.
- "Trường khác" shows the listings without `schools` and those that name a school the menu lacks, and leaves out those only for schools of the menu. An open scholarship's listings whose deadline is over do not count.
- The **calendar** below it covers whole weeks from the Monday of today's week through the week of the latest deadline, five at least and eight at most, with one row per open scholarship, however many listings it has. Its days scroll sideways between the titles and a column of deadlines. A row's bar runs from the `publishedAt` of its earliest call to its latest deadline, lighter over the days already past, with a dot at the end of each deadline's day; the stretch up to a deadline three days away or less is orange, and so are the days before it, back to the start of the bar, when an earlier deadline is already over. A deadline after the calendar's last day has no dot: the bar runs to the last day. The deadline column gives the next deadline with the days left ("Còn 8 ngày", "Hạn cuối hôm nay"), then the later ones, each another listing's, as "Nguồn khác: 09/12, 16/12"; a deadline after the last day is written with its year. A scholarship without a deadline has a row that says "Chưa có thông tin hạn nộp" and no bar. A line over the calendar counts the open scholarships in it, those that pass the filter, and names their nearest deadline. Each row leads to the scholarship's row in the list below, `/hoc-bong/#<id>`, an address that works as long as the `id` is stable.
- Below the calendar, the **list** is one table with a row per scholarship, under two tabs, "Đang nhận hồ sơ" and "Đã hết hạn", each with its number of scholarships that pass the filter. Beside the tabs a line says what the filters are while one is chosen, "Đang lọc theo bậc học: Đại học.", with a button that clears them: the filters are far above the list.
- A **row** gives the title with the provider under it, then three facts to compare:
  - "Giá trị": the amount of the listing whose deadline the row gives, or of the next one that states an amount. An open scholarship's row never gives the amount of a listing whose deadline is over, unless no other states one. Amounts are never compared as numbers, so two wordings of one sum are two amounts.
  - "Bậc học": every level the listings state. An open scholarship's row leaves out the level of a listing whose deadline is over, unless no other states one, and the filter goes by the same listings.
  - "Hạn nộp": the next deadline in full with the calendar's countdown; "Chưa có thông tin" when no listing gives one. A closed scholarship's row gives its latest deadline, without a countdown.
  - The other sources' amounts and deadlines are not in the row: when the scholarship has more than one source, "Xem thêm 2 nguồn khác" under the deadline counts them and invites the reader to unfold the row.
- Unfolded, the row has an entry per listing, under its source's `name`: its own deadline, amount and level where the listings differ, its `study` as "Nơi học" in the words of the filter, its eligibility as "Đối tượng", its schools (the name of a single one; the number of several, then their names), and its call as "Xem thông báo" with the date. `hardship` is not shown, only filtered by: the eligibility says it in the source's words. A listing without `eligibility` says so there, "Chưa có thông tin. Bạn vui lòng xem thông báo trên trang nguồn." That source's updates and results follow under their own titles, by `publishedAt`.
- The entries are ordered by the date of their call, then by source `id`. Sources with announcements but no listing follow, each under its `name`, by the date of their first announcement, then by `id`.
- Updates are labelled "Cập nhật" and results "Kết quả". An amount or a level no listing states is a dash in its cell, and a fact a listing leaves out is not in its entry, but for the eligibility, and a deadline where the listings differ. Dates are shown as `dd/mm/yyyy` (`dd/mm` in the calendar), `level` as "Đại học", "Sau đại học" or, for `both`, "Đại học, Sau đại học".
- Every text is shown as plain text: markup in a value (`<b>tốt</b>`) appears as those characters, never as formatting. Strip markup in the aggregator.
- The page copies no announcement's text beyond its title and the facts above; each announcement on its source is the official text.

## What the aggregator owns

The website checks the contract and nothing else. It does not guard against an empty snapshot or a sudden drop in the number of scholarships. The aggregator owns:

- **What counts as a scholarship**: a round with a call. A post that is not about one round, such as a policy notice, is dropped, and so is a result whose call was never gathered.
- **Listings, not merged facts**: one round seen in several sources is one scholarship, with a listing for each source that called for it, every source's announcements under it and every source in `sources`. Each listing holds what its own source states; facts are never merged or corrected across listings.
- **One name per school**: the website compares the strings of `schools` as they are and cannot tell that two spellings mean one school. A school of the website's menu is written in `schools` exactly as the menu writes it; any other way of writing it counts as another school, under "Trường khác".
- **Retention**: a scholarship stays in the snapshot for 14 days after its latest deadline or, when no listing states a deadline, for 60 days after its newest call.
- **Failed sources**: when reading a source fails, the snapshot keeps that source's listings and announcements from the previous snapshot instead of dropping them. The other sources' listings, of the same scholarships too, are rebuilt as usual.
- **A new `generatedAt` on every run**, even when nothing else changed.
- **Stable ids**: a scholarship keeps its `id` from run to run.

## Delivery

- The snapshot lives in the public repository `pima-academy/scholarship-data`, as `scholarships.json` at its root.
- A push to its `main` publishes. A workflow of that repository then starts the website's deploy with the pushed commit's SHA, and pimavn.com is rebuilt from exactly that commit within minutes. No pull request and no review is involved.
- A release of the website itself builds with the snapshot on the data repository's `main` at that moment.
- Every other branch is for trials: nothing pushed there reaches pimavn.com.
- Every run makes a commit, since `generatedAt` changes every run. The repository's history keeps every snapshot.
- If the snapshot breaks the contract, or the repository cannot be checked out, the deploy fails and the previous page stays live.

## Preview

Build the website locally with your snapshot to see it on the page, without pushing anything to `main`.

One-time setup, with Node 24:

```sh
git clone https://github.com/pima-academy/summer-camp-landingpage.git
cd summer-camp-landingpage
npm ci
```

The environment variable `SCHOLARSHIPS` names the snapshot the build reads: a file path (relative to the website's repository root, or absolute) or an `https:` URL, fetched when the page is built. Any other URL scheme is refused. When it is unset, the build reads the fixture.

- **A file of yours**:

  ```sh
  SCHOLARSHIPS=../aggregator/out/scholarships.json npm run dev
  ```

  Open `http://localhost:4321/hoc-bong/` (the page is not linked from the menu). The dev server reads the file again on every reload. When the snapshot breaks the contract, the page shows the error instead.

- **A commit of the data repository**, for example one pushed to a trial branch:

  ```sh
  SCHOLARSHIPS=https://raw.githubusercontent.com/pima-academy/scholarship-data/<commit SHA>/scholarships.json npm run dev
  ```

  Use the commit's SHA, not the branch name: a raw URL by branch name is cached for about five minutes, so it can serve the previous snapshot.

- **One dev server at a time**: while a dev server of the checkout is running, `npm run dev` reuses it, with the `SCHOLARSHIPS` it was started with. When it is not attached to a terminal (an agent's shell), `npm run dev` starts it in the background and returns. Stop it with `npx astro dev stop` before starting it with another `SCHOLARSHIPS`.

- **A check before pushing**: `SCHOLARSHIPS=<path or URL> npm run build` builds the whole site as the deploy does. It exits non-zero and prints the error above when the snapshot breaks the contract, or names the input and the reason when it cannot be read, fetched or parsed as JSON.

## Copying the contract

The aggregator's repository keeps copies of this document, the JSON Schema and the fixture, so the aggregator and its agents read the contract without the website's repository at hand. Copy all three from one commit of the website's `main`, the branch pimavn.com is built from:

```sh
SITE_SHA=<commit SHA of the website's main>
BASE=https://raw.githubusercontent.com/pima-academy/summer-camp-landingpage/$SITE_SHA
curl -fsSLO "$BASE/docs/scholarship-snapshot.md"
curl -fsSLO "$BASE/docs/scholarship-snapshot.schema.json"
curl -fsSLO "$BASE/src/data/scholarship-fixture.json"
```

Head each copy with the website commit and the `schemaVersion` it was copied from:

- **The document**: a first line `<!-- Copied from pima-academy/summer-camp-landingpage at <commit SHA>; schemaVersion <n>. -->`.
- **The JSON Schema**: a first key `"$comment": "Copied from pima-academy/summer-camp-landingpage at <commit SHA>; schemaVersion <n>."`. Validators ignore `$comment`.
- **The fixture**: a snapshot rejects unknown fields, so it cannot carry a header of its own without becoming invalid. Its `schemaVersion` field names its version, and it is always copied together with the document, whose header names the commit.

Copy all three again whenever the contract changes, from the commit that changed it. Not every change raises `schemaVersion`: the move of the facts into listings left it at 1, since only snapshots with no scholarships had been published, and those stay valid; so did `study` and `hardship`, which are optional, and the value `both` of `level`. A snapshot may carry a new field or a new value only once the website's `main` has it, since an older build rejects what it does not know. The website rejects every `schemaVersion` but its own, so a snapshot of the old version fails every deploy until the aggregator writes the new one.
