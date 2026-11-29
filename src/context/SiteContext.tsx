import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import axios from 'axios';
import { DEFAULT_SITE } from '@/lib/site/defaults';
import { localizeSite, toLocale, Locale } from '@/lib/site/localize';
import { publicSite } from '@/lib/site/public';
import type { SiteContent } from '@/lib/site/schema';

// Shown until the real content arrives; one language, placeholders removed, like everywhere public.
const fallback = (locale: Locale) => publicSite(localizeSite(DEFAULT_SITE, locale));
const SiteContext = createContext<SiteContent>(fallback('en'));

/**
 * Pages with getStaticProps pass `site` (rendered on the server in the page's
 * language, good for search engines). Other pages fetch it in the browser,
 * again whenever the language changes; until it arrives, the built-in content is shown.
 */
export function SiteProvider({ initial, children }: { initial?: SiteContent; children: ReactNode }) {
  const locale = toLocale(useRouter().locale);
  const [site, setSite] = useState<SiteContent>(initial ?? fallback(locale));
  const fetchedFor = useRef<Locale | null>(initial ? locale : null);

  useEffect(() => {
    if (initial) {
      setSite(initial);
      fetchedFor.current = locale;
      return;
    }
    if (fetchedFor.current === locale) return;
    fetchedFor.current = locale;
    setSite(fallback(locale));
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
