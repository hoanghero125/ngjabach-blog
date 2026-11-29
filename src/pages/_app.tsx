import type { AppProps } from 'next/app';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { ClickRipple, GoldStrips } from '@/components/Frame';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { SiteProvider } from '@/context/SiteContext';
import '@/styles/globals.css';
import 'katex/dist/katex.min.css';
import '@uiw/react-markdown-preview/markdown.css';
import '@uiw/react-md-editor/markdown-editor.css';

const SITE = 'https://www.ngjabach.blog';

export default function MyApp({ Component, pageProps }: AppProps) {
  // The same page in each language, for search engines (asPath has no /vi prefix). A dynamic page
  // (/post/[slug]) knows its real address only once the router is ready; the 404 page has none.
  const router = useRouter();
  const known = (router.isReady || !router.pathname.includes('[')) && !['/404', '/_error'].includes(router.pathname);
  const path = (router.asPath.split(/[?#]/)[0] || '/').replace(/\/$/, '') || '';
  return (
    <ThemeProvider>
      <AuthProvider>
        <SiteProvider initial={pageProps.site}>
        <Head>
          <title>Nguyễn Gia Bách</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          {/* The site description; a page with its own (a post) replaces it through the same key. */}
          <meta
            key="description"
            name="description"
            content="Nguyễn Gia Bách: Computer Science at HUST, researcher at the Business AI Lab (NEU). Research, publications, projects and CV."
          />
          {known && <link rel="alternate" hrefLang="en" href={`${SITE}${path || '/'}`} />}
          {known && <link rel="alternate" hrefLang="vi" href={`${SITE}/vi${path}`} />}
          {known && <link rel="alternate" hrefLang="x-default" href={`${SITE}${path || '/'}`} />}
        </Head>
        <div className="flex min-h-screen flex-col bg-bg text-ink">
          {!router.pathname.startsWith('/admin') && <GoldStrips />}
          <ClickRipple />
          <Navbar />
          <main className="relative flex flex-grow flex-col">
            <Component {...pageProps} />
          </main>
          <Footer />
        </div>
        </SiteProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
