# Maritime Robotics Atlas

A systems view of robotics in North American maritime production: who builds ships (crewed and uncrewed), which robotics and automation companies sell into shipyards, who supplies and trains, who funds it, and how the Navy and Canadian government programs tie it together.

## What's inside

- **Thesis**: a 12-slide, vendor-neutral deck on how a robotics company enters and scales in maritime production.
- **System map**: 61 organizations on a map, with connections drawn as arcs colored by mechanism: money, contracts, work and oversight. Selecting an org shows its sourced connections and its shortest path to the Navy.
- **Network**: a force graph with a Flow layout (capital → robotics → suppliers → shipyards → government) and a Web layout.
- **Problems**: 10 sourced problems. Each one lists who owns it, who feels it, who is working on it and who pays for fixes, plus the money flowing into the fix.
- **Directory**: org and connection tables with add and delete. A new org needs a source URL.
- **Marketplace**: 88 sourced listings (products, software, services, shipyard capacity, programs, policy, training, capital) grouped by role, with per-organization storefronts. No prices or dollar figures; `scripts/seed.py` rejects any listing containing `$`. Visitors can add listings (source link required, no `$`); only the owner can remove them.
- **Library**: 55 authoritative documents (executive actions, laws and bills, directives and policy, strategies and plans, standards and specs, GAO/CRS/CBO oversight, funding and how-to guides) with a TL;DR and a "why it matters" line each. Filter by objective ("I want to size the demand, sell to government, get funded, qualify a process, field uncrewed systems, build capacity, grow the workforce, work in Canada"), by stakeholder perspective, type, jurisdiction and year. Save a reading list in the browser and share it as a `#library/list=` link. Visitors can add documents. Data lives in `scripts/library.py`; layout inspired by [operatic-ai/corl-explorer](https://github.com/operatic-ai/corl-explorer).
- **View as**: six perspectives (Navy buyer, prime shipyard, uncrewed builder, robotics company, supplier or integrator, investor). Picking one highlights that role and its neighbors and reorders the problems.

## Stack

- Vite, React and Tailwind; MapLibre on OpenFreeMap; D3
- Vercel Functions (`api/atlas.js`) on Supabase Postgres through the restricted `atlas_app` role
- Public: no passcode. Also served at https://www.greendeck.io/maritime-robotics-atlas through a rewrite in the GreenDeck site. Pages send `noindex` so search engines skip it.
- Contributions: anyone can add organizations, connections, marketplace listings and library documents. Only the owner can delete. Deletes need the `OWNER_KEY` (entered once via the lock icon in the header, kept in that browser) and run on a separate `atlas_owner` database role; the public `atlas_app` role has no delete permission at all (`supabase/004_owner_delete.sql`).

## Data

- `scripts/offerings.py` holds the marketplace listings.
- `scripts/seed.py` is the source of truth for the seed. Running it writes `src/data/seed.json`, the offline fallback, and `supabase/seed.sql`.
- `scripts/fetch-logos.py` downloads each org's favicon into `public/logos/` and lists them in `src/data/logos.json`. Orgs without a usable favicon keep their role shape.
- `supabase/001_schema.sql`, `002_offerings.sql` and `003_publications.sql` hold the schema. RLS is on for every table.
- Every org and connection carries a public source URL. Connections are labeled `reported`, `announced` or `assessment`. Assessment items are analysis, not reported fact.

## Local development

```
cp .env.example .env.local   # DATABASE_URL=postgresql://atlas_app....
npm install
node --env-file=.env.local scripts/dev-api.mjs   # API on :3001
npm run dev                                       # Vite proxies /api to :3001
```

## Deploy

Vercel project `maritime-robotics-atlas`. Pushes to `main` deploy to production automatically; other branches get preview deployments. Env vars: `DATABASE_URL`, `OWNER_KEY`, `OWNER_DATABASE_URL` (production only).
