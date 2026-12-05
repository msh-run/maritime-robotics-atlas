-- Marketplace listings: what each organization offers, funds, sets or buys. Every listing carries a source. No prices.
create table offerings (
  id text primary key check (id ~ '^[a-z0-9_]{2,60}$'),
  org_id text not null references orgs(id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('product','software','service','capacity','program','policy','training','capital')),
  status text not null check (status in ('In service','In production','In development','Pilot','Announced','Active','In effect','Under construction','Open program')),
  summary text,
  for_whom text,
  source_url text not null check (source_url ~* '^https?://'),
  page_url text,
  sort int not null default 0,
  added_on_site boolean not null default false,
  created_at timestamptz not null default now()
);
create index on offerings(org_id);
alter table offerings enable row level security;
grant select on offerings to atlas_app;
create policy atlas_app_read_offerings on offerings for select to atlas_app using (true);
