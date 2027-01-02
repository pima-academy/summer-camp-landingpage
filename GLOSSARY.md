# pimavn.com

The PiMA Academy website: first moved off its Webflow export onto a code-only build without changing how it looked (the rebuild), restructured for agents (the refactor), then brought in line with PiMA's brand guidelines.

## Language

**PiMA Academy**:
The brand, and the organization the website speaks for: Công ty Cổ phần PiMA Academy, founded in January 2025. Every statement about the present, or about a span that reaches 2025 or later, names it PiMA Academy.
_Avoid_: PiMA (alone, for anything from 2025 on), Pima academy

**PiMA**:
The name of the project that came before PiMA Academy, from 2016 to 2024 (Projects in Mathematics and Applications). Used alone only in statements wholly about that period, and never as "dự án PiMA", since the P already stands for project.
_Avoid_: dự án PiMA, PIMA, Pima

**Trại hè PiMA**:
The product PiMA Academy runs: in full Trại hè Toán học và Ứng dụng PiMA, short Trại hè PiMA. Names every camp year since 2016, those held by the PiMA project included.
_Avoid_: Trại hè Toán học PiMA, PiMA camp, trại hè (alone, as a name)

**Old site**:
The Webflow export in `site/`, as served at pimavn.com before the switch-over. The reference for what the rebuild had to look like; now only an archive.
_Avoid_: legacy site, current site, baseline

**Jekyll site**:
PiMA's earlier site at pimavn.github.io, older than the old site: the blog of 2017-2019 and the summer camp pages of 2016-2023. A source for the camp archive pages and the blog's first posts, never served by the rebuild.
_Avoid_: old site (that is the Webflow export), old blog, legacy site

**Rebuild**:
The new code-only version of pimavn.com that replaces the old site, visually equivalent to it.
_Avoid_: new site, redesign, migration (for the result)

**Switch-over**:
The single moment pimavn.com stops serving the old site and starts serving the rebuild, for every page at once. Before it, visitors only ever see the old site.
_Avoid_: launch, go-live, cutover, migration (for the moment)

**Release**:
Publishing what has gathered on `dev` to pimavn.com, by merging `dev` into `main` in one pull request. The switch-over is the first release. A blog post merged straight into `main` publishes on its own and is not a release.
_Avoid_: deploy (that is what every merge into `main` triggers), launch, ship

**Defect fix**:
A change that removes something broken or superfluous from the old site. It may change what a page looks like, but it never changes brand colour, typography or layout.
_Avoid_: improvement, polish

**Brand guidelines**:
PiMA's rules for how the brand looks on the website (naming, logo, colour, typography, shapes, icons, photos), kept in the repo as the single source for every page and component.
_Avoid_: style guide, design system, brand book

**Section**:
A full-width band of a page with one purpose (hero, partners, press, contact form). A page is an ordered list of sections.
_Avoid_: block, module, row

**Primitive**:
One of the small fixed set of building blocks that carry a brand rule and repeat across sections: `Section`, `Button`, `Kicker`, `BrandName`, `Icon`, `PageTitle`. A new one needs a pattern repeated in two or more places and a brand rule; every primitive is shown on the catalogue page.
_Avoid_: base component, atom, design-system component

**Widget**:
A reusable component with behaviour or a fixed structure of its own but no brand rule to carry (`Slider`, `Lightbox`, `CampYearNav`, `SheetForm`, `FormField`, `ContactForm`, `ContentGap`). Lives next to the primitives, is not one.
_Avoid_: primitive (for these), plugin

**Tone**:
One of the five backgrounds a section may have (`white`, `surface`, `pale-lime`, `dark-green`, `black-grid`), together with the text colours that pass WCAG AA on it. A card may have any of them but `black-grid`. A section takes it with `Section`'s `tone`, a card with the `data-tone` attribute; neither paints a background of its own.
_Avoid_: theme, background colour, variant

**Signature element**:
The one thing on a page a visitor remembers, such as the home hero's sphere or the talent network's "250+". A page has one, and everything around it stays quiet.
_Avoid_: key moment, highlight, hero element

**Sphere**:
The home hero's figure and the home page's signature element: a snub dodecahedron, the solid of PiMA's symbol, turning over a square of grid that takes its projection from above.
_Avoid_: globe, ball, 3D model, snub

**Kicker**:
The short uppercase line above a heading, under a short PiMA Green rule (a tagline or a breadcrumb such as "PiMA academy > giới thiệu"). Not a heading itself.
_Avoid_: eyebrow, overline, tagline, subheading

**Lightbox**:
A full-screen layer over the page that shows one photo as large as the screen allows, and steps through the other photos of its set: an album of a camp archive page, or a year's covers. It is a widget.
_Avoid_: modal, popup, zoom viewer, gallery viewer

