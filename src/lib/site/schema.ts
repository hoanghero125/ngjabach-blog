// The single description of everything editable under Admin → Site content.
// The admin forms are generated from it and the server validates against it,
// so the two can never disagree. To add a field: add it here (and, if the
// public pages should show it, use it there). Nothing else needs changing.
//
// English and Vietnamese: a field marked `translate` has a Vietnamese twin
// stored beside it as `<key>Vi` (e.g. `title` and `titleVi`). The /vi pages
// show the twin when it is filled in, and fall back to English otherwise.

export type FieldType = 'text' | 'textarea' | 'url' | 'email' | 'number' | 'checkbox' | 'select' | 'lines' | 'media' | 'list';

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Max characters (strings, each line) or max value (numbers). */
  max?: number;
  /** Min value (numbers). */
  min?: number;
  /** Max entries (lines, lists). */
  maxItems?: number;
  options?: readonly string[];
  /** select: how each option is shown in the admin (the stored value stays the option). */
  optionLabels?: Readonly<Record<string, string>>;
  /** media: which files may be chosen. */
  accept?: 'image' | 'pdf';
  help?: string;
  /** list: the fields of one entry. */
  fields?: Field[];
  /** list: what one entry is called ("link", "news item"). */
  itemLabel?: string;
  /** Value for a newly added entry. */
  default?: unknown;
  /** text, textarea or lines with a Vietnamese twin `<key>Vi`. */
  translate?: boolean;
}

/** The key of a field's Vietnamese twin. */
export const viKey = (key: string) => `${key}Vi`;

