const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const layout = fs.readFileSync(
  path.join(root, "_layouts", "posts.html"),
  "utf8",
);
const styles = fs.readFileSync(path.join(root, "assets", "main.scss"), "utf8");
const head = fs.readFileSync(
  path.join(root, "_includes", "head.html"),
  "utf8",
);
const fonts = fs.readFileSync(
  path.join(root, "assets", "fonts", "fonts.css"),
  "utf8",
);
const about = fs.readFileSync(path.join(root, "about.md"), "utf8");

test("Soft Classic post list is scoped to the default design", () => {
  assert.match(layout, /class="post-meta post-list-date"/);
  assert.match(layout, /class="post-meta post-tags"/);
  assert.match(layout, /class="post-excerpt"/);
  assert.match(
    styles,
    /html:not\(\[data-design\]\)[\s\S]*?\.post-excerpt \{ display: none; \}/,
  );
  assert.match(styles, /\$base-font-family: 'Spectral', Georgia, serif;/);
  assert.match(
    styles,
    /\.post-link \{[\s\S]*?font-size: 17px;[\s\S]*?font-weight: 500;[\s\S]*?html:not\(\[data-design\]\)[\s\S]*?\.post-link \{ font-size: 18\.57px; \}/,
  );
  assert.match(styles, /html\[data-design='classic'\][\s\S]*?--bg: #faf9f5;/);
  assert.match(
    styles,
    /@media \(prefers-color-scheme: dark\) \{\s*:root \{[\s\S]*?\}\s*html\[data-design='classic'\] \{\s*--bg: #181511;/,
  );
  assert.match(styles, /\.post-item \{[\s\S]*?padding: 17\.28px 0;/);
  assert.match(
    styles,
    /\.post-link \{ font-size: 18\.57px; \}[\s\S]*?\.post-list-date \{[\s\S]*?font-size: 17\.64px;/,
  );
  assert.match(styles, /column-gap: 24px;\s*row-gap: 0;/);
  assert.match(
    styles,
    /\.post-tags \{\s*grid-area: 2 \/ 2;\s*margin-top: -4px;/,
  );
  assert.match(
    styles,
    /html\[data-design='classic'\] \.post-link \{[\s\S]*?font-weight: 600;/,
  );
  assert.match(
    styles,
    /html\[data-design='modern'\][\s\S]*?\.post-link \{[\s\S]*?font-size: 26px;[\s\S]*?font-weight: 400;/,
  );
  assert.match(
    styles,
    /html:not\(\[data-design\]\) body\.is-post main\.page-content::before \{\s*display: none;/,
  );
  assert.doesNotMatch(
    styles,
    /html\[data-design='classic'\] body\.is-post main\.page-content::before \{\s*display: none;/,
  );
  // The masthead band uses z-index: -1. body.is-post must stay a stacking
  // context (via isolation, not transform) or the band drops behind the
  // opaque body background once the page-fade animation ends.
  assert.match(styles, /body\.is-post \{\s*[^}]*isolation: isolate;/);
  // Phase 1: modern inherits the default/classic nav wholesale — none of the
  // old modern header overrides (sticky bar, centered nav, underline-bar,
  // mobile nav repositioning) may remain.
  assert.doesNotMatch(styles, /\.site-nav \{\s*position: absolute;\s*left: 50%;/);
  assert.doesNotMatch(styles, /bottom: -34px;/);
  assert.doesNotMatch(styles, /min-height: 88px;/);
  assert.doesNotMatch(styles, /\.curr-page-link::after/);
  assert.doesNotMatch(styles, /\.site-nav label\[for='nav-trigger'\]/);
});

test("modern theme follows the reference design language", () => {
  assert.match(head, /assets\/fonts\/fonts\.css/);
  assert.match(head, /inter-var-core\.woff2/);
  assert.doesNotMatch(head, /fonts\.googleapis\.com/);
  assert.match(fonts, /font-family: 'Fraunces'/);
  assert.match(styles, /html\[data-design='modern'\] \{\s*--bg: #fcfcfc;/);
  assert.match(
    styles,
    /@media \(prefers-color-scheme: dark\) \{\s*html\[data-design='modern'\] \{\s*--bg: #131313;/,
  );
  assert.match(styles, /\.post-title,[\s\S]*?font-family: 'Fraunces'/);
  assert.match(
    styles,
    /\.site-nav \.page-link,[\s\S]*?\.curr-page-link \{[\s\S]*?font-family: 'Inter'/,
  );
  assert.match(styles, /\.highlight \.k,[\s\S]*?color: #007bb4;/);
  assert.match(
    styles,
    /\.site-nav \.page-link,[\s\S]*?\.curr-page-link \{[\s\S]*?font-size: 17px;/,
  );
  // The 80px title offset exists only for classic's masthead band — default
  // has no band and no gap.
  assert.match(styles, /body\.is-post \{[^}]*--post-offset: 0;/);
  assert.match(
    styles,
    /html\[data-design='classic'\] body\.is-post \{\s*--post-offset: 80px;/,
  );
});

test("about featured posts use build-time links", () => {
  // Raw `_posts/*.md` targets only resolve via jekyll-relative-links (a
  // GitHub Pages default, absent locally), producing /about/_posts/… 404s.
  // {% link %} is Jekyll core and fails the build if a target is missing.
  assert.doesNotMatch(about, /\]\(_posts\//);
  assert.match(about, /\{% link _posts\/2026-02-02-building-python-interpreter-in-c\.md %\}/);
  assert.match(about, /\{% link _posts\/2026-09-24-investment-strategy-memo\.md %\}/);
  assert.doesNotMatch(about, /2026-03-06-ai-governance/);
  assert.doesNotMatch(about, /2026-03-01-one-thing/);
});

test("non-Quiet themes hide page and index headings visually", () => {
  const page = fs.readFileSync(path.join(root, "_layouts", "page.html"), "utf8");
  // The hook distinguishes page titles (About, Personal) from post titles
  // so only the former are hidden; the h1 stays in the DOM for SEO.
  assert.match(page, /<article class="post page">/);
  assert.match(
    styles,
    /html:not\(\[data-design='quiet'\]\)[\s\S]*?article\.post\.page > \.post-header[\s\S]*?display: none;/,
  );
  assert.match(
    styles,
    /html:not\(\[data-design='quiet'\]\)[\s\S]*?\.home > \.si-section[\s\S]*?display: none;/,
  );
  assert.match(
    styles,
    /html:not\(\[data-design='quiet'\]\)[\s\S]*?\.page-heading[\s\S]*?display: none;/,
  );
});

test("quiet badges featured posts instead of recency", () => {
  // The badge follows the about.md featured list via `featured: true`
  // front matter, not the age of the newest post.
  assert.match(layout, /post\.featured/);
  assert.match(layout, /is-featured/);
  assert.doesNotMatch(layout, /is-new/);
  assert.match(styles, /\.post-list-item\.is-featured \.post-link::after/);
  assert.match(styles, /content: 'Featured';/);
  const featured = [
    "_posts/2026-07-17-building-a-mini-bitcoin.md",
    "_posts/2026-02-02-building-python-interpreter-in-c.md",
    "_posts/2025-04-29-what-makes-‘dream-team’-mlb.md",
    "_posts/2025-03-17-the-visual-grammar-of-anthropocentrism-in-jaws.md",
    "_posts/2026-09-24-investment-strategy-memo.md",
  ];
  for (const file of featured) {
    const post = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(post, /featured: true/);
  }
});

test("quiet post pages use a back link and date-line Aa, ToC below header", () => {
  const post = fs.readFileSync(path.join(root, "_layouts", "post.html"), "utf8");
  // Back link to the index replaces the site title under Quiet.
  assert.match(post, /<a class="quiet-back" href="\{\{ "\/" \| relative_url \}\}">← Posts<\/a>/);
  // Date line carries its own Aa trigger plus menu, like the reference's "/ Caveman".
  assert.match(post, /<span class="post-meta-sep" aria-hidden="true">\/<\/span>/);
  assert.match(post, /<button class="post-design-toggle"[^>]*data-design-toggle/);
  assert.match(post, /<span class="post-design">[\s\S]*?<span class="design-menu" data-design-menu hidden/);
  // The ToC anchors at the article body, not the title.
  assert.match(post, /<\/header>[\s\S]*?<aside class="post-toc" hidden/);
  assert.match(styles, /\.quiet-back,[\s\S]*?\.post-design \{ display: none; \}/);
  assert.match(styles, /body\.is-post \{[\s\S]*?\.site-title,[\s\S]*?\.header-actions \.design-toggle \{ display: none; \}/);
  assert.match(styles, /\.post-header \.post-meta \{\s*margin: 8px 0 0;/);
  assert.match(styles, /\.post-design-toggle \{[\s\S]*?text-decoration: underline;/);
});

test("quiet design shows the single-index markup and nothing else does", () => {
  const index = fs.readFileSync(path.join(root, "index.md"), "utf8");
  const footer = fs.readFileSync(
    path.join(root, "_includes", "footer.html"),
    "utf8",
  );
  const home = fs.readFileSync(
    path.join(root, "_includes", "single-index.html"),
    "utf8",
  );
  const header = fs.readFileSync(
    path.join(root, "_includes", "header.html"),
    "utf8",
  );
  // Single-index markup ships hidden; only the designs that use it display it.
  assert.match(index, /\{% include single-index\.html %\}/);
  assert.match(home, /<section class="single-index" hidden>/);
  assert.match(home, /<p class="si-updated" aria-hidden="true">&nbsp;<\/p>/);
  assert.match(home, /data-key="tars"/);
  assert.match(home, /<span class="qi-tony" data-key="tony" tabindex="0">Tony<\/span>/);
  assert.doesNotMatch(home, /tars\.svg/);
  assert.doesNotMatch(home, /qi-blurb/);
  assert.doesNotMatch(home, /qi-motto/);
  assert.match(home, /<div class="qpeek" id="qpeek"[^>]*hidden>/);
  assert.match(home, /\{%- include quiet-peek\.js -%\}/);
  const peek = fs.readFileSync(
    path.join(root, "_includes", "quiet-peek.js"),
    "utf8",
  );
  assert.match(peek, /tars: \{ h: 220, panels: \[/);
  assert.match(peek, /tony: \{ h: 30, side: "left", panels: \[/);
  assert.match(peek, /title: \{\{ site\.author\.name \| jsonify \}\}.*small: true/);
  assert.match(styles, /\.qp-panel\.qp-small \{ width: 146px; \}/);
  assert.match(peek, /side === "left"[\s\S]*?blurbRect\.left - 48 - cardW - m >= 0[\s\S]*?blurbRect\.left - 48 - pw/);
  assert.match(peek, /dockBottom = Math\.min\(dockBottom, bannerRect\.top - gap\)/);
  assert.match(peek, /Math\.max\(m, Math\.min\(r\.top, dockBottom - ph\)\)/);
  assert.match(peek, /el\(p\.href \? "a" : "span", "qp-panel" \+ \(p\.small \? " qp-small" : ""\)\)/);
  assert.doesNotMatch(peek, /invest: \{/);
  assert.match(peek, /a\.tabIndex = -1;/);
  assert.match(peek, /e\.detail !== 0 && lastPointer === "touch"/);
  assert.match(peek, /peek\.addEventListener\("pointerenter"/);
  assert.match(peek, /peek\.addEventListener\("pointerleave"/);
  assert.match(layout, /<span class="si-year" hidden>/);
  assert.match(layout, /data-short="\{\{ post\.date \| date: '%b %-d' \}\}"/);
  // The Evanston clock footer is gone; quiet keeps only the hairline rule.
  assert.doesNotMatch(footer, /si-clock/);
  assert.match(styles, /\.nd-footer \{ display: none; \}/);
  assert.match(styles, /html\[data-design='quiet'\] \{\s*--bg: #fdfdfc;/);
  assert.match(styles, /html\[data-design='quiet'\][\s\S]*?\.single-index \{\s*display: block;/);
  assert.match(styles, /html\[data-design='quiet'\][\s\S]*?\.site-nav \{ display: none; \}/);
  assert.match(styles, /\.qilinked a,[\s\S]*?\.qilinked \.qi-tony \{[\s\S]*?font-weight: 500;/);
  assert.match(styles, /\.qilinked a,[\s\S]*?\.qilinked \.qi-tony \{[\s\S]*?text-decoration-color: #d9d9d9;/);
  assert.match(styles, /\.qilinked \.qi-tony \{[\s\S]*?text-decoration-line: underline;/);
  assert.doesNotMatch(styles, /\.qilinked \.qi-tony \{[^}]*text-decoration: underline;/);
  assert.match(styles, /\.qi-contact a \{ font-weight: 500; \}/);
  assert.match(styles, /\.qpeek\.is-open \{[\s\S]*?pointer-events: auto;/);
  assert.match(styles, /\.qpeek\.qp-pair:not\(\.qp-compact\) \.qp-panel \{ width: 150px; \}/);
  assert.match(styles, /\.qpeek \{[\s\S]*?position: fixed;/);
  assert.match(styles, /\.qp-panel \{[\s\S]*?width: 208px;/);
  // One "Aa" button opens the theme list everywhere; the active TOC entry
  // carries its dot in a reserved gutter so the text never shifts.
  assert.match(header, /data-design-toggle/);
  assert.match(header, /aria-haspopup="menu"/);
  assert.match(header, /<div class="design-menu" data-design-menu hidden/);
  assert.match(styles, /\.design-menu \{[\s\S]*?position: absolute;/);
  assert.match(styles, /\.design-menu-item\.is-selected \.design-menu-check/);
  assert.doesNotMatch(styles, /design-toggle-thumb/);
  assert.match(styles, /content: '•';[\s\S]*?position: absolute;/);
  // Phone layout shares the file's 600px breakpoint and compresses the
  // desktop whitespace; the Aa button meets touch sizing on coarse pointers.
  assert.match(styles, /@media \(max-width: 600px\) \{\s*html\[data-design='quiet'\]/);
  assert.match(styles, /html\[data-design='quiet'\][\s\S]*?\.wrapper \{ width: 90%; \}/);
  assert.match(styles, /table \{\s*display: block;\s*overflow-x: auto;\s*\}/);
  assert.match(styles, /@media \(pointer: coarse\) \{\s*\.design-toggle \{ min-width: 44px; min-height: 44px; \}/);
});

test("tony photocard asset stays small", () => {
  const buf = fs.readFileSync(path.join(root, "assets", "tony-profile.webp"));
  assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(buf.subarray(8, 12).toString("ascii"), "WEBP");
  assert.ok(
    buf.length < 12 * 1024,
    `tony-profile.webp is ${buf.length} bytes, budget is 12KB`,
  );
});
