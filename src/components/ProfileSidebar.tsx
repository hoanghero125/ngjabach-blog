import Link from 'next/link';
import { ReactNode } from 'react';
import { Download } from 'lucide-react';
import { useSite } from '@/context/SiteContext';
import { LinkIcon } from '@/components/Icons';
import { useT } from '@/lib/i18n';
import { PublishedAs } from '@/components/Blocks';

interface Props {
  /** Extra block under the profile, e.g. an "On this page" list. */
  children?: ReactNode;
  /** Show the social links (Home); other pages show a section list instead. */
  showLinks?: boolean;
  /** On the CV page itself, only offer the PDF download (if any). */
  onCvPage?: boolean;
  /** Home shows the name as its page title on wide screens; the card then skips it there. */
  nameInTitle?: boolean;
  /** Shown above the card (Home passes its status line, for phones). */
  top?: ReactNode;
}

// Quieter than the name: an outline button, as wide as its label.
const cvButton =
  'inline-flex min-h-9 items-center gap-2 self-start rounded-full border border-accent/70 px-4 text-[14px] font-semibold text-accent-ink transition-colors hover:bg-accent/10';

export default function ProfileSidebar({ children, showLinks = true, onCvPage = false, nameInTitle = false, top }: Props) {
  const { profile } = useSite();
  const t = useT();
  return (
    <aside aria-label={t('side.profile')} className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
      {top}
      <div className="flex items-center gap-4 lg:flex-col lg:items-start">
        <span className="bookplate shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={profile.photo} alt={profile.name} className="h-[88px] w-[88px] object-cover lg:h-[160px] lg:w-[160px]" />
        </span>
        <div>
          <p className={`soft mb-1.5 font-display text-[25px] font-semibold leading-tight lg:text-[27px] ${nameInTitle ? 'lg:hidden' : ''}`}>{profile.name}</p>
          <PublishedAs className={`-mt-1 mb-2 text-[13px] ${nameInTitle ? 'lg:hidden' : ''}`} />
          <ul className="m-0 flex flex-col gap-1.5 text-sm leading-snug">
            {profile.roles.map((role) => {
              // "AI Research Assistant, Business AI Lab, NEU": the role, then where.
              const cut = role.indexOf(', ');
              return (
                <li key={role}>
                  <span className="block text-ink">{cut > 0 ? role.slice(0, cut) : role}</span>
                  {cut > 0 && <span className="block text-muted">{role.slice(cut + 2)}</span>}
                </li>
              );
            })}
            {profile.location && <li className="text-muted">{profile.location}</li>}
          </ul>
        </div>
      </div>

      {showLinks && (
        <ul className="grid grid-cols-2 gap-x-5 lg:flex lg:flex-col lg:gap-0">
          {profile.links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                {...(link.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="flex min-h-10 items-center gap-2.5 text-sm text-ink transition-colors hover:text-accent-ink"
              >
                <LinkIcon icon={link.icon} className="h-[18px] w-[18px]" />
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}

      {children}

      {profile.cvPdf ? (
        <a href={profile.cvPdf} className={cvButton}>
          <Download className="h-4 w-4" /> {t('side.downloadCv')}
        </a>
      ) : onCvPage ? null : (
        <Link href="/cv" className={cvButton}>
          {t('side.viewCv')} <span aria-hidden="true">→</span>
        </Link>
      )}
    </aside>
  );
}