**Camp page**:
Removed (#107). The recruitment page for one edition of the PiMA summer camp (2025, 2026), with its own header and footer instead of the site's. The camp archive page replaced it, and its old URL redirects to that year's camp archive page.
_Avoid_: summer camp page (also names the camp overview page), event page

**Camp archive page**:
The page for one past edition of the PiMA summer camp ("trang chi tiết trại hè"), an academic record of that year (topic, team, entrance exam, lectures, exercises, further reading, group projects, photos) built from one template shared by every year. It carries no recruitment information.
_Avoid_: camp page, camp detail page, event page

**Camp overview page**:
The page about the PiMA summer camp as a programme (`/trai-he-pima/`, "Trại hè Toán học và Ứng dụng PiMA"): what it is, who it is for, what campers do, and every camp year with a link to its camp archive page. It holds nothing tied to one year's recruitment.
_Avoid_: camp page (the removed recruitment page), summer camp page, landing page

**Camp year**:
One year in which the PiMA summer camp took place, with one topic and one camp archive page. A camp year has one or more camp seasons.
_Avoid_: season (that is one campus), edition, camp (alone)

**Camp season**:
The camp held at one campus in one camp year ("mùa trại"). 2025 had two (TP.HCM and Hà Nội), so nine camp years from 2016 to 2026 hold ten camp seasons.
_Avoid_: camp year (when counting seasons), session, batch

**Project topic**:
One problem set for the group projects of a camp year ("đề tài dự án"), with its brief when there is one. Several project groups may work on the same topic, at one campus or at both.
_Avoid_: project (alone), student paper

**Project group**:
The three or four campers who worked on one project topic together, with their mentors, and the report, slides and notebooks they produced. Its report is what the old site called a student paper.
_Avoid_: student paper, team

**Camper**:
A participant of one camp year ("trại sinh"), named with the school or university they gave in that year's sources. Mentors and organizers are not campers, even when the same name appears as a camper in another year.
_Avoid_: student, attendee

**Campus**:
One of the places a camp year was held (Hà Nội, TP.HCM), each with its own dates and venue. A year may have one, two, or be held online.
_Avoid_: site, location, branch

**Refactor**:
The restructuring of the rebuild's code after the rebuild, so that an agent changes one section by reading one file: scoped CSS, one tokens file, section files, a fixed set of primitives. It aims to change nothing visible; small drift is accepted, broken behaviour is not.
_Avoid_: cleanup, rewrite, migration (for this phase)

**Expert**:
A person from outside PiMA who taught, spoke or advised at a PiMA activity ("chuyên gia đồng hành"), named with the title and post they had then. The website names only experts PiMA knows agreed to be shown.
_Avoid_: mentor (mentors are part of the camp team), speaker, advisor

**Talent network**:
PiMA's alumni, mentors and organizers taken together ("mạng lưới nhân tài"), wherever they now study or work. Experts are not part of it. The website speaks of it as a whole (its size, its members' achievements, where they are) and names none of its people.
_Avoid_: community (also covers learners and followers), members, alumni (only one part of it)

**Design defect**:
A flaw in the site's design (not a bug, not missing content) noticed along the way and logged rather than fixed on the spot.
_Avoid_: design bug, UX issue

**Content gap**:
A component, section or page of the old site that is empty or broken only because its content does not exist yet. The rebuild keeps it, out of visitors' sight, so it can be filled later.
_Avoid_: placeholder, stub, empty section

**Gap page**:
A whole page that is a content gap: a page of the old site with no content yet (course detail, team detail…). It exists only in development, at its old address, and is never built for visitors.
_Avoid_: draft page, hidden page, placeholder page

**Blog**:
The part of pimavn.com that lists blog posts, newest first, and shows each one on a page of its own. It replaced the old site's "Sự kiện & Blog" page; events are not part of it.
_Avoid_: news, events & blog, articles

**Blog post**:
One piece of writing published on the blog ("bài viết"), with a title, a date and optionally an author and a cover photo. Its body may hold mathematical formulas. The posts of 2017-2019 came from the Jekyll site, with their text unchanged. The posts of 2026 came from PiMA's Facebook page: each is one Facebook post, its own text and its photos' captions put in reading order, without the camp promotion and contact details around them.
_Avoid_: article, news item, event, entry

**Catalogue page**:
The development-only page (`/catalogue/`) that shows every primitive in every variant, to see what exists before building a section and to check a primitive change by eye. Never built for visitors.
_Avoid_: style guide, storybook, component library

**Contact form**:
The form on several pages through which a visitor sends PiMA their name, contact details and a message.
_Avoid_: email form, registration form, sign-up form

**Submission**:
One message a visitor sends through the contact form.
_Avoid_: lead, response, entry

