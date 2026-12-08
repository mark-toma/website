/**
 * ANSI escape sequence utilities for terminal styling
 */

const ANSI = {
  // Text styles
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  underline: '\x1b[4m',
  
  // Reset
  reset: '\x1b[0m',
};

/**
 * Wraps text with ANSI escape sequences
 * @param {string} text - Text to wrap
 * @param {...string} styles - ANSI style codes to apply
 * @returns {string} - Styled text with reset sequence
 */
export function styled(text, ...styles) {
  if (!text) return text;
  const prefix = styles.join('');
  return `${prefix}${text}${ANSI.reset}`;
}

/**
 * Creates bold text
 */
export function bold(text) {
  return styled(text, ANSI.bold);
}

/**
 * Creates underlined text
 */
export function underline(text) {
  return styled(text, ANSI.underline);
}

/**
 * Creates bold and underlined text (for headings)
 */
export function heading(text) {
  return styled(text, ANSI.bold, ANSI.underline);
}

/**
 * Creates dimmed text (for secondary content)
 */
export function dim(text) {
  return styled(text, ANSI.dim);
}

/**
 * Creates a section separator
 */
export function separator(width = 60) {
  return dim('─'.repeat(width));
}

/**
 * Wraps content with section formatting
 */
export function section(title, content, width = 60) {
  const titleFormatted = heading(title);
  const sep = separator(width);
  return `${sep}\n${titleFormatted}\n${sep}\n${content}`;
}

export default ANSI;
