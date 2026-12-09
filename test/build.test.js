import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import stringWidth from "string-width";
import stripAnsi from "strip-ansi";

const WIDTH = 80;
const DOMAIN = "txt-test.mark-toma.com";
let out;

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  );

before(() => {
  out = mkdtempSync(path.join(tmpdir(), "site-"));
  execFileSync("node_modules/.bin/eleventy", ["--output", out], {
    env: { ...process.env, BASE_PATH: "/", SITE_SUBDOMAIN: "txt-test" },
    stdio: "pipe",
  });
});

after(() => rmSync(out, { recursive: true, force: true }));

const pages = () => walk(out).filter((file) => file.endsWith("index.html"));

test("every index.html has a sibling index.txt", () => {
  assert.ok(pages().length > 0);
  for (const html of pages()) {
    assert.ok(existsSync(html.replace(/\.html$/, ".txt")), `missing TXT for ${html}`);
  }
});

test("TXT outputs are clean ANSI text", () => {
  for (const html of pages()) {
    const file = html.replace(/\.html$/, ".txt");
    const text = readFileSync(file, "utf8");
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

test("blog index and posts offer curl navigation alongside links", () => {
  const index = readFileSync(path.join(out, "blog/index.txt"), "utf8");
  const post = readFileSync(path.join(out, "blog/back-to-basics-with-static-websites/index.txt"), "utf8");
  const postUrl = `https://${DOMAIN}/blog/back-to-basics-with-static-websites/`;
  assert.ok(stripAnsi(index).includes(`$ curl ${postUrl}`));
  assert.ok(index.includes(`\x1b]8;;${postUrl}\x1b\\Back to Basics`), "post title is an OSC 8 link");
  assert.ok(stripAnsi(post).includes(`$ curl https://${DOMAIN}/blog/`));
  const nav = stripAnsi(post);
  assert.match(nav, /prev post: +this is the first post\n/);
  assert.match(nav, /next post: +this is the last post\n/);
  assert.match(nav, /all posts: +Blog\n/);
  assert.ok(post.includes("\x1b[2mthis is the first post\x1b[22m"), "placeholder is dimmed");
});

test("TXT outputs include the layout chrome", () => {
  for (const html of pages()) {
    const text = readFileSync(html.replace(/\.html$/, ".txt"), "utf8");
    assert.ok(text.includes(`https://${DOMAIN}/`), "site domain");
    assert.match(text, new RegExp(`\\x1b\\]8;;https://${DOMAIN}/\\x1b\\\\txt-test\\.\\x1b\\[1m\\x1b\\[4mmark-toma`), "banner title links home");
    assert.match(stripAnsi(text), /Version: \S+/);
  }
});
