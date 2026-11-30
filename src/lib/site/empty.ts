import type { SiteContent } from './schema';

// What a page shows for an instant before the real content arrives in the browser (pages without
// server-rendered content: the admin and the draft preview). Deliberately empty: the built-in content
// (src/lib/site/defaults.ts), with its placeholders and unpublished notes, is never bundled into the
// JavaScript that visitors download; the admin gets it from /api/site?defaults=1.
export const EMPTY_SITE: SiteContent = {
  profile: {
    name: 'Nguyễn Gia Bách',
    authorName: '',
    photo: '',
    roles: [],
    location: '',
    status: '',
    email: '',
    cvPdf: '',
    bio: [],
    interests: [],
    researchStatement: '',
    links: [],
  },
  news: [],
  publications: [],
  ongoingWork: [],
  education: [],
  researchExperience: [],
  workExperience: [],
  awards: [],
  service: [],
  courses: [],
  skills: [],
  projects: [],
};
