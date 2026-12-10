# Golden Hour

A colorful photo-portfolio site with a multi-admin panel. Admins upload phone photos, sort them into categories (sunset, aesthetic, street…) and publish them. Visitors browse a fast, filterable gallery.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind v4 · Prisma 6 + PostgreSQL · Auth.js v5 · sharp · Cloudinary (optional) · Vitest + Playwright

## Features

- **Public site:** home, infinite-scroll masonry gallery, category pages, lightbox, about, contact, dark mode, SEO (sitemap, robots, Open Graph).
- **Admin panel (`/admin`):** bulk upload with client-side compression, draft/publish workflow, categories with accent colors, user management.
- **Roles (no public sign-up):**

  | Role | Can do |
  |---|---|
  | `SUPER_ADMIN` | everything, including managing users |
  | `ADMIN` | everything except managing users |
  | `EDITOR` | upload; edit/delete only their own photos |

- **Image pipeline:** EXIF rotation, GPS/metadata stripped, resized to 2560px max, WebP, blur placeholder and dominant color stored.
- **Security:** CSP and security headers, bcrypt passwords, database-backed login rate limiting, permissions re-checked against the database on every request.

## Quick start

Requires Node 20+ and Docker.

```bash
npm install
cp .env.example .env            # then fill in the values below
docker compose up -d            # PostgreSQL on localhost:5433
npx prisma migrate deploy       # create tables
npm run db:seed                 # create the first super admin
npm run dev                     # http://localhost:3000
```

Sign in at `/admin/login` with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Default in `.env.example` matches `docker-compose.yml` |
| `AUTH_SECRET` | yes | Generate with `openssl rand -base64 32` |
| `AUTH_TRUST_HOST` | self-hosting | `true` for `next start` locally; Vercel sets it itself |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | for seeding | First super admin |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | optional | When all three are set, uploads go to Cloudinary; otherwise to local `uploads/` |
| `NEXT_PUBLIC_SITE_URL` | yes | Used for sitemap and Open Graph |
| `NEXT_PUBLIC_CONTACT_EMAIL` | optional | Shown on the contact page |
| `UPLOAD_DIR` | optional | Override the local upload folder |

`.env` is git-ignored. Never commit it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` · `npm run typecheck` | Static checks |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright). **Needs the site already running on port 3000**, e.g. `npm run build && npm start` |
| `npm run db:migrate` | Create/apply migrations in development |
| `npm run db:seed` | Create the first super admin |
| `npm run db:demo` | Generate demo photos (guarded; `-- --clear --yes` removes all photos and categories) |
| `npm run import -- <folder> [--publish]` | Bulk-import photos; subfolders become categories |

## Project layout

```
src/app/            routes: (public) site, admin panel, /api, /media
src/features/       photos, categories, users, gallery (actions, queries, UI)
src/lib/            permissions, storage, image processing, caching, rate limit, SEO
src/components/     shared UI and admin kit
prisma/             schema, migrations, seed
e2e/                Playwright tests
scripts/            demo data and bulk import
```

Notable design points:

- `can(actor, action, resource)` in `src/lib/permissions.ts` is the single source of truth for authorization.
- Storage sits behind one interface (`src/lib/storage.ts`); photos already stored locally keep working after switching to Cloudinary.
- Public queries are cached with one tag (`gallery`) and cleared whenever an admin changes content.

## Customizing

Site name, tagline, about text and social links live in `src/lib/site.ts`.

## Deployment

Planned target: Vercel + Neon (PostgreSQL) + Cloudinary, all free tier. Local disk storage does not work on Vercel, so set the Cloudinary variables before deploying, and run `npx prisma migrate deploy` against the production database.
