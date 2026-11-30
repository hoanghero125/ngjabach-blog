import Head from 'next/head';
import PostView from '@/components/PostView';

// The admin's draft preview: the post is loaded in the browser with the admin's session
// (/api/blogs/slug/<slug> returns drafts only to the signed-in admin). Not indexed (/admin/*).
export default function DraftPreview() {
  return (
    <>
      <Head>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PostView />
    </>
  );
}
