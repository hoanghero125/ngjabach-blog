import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import Mascot from '@/components/Mascot';
import { MessageKey, useT } from '@/lib/i18n';

// The blog (/blog, /post/...) still works, but is not in the menu: posts are linked from
// updates and publications instead. Projects became News (2026-12); /projects redirects to Research.
const LINKS: { href: string; label: MessageKey }[] = [
  { href: '/', label: 'nav.home' },
  { href: '/research', label: 'nav.research' },
  { href: '/news', label: 'nav.news' },
  { href: '/cv', label: 'nav.cv' },
];

const LANGUAGES = [
  { locale: 'en', short: 'EN', name: 'English' },
  { locale: 'vi', short: 'VI', name: 'Tiếng Việt' },
] as const;

const isActive = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname === href);

export default function Navbar() {
  const router = useRouter();
  const { isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const t = useT();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdminPage = router.pathname.startsWith('/admin');

  useEffect(() => {
    setMobileOpen(false);
  }, [router.pathname]);

  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? t('nav.toLight') : t('nav.toDark')}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-accent-ink transition-colors hover:bg-chip"
    >
      {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );

  // English or Vietnamese: the same page in the other language (/... or /vi/...). A dynamic page
  // (/post/[slug]) knows its real address only after hydration; until then, link to that language's home.
  const switchHref = router.isReady || !router.pathname.includes('[') ? router.asPath : '/';
  const languageSwitch = (
    <div role="group" aria-label={t('nav.language')} className="inline-flex h-11 items-center rounded-full border border-line bg-surface p-1">
      {LANGUAGES.map((l) => (
        <Link
          key={l.locale}
          href={switchHref}
          locale={l.locale}
          lang={l.locale}
          aria-current={t.locale === l.locale ? 'true' : undefined}
          className={`flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-[12.5px] font-bold tracking-[0.04em] transition-colors ${
            t.locale === l.locale ? 'bg-nav-active text-ink' : 'text-muted hover:text-ink'
          }`}
        >
          {l.short}
          <span className="sr-only"> · {l.name}</span>
        </Link>
      ))}
    </div>
  );

  const linkClass = (active: boolean) =>
    `rounded-full px-3.5 py-2.5 text-[15px] transition-colors ${
      active ? 'bg-nav-active font-bold text-ink' : 'font-medium text-muted hover:text-ink'
    }`;

  return (
    <header className="print-hide relative z-10 border-b border-line bg-nav">
      <nav aria-label={t('nav.main')} className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-6 py-2.5">
        <Link href="/" className="group flex items-center gap-2 font-logo text-[30px] leading-none text-accent-ink">
          <Mascot size={38} className="-my-1 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 motion-reduce:transition-none" />
          NgJaBach
        </Link>

        <div className="hidden items-center gap-0.5 md:flex">
          {LINKS.map(({ href, label }) => {
            const active = isActive(router.pathname, href);
            return (
              <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={linkClass(active)}>
                {t(label)}
              </Link>
            );
          })}
          {isAuthenticated && !isAdminPage && (
            <Link href="/admin" className={linkClass(false)}>
              {t('nav.admin')}
            </Link>
          )}
          {isAuthenticated && isAdminPage && (
            <button
              type="button"
              onClick={logout}
              className="ml-1 inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 text-[15px] font-semibold text-danger hover:bg-chip"
            >
              <LogOut className="h-4 w-4" /> {t('nav.signOut')}
            </button>
          )}
          <span className="ml-1.5 flex items-center gap-1.5">
            {languageSwitch}
            {themeButton}
          </span>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {themeButton}
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-chip"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={t('nav.menu')}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-line px-6 pb-4 pt-2 md:hidden">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-1">
            {LINKS.map(({ href, label }) => {
              const active = isActive(router.pathname, href);
              return (
                <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={linkClass(active)}>
                  {t(label)}
                </Link>
              );
            })}
            {isAuthenticated && !isAdminPage && (
              <Link href="/admin" className={linkClass(false)}>
                {t('nav.admin')}
              </Link>
            )}
            {isAuthenticated && isAdminPage && (
              <button type="button" onClick={logout} className="rounded-full px-3.5 py-2.5 text-left text-[15px] font-semibold text-danger">
                {t('nav.signOut')}
              </button>
            )}
            <div className="flex items-center justify-between gap-3 border-t border-line px-3.5 pt-3">
              <span className="text-sm font-semibold text-muted">{t('nav.language')}</span>
              {languageSwitch}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
