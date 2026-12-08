import featherIcons from 'feather-icons';
import { bold, heading, dim, separator, section, link } from './src/_utils/ansi.js';

export default function(eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/favicon.svg");
  eleventyConfig.addPassthroughCopy("src/favicon.png");
  
  eleventyConfig.addTransform("externalLinks", (content, outputPath) => {
    if (outputPath?.endsWith(".html")) {
      const baseDomain = process.env.SITE_DOMAIN || "mark-toma.com";
      const subdomain = process.env.SITE_SUBDOMAIN || "";
      const siteDomain = subdomain ? `${subdomain}.${baseDomain}` : baseDomain;
      
      const isSiteDomain = (url) => {
        try {
          const urlObj = new URL(url);
          const hostname = urlObj.hostname;
          return hostname === siteDomain || 
                 hostname === `www.${siteDomain}` ||
                 hostname === baseDomain ||
                 hostname === `www.${baseDomain}`;
        } catch {
          return false;
        }
      };
      
      return content.replace(/<a\s+([^>]*?)href=["']([^"']+)["']([^>]*)>/gi, (match, before, href, after) => {
        const isExternal = href.startsWith("http://") || href.startsWith("https://");
        const isMailto = href.startsWith("mailto:");
        
        if (isExternal && !isMailto && !isSiteDomain(href)) {
          if (before.includes('target=') || before.includes('rel=')) {
            return match;
          }
          return `<a ${before}href="${href}"${after} target="_blank" rel="noopener noreferrer">`;
        }
        return match;
      });
    }
    return content;
  });
  
  eleventyConfig.addFilter("icon", (iconName, options = {}) => {
    const svg = featherIcons.icons[iconName];
    if (!svg) {
      console.warn(`Icon "${iconName}" not found in Feather Icons`);
      return '';
    }
    return svg.toSvg(options);
  });

  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return new Date(dateObj).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  });

  eleventyConfig.addFilter("htmlDateString", (dateObj) => {
    return new Date(dateObj).toISOString().split('T')[0];
  });

  eleventyConfig.addFilter("url", (path, basePath = "/") => {
    if (!path) return path;
    if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("mailto:")) {
      return path;
    }
    if (basePath === "/") {
      return path;
    }
    return basePath.replace(/\/$/, "") + (path.startsWith("/") ? path : "/" + path);
  });

  // Pads a string with trailing spaces to a given width (for aligning text columns)
  eleventyConfig.addFilter("padEnd", (str, width) => {
    return String(str).padEnd(width);
  });

  // Returns the length of the longest value of `key` across items in an array
  eleventyConfig.addFilter("maxLength", (items, key) => {
    return items.reduce((max, item) => {
      const value = key ? item[key] : item;
      return Math.max(max, String(value).length);
    }, 0);
  });

  // Add ANSI utilities to global data for Nunjucks templates
  eleventyConfig.addNunjucksGlobal("ansi", {
    bold,
    heading,
    dim,
    separator,
    section,
    link
  });

  eleventyConfig.addCollection("blog", (collection) => {
    const blog = collection
      .getFilteredByGlob("src/blog/posts/*.md")
      .sort((a, b) => b.date - a.date);
    
    // Add previous and next references to each post
    for (let i = 0; i < blog.length; i++) {
      blog[i].data.previousPost = blog[i + 1] || null;
      blog[i].data.nextPost = blog[i - 1] || null;
    }
    
    return blog;
  });
  
  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes"
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["html", "md", "njk", "txt"]
  };
};
