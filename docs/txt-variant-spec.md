# Spec: ANSI TXT variant of the site

Status: implemented (see [Implementation notes](#implementation-notes) for deviations from the original plan).

## Goal

Serve a TXT response containing ANSI-escaped text when a page is requested with `curl` from a terminal. The Apache
webserver decides between the HTML and TXT variant. Both variants are generated from the same Markdown sources in `src/`
(single source of truth), with the TXT variant using its own `_includes` templates.

## Decisions

| Topic | Decision |
| :--- | :--- |
| Conversion | Render each page's HTML (`templateContent`) to ANSI using `htmlparser2`. |
| Wrapping | `wrap-ansi`, 80 columns. |
| Links | Prose links are OSC 8 hyperlinks only. Navigation, footer and list-item links also show the `curl` command or visible URL. |
| Plain (no-ANSI) variant | Deferred. Design must allow adding it later (see [Extensibility](#extensibility)). |
| Apache | Documentation snippet only (`docs/apache.md`). Nothing Apache-related is deployed from this repo. |
| `.eleventy.js` split | Not done. TXT code is packaged as an Eleventy plugin in `lib/txt/`. |
| New dependencies | `htmlparser2`, `wrap-ansi`, plus `string-width` and `strip-ansi` (visible-width measurement). |

### DRY constraints

- Site domain and base path logic already exists in `src/_data/site.js` (and is duplicated in the `externalLinks`
  transform in `.eleventy.js`). The TXT code MUST NOT add another copy. It reads `site.siteDomain` and `site.basePath`
  from the data cascade.
- Existing duplication is out of scope.

## Non-goals

- Changing existing HTML layouts, front matter, content or data. HTML output must remain byte-identical, with one
  deliberate exception: the blog index post list (see [Implementation notes](#implementation-notes)).
- Splitting `.eleventy.js` into modules.
- Shipping or deploying Apache configuration.
- The plain (no-ANSI) variant.

## File layout (additions)

```
.eleventy.js                    + eleventyConfig.addPlugin(txtPlugin, { width: 80 })
lib/txt/
  index.js                      plugin entry: collection, filters; exports txtLayout()
  ansi.js                       `ansi` style object and the `variants` list
  html-to-ansi.js               htmlparser2 walker -> blocks -> wrap-ansi
src/txt.liquid                  single paginated template that emits every TXT page
src/txt.11tydata.js             computes the TXT layout from the page's HTML layout
src/_includes/base.txt.liquid   mirrors base.html
src/_includes/blog-post.txt.liquid  mirrors blog-post.html (title, dates, prev/next)
src/_includes/txt/banner.liquid     ASCII logo
src/_includes/txt/nav-line.liquid   one `curl <url>` navigation line
src/_includes/txt/post-nav.liquid   one prev/next/all-posts entry (OSC 8 title + `curl` command)
test/txt.test.js                node:test unit tests for the renderer
test/build.test.js              build smoke test
docs/apache.md                  serving contract
package.json                    + dependencies, "test" script
```

## Build flow

One Markdown file yields two outputs. Eleventy cannot emit two files from one input, so a paginated template generates
the TXT files from the already-rendered pages.

1. **`txtPages` collection** (defined in the plugin). Selects items from `collection.getAll()` whose output is `.html`
   and whose `data.txt !== false`. Returns one entry per page and variant: `{ page, variant }`. Only the `ansi` variant
   exists for now.
2. **`src/txt.liquid`** sets:
   - `pagination: { data: collections.txtPages, size: 1, alias: entry, addAllPagesToCollections: false }`
   - `eleventyExcludeFromCollections: true` (so it cannot depend on itself)
   - `permalink: "{{ entry.page.url }}{{ entry.variant.file }}"`, giving `/index.txt`, `/about/index.txt`,
     `/blog/back-to-basics-with-static-websites/index.txt`, ...
   - Its body is `{{ entry | txtBody: site }}`, the converted page content.
   - Its layout comes from `src/txt.11tydata.js`: the page's `layout` with `.html` replaced by `.txt.liquid`
     (`txtLayout()`), defaulting to `base.txt.liquid`.
3. **TXT layouts** are Liquid, which does not HTML-escape output (Nunjucks would turn `&` into `&amp;`, and has no
   `autoescape` tag; Eleventy enables escaping globally and it cannot be disabled per template).
   - They call `hr`, `bold`, `underline`, `link` and the `banner` and `nav-line` includes, with the converted body in
     the middle.
   - Banner: ASCII logo, page title, and the site title as an OSC 8 link home. The title is prefixed with the
     subdomain (`website-dev.`) when `SITE_SUBDOMAIN` is set.
   - Footer: social links, copyright and `git.version`.
   - `blog-post.txt.liquid` adds title, created/updated dates and prev/next/all-posts navigation. Each entry shows the
     target title as an OSC 8 link with its `$ curl <url>` command beneath. Labels are `prev post:`, `next post:` and
     `all posts:`. A missing neighbour shows a dimmed placeholder instead (`this is the first post` /
     `this is the last post`).
   - Layouts never contain raw ESC bytes; all styling goes through filters. The filters take their style from the
     paginated `entry.variant`.
4. **`html-to-ansi(html, { style, width, baseUrl })`**:

   | Element | Output |
   | :--- | :--- |
   | h1 / h2 / h3-h6 | bold + underline / bold / bold + italic (all in the normal text color) |
   | `em`, `strong`, `del`, inline `code` | italic, bold, strikethrough, dim or inverse |
   | Paragraphs | wrapped at width with an ANSI-aware wrapper (SGR and OSC 8 are zero width) |
   | Lists | `•` / `1.` with hanging indent; each same-site link in an item also gets a `$ curl <url>` line under it |
   | Blockquote | `│ ` prefix |
   | hr | dim rule |
   | Code blocks | indented, language label dimmed, NOT wrapped (may exceed 80 columns) |
   | Tables | box-drawn, column widths from visible width, shrunk to fit width with cell wrapping |
   | Links | OSC 8 hyperlinks; hrefs resolve against `https://<siteDomain><page url>` (already include `basePath`) |
   | Images | `[alt]` |

   Rules:
   - Operates on HTML structure, so Nunjucks-expanded content (loops, entities such as `&mdash;`, `</br>`) just works.
   - Soft breaks collapse to spaces, as in HTML.
   - Text nodes are stripped of C0/C1 control characters including ESC, so content cannot inject escape sequences.
   - Output ends with an SGR reset (emitted by `base.txt.liquid`) and a trailing newline.
   - `$ curl <url>` lines are never wrapped, so they stay copy-pasteable and may exceed the width.
   - Curl hints are limited to same-site links inside list items. Prose links stay OSC 8 only, to keep paragraphs
     readable.

## Extensibility

The plain (no-ANSI) variant is deferred, but the design supports it:

- `variant = { name, file, style }`. Today there is only the `ansi` variant writing `index.txt`.
- The `style` object (`lib/txt/ansi.js`) is the only place escape sequences are produced, and includes `link`. A later
  plain style makes every style function the identity and renders `link` as `text (url)`, since plain output has no
  OSC 8. Footnote-style links would additionally need renderer state.
- Adding the variant later is one new entry in the variants array plus one Apache rule. Output would be
  `index.plain.txt`, selected by e.g. `RewriteCond %{QUERY_STRING} (^|&)plain(&|$)`. See `docs/apache.md`.
- Link presentation is a style concern, so it can change per variant if OSC 8 alone proves too lossy.

## Apache contract

The server rules live in [apache.md](./apache.md) (selection by `curl` User-Agent, `text/plain; charset=UTF-8`,
`Vary: User-Agent`, dotfile caveat for `scp` deploys, and how to test). The only contract this repository guarantees is
that every `<path>/index.html` has a sibling `<path>/index.txt`.

## Verification

- **Unit tests** (`test/txt.test.js`, golden strings): headings, inline styles, nested lists, same-site curl hints,
  blockquotes, tables, code blocks, entities, OSC 8 links, unsafe links, control character stripping, wrapping with
  OSC 8 and SGR present.
- **Build smoke test** (`test/build.test.js`, builds the real site into a temp directory with a test subdomain; works
  for any number of posts):
  - every `index.html` has an `index.txt`;
  - no HTML tags or entities, no unbalanced OSC 8 or SGR sequences;
  - no visible line over 80 columns, except code blocks and `$ curl <url>` lines;
  - the banner title links home with the subdomain prefix, and the version line is present;
  - the blog index has a link and curl command for every post, and each post has prev/next/all-posts navigation
    (dimmed placeholder when there is no neighbour).
- **HTML regression** (manual, before merging changes to shared templates): hash `_site/**/*.html` before and after;
  hashes must match.
- **Manual**: `curl -A curl/8 <dev url> | less -R` in a real terminal.

## Rollout order

1. Capture the HTML baseline hash. (done)
2. Add dependencies and `lib/txt/ansi.js`. (done)
3. Add `html-to-ansi.js` with tests. (done)
4. Add the plugin collection, `src/txt.liquid` and the TXT layouts. (done)
5. Run the smoke test and HTML regression. (done)
6. Write `docs/apache.md` and update the README. (done)
7. Deploy to dev and verify with curl. (pending, manual)

## Implementation notes

Deviations from the original plan:

- TXT layouts are Liquid (`*.txt.liquid`), not Nunjucks `*.txt`. Eleventy needs a registered template extension for
  layouts, and Nunjucks escaping cannot be disabled for one template.
- `item.content` is `item.templateContent` in Eleventy 3; it works from the paginated template without ordering issues.
- `variant` has no `linkMode`; link presentation lives in the style object.
- Blog index: the post list is now a tight Markdown list (`src/blog/index.md`, loop uses `-%}` to avoid blank lines
  between items), so both outputs render one post per line. This is the only HTML change.
- Layout chrome in TXT omits the `email` line (the social links already include it).
- Liquid reserves some words as literals (e.g. `empty`); pass include parameters under other names (`fallback`).
- The smoke test is content-independent on purpose: it must keep passing as posts are added.
- Minimum versions are the versions this was built and tested with. Dependencies use `^` ranges whose floors are the
  installed versions (`htmlparser2` 12.0.0, `wrap-ansi` 10.0.2, `string-width` 9.0.0, `strip-ansi` 7.2.0), and
  `engines.node` is `>=22`, the highest requirement in the tree (`string-width@9`). Lowering it means pinning older
  majors of those packages.

## Open items

- Manual deploy and verification on the dev host (rollout step 7).
- Terminals without OSC 8 support (e.g. macOS Terminal.app) will not show clickable links.
- `_site/index.txt` from the earlier `add-curl` build was a prototype used as a format reference (banner, `curl <url>`
  navigation, dim rules, bold/underlined headings). It is now generated from `src/`.
