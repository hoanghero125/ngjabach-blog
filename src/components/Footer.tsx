import { useSite } from '@/context/SiteContext';
import { useT } from '@/lib/i18n';

export default function Footer() {
  const { profile } = useSite();
  const t = useT();
  return (
    <footer className="relative z-[1] border-t border-line bg-bg px-6 py-5 text-center text-[13px] text-faint">
      © {new Date().getFullYear()} {profile.name} · {t('footer.designed')}{' '}
      <a
        href="https://github.com/hoanghero125"
        target="_blank"
        rel="noopener noreferrer"
        className="dek-font dek-hover-effects align-middle text-[20px] text-accent-ink transition-all duration-300"
      >
        Dek
      </a>{' '}
      <span aria-hidden="true">(◕‿◕)</span>
    </footer>
  );
}
