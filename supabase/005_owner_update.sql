-- Owner-only updates, used by the weekly refresh to move a status or fix a source.
-- Only these columns can change, and only through atlas_owner (requests carrying OWNER_KEY).
-- Names, ids and roles stay fixed; a wrong entry is deleted and re-added instead.
alter table orgs add column if not exists updated_at timestamptz;
alter table links add column if not exists updated_at timestamptz;
alter table offerings add column if not exists updated_at timestamptz;
alter table publications add column if not exists updated_at timestamptz;

grant update (summary, website, sources, city, updated_at) on orgs to atlas_owner;
grant update (detail, date_label, evidence, source_url, updated_at) on links to atlas_owner;
grant update (status, summary, source_url, page_url, updated_at) on offerings to atlas_owner;
grant update (status, date, tldr, why, url, updated_at) on publications to atlas_owner;

create policy atlas_owner_upd_orgs on orgs for update to atlas_owner using (true) with check (true);
create policy atlas_owner_upd_links on links for update to atlas_owner using (true) with check (true);
create policy atlas_owner_upd_offerings on offerings for update to atlas_owner using (true) with check (true);
create policy atlas_owner_upd_publications on publications for update to atlas_owner using (true) with check (true);
