# Scholarships come as a snapshot from a data repo, built into the static site

The scholarships page (`/hoc-bong/`) lists scholarships announced across many scholarship sources, the first being the student affairs office of HCMUS (ctsv.hcmus.edu.vn). An aggregator, built separately, gathers them twice a day, and the page must show its newest data as soon as it arrives. The site is static on GitHub Pages with no server (ADR 0001). So the aggregator hands over a whole scholarship snapshot in a separate public repo, every new snapshot rebuilds the static site, and the site owns the snapshot's format.

## Decision

- **Build-time rendering**: scholarships are rendered to HTML at build time like every other page, and no script fetches them in the browser. Each new snapshot triggers a rebuild (a few minutes), which a twice-daily aggregator does not notice.
- **The page** lists scholarships and links to each announcement on its source. It copies no announcement's text and has no page per scholarship; the contract's stable `id` leaves room for one later. It is published and in the sitemap, but kept out of the nav and the footer until its design is done. Open scholarships come first, nearest deadline still ahead first and those without a deadline last, then closed ones, latest deadline first. A scholarship several sources called for is one card: its earliest and latest deadline, then a block per source with that source's facts and announcements. The call comes first, then updates and results by date. The page shows "Cập nhật lần cuối" from the snapshot's `generatedAt`.
- **The contract** belongs to the site. A Zod schema in a plain module of this repo is its only definition; not a content collection, since the snapshot is one file with an envelope and references between its parts, and tests import the schema. `docs/scholarship-snapshot.md` explains it to the aggregator's authors and stands on its own: the scholarship terms, every field, the rules a schema cannot hold, what the aggregator owns, and how to deliver and preview a snapshot. A JSON Schema generated from the Zod schema (`z.toJSONSchema`) is committed next to it, and a test fails when the two differ, so an aggregator in any language can check its output; Zod refinements (one call per listing, a `source` naming an entry of `sources`) do not carry over, and the site's build stays the final judge. The aggregator's repo keeps copies of the doc, the JSON Schema and the fixture, each headed with the site commit and `schemaVersion` it was copied from, and copies them again when the contract changes. The snapshot is one file, `scholarships.json`: `{ schemaVersion, generatedAt, sources: [{ id, name, url }], scholarships: [...] }`. A scholarship has:
  - required: `id` (stable across runs), `title` (naming its round: "Học bổng Vallet 2026"), `listings` (at least one, one per source that called for the scholarship), `announcements` (exactly one of `kind: "call"` per listing; each has `kind` `call` | `update` | `result`, `title`, `url`, `source` naming an entry of `sources`, and `publishedAt`);
  - optional: `provider`.

  A listing holds what one source states:
  - required: `source` (naming an entry of `sources`);
  - optional: `deadline` (`YYYY-MM-DD` in Vietnam time, the latest one after an extension), `amount` (the source's words, never parsed into a number), `eligibility` (one or two sentences), `schools` (the only schools whose students may apply; absent when the source names none), `level` (`undergraduate` | `graduate`).

  The page leaves out a missing optional field. A snapshot that breaks the schema, or carries an unknown `schemaVersion`, fails the build.
- **Whole snapshots, not changes**: every snapshot holds every scholarship to show at that moment. A scholarship missing from it is gone from the page.
- **Open or closed is computed at build time**, by comparing the latest deadline the scholarship's listings state with the date of the snapshot's `generatedAt` in Vietnam time, not with the build date: one snapshot always builds the same page, and the fixture's tests do not age. Every aggregator run changes `generatedAt` and so makes a commit and a rebuild, so in practice it is the build date; a release builds with a snapshot at most about half a day old. A scholarship whose listings state no deadline counts as open. There is no scheduled rebuild.
- **The text is untrusted**: the aggregator extracts it from other people's pages. Every field renders as plain text, never through `set:html`, and every URL must be `https:`.
- **Storage**: the public repo `pima-academy/scholarship-data` holds `scholarships.json` on `main`, and its history keeps every snapshot. It is public because everything in it is already public on the sources.
- **Trigger**: on every push to its `main`, a workflow of the data repo calls the `workflow_dispatch` of this repo's `pages.yml` and passes the commit's SHA. It authenticates with a fine-grained token limited to this repo with only **Actions: write**. `pages.yml` checks the data repo out at that SHA with git. A release (a push to `main` here) builds with the data repo's `main`. If the checkout fails, the deploy fails and the last deploy stays live. A push to any other branch of the data repo never reaches pimavn.com.
- **Releases**: a rebuild for new data deploys `main` as it is. It is not a release, and data never passes through `dev`. The page's code reaches `main` through an ordinary release.
- **One input, three uses**: the build reads the snapshot named by `SCHOLARSHIPS`, a file path or an `https:` URL. When it is unset, the build reads a fixture in this repo: about ten scholarships written by hand from real announcements of two sources, covering rounds both called for, a call alone, an update, a result, missing optional fields, a closed scholarship, one without a deadline, and a graduate one. Development and pull request CI use the fixture and never the live data. Production uses the data repo. An aggregator author points `SCHOLARSHIPS` at their own output, or at the raw URL of a commit on a branch of the data repo, and runs `npm run dev`.
- **What the aggregator owns**:
  - what counts as a scholarship (a round with a call; a result whose call nobody gathered is dropped);
  - gathering one round seen in several sources under one scholarship, with a listing for each and no facts merged between them;
  - keeping a scholarship for 14 days after its latest deadline or, when no listing states one, for 60 days after its newest call;
  - keeping a source's previous listings and announcements when reading that source fails, instead of dropping them.

  The site checks the schema and nothing else: it does not guard against an empty snapshot or a sudden drop.

Update (2026-12): the facts of a scholarship moved into listings, one per source, and the decision above describes the new shape. Schools often post the same round, each with its own deadline and conditions, and with one set of facts per scholarship the deadline shown was right only for whichever school posted last. `schemaVersion` stays 1: only snapshots with no scholarships had been published, they stay valid, and a raised version would fail every deploy until a new snapshot was pushed. Retention, once 180 days after the deadline, is shorter too.

## Considered Options

- **Fetch in the browser**: the newest data at once, but it needs an endpoint with CORS and a script on the page, search engines see nothing, and a failed fetch shows readers an empty list.
- **Server-side rendering on another host**: leaves GitHub Pages (ADR 0001) for data that changes twice a day.
- **Commit the snapshot into this repo**: `main` only takes pull requests with green CI (#143). The aggregator would have to auto-merge two pull requests a day or bypass that rule, and `main` would gain about 730 commits a year, each merged back into `dev`.
- **A shared drive or a Sheet**: already in use at PiMA, but Drive does not serve raw files reliably (ADR 0006) and keeps little history.
- **Object storage (R2, S3)**: one more vendor and account to keep alive.
- **`repository_dispatch`**: needs **Contents: write**, which can push code to this repo.
- **Reading the snapshot through `raw.githubusercontent.com` in the deploy**: it caches for about five minutes, so a rebuild started right after a push may build the previous snapshot.
- **A scheduled rebuild**: not needed while every aggregator run makes a commit, and GitHub disables schedules in a public repo after 60 days without activity.
- **A CI job in the data repo that builds the site with a branch's snapshot**: left to the aggregator's own work. Running the site locally with `SCHOLARSHIPS` already shows whether a snapshot is valid and how it looks.
