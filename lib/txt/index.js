import { ansi, variants } from "./ansi.js";
import { htmlToAnsi } from "./html-to-ansi.js";

// Maps an HTML layout (base.html) to its TXT counterpart (base.txt.liquid).
export const txtLayout = (layout = "base.html") => layout.replace(/\.html$/, ".txt.liquid");

// Adds a TXT rendering of every HTML page, generated from the same rendered content.
// Pair with src/txt.liquid (pagination over `collections.txtPages`) and the *.txt.liquid layouts.
// Set `txt: false` in a page's front matter to opt it out.
export default function txtPlugin(eleventyConfig, { width = 80 } = {}) {
  // Filters inside TXT layouts pick up the variant's style from the paginated entry.
  const styleOf = (ctx) => ctx?.ctx?.entry?.variant?.style ?? ansi;

  eleventyConfig.addCollection("txtPages", (collection) =>
    collection
      .getAll()
      .filter((item) => item.outputPath?.endsWith(".html") && item.data.txt !== false)
      .flatMap((page) => variants.map((variant) => ({ page, variant }))),
  );

  eleventyConfig.addFilter("txtBody", (entry, site) =>
    htmlToAnsi(entry.page.templateContent, {
      style: entry.variant.style,
      width,
      baseUrl: `https://${site.siteDomain}${entry.page.url}`,
    }),
  );

  eleventyConfig.addFilter("absUrl", (path, site) => {
    const url = eleventyConfig.getFilter("url");
    return `https://${site.siteDomain}${url(path, site.basePath)}`;
  });

  eleventyConfig.addFilter("padEnd", (text, length) => String(text).padEnd(length));

  for (const name of ["bold", "dim", "underline"]) {
    eleventyConfig.addFilter(name, function (text) {
      return styleOf(this)[name](String(text));
    });
  }
  eleventyConfig.addFilter("link", function (text, url) {
    return styleOf(this).link(String(text), url);
  });
  eleventyConfig.addFilter("hr", function () {
    return styleOf(this).dim("─".repeat(width));
  });
  eleventyConfig.addFilter("reset", function () {
    return styleOf(this).reset ?? "";
  });
}
