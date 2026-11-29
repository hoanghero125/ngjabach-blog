# **_NgJaBach Blog_**

> - Release: V2.1

**Website:** [_ngjabach.blog_](https://ngjabach.blog)

**Designed and Developed by:** _Đỗ Phạm Bảo Hoàng_ **_-_** [**_Dek_**](https://github.com/hoanghero125)

## Description

This is the source code for [**_Nguyễn Gia Bách_**](https://github.com/NgJaBach)'s academic site: research, publications, projects, honors and CV, with a blog for longer write-ups.

## Tech Stack

- **Framework:** Next.js 15 (Pages Router) with React 19 and TypeScript
- **API:** Next.js API routes in `src/pages/api` (no separate server)
- **Database:** MongoDB with Mongoose 8
- **Styling:** Tailwind CSS 4
- **Auth:** bcrypt password hashes, JWT session in an httpOnly cookie
- **Markdown:** react-markdown with GFM, KaTeX math, emoji and highlight.js. Raw HTML is sanitized.
- **Editor:** @uiw/react-md-editor with a live preview that uses the same renderer as the site
- **Hosting:** Vercel. Pushing to `main` deploys production, and every other branch or pull request gets a preview URL.

## Project Structure

```
scripts/
└── create-admin.mjs        # create the admin account / reset its password
src/
├── components/             # Navbar, Footer, ui/ (Button, Card, Badge)
├── context/                # AuthContext (session state), SearchContext, FooterAnimationContext
├── lib/
│   ├── auth.js             # session cookie, requireAuth wrapper, same-origin check
│   ├── blogs.js            # unique slugs, post ordering
│   ├── db.js               # cached MongoDB connection
│   ├── markdown.tsx        # shared markdown renderer (plugins, sanitizer, components)
│   ├── text.ts             # reading time, comment stripping
│   ├── validate.js         # API input validation
│   └── models/             # Blog, User, LoginAttempt
├── pages/
│   ├── index.tsx           # About me
│   ├── blog.tsx            # post list + search
│   ├── post/[slug].tsx     # a post
│   ├── admin.tsx           # post management (reorder, edit, delete)
│   ├── admin/              # login, create/edit post
│   └── api/                # auth/{login,logout,me}, blogs/{index,[id],reorder,slug/[slug]}
└── styles/
```

## Local Development

### Prerequisites

- Node.js 20 or newer, and npm (use npm, not yarn: the lockfile is `package-lock.json`)
- A MongoDB database (for example a free MongoDB Atlas cluster)

### Setup

```bash
git clone https://github.com/hoanghero125/ngjabach-blog.git
cd ngjabach-blog
npm ci                          # installs the exact versions from package-lock.json
cp .env.local.example .env.local
```

Fill in `.env.local`:

```
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
```

Create the admin account (run it again later to reset the password):

```bash
npm run create-admin
```

### Run

```bash
npm run dev      # http://localhost:3000
npm run build    # production build, the same one Vercel runs
npm start        # serve the production build
```

## Editing Content and Theme

- **Your info** (profile, recent updates, publications, CV, awards, projects, links): edit it in **Admin → Site content**. It is stored in MongoDB, so it survives every code update. Any empty list hides its section.
  - The forms and the server-side checks are both generated from `src/lib/site/schema.ts`. To add a field, add it there.
  - `src/lib/site/defaults.ts` is the built-in content. It is shown for sections never saved in the admin, or if the database is unreachable. The admin form starts from it, so saving a section once copies it into the database.
  - **Placeholders:** write `[placeholder]` or `[placeholder: what is missing]` for a fact you will fill in later. The public site never shows it: the fragment is removed, and an entry whose title is only a placeholder is left out. The admin flags each one in amber and counts them per section.
  - **Award tiers:** each award can be gold, diamond or silver (or none). In the "University & research" group, gold and diamond show as cards with a metal ring; everything else is a row, silver with a small gem. Gold and diamond awards also appear as Home highlights. Criteria: gold = first place at national or international level; diamond = national stage (second place, national final, olympiad prize); silver = university, city or regional prize, or a top-10 place.
  - **Home:** the status line (Profile → Status line) sits above your name; Recent updates shows the latest five, with "Show all" for the rest.
- **Images and PDFs**: **Admin → Media** (or "Insert image / file" in the post editor). Files are stored in MongoDB, max 4 MB each; big photos are shrunk in the browser first.
- **Drafts**: new posts start as drafts. Only the logged-in admin can see or preview them until you press Publish.
- **Blog categories:** `src/lib/categories.ts` (keep the slugs in sync with `src/lib/validate.js`).
- **Colours:** the dark (default) and light themes are CSS variables at the top of `src/styles/globals.css`. Use the token classes (`bg-bg`, `text-ink`, `border-line`, `bg-accent`, …) instead of raw colours so both themes stay in sync.
- **Photo:** `public/img/ngjabach.jpg`, or upload one in Admin → Media and pick it in Profile → Photo.
- **Mascot (Roland):** `public/img/roland/` and the icons in `public/` (`favicon.ico`, `icon-32.png`, `icon-192.png`, `apple-touch-icon.png`), all cut from one source image. Used in the navbar logo and the 404 page (`src/components/Mascot.tsx`).
- **Blog:** `/blog` and the posts still work but are not in the menu. Link a post from Recent updates or a project instead.

## Making Changes

1. `git switch main && git pull`
2. `git switch -c feature/short-description`
3. Make the change, then check it with `npm run dev` and `npm run build`.
4. Commit, then `git push -u origin feature/short-description`.
5. Open a pull request into `main` and check the Vercel preview link that the bot posts.
6. Merge. Production deploys automatically.

Never run `npm audit fix --force`: it can install breaking or even older versions. Use plain `npm audit fix`, then check that the build still passes.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
