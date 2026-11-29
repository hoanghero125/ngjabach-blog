import { Field, SECTIONS, SiteContent, viKey } from './schema';

// English and Vietnamese content. A `translate` field keeps its Vietnamese
// twin in `<key>Vi`; this picks the language for one page view:
// Vietnamese where the twin is filled in, English otherwise. The twins are
// removed from the result, so a page only ever reads the base keys.

export type Locale = 'en' | 'vi';
export const toLocale = (value: unknown): Locale => (value === 'vi' ? 'vi' : 'en');

// A twin counts as filled when it has real text: one that is only "[placeholder]" falls back to English.
const realText = (x: unknown) => typeof x === 'string' && x.replace(/\[placeholder[^\]]*\]?/gi, '').trim() !== '';
const filled = (v: unknown) => (Array.isArray(v) ? v.some(realText) : realText(v));

// Vietnamese writes number ranges with a hyphen (2021-2022), English with an en dash.
const viRange = (v: unknown): unknown =>
  typeof v === 'string' ? v.replace(/(\d)\s*–\s*(\d)/g, '$1-$2') : Array.isArray(v) ? v.map(viRange) : v;

function localizeObject(fields: Field[], value: unknown, locale: Locale): Record<string, unknown> {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...obj };
  for (const f of fields) {
    if (f.translate) {
      const twin = obj[viKey(f.key)];
      if (locale === 'vi' && filled(twin)) out[f.key] = twin;
      delete out[viKey(f.key)];
    }
    if (locale === 'vi' && f.key in out && ['text', 'textarea', 'lines'].includes(f.type)) out[f.key] = viRange(out[f.key]);
    if (f.type === 'list' && Array.isArray(obj[f.key])) {
      out[f.key] = (obj[f.key] as unknown[]).map((item) => localizeObject(f.fields || [], item, locale));
    }
  }
  return out;
}

export function localizeSite(site: SiteContent, locale: Locale): SiteContent {
  const out: Record<string, unknown> = {};
  for (const section of SECTIONS) {
    const value = (site as unknown as Record<string, unknown>)[section.key];
    out[section.key] =
      section.kind === 'object'
        ? localizeObject(section.fields, value, locale)
        : (Array.isArray(value) ? value : []).map((item) => localizeObject(section.fields, item, locale));
  }
  return out as unknown as SiteContent;
}
