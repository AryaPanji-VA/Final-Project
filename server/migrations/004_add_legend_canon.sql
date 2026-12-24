ALTER TABLE lore_entries
  DROP CONSTRAINT lore_entries_canon_check;

ALTER TABLE lore_entries
  ADD CONSTRAINT lore_entries_canon_check
  CHECK (canon IN ('canon', 'legend', 'draft'));

ALTER TABLE timeline_events
  DROP CONSTRAINT timeline_events_canon_check;

ALTER TABLE timeline_events
  ADD CONSTRAINT timeline_events_canon_check
  CHECK (canon IN ('canon', 'legend', 'draft'));
