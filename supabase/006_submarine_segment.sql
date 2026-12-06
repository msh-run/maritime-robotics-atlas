-- Adds the submarine industrial base segment.
alter table orgs drop constraint if exists orgs_segment_check;
alter table orgs add constraint orgs_segment_check check (segment in ('crewed','uncrewed','both','sustainment','cross','submarine'));
