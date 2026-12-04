# Source Review: Contradictions, Gaps, and Dependencies

| | |
|---|---|
| **Date** | 3 December 2026 (updated with owner rulings, 22:41 ET) |
| **Purpose** | Cross-check of the source documents before implementation planning. Every item is either already resolved by a higher-authority source (recorded so nobody re-opens it) or listed as needing a decision. |
| **Sources checked** | Project Plan · PRD draft · Personas and Journeys · SDD v1.5 (Final), incl. §3 amendments and §15 rulings A–G · UI/UX Design Handoff · `docs/ui-ux-spec.md` v1.2 · Lovable UI/UX design plan · the 9 generated migrations |
| **Authority rule** | SDD v1.5 wins on architecture, database, security, and business rules. The UX spec wins on screen behavior. The Lovable plan is proposal-only. |

Status key: **Resolved** (a higher source settles it; no action) · **Decision needed** (listed in `decisions/OPEN-DECISIONS.md`) · **Doc fix** (a document needs editing; no product change).

## 1. Contradictions between sources

| # | Conflict | Sources | Status | Resolution or action |
|---|---|---|---|---|
| C-1 | **Editing reading interests.** PRD FR-006 (P0) includes editing "reading interests", and SDD §7.1 marks FR-006 supported through `user_preferences` with `is_manual`. But FR-013 "update reading preferences" is P1, and the UX spec puts the interests editor on P2 as P1. | PRD, SDD §7.1, UX P2 | **Resolved** (owner, 3 Dec 2026, I-8) | SDD v1.5 takes precedence: manual interest editing and quiz retakes are **P1**, delivered with FR-013. P0 interests come from the quiz and are shown read-only. PRD FR-006 wording to be amended (C-10). Traced in RTM §5. |
| C-2 | **Cover image (FR-015, P0)** vs. Open Library conditional on D10. | PRD, SDD D10 | Resolved | SDD §7.1: placeholder for missing covers satisfies FR-015 until D10 passes. |
| C-3 | **Saved books on profile (FR-022, P1)** vs. Want to Read read-back on P1 being P0. | PRD, SDD D18 | Resolved | D18 / FR-020a splits Want to Read out as P0; the rest of shelves stay P1. |
| C-4 | **Followed readers' activity in the feed (FR-033)** vs. a feed of every visible post. | PRD, SDD D7 | Resolved | D7: the feed shows every visible post, newest first; no following filter. |
| C-5 | **Username availability "before sign-up" (SDD §6.1)** vs. guests having no table or function access (D17) and `get_profile_card()` requiring authentication. | SDD §6.1, migrations | **Resolved** (I-1); migration M-1 in review | A narrow guest-callable function returning a boolean only. Recorded as an explicit, owner-approved exception to D17; the SDD needs a matching documentation update. |
| C-6 | **Service-role key only in the catalog module (SDD §8.1)** vs. account deletion (FR-044, P1) needing `auth.admin.deleteUser`, which requires the service role. | SDD §8.1, FR-044 | **Decision needed** (I-7), P1 only | The I-1 ruling reaffirms the catalog-only limit, so deletion needs either an explicit exception or a database-side approach (migration). Does not affect P0. |
| C-7 | **S1 privacy dialog copy "pending follow requests will be accepted automatically" (UX S1, P0)** vs. follow requests being P1 and the D19 trigger not yet migrated. | UX S1, SDD D19, migrations | **Resolved** (I-9) | Sentence hidden until follow requests ship in P1 with the D19 migration. |
| C-8 | **The database allows username updates (column grant)** vs. decision #11 (no username change in P0). | Migrations, UX #11 | **Resolved in principle** (I-6); **migration M-2 needs approval** | Verified: `grant update (username, …) on public.profiles to authenticated` lets an owner change their username directly through the Data API. The owner required database enforcement if so: M-2 revokes that column privilege. App side: one allowlisted update action. |
| C-9 | **Project plan says "readers of all ages"** vs. 13+ (D15). | Plan §3, SDD §3.2 | **Doc fix** | SDD §3.2 lists the edit. Plan Phase 3 also gains "seed and tag the starter catalog". |
| C-10 | **PRD PDF not yet amended** with SDD §3 (7 new FRs, 12 changes, US-008 split, 5 new stories). | SDD §3 | **Doc fix** | Until edited, SDD §3 is the authoritative PRD text. The RTM uses the amended set. **Still outstanding (owner, 4 Dec 2026):** the PRD in `docs/sources/PRD.pdf` is unamended; SDD §17.2 lists this update "before implementation sprints", and the owner ruled that it does not block FND-1. |
| C-11 | **Lovable prototype content** (assumed page counts, imports, sample covers) vs. D10 conditional. | Lovable plan, D10 | Resolved | UX §0: the prototype is a design artifact; placeholders until D10. |
| C-13 | **"Exactly 10 recommendations" (UX D1, D9)** vs. the approved function returning **up to 10** matched, unshelved, unreviewed books. | UX, migrations | **Resolved** (I-14) | Up to 10; fewer when fewer match; never padded. UX D1 corrected. |
| C-14 | **H2/H3 "picker when opened from Post" (UX)** vs. book search being P1 (FR-019). | UX H2, PRD | **Resolved** (I-15) | Picker uses shelf books plus P0 catalog browsing; no search in P0. |
| C-12 | **Messages in the main navigation labels (handoff)** vs. messaging P2. | Handoff, PRD FR-037 | Resolved for scope; presentation open | Messaging is excluded. "Hidden" vs. "coming later" is UX #3 (wireframing). |

