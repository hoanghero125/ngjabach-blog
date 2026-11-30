import { Field, SECTIONS, SiteContent } from './schema';

// "[placeholder]" marks a fact Bach will fill in later (e.g. "[placeholder: date]").
// Placeholders stay visible in the admin but never reach the public site:
// the fragment is removed, and an entry whose main field is only a
// placeholder (a title, a name) is left out entirely.

// Also matches an unclosed "[placeholder: ..." (to the end of the text), so the admin flag and the
// public output always agree.
const PLACEHOLDER_RE = /\[placeholder[^\]]*\]?/gi;

export const hasPlaceholder = (value: unknown): boolean => {
  if (typeof value === 'string') return /\[placeholder/i.test(value);
  if (Array.isArray(value)) return value.some(hasPlaceholder);
  if (value && typeof value === 'object') return Object.values(value).some(hasPlaceholder);
  return false;
};

/** Counts the placeholders in one section (for the admin). */
export const countPlaceholders = (value: unknown): number => {
  if (typeof value === 'string') return (value.match(PLACEHOLDER_RE) || []).length;
  if (Array.isArray(value)) return value.reduce((n: number, v) => n + countPlaceholders(v), 0);
  if (value && typeof value === 'object') return Object.values(value).reduce((n: number, v) => n + countPlaceholders(v), 0);
  return 0;
};

const SEPARATORS = ',;:·–—';
const isSpace = (c: string) => /\s/.test(c);

/** Removes each placeholder and the separator before it, scanning back by hand (no backtracking regex). */
function dropPlaceholders(s: string): string {
  let out = '';
  let last = 0;
  for (const m of s.matchAll(/\[placeholder[^\]]*\]?/gi)) {
    const before = s.slice(last, m.index);
    let end = before.length;
    while (end > 0 && isSpace(before[end - 1])) end--;
    if (end > 0 && SEPARATORS.includes(before[end - 1])) {
      end--;
      while (end > 0 && isSpace(before[end - 1])) end--;
    }
    out += before.slice(0, end) + ' ';
    last = (m.index ?? 0) + m[0].length;
  }
  return out + s.slice(last);
}

function cleanText(s: string): string {
  if (!/\[placeholder/i.test(s)) return s;
  return dropPlaceholders(s)
    .replace(/\s{2,}/g, ' ') // first, so no later pattern meets a long whitespace run
    .replace(/\( \)/g, ' ') // brackets left empty by it
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:)])/g, '$1')
    .trim()
    .replace(/^[,;:·–—]\s*|\s*[,;:·–—]$/g, '');
}

function cleanField(field: Field, value: unknown): unknown {
  switch (field.type) {
    case 'url':
    case 'email':
    case 'media':
      // A link that is (partly) a placeholder is not a usable link.
      return typeof value === 'string' && hasPlaceholder(value) ? '' : value;
    case 'text':
    case 'textarea':
    case 'select':
      return typeof value === 'string' ? cleanText(value) : value;
    case 'lines':
      return Array.isArray(value) ? value.map((v) => (typeof v === 'string' ? cleanText(v) : v)).filter((v) => v !== '') : value;
    case 'list': {
      if (!Array.isArray(value)) return value;
      const fields = field.fields || [];
      return value
        .map((item) => cleanObject(fields, item))
        .filter((item) => fields.every((f) => !f.required || !['text', 'url', 'email'].includes(f.type) || item[f.key] !== ''));
    }
    default:
      return value;
  }
}

function cleanObject(fields: Field[], value: unknown): Record<string, unknown> {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...obj };
  // A field the entry does not have (an optional one added later, e.g. a news photo) stays absent:
  // undefined cannot be passed to a page.
  for (const f of fields) {
    const value = cleanField(f, obj[f.key]);
    if (value !== undefined) out[f.key] = value;
  }
  return out;
}

/** The field that names an entry; if a placeholder empties it, the entry is dropped. */
const MAIN_FIELD: Record<string, string> = {
  news: 'text',
  publications: 'title',
  ongoingWork: 'name',
  education: 'title',
  researchExperience: 'title',
  workExperience: 'title',
  awards: 'title',
  service: 'title',
  courses: 'title',
  skills: 'group',
  projects: 'name',
};

/** The site as visitors see it: every placeholder removed. */
/** Entries shown only once this field is filled in too (an ongoing project needs its brief). */
const NEEDS_BRIEF: Record<string, string> = { ongoingWork: 'description' };

export function publicSite(site: SiteContent): SiteContent {
  if (!hasPlaceholder(site)) {
    const ongoing = site.ongoingWork.filter((w) => w.description.trim() !== '');
    return ongoing.length === site.ongoingWork.length ? site : { ...site, ongoingWork: ongoing };
  }
  const out: Record<string, unknown> = {};
  for (const section of SECTIONS) {
    const value = (site as unknown as Record<string, unknown>)[section.key];
    if (section.kind === 'object') {
      out[section.key] = cleanObject(section.fields, value);
      continue;
    }
    const main = MAIN_FIELD[section.key];
    out[section.key] = (Array.isArray(value) ? value : [])
      .map((item) => cleanObject(section.fields, item))
      .filter((item) => !main || (typeof item[main] === 'string' && item[main] !== ''))
      .filter((item) => !NEEDS_BRIEF[section.key] || item[NEEDS_BRIEF[section.key]] !== '');
  }
  return out as unknown as SiteContent;
}
