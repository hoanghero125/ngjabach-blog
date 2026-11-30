import type { NextApiRequest, NextApiResponse } from 'next';
import dbConnect from '@/lib/db';
import SiteContentModel from '@/lib/models/SiteContent';
import { getSessionUser, requireAuth } from '@/lib/auth';
import { getSiteContent, SITE_PAGES } from '@/lib/site/load';
import { publicSite } from '@/lib/site/public';
import { localizeSite, toLocale } from '@/lib/site/localize';
import { validateSection } from '@/lib/site/validate';
import { DEFAULT_SITE } from '@/lib/site/defaults';
import { SECTION_KEYS } from '@/lib/site/schema';
import { createMemo, redirectToCanonical, sharedCache } from '@/lib/public-api';

// The stored content, remembered briefly by a warm function for the public view; cleared on save.
const stored = createMemo({ ttlMs: 15 * 1000, maxEntries: 1 });

// GET  /api/site[?lang=vi]             -> all site content in one language, placeholders removed (public)
// GET  /api/site?raw=1                 -> as stored, both languages, placeholders kept (admin only)
// GET  /api/site?defaults=1            -> the built-in content, for "Use built-in content" (admin only)
// PUT  /api/site { section, data }     -> save one section (admin only)

async function getSite(req: NextApiRequest, res: NextApiResponse) {
  if (redirectToCanonical(req, res, { lang: ['en', 'vi'], raw: ['1'], defaults: ['1'] })) return;
  res.setHeader('Cache-Control', 'private, no-store');
  let raw = false;
  if (req.query.raw === '1' || req.query.defaults === '1') {
    let user = null;
    try {
      user = await getSessionUser(req);
    } catch (err) {
      console.error('Session check failed:', err);
      return res.status(503).json({ message: 'Server busy, please retry' });
    }
    if (!user) return res.status(401).json({ message: 'Not signed in' });
    // The built-in content, with its placeholders and unpublished notes, goes to the admin only
    // (it is no longer bundled into the pages' JavaScript).
    if (req.query.defaults === '1') return res.status(200).json(DEFAULT_SITE);
    raw = true;
  }
  if (!raw) sharedCache(res);
  const locale = toLocale(req.query.lang);
  const view = (site: typeof DEFAULT_SITE) => (raw ? site : publicSite(localizeSite(site, locale)));
  try {
    return res.status(200).json(view(raw ? await getSiteContent() : await stored.get('site', getSiteContent)));
  } catch (err) {
    // The admin must never mistake the defaults for what is saved (saving them would overwrite it).
    if (raw) return res.status(503).json({ message: 'Could not read the saved content, please retry' });
    console.error('Site content read failed, serving defaults:', err);
    return res.status(200).json(view(DEFAULT_SITE));
  }
}

async function saveSection(req: NextApiRequest, res: NextApiResponse) {
  const { section, data } = (req.body || {}) as { section?: unknown; data?: unknown };
  if (typeof section !== 'string' || !(SECTION_KEYS as readonly string[]).includes(section)) {
    return res.status(400).json({ message: 'Unknown section' });
  }
  const result = validateSection(section, data);
  if ('error' in result) return res.status(400).json({ message: result.error });

  try {
    await dbConnect();
    await SiteContentModel.updateOne(
      { key: 'main' },
      { $set: { [`data.${section}`]: result.value, updatedAt: new Date() } },
      { upsert: true }
    );
    stored.clear();
  } catch (err) {
    console.error('Site content save failed:', err);
    return res.status(500).json({ message: 'Server error' });
  }

  // Rebuild the public pages now so the change shows up immediately.
  let refreshed = true;
  try {
    await Promise.all(SITE_PAGES.map((path) => res.revalidate(path)));
  } catch (err) {
    refreshed = false;
    console.warn('Page refresh after save failed (pages update within 5 minutes):', err);
  }
  return res.status(200).json({ section, data: result.value, refreshed });
}

const protectedSave = requireAuth(saveSection);

export const config = { api: { bodyParser: { sizeLimit: '512kb' } } };

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') return getSite(req, res);
  if (req.method === 'PUT') return protectedSave(req, res);
  res.setHeader('Allow', ['GET', 'PUT']);
  return res.status(405).json({ message: 'Method not allowed' });
}
