import { txtLayout } from "../lib/txt/index.js";

export default {
  eleventyComputed: {
    layout: (data) => txtLayout(data.entry?.page.data.layout),
  },
};