export const SECTION_KEYS = [
  'profile', 'news', 'publications', 'ongoingWork', 'education', 'researchExperience',
  'workExperience', 'awards', 'service', 'courses', 'skills', 'projects',
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export interface Section {
  key: SectionKey;
  label: string;
  description: string;
  kind: 'object' | 'list';
  fields: Field[];
  maxItems?: number;
  itemLabel?: string;
  /** Public page that shows this section (for "View on site"). */
  page: string;
}

export const LINK_ICONS = ['mail', 'github', 'linkedin', 'facebook', 'scholar', 'orcid', 'website'] as const;
export const PROJECT_CATEGORIES = ['Research', 'Competitions', 'Tools & apps'] as const;
export const PROJECT_STATUSES = ['In progress', 'Under review', 'Accepted', 'Published', 'Shipped'] as const;

export const AWARD_GROUPS = ['University & research', 'Informatics olympiads', 'Mathematics competitions', 'Scholarships', 'Community'] as const;
/** How an award shows on the CV: first with its brief, or one line in its group. Every award shows. */
export const AWARD_SHOW = ['selected', 'listed'] as const;
export const AWARD_SHOW_LABELS: Record<(typeof AWARD_SHOW)[number], string> = {
  selected: 'Selected: listed first, with its brief',
  listed: 'Listed: one line in its group',
};
/** The stage an award was won at. On the CV, National and International get a filled gold diamond,
 *  Regional and City an outlined one, the rest none. Open = a contest anyone could enter. */
export const AWARD_STAGES = ['International', 'National', 'Regional', 'City', 'University', 'School', 'Open', 'Local'] as const;
export const AWARD_STAGE_LABELS: Record<(typeof AWARD_STAGES)[number], string> = {
  International: 'International: an in-person international final (filled diamond)',
  National: 'National: a national contest, final or scholarship (filled diamond)',
  Regional: 'Regional: a region of Vietnam (outlined diamond)',
  City: 'City or province (outlined diamond)',
  University: 'University or lab (no mark)',
  School: 'School or club (no mark)',
  Open: 'Open: anyone could enter, e.g. online or paid-entry contests (no mark)',
  Local: 'Local or community (no mark)',
};
export const stageMark = (stage?: string): 'full' | 'hollow' | '' =>
  stage === 'International' || stage === 'National' ? 'full' : stage === 'Regional' || stage === 'City' ? 'hollow' : '';

const BRIEF_HELP = 'Two or three lines at most: what it is and why it matters. Shown under the item everywhere.';

const linkList = (label = 'Links', maxItems = 6): Field => ({
  key: 'links',
  label,
  type: 'list',
  maxItems,
  itemLabel: 'link',
  fields: [
    { key: 'label', label: 'Label', type: 'text', required: true, max: 40, translate: true },
    { key: 'href', label: 'URL', type: 'url', required: true, max: 500, help: 'https://…, mailto:… or a site path like /post/my-post' },
  ],
});

const timelineFields: Field[] = [
  { key: 'title', label: 'Title / degree / role', type: 'text', required: true, max: 150, translate: true },
  { key: 'org', label: 'Organisation', type: 'text', required: true, max: 200, translate: true },
  { key: 'period', label: 'Period', type: 'text', required: true, max: 60, translate: true, help: 'e.g. 2024 – present' },
  { key: 'location', label: 'Location', type: 'text', max: 100, translate: true },
  { key: 'summary', label: 'Brief', type: 'textarea', max: 420, translate: true, help: BRIEF_HELP },
];

const rowFields: Field[] = [
  { key: 'title', label: 'Title', type: 'text', required: true, max: 160, translate: true },
  { key: 'detail', label: 'Organisation or event', type: 'text', max: 220, translate: true },
  { key: 'year', label: 'Date', type: 'text', max: 40, translate: true, help: 'Shown as written, e.g. 2026 or 2021–2022' },
  { key: 'note', label: 'Brief', type: 'textarea', max: 420, translate: true, help: BRIEF_HELP },
];

const awardFields: Field[] = [
  { key: 'title', label: 'Result', type: 'text', required: true, max: 160, translate: true, help: 'e.g. First Prize, Machine Translation' },
  { key: 'detail', label: 'Event', type: 'text', max: 220, translate: true, help: 'e.g. VLSP 2026 shared task, Ho Chi Minh City' },
  { key: 'year', label: 'Date', type: 'text', max: 40, translate: true, help: 'Shown as written, e.g. Nov 2026 or 2021–2022' },
  {
    key: 'show',
    label: 'Show on the CV',
    type: 'select',
    options: AWARD_SHOW,
    optionLabels: AWARD_SHOW_LABELS,
    default: 'listed',
    help: 'Selected: the strongest five to eight. Empty counts as Listed.',
  },
  { key: 'group', label: 'Group', type: 'select', options: AWARD_GROUPS, default: 'University & research', help: 'Empty counts as University & research.' },
  {
    key: 'stage',
    label: 'Stage',
    type: 'select',
    options: AWARD_STAGES,
    optionLabels: AWARD_STAGE_LABELS,
    help: 'Where it was won, not what the contest calls itself. Sets the diamond beside it on the CV. Empty: no mark.',
  },
  {
    key: 'note',
    label: 'Brief',
    type: 'textarea',
    max: 420,
    translate: true,
    help: 'One sentence: the scale or rank that makes it count. Shown for selected awards. Wrap the key figure in **double stars** to bold it.',
  },
];

export const SECTIONS: Section[] = [
  {
    key: 'profile',
    label: 'Profile',
    description: 'Your name, photo, roles, bio, research interests and links. Shown on every page.',
    kind: 'object',
    page: '/',
    fields: [
      { key: 'name', label: 'Full name', type: 'text', required: true, max: 100 },
      { key: 'authorName', label: 'Name in author lists', type: 'text', max: 100, help: 'Bolded wherever it appears in a publication’s authors, e.g. Gia-Bach Nguyen' },
      { key: 'photo', label: 'Photo', type: 'media', accept: 'image', required: true },
      { key: 'roles', label: 'Roles (one per line)', type: 'lines', maxItems: 5, max: 120, translate: true },
      { key: 'location', label: 'Location', type: 'text', max: 100, translate: true },
      { key: 'status', label: 'Status line (Home)', type: 'text', max: 140, translate: true, help: 'Optional. What you are doing now, shown above your name.' },
      { key: 'email', label: 'Email', type: 'email', max: 200 },
      { key: 'cvPdf', label: 'CV PDF', type: 'media', accept: 'pdf', help: 'Optional. Adds a “Download CV” button.' },
      { key: 'bio', label: 'Bio (one paragraph per line)', type: 'lines', maxItems: 5, max: 1200, translate: true },
      { key: 'interests', label: 'Research interests (one per line)', type: 'lines', maxItems: 12, max: 60, translate: true },
      { key: 'researchStatement', label: 'Research statement (Research page)', type: 'textarea', max: 1500, translate: true },
      {
        key: 'links',
        label: 'Contact & social links',
        type: 'list',
        maxItems: 8,
        itemLabel: 'link',
        fields: [
          { key: 'label', label: 'Label', type: 'text', required: true, max: 40, translate: true },
          { key: 'href', label: 'URL', type: 'url', required: true, max: 500, help: 'https://… or mailto:you@example.com' },
          { key: 'icon', label: 'Icon', type: 'select', options: LINK_ICONS, required: true, default: 'website' },
        ],
      },
    ],
  },
  {
    key: 'news',
    label: 'News',
    description: 'Short dated updates, newest first. Home shows the latest five; the News page shows them all, with the photo of any that has one.',
    kind: 'list',
    page: '/news',
    maxItems: 100,
    itemLabel: 'update',
    fields: [
      { key: 'date', label: 'Date', type: 'text', required: true, max: 30, translate: true, help: 'Shown as written, e.g. Nov 2026 (Vietnamese: 11/2026)' },
      { key: 'text', label: 'Text', type: 'textarea', required: true, max: 400, translate: true },
      { key: 'href', label: 'Link (optional)', type: 'url', max: 500 },
      { key: 'photo', label: 'Photo (optional)', type: 'media', accept: 'image', help: 'Shown on the News page beside the update: you presenting, competing or receiving a prize.' },
      { key: 'caption', label: 'Photo caption', type: 'text', max: 140, translate: true, help: 'The event, place and your part, e.g. Presenting HERMES at CITA 2026, Ha Long.' },
    ],
  },
  {
    key: 'publications',
    label: 'Publications',
    description: 'Papers on the Research and CV pages: title, authors (your name in bold, co-first authors marked *), venue, then a brief. Tick “Show on Home” for selected ones.',
    kind: 'list',
    page: '/research',
    maxItems: 100,
    itemLabel: 'publication',
    fields: [
      {
        key: 'title',
        label: 'Title',
        type: 'text',
        required: true,
        max: 300,
        translate: true,
        help: 'Leave the Vietnamese title empty to show the English one on /vi. Under review? Write “Paper #1” and leave the venue, links and brief empty, so reviewers cannot find it here. Fill them in once it is accepted.',
      },
      { key: 'authors', label: 'Authors (one per line, in order)', type: 'lines', maxItems: 40, max: 100, help: 'Mark co-first authors with *: a “Co-first authors” footnote appears.' },
      { key: 'venue', label: 'Venue', type: 'text', max: 200, translate: true, help: 'e.g. CITA 2026, Springer LNNS' },
      { key: 'status', label: 'Status', type: 'text', max: 60, help: 'e.g. Under review. Leave empty once published.' },
      { key: 'year', label: 'Year', type: 'number', required: true, min: 1990, max: 2100, default: new Date().getFullYear() },
      { key: 'summary', label: 'Brief', type: 'textarea', max: 1000, translate: true, help: BRIEF_HELP },
      { key: 'selected', label: 'Show on Home', type: 'checkbox', default: false },
      linkList('Links (PDF, code, BibTeX…)'),
    ],
  },
  {
    key: 'ongoingWork',
    label: 'Ongoing work',
    description: 'Current projects on the Research page.',
    kind: 'list',
    page: '/research',
    maxItems: 20,
    itemLabel: 'project',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, max: 120, translate: true },
      { key: 'org', label: 'Lab or collaborator', type: 'text', max: 160, translate: true },
      { key: 'description', label: 'Brief', type: 'textarea', max: 420, translate: true, help: BRIEF_HELP },
    ],
  },
  { key: 'education', label: 'Education', description: 'CV page.', kind: 'list', page: '/cv', maxItems: 20, itemLabel: 'entry', fields: timelineFields },
  { key: 'researchExperience', label: 'Research experience', description: 'CV page.', kind: 'list', page: '/cv', maxItems: 30, itemLabel: 'entry', fields: timelineFields },
  { key: 'workExperience', label: 'Work experience', description: 'CV page.', kind: 'list', page: '/cv', maxItems: 30, itemLabel: 'entry', fields: timelineFields },
  {
    key: 'awards',
    label: 'Honors & awards',
    description: 'CV page: the selected awards first, each with its brief; then every other award by group, one line each. Nothing is hidden or dropped.',
    kind: 'list',
    page: '/cv',
    maxItems: 80,
    itemLabel: 'award',
    fields: awardFields,
  },
  { key: 'service', label: 'Leadership & service', description: 'CV page.', kind: 'list', page: '/cv', maxItems: 50, itemLabel: 'entry', fields: rowFields },
  { key: 'courses', label: 'Courses', description: 'CV page: completed courses and training.', kind: 'list', page: '/cv', maxItems: 30, itemLabel: 'course', fields: rowFields },
  {
    key: 'skills',
    label: 'Skills',
    description: 'CV page, grouped.',
    kind: 'list',
    page: '/cv',
    maxItems: 12,
    itemLabel: 'group',
    fields: [
      { key: 'group', label: 'Group', type: 'text', required: true, max: 40, translate: true },
      { key: 'items', label: 'Skills (one per line)', type: 'lines', required: true, maxItems: 30, max: 60, translate: true },
    ],
  },
  {
    key: 'projects',
    label: 'Projects',
    description: 'Research projects show on the Research page (Systems and shared tasks) and the CV; competition entries on the CV. Tools & apps are kept but not shown.',
    kind: 'list',
    page: '/research',
    maxItems: 50,
    itemLabel: 'project',
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, max: 120, translate: true },
      { key: 'category', label: 'Category', type: 'select', options: PROJECT_CATEGORIES, required: true, default: 'Research' },
      { key: 'status', label: 'Status', type: 'select', options: PROJECT_STATUSES },
      { key: 'year', label: 'Year', type: 'text', max: 40, translate: true, help: 'Optional, e.g. 2025' },
      { key: 'highlight', label: 'Highlight', type: 'text', max: 140, translate: true, help: 'Optional, e.g. Second Prize · SCIC Q1 2026' },
      { key: 'description', label: 'Brief', type: 'textarea', max: 420, translate: true, help: BRIEF_HELP },
      { key: 'tech', label: 'Technologies (one per line)', type: 'lines', maxItems: 12, max: 40 },
      linkList('Links (code, demo, paper…)'),
    ],
  },
];

