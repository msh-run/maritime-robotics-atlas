-- Library: authoritative publications, policy, directives, executive actions, standards and oversight.
create table publications (
  id text primary key check (id ~ '^[a-z0-9_]{2,60}$'),
  title text not null check (length(title) <= 300),
  issuer text not null check (length(issuer) <= 160),
  type text not null check (type in ('executive','law','directive','strategy','standard','oversight','guide')),
  date text not null check (date ~ '^(current|\d{4}(-\d{2}(-\d{2})?)?)$'),
  jurisdiction text not null check (jurisdiction in ('US','CA','Intl')),
  status text not null check (length(status) <= 40),
  objectives text[] not null default '{}',
  problems text[] not null default '{}',
  tldr text check (length(tldr) <= 800),
  why text check (length(why) <= 400),
  url text not null check (url ~* '^https?://'),
  sort int not null default 1000,
  added_on_site boolean not null default false,
  created_at timestamptz not null default now()
);
alter table publications enable row level security;
grant select, insert, delete on publications to atlas_app;
create policy atlas_app_read_publications on publications for select to atlas_app using (true);
create policy atlas_app_add_publications on publications for insert to atlas_app with check (added_on_site);
create policy atlas_app_del_publications on publications for delete to atlas_app using (added_on_site);

-- Visitors can add and remove their own marketplace listings.
grant insert, delete on offerings to atlas_app;
create policy atlas_app_add_offerings on offerings for insert to atlas_app with check (added_on_site);
create policy atlas_app_del_offerings on offerings for delete to atlas_app using (added_on_site);
