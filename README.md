# Maritime Robotics Atlas

A systems view of robotics in North American maritime production: who builds ships (crewed and uncrewed), which robotics and automation companies sell into shipyards, who supplies and trains, who funds it, and how the Navy and Canadian government programs tie it together.

## What's inside

- **Thesis**: a 12-slide, vendor-neutral deck on how a robotics company enters and scales in maritime production. Linked from the home page (`#thesis`), not from the navigation bar.
- **System map**: 80 organizations on a map, with a Program toggle for the submarine industrial base, with connections drawn as arcs colored by mechanism: money, contracts, work and oversight. Selecting an org shows its sourced connections and its shortest path to the Navy. The **Heat map** is the default view (dollars, grouped by role; `#map/view=map` opens the geographic map). It shows the same organizations as a treemap: area is sourced connections or reported dollars, color is role, brightness is how recent the latest dated connection is; it follows the page filters, search and lens, and labels drop out rather than clip in small tiles.
- **Network**: a force graph with a Flow layout (capital → robotics → suppliers → shipyards → government) and a Web layout. **Map stakeholders** lets a visitor pick organizations (search, or click a circle and choose Add), optionally add their direct connections, and highlight that subset. The selection lives in the address (`#network/pick=gecko,navsea&near=1`) so it can be shared. From there:
  - **Open in Archify** opens `api/archify?ids=…&near=1`, an interactive [Archify](https://github.com/tt-a1i/archify) diagram drawn from atlas data only, with orgs on a ring grouped by role, guided views per mechanism (money, contracts, work, oversight), and a sources card. Rendered on the server by the vendored Archify CLI in `vendor/archify` (Apache-2.0); no AI model is involved.
  - **Archify file** downloads the same diagram as Archify's architecture JSON (`&format=json`); `archify render architecture stakeholder-map.architecture.json` draws it locally.
  - **Copy prompt** copies an instruction plus that JSON for an AI agent that has Archify installed (`&format=prompt`).
  - Limits: 30 picks, 45 organizations once direct connections are added (best-connected first). Diagram logic is in `lib/archify.js`.
- **Problems**: 14 sourced problems. Each one lists who owns it, who feels it, who is working on it and who pays for fixes, plus the money flowing into the fix.
- **Visual Analytics**: four charts built on the atlas. A quad map of every maker (makes ships or makes the means of production, incumbent or new entrant); a scatter of robotics companies by problems worked on and by contract, deployment and supply ties; a stage-of-proof ladder setting what each robotics company has signed against what public reporting shows; and a gap matrix of the problems. Counts and roles are read live. The judgment calls (new entrants, proof stages with sources, gap groups and readings) live in `src/data/analytics.ts` and are dated.
- **Submarine industrial base**: 19 organizations added in `scripts/submarine.py` (the Navy SIB Program Office, Keel, Fairlead, Radian Forge, BWXT, Curtiss-Wright, Leonardo DRS, Scot Forge, Ellwood, the Navy AM Center of Excellence, IALR, SIB Consortium and others), plus the submarine segment, four submarine problems (castings and forgings, outsourcing, qualifying new suppliers and processes, submarine maintenance), and a Program toggle on the map and directory that shows anyone in the submarine segment or tied to a submarine problem.
- **Directory**: org and connection tables with add and delete. A new org needs a source URL.
- **Marketplace**: 112 sourced listings (products, software, services, shipyard capacity, programs, policy, training, capital) grouped by role, with per-organization storefronts. No prices or dollar figures; `scripts/seed.py` rejects any listing containing `$`. Visitors can add listings (source link required, no `$`); only the owner can remove them.
- **Library**: 61 authoritative documents (executive actions, laws and bills, directives and policy, strategies and plans, standards and specs, GAO/CRS/CBO oversight, funding and how-to guides) with a TL;DR and a "why it matters" line each. Filter by objective ("I want to size the demand, sell to government, get funded, qualify a process, field uncrewed systems, build capacity, grow the workforce, work in Canada"), by stakeholder perspective, type, jurisdiction and year. Save a reading list in the browser and share it as a `#library/list=` link. Visitors can add documents. Data lives in `scripts/library.py.
- **View as**: six perspectives (Navy buyer, prime shipyard, uncrewed builder, robotics company, supplier or integrator, investor). Picking one highlights that role and its neighbors and reorders the problems.

## Stack

- Vite, React and Tailwind; MapLibre on OpenFreeMap; D3
- Vercel Functions (`api/atlas.js`) on Supabase Postgres through the restricted `atlas_app` role
- Public: no passcode. Also served at https://www.greendeck.io/maritime-robotics-atlas through a rewrite in the GreenDeck site. Open to search engines and AI assistants (see below).
- Contributions: anyone can add organizations, connections, marketplace listings and library documents. Only the owner can delete. Deletes need the `OWNER_KEY` (entered once via the lock icon in the header, kept in that browser) and run on a separate `atlas_owner` database role; the public `atlas_app` role has no delete permission at all (`supabase/004_owner_delete.sql`).

## For AI tools and headless use

Guide: https://www.greendeck.io/maritime-robotics-atlas/developers

- **Readable pages** (`api/pages.js`): every organization, problem, perspective, listing, document and connection has a plain HTML page with JSON-LD, e.g. `/org/saronic`, `/problem/workforce`, `/explore/library`. Add `.md` for Markdown (`/org/saronic.md`). Also `/robots.txt`, `/sitemap.xml`, `/llms.txt` and `/llms-full.txt` (the whole atlas as one text file). All are rendered live from the database and cached for 5 minutes. `index.html` carries a static summary for readers that don't run JavaScript.
- **Open API** (`api/v1.js`): read-only JSON, no key, CORS on. `/api/v1/search`, `/api/v1/orgs[/<id>]`, `/api/v1/links`, `/api/v1/path?from=&to=`, `/api/v1/problems`, `/api/v1/perspectives`, `/api/v1/offerings`, `/api/v1/publications`, `/api/v1/vocab`. CSV at `/data/<table>.csv`. Spec at `/api/openapi.json`.
- **MCP connector** (`api/mcp.js`): remote MCP server at `/mcp`, Streamable HTTP, stateless, no auth, read-only. Tools: `search` and `fetch` (the pair ChatGPT deep research needs), `atlas_overview`, `get_organization`, `list_organizations`, `find_path`, `list_connections`, `get_problem`, `get_perspective`, `list_listings`, `list_documents`. Visitor-added items come back with `added_by_visitor: true`.
- Shared read logic lives in `lib/core.js`. Routes are rewrites in `vercel.json`.

## Data

- `scripts/offerings.py` holds the marketplace listings.
- `scripts/seed.py` is the source of truth for the seed. Running it writes `src/data/seed.json`, the offline fallback, and `supabase/seed.sql`.
- `scripts/fetch-logos.py` downloads each org's favicon into `public/logos/` and lists them in `src/data/logos.json`. Orgs without a usable favicon keep their role shape.
- `supabase/001_schema.sql`, `002_offerings.sql` and `003_publications.sql` hold the schema. RLS is on for every table.
- Every org and connection carries a public source URL. Connections are labeled `reported`, `announced` or `assessment`. Assessment items are analysis, not reported fact.

## Weekly refresh

The atlas is a living document. Every Monday a scheduled Perplexity task researches the past week and publishes sourced changes:

1. `node scripts/weekly/refresh.mjs snapshot` diffs the live atlas against last week and lists entries whose status can move (proposed bills, open solicitations, announced programs).
2. The task checks those against their official sources and looks for new organizations, connections, listings and documents.
3. `node scripts/weekly/refresh.mjs apply changes.json` adds new entries and edits statuses, dates, summaries or source links. Every change needs a public source, duplicates are skipped, and a run is capped at 15 adds and 15 edits.

Adds use the public add path and are marked as curated rather than visitor-submitted. Edits use `PATCH /api/atlas`, which needs the owner key and can change only the columns granted in `supabase/005_owner_update.sql`; ids, names and roles never change. Nothing is deleted automatically.

## Local development

```
cp .env.example .env.local   # DATABASE_URL=postgresql://atlas_app....
npm install
node --env-file=.env.local scripts/dev-api.mjs   # API on :3001
npm run dev                                       # Vite proxies /api to :3001
```

## Deploy

Vercel project `maritime-robotics-atlas`. Pushes to `main` deploy to production automatically; other branches get preview deployments. Env vars: `DATABASE_URL`, `OWNER_KEY`, `OWNER_DATABASE_URL` (production only).

Visits are counted with Vercel Web Analytics in the `greendeck.io` project, which serves the atlas under `/maritime-robotics-atlas/`. `src/lib/analytics.ts` reports each section as its own page (`/maritime-robotics-atlas/directory` and so on), and only on the greendeck.io address.

## License

MIT, covering the code and the compiled atlas data (summaries, connections, listings and library entries). See `LICENSE`. The source documents the atlas links to belong to their publishers and are not covered. The `.claude/skills` folder holds third-party design skills under their own licenses: Emil Kowalski's skills (MIT, `.claude/skills/LICENSE-emilkowalski-skills`) and Impeccable by Paul Bakaus (Apache 2.0, `.claude/skills/impeccable/LICENSE` and `NOTICE.md`). `src/components/ui/number-ticker.tsx` and `blur-fade.tsx` are adapted from Magic UI (MIT).
