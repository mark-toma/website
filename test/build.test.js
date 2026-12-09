import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import stringWidth from "string-width";
import stripAnsi from "strip-ansi";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WIDTH = 80;
const DOMAIN = "txt-test.mark-toma.com";
let out;

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  );

before(() => {
  out = mkdtempSync(path.join(tmpdir(), "site-"));
  execFileSync(path.join(ROOT, "node_modules/.bin/eleventy"), ["--output", out], {
    cwd: ROOT,
    env: { ...process.env, BASE_PATH: "/", SITE_SUBDOMAIN: "txt-test" },
    stdio: "pipe",
  });
});

after(() => rmSync(out, { recursive: true, force: true }));

const pages = () => walk(out).filter((file) => file.endsWith("index.html"));
const txtOf = (html) => readFileSync(html.replace(/\.html$/, ".txt"), "utf8");
const posts = () => pages().filter((file) => /\/blog\/[^/]+\/index\.html$/.test(file));

test("every index.html has a sibling index.txt", () => {
  assert.ok(pages().length > 0);
  for (const html of pages()) {
    assert.ok(existsSync(html.replace(/\.html$/, ".txt")), `missing TXT for ${html}`);
  }
});

test("TXT outputs are clean ANSI text", () => {
  for (const html of pages()) {
    const file = html.replace(/\.html$/, ".txt");
    const text = txtOf(html);
    const name = path.relative(out, file);

    assert.ok(!/<\/?(p|div|h[1-6]|ul|ol|li|a|span|code|pre|table|strong|em)\b[^>]*>/i.test(text), `${name}: HTML tag`);
    assert.ok(!/&(amp|lt|gt|quot|#\d+);/.test(text), `${name}: HTML entity`);

    const linkOpens = text.match(/\x1b\]8;;[^\x1b]+\x1b\\/g)?.length ?? 0;
    const linkCloses = text.match(/\x1b\]8;;\x1b\\/g)?.length ?? 0;
    assert.equal(linkOpens, linkCloses, `${name}: unbalanced OSC 8`);

    const sgrOpens = text.match(/\x1b\[[1-479]m/g)?.length ?? 0;
    const sgrCloses = text.match(/\x1b\[(22|23|24|27|29)m/g)?.length ?? 0;
    assert.equal(sgrOpens, sgrCloses, `${name}: unbalanced SGR`);

    for (const line of text.split("\n")) {
      const visible = stripAnsi(line);
      if (/^\s*(\S+ +)?\$ curl \S+$/.test(visible)) continue; // URLs are never split
      if (line.startsWith("    ")) continue; // code blocks are not wrapped
      assert.ok(stringWidth(line) <= WIDTH, `${name}: line wider than ${WIDTH}: ${visible}`);
    }
  }
});

test("blog index offers curl navigation alongside links for every post", () => {
  const index = txtOf(path.join(out, "blog/index.html"));
  assert.ok(posts().length > 0);
  for (const html of posts()) {
    const url = `https://${DOMAIN}/blog/${path.basename(path.dirname(html))}/`;
    assert.ok(stripAnsi(index).includes(`$ curl ${url}`), `missing curl command for ${url}`);
    assert.ok(index.includes(`\x1b]8;;${url}\x1b\\`), `missing OSC 8 link for ${url}`);
  }
});

test("posts link to their neighbours and the blog index", () => {
  for (const html of posts()) {
    const raw = txtOf(html);
    const text = stripAnsi(raw);
    const name = path.relative(out, html);
    const curl = `\\n +\\$ curl https://${DOMAIN}/blog/\\S*`;

    for (const [label, placeholder] of [
      ["prev post:", "this is the first post"],
      ["next post:", "this is the last post"],
    ]) {
      assert.match(text, new RegExp(`${label} +(${placeholder}|.+${curl})\\n`), `${name}: ${label}`);
      if (text.includes(placeholder)) assert.ok(raw.includes(`\x1b[2m${placeholder}\x1b[22m`), "placeholder is dimmed");
    }
    assert.match(text, new RegExp(`all posts: +Blog${curl}\\n`), `${name}: all posts`);
  }
});

test("TXT outputs include the layout chrome", () => {
  const bannerLink = `\x1b]8;;https://${DOMAIN}/\x1b\\txt-test.\x1b[1m\x1b[4mmark-toma`;
  for (const html of pages()) {
    const text = txtOf(html);
    assert.ok(text.includes(bannerLink), `${html}: banner title links home`);
    assert.match(stripAnsi(text), /Version: \S+/);
  }
});
