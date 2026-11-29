import type { AppProps } from 'next/app';
import Head from 'next/head';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { GemDefs } from '@/components/Tiers';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { SiteProvider } from '@/context/SiteContext';
import '@/styles/globals.css';
import 'katex/dist/katex.min.css';
import '@uiw/react-markdown-preview/markdown.css';
import '@uiw/react-md-editor/markdown-editor.css';

export default function MyApp({ Component, pageProps }: AppProps) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SiteProvider initial={pageProps.site}>
        <Head>
          <title>Nguyễn Gia Bách</title>
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </Head>
        <div className="flex min-h-screen flex-col bg-bg text-ink">
          <GemDefs />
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
