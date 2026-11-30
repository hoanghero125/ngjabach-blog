import { useSite } from '@/context/SiteContext';
import { useT } from '@/lib/i18n';

export default function Footer() {
  const { profile } = useSite();
  const t = useT();
  return (
    <footer className="print-hide relative z-[1] border-t border-line bg-bg px-6 py-5 text-center text-[13px] text-faint">
      {/* An end-of-chapter mark: the strips' diamond on the footer rule. */}
      <span aria-hidden="true" className="footer-mark" />
      © {new Date().getFullYear()} {profile.name} · {t('footer.designed')}{' '}
      <a
        href="https://github.com/hoanghero125"
        target="_blank"
        rel="noopener noreferrer"
        className="dek-font dek-hover-effects align-middle text-[20px] text-accent-ink transition-all duration-300"
      >
        Dek
      </a>{' '}
      <span aria-hidden="true">(◕‿◕)</span> ·{' '}
      <a href="https://github.com/hoanghero125/ngjabach-blog" target="_blank" rel="noopener noreferrer" className="hover:text-accent-ink">
        {t('footer.source')}
      </a>
    </footer>
  );
}
