import { parseDocument } from "htmlparser2";
import wrapAnsi from "wrap-ansi";
import stringWidth from "string-width";
import stripAnsi from "strip-ansi";

const CONTROL = /[\u0000-\u001F\u007F-\u009F]/g;
const SKIPPED = new Set(["script", "style", "head", "template"]);
const CONTAINERS = new Set([
  "html", "body", "div", "article", "section", "header", "footer", "main", "nav", "aside", "figure", "figcaption",
]);
const BLOCKS = new Set([
  ...CONTAINERS, "h1", "h2", "h3", "h4", "h5", "h6", "p", "ul", "ol", "blockquote", "pre", "hr", "table",
]);
const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

const wrap = (text, width) => wrapAnsi(text, width, { hard: true, trim: true });
const isBlank = (text) => stripAnsi(text).trim() === "";
const children = (node) => node.children ?? [];
const isTag = (node, ...names) => node.type === "tag" && (names.length === 0 || names.includes(node.name));

function textContent(node) {
  if (node.type === "text") return node.data;
  return children(node).map(textContent).join("");
}

function resolveUrl(href, baseUrl) {
  if (!href || href.startsWith("#")) return null;
  try {
    const url = new URL(href, baseUrl);
    return ALLOWED_PROTOCOLS.has(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

// Same-site http(s) links found in the nodes, not descending into nested lists (those items add their own).
function internalLinks(nodes, ctx) {
  const urls = [];
  for (const node of nodes) {
    if (node.type !== "tag" || isTag(node, "ul", "ol")) continue;
    if (node.name === "a") {
      const url = resolveUrl(node.attribs.href, ctx.baseUrl);
      if (url && url.startsWith(ctx.origin + "/")) urls.push(url);
    }
    urls.push(...internalLinks(children(node), ctx));
  }
  return [...new Set(urls)];
}

function inline(nodes, ctx) {
  return nodes.map((node) => inlineNode(node, ctx)).join("");
}

function inlineNode(node, ctx) {
  const { style } = ctx;
  if (node.type === "text") {
    return node.data.replace(/[ \t\n\r\f]+/g, " ").replace(CONTROL, "");
  }
  if (node.type !== "tag" || SKIPPED.has(node.name)) return "";

  const inner = () => inline(children(node), ctx);
  switch (node.name) {
    case "strong":
    case "b":
      return style.bold(inner());
    case "em":
    case "i":
      return style.italic(inner());
    case "del":
    case "s":
      return style.strike(inner());
    case "code":
      return style.inverse(` ${inner()} `);
    case "br":
      return "\n";
    case "img":
      return `[${(node.attribs.alt ?? "image").replace(CONTROL, "")}]`;
    case "a": {
      const text = inner();
      const url = resolveUrl(node.attribs.href, ctx.baseUrl);
      return url ? style.link(text || url, url) : text;
    }
    default:
      return inner();
  }
}

function blocks(nodes, ctx) {
  const out = [];
  let pending = [];
  const flush = () => {
    const text = inline(pending, ctx);
    pending = [];
    if (!isBlank(text)) out.push(wrap(text, ctx.width));
  };

  for (const node of nodes) {
    if (node.type === "tag" && BLOCKS.has(node.name)) {
      flush();
      out.push(...block(node, ctx));
    } else if (!(node.type === "tag" && SKIPPED.has(node.name))) {
      pending.push(node);
    }
  }
  flush();
  return out;
}

function block(node, ctx) {
  const { style, width } = ctx;
  if (CONTAINERS.has(node.name)) return blocks(children(node), ctx);

  switch (node.name) {
    case "h1":
      return [wrap(style.bold(style.underline(inline(children(node), ctx))), width)];
    case "h2":
      return [wrap(style.bold(inline(children(node), ctx)), width)];
    case "p":
      return [wrap(inline(children(node), ctx), width)];
    case "hr":
      return [style.dim("─".repeat(width))];
    case "ul":
    case "ol":
      return [list(node, ctx)];
    case "blockquote":
      return [blockquote(node, ctx)];
    case "pre":
      return [pre(node, ctx)];
    case "table":
      return [table(node, ctx)];
    default: // h3-h6
      return [wrap(style.bold(style.italic(inline(children(node), ctx))), width)];
  }
}

function prefixLines(text, first, rest) {
  return text
    .split("\n")
    .map((line, i) => (line === "" ? "" : (i === 0 ? first : rest) + line))
    .join("\n");
}

function list(node, ctx) {
  const items = children(node).filter((child) => isTag(child, "li"));
  const ordered = node.name === "ol";
  const start = Number(node.attribs.start ?? 1);
  const markerWidth = ordered ? String(start + items.length - 1).length + 1 : 1;
  const indent = " ".repeat(markerWidth + 1);
  const loose = items.some((li) => children(li).some((child) => isTag(child, "p")));

  const rendered = items.map((li, i) => {
    const marker = ordered ? `${start + i}.`.padStart(markerWidth) : "•";
    const inner = blocks(children(li), { ...ctx, width: ctx.width - indent.length });
    let body = inner.join(loose ? "\n\n" : "\n");
    // Offer the curl equivalent of each same-site link, as the navigation chrome does
    for (const url of internalLinks(children(li), ctx)) {
      body += `${body ? "\n" : ""}$ curl ${ctx.style.link(url, url)}`;
    }
    return prefixLines(body, `${marker} `, indent);
  });
  return rendered.join(loose ? "\n\n" : "\n");
}

function blockquote(node, ctx) {
  const inner = blocks(children(node), { ...ctx, width: ctx.width - 2 }).join("\n\n");
  const bar = ctx.style.dim("│");
  return inner
    .split("\n")
    .map((line) => (line === "" ? bar : `${bar} ${line}`))
    .join("\n");
}

function pre(node, ctx) {
  const code = children(node).find((child) => isTag(child, "code"));
  const lang = (code?.attribs.class ?? "").match(/language-([\w+-]+)/)?.[1];
  const lines = textContent(code ?? node)
    .replace(/\n$/, "")
    .replace(/\t/g, "  ")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, "")
    .split("\n")
    .map((line) => `    ${line}`);
  return (lang ? [ctx.style.dim(`  ${lang}`), ...lines] : lines).join("\n");
}

const MIN_COLUMN = 4;

function table(node, ctx) {
  const { style } = ctx;
  const rows = [];
  const collect = (parent) => {
    for (const child of children(parent)) {
      if (isTag(child, "tr")) {
        const cells = children(child).filter((cell) => isTag(cell, "th", "td"));
        rows.push({
          header: cells.some((cell) => cell.name === "th"),
          cells: cells.map((cell) => ({
            align: (cell.attribs.style ?? "").match(/text-align:\s*(left|right|center)/)?.[1] ?? cell.attribs.align ?? "left",
            text: inline(children(cell), ctx).trim(),
            bold: cell.name === "th",
          })),
        });
      } else if (isTag(child, "thead", "tbody", "tfoot")) {
        collect(child);
      }
    }
  };
  collect(node);
  const columns = Math.max(0, ...rows.map((row) => row.cells.length));
  if (columns === 0) return "";

  const natural = Array.from({ length: columns }, (_, c) =>
    Math.max(MIN_COLUMN, ...rows.flatMap((row) => (row.cells[c]?.text ?? "").split("\n").map(stringWidth))),
  );
  const widths = [...natural];
  const available = ctx.width - (3 * columns + 1);
  while (widths.reduce((a, b) => a + b, 0) > available) {
    const widest = widths.indexOf(Math.max(...widths));
    if (widths[widest] <= MIN_COLUMN) break;
    widths[widest] -= 1;
  }

  const pad = (text, width, align) => {
    const gap = Math.max(0, width - stringWidth(text));
    if (align === "right") return " ".repeat(gap) + text;
    if (align === "center") return " ".repeat(gap >> 1) + text + " ".repeat(gap - (gap >> 1));
    return text + " ".repeat(gap);
  };
  const rule = (left, mid, right) =>
    style.dim(left + widths.map((w) => "─".repeat(w + 2)).join(mid) + right);
  const bar = style.dim("│");

  const lines = [rule("┌", "┬", "┐")];
  rows.forEach((row, r) => {
    const wrapped = widths.map((w, c) => {
      const cell = row.cells[c];
      const text = cell?.bold ? style.bold(cell.text) : (cell?.text ?? "");
      return wrap(text, w).split("\n");
    });
    const height = Math.max(...wrapped.map((cell) => cell.length));
    for (let i = 0; i < height; i++) {
      const parts = widths.map((w, c) => pad(wrapped[c][i] ?? "", w, row.cells[c]?.align));
      lines.push(`${bar} ${parts.join(` ${bar} `)} ${bar}`);
    }
    if (row.header && !rows[r + 1]?.header) lines.push(rule("├", "┼", "┤"));
  });
  lines.push(rule("└", "┴", "┘"));
  return lines.join("\n");
}

export function htmlToAnsi(html, { style, width = 80, baseUrl = "https://localhost/" }) {
  const dom = parseDocument(html);
  const origin = new URL(baseUrl).origin;
  return blocks(dom.children, { style, width, baseUrl, origin }).join("\n\n");
}
