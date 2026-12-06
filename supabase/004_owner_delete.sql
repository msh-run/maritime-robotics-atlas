-- Owner-only deletes. The public atlas_app role can read and add but never delete.
-- Deletes run through atlas_owner, used only when the request carries OWNER_KEY. Password set at creation, never committed.
create role atlas_owner login password '<set-a-strong-password>' noinherit;
grant usage on schema public to atlas_owner;
grant select, delete on orgs, links, offerings, publications to atlas_owner;
grant select on problems, problem_orgs, perspectives to atlas_owner;
create policy atlas_owner_read_orgs on orgs for select to atlas_owner using (true);
create policy atlas_owner_del_orgs on orgs for delete to atlas_owner using (true);
create policy atlas_owner_read_links on links for select to atlas_owner using (true);
create policy atlas_owner_del_links on links for delete to atlas_owner using (true);
create policy atlas_owner_read_offerings on offerings for select to atlas_owner using (true);
create policy atlas_owner_del_offerings on offerings for delete to atlas_owner using (true);
create policy atlas_owner_read_publications on publications for select to atlas_owner using (true);
create policy atlas_owner_del_publications on publications for delete to atlas_owner using (true);
revoke delete on orgs, links, offerings, publications from atlas_app;
drop policy if exists atlas_app_del_offerings on offerings;
drop policy if exists atlas_app_del_publications on publications;
