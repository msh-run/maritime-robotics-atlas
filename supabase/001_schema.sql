-- Maritime Robotics Atlas schema. Every organization, connection and problem link carries a source.
create table orgs (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  name text not null,
  short text,
  role text not null check (role in ('government','shipyard','autonomy','robotics','enabler','capital')),
  segment text check (segment in ('crewed','uncrewed','both','sustainment','cross')),
  city text, country text, lat double precision, lng double precision,
  summary text, website text,
  sources text[] not null default '{}',
  added_on_site boolean not null default false,
  created_at timestamptz not null default now()
);
create table links (
  id uuid primary key default gen_random_uuid(),
  source text not null references orgs(id) on delete cascade,
  target text not null references orgs(id) on delete cascade,
  kind text not null check (kind in ('contract','funding','investment','partnership','supply','deployment','workforce','oversight','bid')),
  label text not null, detail text, amount_usd numeric, date_label text,
  evidence text not null default 'reported' check (evidence in ('reported','announced','assessment')),
  source_url text,
  added_on_site boolean not null default false,
  created_at timestamptz not null default now(),
  check (source <> target)
);
create index on links(source); create index on links(target);
create table problems (
  id text primary key, title text not null, short text, summary text,
  metric text, metric_label text, source_url text, sort int not null default 0
);
create table problem_orgs (
  problem_id text not null references problems(id) on delete cascade,
  org_id text not null references orgs(id) on delete cascade,
  stance text not null check (stance in ('affected','addressing','funding','owner')),
  note text, source_url text,
  primary key (problem_id, org_id, stance)
);
create table perspectives (
  id text primary key, label text not null, roles text[] not null, question text,
  goals text[] not null default '{}', watch text[] not null default '{}',
  problems text[] not null default '{}', kinds text[] not null default '{}',
  moves text, sort int not null default 0
);
alter table orgs enable row level security;
alter table links enable row level security;
alter table problems enable row level security;
alter table problem_orgs enable row level security;
alter table perspectives enable row level security;
-- No anon/authenticated policies: the site reads and writes only through its server function.