**Scholarship**:
One round (a year, a term) of a funding programme that learners apply for, granted by an organization outside PiMA Academy ("học bổng"), such as Học bổng Vallet 2026. PiMA Academy only gathers scholarships for its readers; the scholarship's call is the source of truth. A scholarship PiMA Academy grants, or one awarded without an application, is not one of them.
_Avoid_: grant, funding, opportunity, programme (all its rounds together), học bổng PiMA

**Announcement**:
One post on a scholarship source about a scholarship ("bài đăng"): its call for applications, an update (an extension, a further call) or a result (provisional or final results, the award ceremony). Each source that called for a scholarship has exactly one call for it. An update or a result may belong to several scholarships (one results list for two rounds). A result may come from a source that never called for the scholarship; one whose call nobody gathered, from any source, belongs to none.
_Avoid_: post, news, notice, article (that is a blog post)

**Listing**:
One scholarship as one scholarship source gives it: the deadline, amount, eligibility, schools, level, kind of study and hardship condition that source states, opened by that source's call. A scholarship has one listing per source that called for it; only its title and provider are shared.
_Avoid_: merged facts, entry, offer

**Provider**:
The organization that grants or funds a scholarship ("đơn vị cấp học bổng"), such as AmCham Việt Nam; often not the scholarship source that announces it.
_Avoid_: sponsor, donor, source

**Deadline**:
The last day to apply for a scholarship through one source, in Vietnam time. It belongs to a listing, and an extension moves only that of the source that posted it. A scholarship's earliest and latest deadline are the first and the last its listings state; it is open until the latest one ends and closed after, and counts as open when no listing states one.
_Avoid_: due date, closing date, expiry

**Scholarship calendar**:
The chart above the scholarship list on the scholarships page ("lịch học bổng") that gives every open scholarship one row over a line of days, however many sources called for it. The days scroll sideways between the titles and a column of deadlines, which both stay in view, and the days stay under the site nav while the rows scroll by. A row's bar runs from its earliest call to its latest deadline with a dot at every deadline on the way, and its deadline column gives the next deadline and those of its other sources; a scholarship without a deadline has a row and no bar. Next to the next deadline, a link adds that deadline to the reader's own Google Calendar. Closed scholarships are not on it.
_Avoid_: timeline (that is the axis of milestones in the brand guidelines), Gantt chart, schedule

**Scholarship list**:
The table below the scholarship calendar ("chi tiết học bổng") that gives every scholarship of the snapshot one row, open ones under one tab and closed ones under the other. A row gives what a reader compares, the amount, the level and the next deadline, however many sources called for the scholarship; unfolded, it gives an entry per listing with what that source states and its announcements.
_Avoid_: cards, grid, lookup table, directory

**Scholarship filter**:
A fact the reader narrows the scholarships page down by ("bộ lọc"), such as the level. There are four: the kind of study (in Vietnam, a stay abroad shorter than a degree, a whole degree abroad), the level, the school the reader studies at, and hardship (whether a learner has to be in hardship to apply). The filters stand above the scholarship calendar and hold for it and the scholarship list alike: both show only the scholarships that pass every filter chosen. A scholarship is judged by its listings that are not over, or by all of them once it is closed; one of them has to pass every filter chosen. What a listing that does not state a fact passes differs by filter: one that names no school is open to every school, and one that gives no level passes both levels; one that does not say where the study is passes no kind of study, and one that does not say who may apply passes "Không" under "Yêu cầu hoàn cảnh khó khăn" and never "Có". A listing for both levels passes both, and so does one partly for learners in hardship with that filter's two choices. The schools to choose from are a fixed list, the schools whose student-affairs pages the aggregator reads all year, followed by "Trường khác", which stands for every other school: it passes a listing that names a school outside the list. A filter shows only when it tells the scholarships of the snapshot apart.
_Avoid_: facet, search, tab (that is how the list parts open from closed)

**Scholarship suggestion**:
The link of a scholarship that a reader of the scholarships page sends PiMA Academy through the form below the scholarship list ("đề xuất học bổng"), with a note if they like. Anonymous: the form asks for no name or email. It goes to a tab of PiMA's Sheet for people to read and never shows on the page by itself.
_Avoid_: submission (the contact form's), nomination, scholarship application

**Scholarship snapshot**:
Everything the aggregator hands the website in one run: every scholarship to show at that moment, with the sources it comes from. Each snapshot replaces the previous one whole; a scholarship missing from it is gone from the website.
_Avoid_: feed, delta, export, dump

**Aggregator**:
The process outside the website that reads every scholarship source and hands the website all current scholarships, in the format the website sets ("bộ tổng hợp"). It decides what counts as a scholarship and gathers one round seen in several sources under one scholarship, with a listing for each; the website shows what it hands over.
_Avoid_: component (that is an Astro component), crawler, scraper, sync

**Scholarship source**:
A website the aggregator reads scholarships from, such as a university's student affairs office (ctsv.hcmus.edu.vn) ("nguồn học bổng").
_Avoid_: provider (who grants the scholarship), feed, origin
