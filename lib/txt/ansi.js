const ESC = "\x1b";

const sgr = (open, close) => (text) =>
  text === "" ? text : `${ESC}[${open}m${text}${ESC}[${close}m`;

// A style object is the only place escape sequences are produced. Renderers and
// template filters call these functions, so another variant only needs another style.
export const ansi = {
  bold: sgr(1, 22),
  dim: sgr(2, 22),
  italic: sgr(3, 23),
  underline: sgr(4, 24),
  strike: sgr(9, 29),
  inverse: sgr(7, 27),
  // OSC 8 hyperlink terminated with ST
  link: (text, url) => `${ESC}]8;;${url}${ESC}\\${text}${ESC}]8;;${ESC}\\`,
  reset: `${ESC}[0m`,
};

export const variants = [
  { name: "ansi", file: "index.txt", style: ansi },
];
