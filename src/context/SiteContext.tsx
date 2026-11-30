import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import { toLocale, Locale } from '@/lib/site/localize';
import { EMPTY_SITE } from '@/lib/site/empty';
import type { SiteContent } from '@/lib/site/schema';

// Shown until the real content arrives: an empty skeleton, never the built-in content (it would
// ship its placeholders and unpublished notes to every visitor's browser).
const SiteContext = createContext<SiteContent>(EMPTY_SITE);

/**
 * Pages with getStaticProps pass `site` (rendered on the server in the page's
 * language, good for search engines). Other pages fetch it in the browser,
 * again whenever the language changes; until it arrives, an empty skeleton is shown.
 */
export function SiteProvider({ initial, children }: { initial?: SiteContent; children: ReactNode }) {
  const locale = toLocale(useRouter().locale);
  const [site, setSite] = useState<SiteContent>(initial ?? EMPTY_SITE);
  const fetchedFor = useRef<Locale | null>(initial ? locale : null);

  useEffect(() => {
    if (initial) {
      setSite(initial);
      fetchedFor.current = locale;
      return;
    }
    if (fetchedFor.current === locale) return;
    fetchedFor.current = locale;
    setSite(EMPTY_SITE);
    axios
      .get<SiteContent>(`/api/site?lang=${locale}`)
      .then((res) => {
        if (fetchedFor.current === locale) setSite(res.data); // ignore a late answer for the other language
      })
      .catch(() => {
        fetchedFor.current = null; // try again on the next page
      });
  }, [initial, locale]);

  return <SiteContext.Provider value={initial ?? site}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