## 2. Missing information

| # | Gap | Affects | Status |
|---|---|---|---|
| G-1 | Password rules (length, complexity) are not in any approved document; they come from Supabase Auth config. | G2, G3 | UX #14 (wireframing). Implementation reads the configured rule; specs invent none. |
| G-2 | Quiz questions (10) and the tag vocabulary (30–40 tags) are not written. | O3, recommendations, D10 title selection | **External dependency.** Draft fixtures in development. |
| G-3 | Catalog browse order on Discover. | D1 | I-3 (wireframing). |
| G-4 | "Save to Want to Read" when the book already has another shelf status. | D2 | **Resolved** (I-2): never overwrite; show the existing status. |
| G-5 | Re-authentication method for deletion. | S3 (P1) | I-5. |
| G-6 | Rate-limit counter store and thresholds (ruling F). | P1 | I-4. Thresholds are not specified anywhere; none invented. |
| G-7 | How location data is removed from avatars (SDD §6.4) is not specified. | O1, P2 | I-10 (technical; recommended: client re-encode via canvas before upload). |
| G-8 | Hosting is assumed Vercel; the approved stack names only Next.js and Supabase. | Spec 10 | **Resolved** (I-11): Vercel. |
| G-9 | Test tooling beyond pgTAP is not approved (Vitest, Playwright, axe are recommendations). | Spec 10 | **Resolved** (I-12): Vitest, Playwright, axe approved. |
| G-10 | Progress percentage is optional in the schema even for Progress updates. The UX spec shows the field for Progress but does not say it is required. | H3 | Treated as optional (schema). Flagged for confirmation in OPEN-DECISIONS (I-13). |

## 3. Dependencies

| Dependency | Blocks | Stand-in until resolved |
|---|---|---|
| **D10** Open Library test (≥ 45/50 correct work, ≥ 40/50 covers) | 4 Open Library columns, real covers, cover in `get_feed`, production catalog | Placeholder covers; fixture books (test data, not the starter import) |
| **T30** merge rehearsal | Starter catalog import | Fixture books |
| **D19 follow-up migration** (`accept_pending_on_public`) | Shipping follow requests (spec 08) | P0 has no follows |
| **D10 follow-up migration** (fields + cover in `get_feed`) | Covers in UI | Placeholders |
| Quiz content and tag vocabulary | Final O3 copy; meaningful recommendations; D10 title list | Draft fixtures |
| Visual review (UX §11.2) | Final styling | Provisional tokens |
| Migrations M-1 (I-1) and M-2 (I-6) | AUTH-2; AUTH-3, PROF-3, SET-1 | None: review and approve before those tasks |
| Supabase free tier pauses after ~1 week idle (SDD §8.1) | Evaluation availability | Weekly dashboard visit or upgrade for evaluation month |
