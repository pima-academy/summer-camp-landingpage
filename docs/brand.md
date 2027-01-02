# Brand guidelines

How PiMA looks on this site: naming, colour, type, shapes, graphic motifs, page composition, motion, logo, icons, photos and data graphics. Every rule names its colour, weight, size or radius by token; the values live only in `src/styles/tokens.css`.

## Using these rules

- Colours below are brand palette tokens (`--pima-green`, `--gray-1`, …). Component CSS uses role tokens such as `--color-text`, and each role token points at a palette token in `tokens.css`. When no role token fits, add one there that points at the palette, named by its role.
- A token marked (planned) is not in `tokens.css` yet. The first change that uses it adds it there and removes the mark; `scripts/brand.test.mjs` checks both.
- Readability decides every conflict: a pair that fails the contrast rule is replaced, whatever another rule says.
- PiMA Green carries the brand. Every page shows it, as a fill (see [PiMA Green](#pima-green)).

## Naming

| Write | Instead of |
|---|---|
| PiMA Academy | PiMA (alone, for anything from 2025 on), Pima academy |
| PiMA, for the project of 2016–2024 only | dự án PiMA (the P already stands for project), PIMA, Pima, P.I.M.A |
| Trại hè PiMA, in full Trại hè Toán học và Ứng dụng PiMA | Trại hè Toán học PiMA, "PiMA camp" in Vietnamese text |

The name follows the period a statement is about (see `GLOSSARY.md`):

- A statement wholly about 2016–2024 names the project PiMA: "Năm 2018, PiMA lần đầu…".
- A statement about the present, or about a span that reaches 2025 or later, names PiMA Academy: "Liên hệ với PiMA Academy", "hơn 1.000 người đã tham gia các hoạt động của PiMA Academy".
- Every camp year since 2016 is a Trại hè PiMA: "Trại hè PiMA 2018". The full name appears once, as the camp overview page's title.
- Within one section, the first mention is PiMA Academy; later ones may be "chúng tôi" where the sentence reads naturally.
- Quotations (testimonials, press excerpts) and blog post bodies keep their words; the site's own text around them follows the rule.
- Proper names that hold the name stay as they are: PiMA Modelling Challenge.

Text that CSS uppercases (kickers) would turn PiMA into PIMA, so wrap the name in the `BrandName` component there.

## Colour

### Palette

| Token | Role |
|---|---|
| `--pima-green` | PiMA Green, the brand colour. Fills: buttons, kicker rules, timeline, logo, decorative icons |
| `--pima-dark-green` | Dark Green. Headings and big numbers on light backgrounds, dark sections, table headers |
| `--pima-pale-lime` | Pale Lime. Light sections, buttons and accents on Dark Green, table group rows |
| `--black` | Body text, footer background, secondary button |
| `--gray-1` | Secondary text: captions, nav links |
| `--gray-2` | Secondary text on white only |
| `--gray-3` | Text on black only; too light for text on any light background |
| `--gray-4` | Rules and hairlines, chart tracks, footer text on black |
| `--gray-5` | The `surface` section tone, alternate table rows, "other" in charts |
| `--white` | Page background, text on dark backgrounds |

Secondary colours, for charts, tables, infographics and code highlighting only (a category, a metric, an activity type, strings in code), never for a section, heading, button or other large area: `--secondary-red`, `--secondary-orange`, `--secondary-yellow`, `--secondary-sky-blue`, `--secondary-blue`, `--secondary-pink`, `--secondary-purple`, `--secondary-brown`.

### Contrast

- Every text pair meets WCAG AA: 4.5:1, or 3:1 for large text (24 px and up, or 18.66 px and up at bold).
- An icon that is a control's only label (hamburger, slider arrows, lightbox close, dropdown caret) meets 3:1 against its background.
- Check the ratio of any pair outside the table below before using it. `scripts/contrast.test.mjs` checks every text pair at 390 and 1440 px, on each kind of element (tag and class) of the published pages, on the first page that has it.

### Text pairs that pass

| Background | Text | Headings and accents |
|---|---|---|
| `--white` | `--black`; `--gray-1` or `--gray-2` for secondary text | `--pima-dark-green` |
| `--gray-5` | `--black`; `--gray-1` | `--pima-dark-green` |
| `--pima-pale-lime` | `--black`; `--gray-1` | `--pima-dark-green` |
| `--pima-green` | `--black` | `--black` |
| `--pima-dark-green` | `--white` | `--pima-pale-lime` |
| `--black` | `--white`; `--gray-4` | `--pima-green`, `--pima-pale-lime` |

### PiMA Green

PiMA Green appears as a fill: buttons, kicker rules, the timeline, the logo, decorative icons, icon circles on black, and, on black, the footer's column headings and the large headings of the `black-grid` tone. As text it is too light on white, `--gray-5` and Pale Lime, and white text on it is too light as well. So green text on a light background is `--pima-dark-green`, and text on a PiMA Green fill is `--black`.

## Sections, buttons and footer

`Section` takes a `tone`, which sets the background and the passing text colours on it. A section whose background is none of these takes the nearest one. A section never sets its own background, and neither does a card: a card with a fill of its own takes one of the four card tones (every tone but `black-grid`) with the `data-tone` attribute (`surface` cards on white, `white` cards on Pale Lime or surface). Every tone declares the full set of text, link, icon and focus roles, so a card reads as its tone wherever it sits (a Pale Lime tag on the dark-green cover keeps black text). Only small marks that are no tone keep a fill of their own, from a role token: the timeline's axis and dots, the four squares (see [Graphic motifs](#graphic-motifs)). `scripts/sections.test.mjs` checks.

| `tone` | Background | Text | Used for |
|---|---|---|---|
| `white` (default) | `--white` | `--black`, headings `--pima-dark-green` | most sections |
| `surface` | `--gray-5` | `--black`, headings `--pima-dark-green` | the Khóa học opening (its "Khóa học sắp mở" card `white`), home programmes and blog teaser, partners, the camp overview page's activities and seasons, camp archive projects, Về chúng tôi founder story and experts, the action cards of its vision and mission |
| `pale-lime` | `--pima-pale-lime` | `--black`, headings `--pima-dark-green` | Về chúng tôi opening, the blog's header (`BlogHeader`), the testimonials' quote bubbles, the contact block (`ContactSection`), the scholarships page's opening and its suggestion form, the Về chúng tôi mission card and talent network achievement tiles |
| `dark-green` | `--pima-dark-green` | `--white`, accents `--pima-pale-lime` | home hero, the camp overview page's opening, the Liên hệ page (`ContactSection variant="page"`), the camp archive cover (a card), the Về chúng tôi vision card |
| `black-grid` (sections only) | `--black` under a square grid of thin `--pima-dark-green` lines | `--white`, large headings `--pima-green`, accents `--pima-pale-lime` | the section that holds the page's signature element (see [Composing a page](#composing-a-page)), at most once a page, never right above the footer, which is black too: Về chúng tôi talent network |

`Section` draws the grid and the four squares of `black-grid` itself. Axe cannot rate text over the grid, so `scripts/contrast.test.mjs` checks each of its text roles against both colours of the ground, the black and the lines.

`Button` takes a `variant`. Every button has `--radius` corners and `--font-weight-bold` text.

| `variant` | Look | On |
|---|---|---|
| `primary` | `--pima-green` fill, `--black` text; `--pima-dark-green` fill, `--white` text on hover | `white`, `surface`, `pale-lime` |
| `secondary` | `--black` fill, `--white` text | `white`, `surface`, `pale-lime` |
| `on-dark` | `--pima-pale-lime` fill, `--black` text | `dark-green`, `black-grid` |
| `link` | text with a chevron icon, in the surrounding text colour | any tone |

The footer is a `--black` band: column headings `--pima-green`, text and links `--gray-4`, logo as in [Placement](#placement).

## Typography

- Nunito Sans is the only font. `body` sets it with `--font-family-base` and every element inherits it, so component CSS never sets a font family.
- Two exceptions, both in blog post bodies only, and neither set by our CSS:
  - Formulas use KaTeX's maths fonts (`KaTeX_*`), from its own stylesheet, imported only by `PostBody` (`PACKAGE_STYLESHEETS` in `scripts/guardrail-lib.mjs`; `scripts/fonts.test.mjs` allows no other font face).
  - Code blocks use the browser's monospace (see [Code blocks](#code-blocks)).
- Five weights, each with a font face in `src/styles/fonts.css` (the browser fakes a weight that has none, so no other weight is used):
  - `--font-weight-regular`: body text, captions.
  - `--font-weight-semibold`: labels, nav links, light emphasis.
  - `--font-weight-bold`: buttons, small labels.
  - `--font-weight-extrabold`: h1–h3, kickers, dates and names, strong emphasis.
  - `--font-weight-black`: big numbers, display type.
- Hierarchy comes from size, weight and colour.

| Role | Size | Line height | Weight | Colour |
|---|---|---|---|---|
| h1 | `--font-size-h1` | `--line-height-h1` | `--font-weight-h1` (extrabold) | `--pima-dark-green` |
| Hero title (the home page's h1 only) | `--font-size-hero`, between `--font-size-display-2` and `--font-size-display` up to 1428 px, so that no other page's title is larger; capped at 60 px so its last line fits the hero's text column on a wide screen | `--line-height-display` | `--font-weight-black`, `--letter-spacing-display` | a text role of its tone |
| Lead (the paragraph under a page's h1, one a page; a paragraph under a section's h2 is body text) | `--font-size-h3` | `--line-height-h3` | regular | `--color-text` |
| h2 | `--font-size-h2` | `--line-height-h2` | `--font-weight-h2` (extrabold) | `--pima-dark-green` |
| h3 | `--font-size-h3` | `--line-height-h3` | `--font-weight-h3` (extrabold) | `--black`, `--white` on dark |
| Body | `--font-size-body` | `--line-height-body` | regular | `--black` |
| Kicker | `--font-size-kicker` | `--line-height-kicker` | extrabold, uppercase, `--letter-spacing-kicker` | `--black`, under a short `--pima-green` rule aligned with the block |
| Big numbers | `--font-size-big-number` | | `--font-weight-black` | `--pima-dark-green` |
| Display (big type that is not a heading level, or a page's one big title) | `--font-size-display-2`: page titles (the `PageTitle` primitive, never below `--font-size-h1`), the camp archive page's topic, the Về chúng tôi closing line; the larger `--font-size-display`: the talent network's big number | `--line-height-display` | `--font-weight-black`, `--letter-spacing-display` | a text role of its tone (`--white` or `--pima-pale-lime` on dark green) |
| Dates, names (milestones, testimonials, scholarship sources) | `--font-size-body` | | extrabold | `--pima-dark-green` |
| Nav links | | | semibold | `--gray-1` |
| Captions and small text (form fields, tags, the footer credit) | `--font-size-small` | | regular | `--gray-1` for captions |
| The scholarship calendar's fine print (the weekday over a day's number; a row's second line and its countdown tag, which the scholarship list shows too) | `--font-size-calendar-day`, `--font-size-calendar-note` | | regular; the tag bold | `--gray-1`; the tag `--black` on `--secondary-orange` |

- Size tokens that change per breakpoint are redeclared in `tokens.css`; a component writes the token once. Headings take the role of their level from base CSS, so a section's `h1`, `h2` or `h3` sets no size or weight of its own. An `h4` takes the h3 role; an `h5` or `h6` is a bold label at body size. A heading that is not a heading to the eye (a date, a big number, a quote, display type) sets the tokens of its role. Any other size maps to the nearest role.
- Small uppercase lines right above a heading (a tagline, a breadcrumb such as "PiMA academy > giới thiệu") are kickers: use the `Kicker` component. The footer's column headings take the kicker's size, weight and tracking in `--pima-green`, without the rule.
- Headings are in sentence case. Uppercase is for short labels: kickers.
- Vietnamese stacks diacritics (Ồ, Ộ, Ẫ). Headings and display type keep a line height of 1.1 or more, so the marks are neither clipped nor touching the line above.
- Figures that line up or change (stats, tables, dates, counters) use `font-variant-numeric: tabular-nums`.

## Spacing

- Every margin, padding, gap and offset used as spacing is a step of the spacing scale: `--space-1`, `--space-2`, `--space-3`, `--space-4`, `--space-5`, `--space-6`, `--space-8`, `--space-10`, `--space-12`, `--space-16`, `--space-20`, `--space-24`, `--space-28`, `--space-32`. A step's number is its size in 4 px units, so `--space-4` is 16 px. Fewer, regular steps keep the rhythm of the page even.
- A value between two steps takes the nearest one, the larger on a tie. Negative spacing is `calc(-1 * var(--space-32))` and the like.
- `0`, `auto`, percentages (the 5 % page gutter) and layout widths (`max-width` of a column) are not spacing.
- Neither is the size of a thing: a box, a column or a rule takes a size token named for its role (`--size-portrait-small`, `--width-toc-number`, `--border-width-rule-accent`, the scholarship calendar's `--size-calendar-bar`, `--size-calendar-day` and the like, the scholarship list's `--size-scholarship-due` and the like, the scholarship filters' `--size-filter-control`), never a step of the spacing scale. A rule's colour is a border role (`--color-border-rule-accent`), not a background one.
- A section's vertical padding comes from `Section`'s `spacing`; a kicker brings its own margins (`--space-3` above and below, `--space-3` between rule and text); `<Kicker flush>` drops the margins above and below when its parent sets the spacing.
- Letter spacing is a type value: `--letter-spacing-heading` (h1, h2, h4), `--letter-spacing-display`, `--letter-spacing-kicker`, `--letter-spacing-tag`.

## Shapes

- One corner radius, `--radius`, for buttons, cards, panels, inputs, tags, menus and every photo and video, portraits and avatars included. Base CSS gives every `img` `--radius`.
- Square corners for full-width bands (sections, the footer), rules and dividers (the kicker rule too), chart bars, legend swatches and the four squares (see [Graphic motifs](#graphic-motifs)).
- The only other radius token, `--radius-circle`, is for shapes that are not photos: icon circles, the timeline's dots, the slider's dots and arrows.
- Logos (PiMA's, partners', newspapers', universities') are never rounded or cropped: the logo's `img` carries `data-logo`, which base CSS keeps square, and a logo in a fixed box takes `object-fit: contain`.
- `scripts/radius.test.mjs` checks every published page: `--radius` or a circle on any rounded element, `--radius` on every photo, square logos.

## Graphic motifs

PiMA's look is mathematical. A page's main sections carry it through these motifs, not through colour alone.

- **Square grid**: the ground of the `black-grid` tone, or thin `--gray-4` lines behind a figure on white. Never behind body text on a light tone.
- **Four squares** (■■■■): a row of four small `--pima-green` squares, bottom left of a `black-grid` section. Nowhere else.
- **Step numbers** (`01.`): only where the order is real, such as selection rounds or chapters. A big number is a figure (`250+`), never a step.
- **Mathematical figures**: function graphs, node-and-edge graphs, plane geometry, wireframe solids.
  - Drawn as SVG or canvas, in one text or accent role colour.
  - An inline `<svg>` that is a figure, not an icon, carries `data-figure` (`scripts/icons.test.mjs` lets no other past `Icon`). The first is the home hero's `Sphere`: a snub dodecahedron, the solid of PiMA's symbol, over a square of grid that takes its projection.
  - Mathematically correct: a curve is plotted from its function, a solid from its vertices.
  - Related to the section's content, at most one per section, never behind text.
  - Detailed illustrations come from PiMA's design team.
- **Quote bubbles**: a testimonial may be a `pale-lime` card with a tail, on `white` or `surface`.

## Composing a page

- Each page has one signature element, the thing a visitor remembers (on the home page, the hero's sphere; on the camp overview page, the newest camp year's poster; on Về chúng tôi, the talent network's "250+"). Everything around it stays quiet.
- The `black-grid` tone, where a page uses it, is the tone of the section that holds the signature element. A page may have a signature element and no `black-grid` section.
- Two neighbouring sections do not share the same layout.
- A kicker adds something its heading does not say. Otherwise leave it out.

## Motion

- Content shows at once: no scroll reveal, no marquee.
- Motion answers an action, or belongs to the page's signature element. Two kinds that run on their own stay, since they pause under the pointer and on keyboard focus: a slider's autoplay and the crossfade of the home page's camp photo.
- When the visitor's device asks for reduced motion (`prefers-reduced-motion`), nothing moves on its own: the signature element is still shown, but stands still.

## Logo

The logo is the PiMA symbol (a snub dodecahedron) with the wordmark "PiMA ACADEMY", in two versions:

- **Horizontal**, symbol left of the wordmark: the default, wherever there is width.
- **Stacked**, symbol above the wordmark: narrow or square slots.

Each comes in five colours. The files are `src/assets/logo/pima-logo-<version>-<colour>.png`, version `horizontal` or `stacked`, colour `green`, `darkgreen`, `lime`, `black` or `white`: transparent, tightly cropped PNGs. Use only these files. The logo's `alt` is "PiMA Academy", or empty when a text label already names the link.

### Colour by background

| Background | Logo colour |
|---|---|
| `--white` | `green` (default), `black` |
| `--black` | `green`, `white` |
| `--pima-green` | `white`, `black` |
| `--pima-dark-green` | `white`, `lime` |
| `--pima-pale-lime` | `darkgreen` |
| `--secondary-blue`, `--secondary-sky-blue`, `--secondary-red`, `--secondary-orange` | `white` |
| `--secondary-yellow` | `black` |

Prefer the green logo; where the background is not green, prefer black or white.

### Placement

| Where | File | Width |
|---|---|---|
| Site nav (white) | `pima-logo-horizontal-green.png` | 132 px |
| Site footer (black) | `pima-logo-stacked-green.png` | 80 px |
| Favicon (32 and 48 px) and `apple-touch-icon` (180 px, on white) | the symbol alone, cropped from `pima-logo-stacked-green.png` | |
| og:image of every page but a blog post with a cover | 1200 × 630, `pima-logo-stacked-darkgreen.png` 400 px tall, centred on pale lime | |

`scripts/make-icons.mjs` makes the favicon, the app icon and the og:image fallback from these files; run it again after a logo file changes.

### Keep the logo intact

- Set the width only; the height follows (`height: auto`). The logo keeps its proportions: no stretching, rotating or skewing. The rule is about the source and the result: the component passes only `width` to Astro's `Image`, which also writes the matching `height` attribute (the file's own aspect ratio, so the browser reserves the space), and base CSS's `height: auto` keeps the drawn logo undistorted. That emitted `height` is intended.
- Use the five colours only, flat: no other colour, gradient, shadow or outline.
- On a photo, place it over a calm, even area or inside a colour block, never over a busy area.
- Keep symbol and wordmark together, and show the wordmark as the image, never retyped as text. The favicon and app icon are the one exception: the symbol alone.
- Leave clear space around it at least the height of the "P" in the wordmark.

## Icons

- Tabler Icons only, as SVG files copied into `src/assets/icons/` (no icon package, MIT licence kept there), except the Facebook glyph: Font Awesome's `facebook-f` (CC BY 4.0, credited in the file), since Tabler's filled one is too heavy. Every icon is drawn by the `Icon` component in `currentColor`. Only the icons in use are in the folder; one icon per concept (one Facebook, one mail, one book …).
- Content icons use Tabler's line set at stroke 1.5 on a 24 px grid and stand bare, without a circle. Contact and social icons use Tabler's filled brand and contact glyphs inside a circle.
- One colour per icon: no multicolour icons, emoji or 3D icons.
- Colour by role:
  - Decorative icon next to text: `--pima-green` on white is allowed (it is not text).
  - Icon that is a control's only label: `--black` or `--pima-dark-green` on light backgrounds, `--pima-green` or `--white` on dark ones (3:1, see [Contrast](#contrast)). While the control has nothing to do (a paging arrow at the end of what it pages) it is `--gray-3`.
- Circle and glyph pairs:

| Background | Circle | Glyph |
|---|---|---|
| `--black` | `--pima-green` | `--black` |
| `--white` | `--black` | `--white` |
| `--pima-dark-green` | `--pima-pale-lime` | `--pima-dark-green` |
| `--pima-pale-lime` | `--pima-dark-green` | `--pima-pale-lime` |

`<Icon circle>` takes the pair from `--color-icon-circle` and `--color-icon-circle-glyph`: the white pair is the default (also on `--gray-5`), `Section`'s pale-lime and dark-green tones and the footer re-point them.

## Photos

- Subjects that fit: classes (lectures, students working, whiteboards full of formulas), activities outside class, portraits of students and mentors teaching or presenting, objects (materials, merch, notebooks), wide shots of rooms and halls, group photos.
- Quality over quantity: one good photo beats a grid of weak ones. Leave out photos that are dark, blurred, shaken, out of focus or without a clear subject.
- Use the photos PiMA supplies; never generate or borrow one.
- Every photo has `--radius` corners and fills its frame with `object-fit: cover`, never stretched. Images go through Astro's `Image`.
- A caption sits right under its photo in `--gray-1`: who, doing what, which camp year.

## Tables

- Header row: `--pima-dark-green` fill, `--white` bold text, left-aligned (numeric columns right-aligned).
- Group rows: `--pima-pale-lime` fill, bold text.
- Data rows: `--white`, separated by `--gray-4` horizontal rules; alternate rows may be `--gray-5`.
- Numeric columns are right-aligned with `tabular-nums`.
- The caption goes under the table: small, `--gray-1`, centred.
- A schedule may colour activity types with secondary colours; its frame stays `--pima-dark-green` or `--pima-green`.
- The scholarship list is a table whose rows unfold. Its cells are the sources' words and dates, so every column is left-aligned. A row's title is underlined under the pointer, as a calendar row's is, and an unfolded row keeps the `--pima-green` accent rule down its left side, short of both its ends, and lays what each source says on the table's own columns, in a `--gray-5` panel with the row's white all around it, so that two unfolded rows in a row stay apart. A value no source states is a `--gray-1` dash. Its countdown is the calendar's: `--gray-1` words, the `--secondary-orange` tag once a deadline is three days away or less. Above it, the chosen tab stands on the accent rule with its number as a Pale Lime tag (the other tab's is `--gray-5`). At 991 px and below it has no header row: every cell stands after its label in `--gray-1`.
- In the filters above the scholarship calendar, each filter is a bold label at `--font-size-small` over its control, `--size-filter-control` tall in a `--gray-2` outline: its options side by side as buttons that share the lines between them, or, with too many options for buttons (the schools), a menu. "Tất cả", which filters by nothing, is pressed as a Pale Lime tag; an option that narrows the page is pressed as a Dark Green one, and a chosen school turns the menu's border and words `--pima-dark-green`. So Dark Green marks the filters at work, and only those. While one is, "Xóa bộ lọc" stands at the filters' top right, on the line of the labels, where it moves nothing. At 767 px and below the filters fold under one button in the same outline, with the number chosen as a Dark Green tag, and more than three options stand two to a row.

## Code blocks

- A blog post's code block is a `--gray-5` panel with `--radius` corners, in the browser's monospace at `--font-size-small`; a line wider than the column scrolls inside its block, never the page.
- Highlighting (Shiki at build time, its css-variables theme pointed at tokens): `--black` text, `--pima-dark-green` keywords and constants, `--secondary-brown` strings, `--gray-2` comments, each 4.5:1 or more on `--gray-5`.
- A text output (a ```` ```text ```` block, such as a notebook cell's printout) is a `--white` panel with a `--gray-4` hairline, so it reads apart from the code above it.

## Charts

- Category colours, in order: `--black`, `--pima-dark-green`, `--pima-green`, `--pima-pale-lime`, `--gray-5` (for "other"). Past five categories, or to single out one point, add `--secondary-orange`, `--secondary-blue`, `--secondary-purple`, `--secondary-red`.
- A single-series bar chart is `--pima-green`. A chart of several metrics gives each metric one secondary colour, with its track a lighter mix of that colour and `--white`.
- Bars run horizontally with the value at the end of the bar, on a thin tick axis. Parts of a whole are one 100 % stacked bar with a legend.
- Light swatches (`--pima-pale-lime`, `--gray-5`) in a legend on white get a thin `--black` border.
- The chart title goes under the chart: small, `--gray-1`, centred.
- The scholarship calendar's bars are `--pima-green`, `--secondary-orange` up to a deadline that is three days away or less, and a lighter mix of either with `--white` over the days already past, in the colour of the next deadline along the whole bar. Every deadline is a `--pima-dark-green` dot at the end of its day, in the bar's own colour once it is over. Its bars scroll, so the values stand in a column of their own beside them, not at the end of each bar, and its axis of days stays under the site nav while the rows scroll by; a thin `--gray-4` line starts every day, a `--gray-3` one every month, and Saturday and Sunday lie on a `--gray-5` band. At 991 px and below, where each title stands over its bar, a `--gray-3` rule parts two rows, with white space between it and the lines of the days above it. The labels and the legend say in words what the colours mean.
- Length or area is proportional to the value, and the chart states what the values are based on.
- An org chart puts the top level in `--pima-dark-green` boxes with `--white` text and lower levels in `--pima-pale-lime` boxes or boxes outlined in `--pima-green`, joined by thin lines.

## Stat tiles

A grid of tiles with `--radius` corners, alternating `--pima-green`, `--pima-dark-green` and `--pima-pale-lime` fills. Each tile holds a big number at `--font-weight-black` and a label of one or two lines, in the passing text colour of its fill (see [Text pairs that pass](#text-pairs-that-pass)). The talent network's tiles size their numbers with `--font-size-stat`, its large tile with `--font-size-stat-featured`; their labels with `--font-size-stat-label` and `--font-size-stat-label-featured`.

## Timeline

- A thin `--pima-green` axis with `--pima-green` dots for the milestones.
- Each date label is extrabold `--pima-dark-green`, with a short description under it; a topic name in it may be bold italic.
- Photos on a timeline have `--radius` corners and alternate above and below the axis.