export const getSection = (key: string) => SECTIONS.find((s) => s.key === key);

/** An empty value for a field, used when adding entries in the admin. */
export function emptyValue(field: Field): unknown {
  if (field.default !== undefined) return field.default;
  switch (field.type) {
    case 'checkbox':
      return false;
    case 'number':
      return field.min ?? 0;
    case 'lines':
    case 'list':
      return [];
    default:
      return '';
  }
}

export function emptyItem(fields: Field[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    out[f.key] = emptyValue(f);
    if (f.translate) out[viKey(f.key)] = f.type === 'lines' ? [] : '';
  }
  return out;
}

// ---- Types of the stored content (what the public pages read) ----
// `...Vi` fields are the Vietnamese twins; pages read content after
// localisation (src/lib/site/localize.ts), so they only use the base keys.

export interface LinkItem { label: string; labelVi?: string; href: string }
export interface ProfileLink extends LinkItem { icon: (typeof LINK_ICONS)[number] }
export interface Profile {
  name: string;
  authorName: string;
  photo: string;
  roles: string[];
  rolesVi?: string[];
  location: string;
  locationVi?: string;
  status: string;
  statusVi?: string;
  email: string;
  cvPdf: string;
  bio: string[];
  bioVi?: string[];
  interests: string[];
  interestsVi?: string[];
  researchStatement: string;
  researchStatementVi?: string;
  links: ProfileLink[];
}
export interface NewsItem {
  date: string;
  dateVi?: string;
  text: string;
  textVi?: string;
  href: string;
  /** Optional, added 2026-12: an event photo and its caption (News page). */
  photo?: string;
  caption?: string;
  captionVi?: string;
}
export interface Publication {
  title: string;
  titleVi?: string;
  authors: string[];
  venue: string;
  venueVi?: string;
  status: string;
  year: number;
  summary: string;
  summaryVi?: string;
  selected: boolean;
  links: LinkItem[];
}
export interface OngoingWork { name: string; nameVi?: string; org: string; orgVi?: string; description: string; descriptionVi?: string }
export interface TimelineEntry {
  title: string;
  titleVi?: string;
  org: string;
  orgVi?: string;
  period: string;
  periodVi?: string;
  location: string;
  locationVi?: string;
  summary: string;
  summaryVi?: string;
}
export interface RowEntry {
  title: string;
  titleVi?: string;
  detail: string;
  detailVi?: string;
  year: string;
  yearVi?: string;
  note: string;
  noteVi?: string;
}
export interface Award extends RowEntry {
  /** Optional: sections saved before v3 do not have it (counts as 'listed'). */
  show?: (typeof AWARD_SHOW)[number] | '';
  group: (typeof AWARD_GROUPS)[number] | '';
  /** Optional, added 2026-12: where it was won (sets the CV mark). */
  stage?: (typeof AWARD_STAGES)[number] | '';
}
export interface SkillGroup { group: string; groupVi?: string; items: string[]; itemsVi?: string[] }
export interface Project {
  name: string;
  nameVi?: string;
  category: (typeof PROJECT_CATEGORIES)[number];
  status: (typeof PROJECT_STATUSES)[number] | '';
  year: string;
  yearVi?: string;
  highlight: string;
  highlightVi?: string;
  description: string;
  descriptionVi?: string;
  tech: string[];
  links: LinkItem[];
}

export interface SiteContent {
  profile: Profile;
  news: NewsItem[];
  publications: Publication[];
  ongoingWork: OngoingWork[];
  education: TimelineEntry[];
  researchExperience: TimelineEntry[];
  workExperience: TimelineEntry[];
  awards: Award[];
  service: RowEntry[];
  courses: RowEntry[];
  skills: SkillGroup[];
  projects: Project[];
}
