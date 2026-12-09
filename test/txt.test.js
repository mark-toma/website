import test from "node:test";
import assert from "node:assert/strict";
import stripAnsi from "strip-ansi";
import stringWidth from "string-width";
import { htmlToAnsi } from "../lib/txt/html-to-ansi.js";
import { ansi } from "../lib/txt/ansi.js";

const render = (html, options = {}) =>
  htmlToAnsi(html, { style: ansi, width: 80, baseUrl: "https://example.com/dir/", ...options });
const plain = (html, options) => stripAnsi(render(html, options));

test("headings are styled by level", () => {
  assert.equal(render("<h1>A</h1>"), "\x1b[1m\x1b[4mA\x1b[24m\x1b[22m");
  assert.equal(render("<h2>B</h2>"), "\x1b[1mB\x1b[22m");
  assert.equal(render("<h3>C</h3>"), "\x1b[1m\x1b[3mC\x1b[23m\x1b[22m");
  assert.equal(render("<h4>D</h4>"), "\x1b[1m\x1b[3mD\x1b[23m\x1b[22m");
});

test("inline styles nest and decode entities", () => {
  assert.equal(
    render("<p><strong>a</strong> <em>b</em> <del>c</del> &amp; &mdash;</p>"),
    "\x1b[1ma\x1b[22m \x1b[3mb\x1b[23m \x1b[9mc\x1b[29m & —",
  );
});

test("links become OSC 8 hyperlinks with absolute URLs", () => {
  const out = render('<p><a href="/about/">about</a> <a href="rel">r</a> <a href="mailto:a@b.c">m</a></p>');
  assert.ok(out.includes("\x1b]8;;https://example.com/about/\x1b\\about\x1b]8;;\x1b\\"));
  assert.ok(out.includes("\x1b]8;;https://example.com/dir/rel\x1b\\r"));
  assert.ok(out.includes("\x1b]8;;mailto:a@b.c\x1b\\m"));
});

test("unsafe and fragment links are rendered as plain text", () => {
  assert.equal(render('<p><a href="javascript:alert(1)">x</a> <a href="#top">y</a></p>'), "x y");
});

test("content cannot inject escape sequences", () => {
  const out = render('<p>a\x1b[31mb\x07c</p><pre><code>d\x1b[0me</code></pre><p><a href="/x\x1b\\y">l</a></p>');
  const residue = out.replace(/\x1b\]8;;[^\x1b]*\x1b\\/g, "").replace(/\x1b\[\d+m/g, "");
  assert.ok(!residue.includes("\x1b"));
  assert.ok(!out.includes("\x07"));
  assert.ok(!out.includes("\x1b[31m"));
});

test("lists are bulleted or numbered with hanging indents", () => {
  assert.equal(plain("<ul><li>one</li><li>two<ul><li>nested</li></ul></li></ul>"), "• one\n• two\n  • nested");
  assert.equal(plain("<ol><li>a</li><li>b</li></ol>"), "1. a\n2. b");
  const long = plain(`<ul><li>${"word ".repeat(30)}</li></ul>`, { width: 40 });
  for (const line of long.split("\n").slice(1)) assert.ok(line.startsWith("  "));
});

test("same-site links in list items get a curl command; other links do not", () => {
  const out = render(
    '<ul><li><a href="/blog/a/">Post</a></li><li><a href="https://other.example/x">Ext</a></li>' +
      '<li><a href="mailto:a@b.c">Mail</a></li></ul><p><a href="/about/">prose</a></p>',
  );
  const text = stripAnsi(out);
  assert.equal(text.split("\n")[0], "• Post");
  assert.equal(text.split("\n")[1], "  $ curl https://example.com/blog/a/");
  assert.equal(text.match(/\$ curl/g).length, 1);
  assert.ok(out.includes("\x1b]8;;https://example.com/blog/a/\x1b\\Post"), "keeps the OSC 8 link on the text");
});

test("blockquotes are prefixed", () => {
  assert.equal(plain("<blockquote><p>hi</p></blockquote>"), "│ hi");
});

test("code blocks are indented, labelled, and not wrapped", () => {
  const code = "x".repeat(120);
  const out = plain(`<pre><code class="language-shell">$ ls\n${code}\n</code></pre>`);
  assert.equal(out, `  shell\n    $ ls\n    ${code}`);
});

test("paragraphs wrap at the width without counting escape sequences", () => {
  const out = render(`<p>${'<a href="/a">link</a> <strong>bold</strong> text '.repeat(20)}</p>`, { width: 40 });
  for (const line of out.split("\n")) assert.ok(stringWidth(line) <= 40, line);
  assert.ok(out.split("\n").length > 1);
});

test("tables are box-drawn, aligned, and fit the width", () => {
  const html = `<table><thead><tr><th>Metric</th><th style="text-align:right">N</th></tr></thead>
    <tbody><tr><td>${"long ".repeat(20)}</td><td style="text-align:right">5</td></tr></tbody></table>`;
  const lines = plain(html, { width: 40 }).split("\n");
  assert.ok(lines[0].startsWith("┌") && lines.at(-1).startsWith("└"));
  assert.ok(lines.some((line) => line.startsWith("├")));
  for (const line of lines) assert.ok(stringWidth(line) <= 40, line);
});

test("hr is a dim rule and br is a line break", () => {
  assert.equal(render("<hr>", { width: 5 }), "\x1b[2m─────\x1b[22m");
  assert.equal(plain("<p>a<br>b</p>"), "a\nb");
});

test("blocks are separated by a blank line and script/head are ignored", () => {
  assert.equal(plain("<head><title>t</title></head><script>x()</script><p>a</p><p>b</p>"), "a\n\nb");
});
