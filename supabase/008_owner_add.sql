-- Owner adds for listings and documents (the weekly refresh).
-- Visitor adds stay on atlas_app and must be marked added_on_site; owner-key adds run on atlas_owner
-- and are saved as curated entries. atlas_owner still cannot add organizations or connections directly.
grant insert on offerings, publications to atlas_owner;
create policy atlas_owner_add_offerings on offerings for insert to atlas_owner with check (not added_on_site);
create policy atlas_owner_add_publications on publications for insert to atlas_owner with check (not added_on_site);
