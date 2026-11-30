// Small text helpers kept separate from markdown.tsx so list pages don't
// download the whole markdown renderer.

// HTML comments are used as notes-to-self in posts; never render them, and never send them to
// visitors (the public APIs and page data strip them too). Fenced code (``` or ~~~) is left as
// written, since a tutorial may show <!-- --> on purpose. A plain scanner (not a regex): removes every
// <!-- ... --> block; an unclosed <!-- loses only the marker (the post editor refuses to save one).
// This is not a security filter: rendered HTML is sanitized separately.
const FENCE = /^ {0,3}(```|~~~)/;

/** Splits markdown into prose and fenced-code segments, in order. */
function segments(content: string): { code: boolean; text: string }[] {
  const out: { code: boolean; text: string }[] = [];
  let prose: string[] = [];
  let fence = '';
  const flush = () => {
    if (prose.length) out.push({ code: false, text: prose.join('\n') });
    prose = [];
  };
  for (const line of content.split('\n')) {
    const m = line.match(FENCE);
    if (!fence && m) {
      flush();
      fence = m[1];
      out.push({ code: true, text: line });
    } else if (fence) {
      out.push({ code: true, text: line });
      if (m && m[1] === fence) fence = '';
    } else {
      prose.push(line);
    }
  }
  flush();
  return out;
}

/** True when a note <!-- in the prose is never closed with --> (it would be published as text). */
export const hasUnclosedComment = (content: string): boolean =>
  segments(content).some(({ code, text }) => {
    if (code) return false;
    let i = 0;
    for (;;) {
      const start = text.indexOf('<!--', i);
      if (start === -1) return false;
      const end = text.indexOf('-->', start + 4);
      if (end === -1) return true;
      i = end + 3;
    }
  });

export const stripComments = (content: string): string =>
  segments(content)
    .map(({ code, text }) => (code ? text : stripProseComments(text)))
    .join('\n');

const stripProseComments = (content: string): string => {
  let out = '';
  let i = 0;
  while (i < content.length) {
    const start = content.indexOf('<!--', i);
    if (start === -1) {
      out += content.slice(i);
      break;
    }
    out += content.slice(i, start);
    const end = content.indexOf('-->', start + 4);
    i = end === -1 ? start + 4 : end + 3;
  }
  return out;
};

// A one-line plain-text summary: the first real paragraph of the post.
export const excerpt = (content: string, max = 160): string => {
  const lines = stripComments(content)
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .map((l) => l.trim());
  const first =
    lines.find(
      (l) => l && !/^(#|\||>|---|\*\*\*|!\[|<|\$\$|[-*+] |\d+\. )/.test(l)
    ) || '';
  const text = first
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

// Words per minute, ignoring comments, fenced code blocks and link targets.
export const readingTime = (content: string): number => {
  const text = stripComments(content)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\]\([^)]*\)/g, ']');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
};
