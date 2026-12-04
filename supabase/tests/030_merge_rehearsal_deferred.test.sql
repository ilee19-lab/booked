-- T30 · SDD §12.8, §12.7 (R9) · Merge rehearsal on a seeded pair.
-- DEFERRED (owner decision, FND-3): T30 rehearses the duplicate-work merge procedure, which does not exist yet and depends
-- on the D10 Open Library fields (not migrated) and a resolver redirect list. SDD §17.2 gates it "before the starter
-- catalog import". It stays OUTSTANDING in RTM §7 until the catalog-import task. No merge procedure is created here.
begin;
select plan(1);
select skip('T30 DEFERRED to the catalog-import task (merge procedure not yet approved or built; depends on D10)', 1);
select * from finish();
rollback;
