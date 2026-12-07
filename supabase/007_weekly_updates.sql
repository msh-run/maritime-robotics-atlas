-- What changed in each weekly refresh, shown in the "New this week" card.
-- One row per week. Written only with the owner key (atlas_owner); everyone can read it.
create table if not exists weekly_updates (
  week date primary key,
  published_at timestamptz not null default now(),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array')
);
alter table weekly_updates enable row level security;
grant select on weekly_updates to atlas_app, atlas_owner;
grant insert, update on weekly_updates to atlas_owner;
create policy atlas_app_read_weekly on weekly_updates for select to atlas_app using (true);
create policy atlas_owner_read_weekly on weekly_updates for select to atlas_owner using (true);
create policy atlas_owner_add_weekly on weekly_updates for insert to atlas_owner with check (true);
create policy atlas_owner_upd_weekly on weekly_updates for update to atlas_owner using (true) with check (true);
