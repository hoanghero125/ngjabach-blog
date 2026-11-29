import Head from 'next/head';
import Link from 'next/link';
import { Motes } from '@/components/Blocks';
import Mascot from '@/components/Mascot';
import { useT } from '@/lib/i18n';

export default function NotFound() {
  const t = useT();
  return (
    <>
      <Head>
        <title>{t('nf.title')}</title>
      </Head>
      <Motes />
      <div className="relative flex flex-grow items-center justify-center px-6 py-20">
        <div className="flex max-w-xl flex-col items-center gap-4 text-center">
          <Mascot size={150} className="-rotate-3" />
          <h1 className="soft font-display text-4xl font-semibold">{t('nf.heading')}</h1>
          <p className="text-lg italic text-muted">&ldquo;This site ain&apos;t existed bozo&rdquo; — Dek</p>
          <Link href="/" className="mt-2 inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-bold text-on-accent hover:opacity-90">
            {t('nf.back')}
          </Link>
        </div>
      </div>
    </>
  );
}
