// Terms that must never appear on the public site (titles and code names of papers under review,
// personal identifiers). They are private, so they are NOT in the repo: list them, one per line, in
// tests/private-terms.txt (gitignored; see private-terms.example.txt). Without that file the leak
// checks are skipped, and say so.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('./private-terms.txt', import.meta.url));
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A case-insensitive pattern of every private term, or null when the list is missing or empty. */
export function privateTerms() {
  if (!existsSync(file)) return null;
  const terms = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  return terms.length ? new RegExp(terms.map(escape).join('|'), 'i') : null;
}

/** The repo root (the folder above tests/). */
export const repoRoot = fileURLToPath(new URL('..', import.meta.url));
