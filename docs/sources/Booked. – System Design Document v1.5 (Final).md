# Booked. – System Design Document v1.5 (Final)

Dec 3, 2026 · @Imani

This document is the implementation baseline for the Booked. MVP: a Next.js + Supabase architecture with a 16-table schema that supports every P0 requirement in the PRD. **Version 1.5** records the owner's decisions. All 11 pre-implementation decisions are settled: ten are approved, and D10 is approved on condition that the provider test passes (§11). Follow-ups D3a and D4a and the four schema fixes in §9 are approved. The schema is final for owner review (§5.5 maps each decision to it), except the \`books\` table, which waits on the test result (§10.2). Schema rulings R2–R9 from the sign-off review are applied (§12), and the schema was Approved with Conditions on 3 Dec 2026. Migrations for the approved stable scope were generated on 3 Dec 2026 (see the Sign-Off Package). Follow-up migrations for D19 and the D10 fields are still to come. This document supersedes the exploratory design in Doc.

## 1. How to read this document

Every requirement and design choice below carries one of three labels. Nothing labeled **Recommended** is a product decision until the owner sets its status to Approved in §2.

| Label | Meaning | Who decides |
| --- | --- | --- |
| **Approved (PRD)** | Already stated in the approved PRD, project plan, or personas and journeys. The design implements it as written. | Already decided |
| **Recommended** | A new default proposed to fill a gap or open decision (OD-xxx). The design is built so it works if the recommendation is approved. | Product owner |
| **Technical** | An implementation choice with no product impact (for example, a table structure or an index). It changes nothing users see. | Architect / developer |

**Decision IDs.** Decisions are numbered D1–D19, matching questions 1–19 in the earlier design review. Schema columns and rules that depend on a decision are tagged with its ID, for example *\[D2\]*. If a decision is rejected, those tags show exactly what has to change.

**Approval process**

1. Review §2 and set each decision's status: Approved, Approved with change, Conditionally approved, Unresolved, Deferred, or Rejected, with a note in the row when needed.
2. Apply the approved items in §3 to the PRD and user stories.
3. Schema work (project plan week 4) starts once all 11 "Must resolve before implementation" decisions are Approved or Changed. The other decisions can be settled before the sprint that builds the feature they affect.

## 2. Decision register

Every MVP decision is now ruled (owner, 3 Dec 2026). D10 stays conditional on the provider test. D16 (account deletion) is deferred to P1 with its behavior documented (§13.4), and D13 (messaging) is deferred beyond the MVP. Status values: **Approved** means accepted as recommended. **Approved with change** means accepted with the owner's change, which is recorded in the row. **Conditionally approved** means it takes effect only once the stated condition is met. **Deferred** means it is outside the MVP or moved to a later priority.

| Status | Decisions |
| --- | --- |
| Approved | D1, D2, D3a, D4, D4a, D5, D6, D7, D8, D9 (explanations at P0), D11, D12b, D12c, D14, D15, D17, D18, D19; R2b, R9a; the four technical fixes in §9; the resolver rule and hard-case mix (§11); final rulings A–G (§15.2) |
| Approved with change | D3 (progress updates also set Currently Reading); D12 (blocking also hides the profile card in both directions; reporting deferred) |
| Conditionally approved | **D10**: the correct, human-verified Open Library work for at least 45 of 50 titles and a cover for at least 40 of 50, until the test is run and documented (§11) |
| Deferred to P1 | D16 account deletion (re-authentication, no grace period; §13.4); app-level rate limits (§13.7) |
| Deferred beyond the MVP | D13 messaging (P2); reporting; broader genre exploration; shared recommendations and resharing in the feed |

Affects: **A** = architecture, **DB** = database, **S** = security and privacy, **UX** = user experience.

### 2.1 Pre-implementation decisions (owner ruling 3 Dec 2026)

| ID | Decision | Affects | Ruling as recorded | Status |
| --- | --- | --- | --- | --- |
| D1 | What non-followers see on a private profile | S, DB, UX | Card only: display name, username, avatar, "Private" label, follower and following counts, follow button. Bio, interests, shelves, and posts are hidden. | Approved |
| D2 | Rating without a written review | DB, UX | Allowed. Counts toward the book's rating and shows on the book page, but not in the feed. | Approved |
| D3 | Reading update types and the shelf | DB, UX | Types: started, progress (%), finished, posted by hand. **Owner change:** started *and progress* set the shelf to Currently Reading; finished sets it to Read. | Approved with change |
| D4 | Private users' reviews on book pages | S, UX | Text hidden from non-followers. Ratings counted anonymously. The average shows only at 3 or more ratings. | Approved |
| D5 | Private users' comments and likes on public posts | S, UX | Comments visible to anyone who can see the post, with a notice to private users. Likes show a count and "liked by you" only. | Approved |
| D7 | Feed contents | A, S, UX | Every post the viewer may see, newest first, 20 per page | Approved |
| D10 | Book provider, book identity, starter catalog | A, DB, UX | Open Library, one work = one book, about 2,000 curated books. **Condition:** the provider test meets the approved criteria in §11 (correct work for at least 90% of 50 titles; cover for at least 80%). If it fails, only the `books` table changes (§9.1). | Conditionally approved |
| D11 | Profile image upload | A, S | JPEG, PNG, or WebP up to 2 MB, in a publicly readable bucket that the privacy text discloses | Approved |
| D12 | Blocking and reporting | DB, S | Blocking approved: the `blocks` table is enforced in the visibility rule from the start, and the Block action is P1. **Reporting deferred** beyond the MVP. | Approved with change |
| D15 | Minimum age | S, UX | 13 or older, confirmed at sign-up | Approved |
| D18 | Want to Read as P0 | DB, UX | "Save to Want to Read" is P0. Organizing shelves stays P1. | Approved |

**Follow-ups (owner ruling 3 Dec 2026)**

| ID | Ruling as recorded | Status |
| --- | --- | --- |
| D3a | A started or progress update on a book marked Read is a re-read and moves it to Currently Reading. Earlier reviews and reading updates stay as they are. | Approved |
| D4a | Hide both the average and the count until a book has at least 3 ratings. | Approved |
| D12 (change) | Blocking prevents the other user from seeing the profile card, profile content, and interactions (comments, follows, matches), in both directions. Card lookup across a block returns nothing. | Approved with change |
| D12b | The blocker sees limited identifying information (username, display name, avatar, date blocked) for people they blocked, **only in their own Blocked list**, so they can recognize the account and unblock it. This gives no access to the blocked person's profile content and allows no other interaction. | Approved (v1.4) |
| D12c | Like counts stay global and include likes from blocked users. Individual liker identities stay inaccessible. | Approved (v1.4) |

**Note on D3a (Recommended; needs your ruling only if you want a change).** One review per user per book is an approved rule (§5 posts), so a re-read cannot add a second review. The reader edits their existing review instead, and the original review's date is kept. If you want a separate review for each read, that is a product change to FR-024 and the posts table. It is not recommended for the MVP.

### 2.2 Feature-level decisions (ruled 3 Dec 2026)

| ID | Decision | Needed by | Affects | Recommended default | Status |
| --- | --- | --- | --- | --- | --- |
| D8 | Quiz length, answer formats, skipping | Week 5 | DB, UX | About 10 questions in 3 groups; only the genre question is required. *Already confirmed by the owner:* retaking the quiz must never remove interests added by hand (§9.2). | Approved |
| D9 | Recommendation count, explanations, diversity | Week 5–6 | A, UX | 10 results with "Because you like …"; no diversity cap in the MVP | Approved |
| D6 | Private users in reader matching | Week 8 | S, UX | **Approved:** match on shared reading preferences. Each match shows the shared tags that explain it. Private profiles and users with a block in either direction are left out. Implemented in `suggest_readers()`. | Approved |
| D14 | Flat or threaded comments | Week 7 | DB, UX | Flat. Threading later means adding one column. | Approved |
| D16 | Account deletion | Week 8–9 | DB, S | Deferred to P1; expected behavior and data-handling requirements documented in §13.4 | Deferred |
| D17 | Landing page content for guests | Week 3 | S, UX | Static examples; guests read no tables | Approved |
| D19 | Pending follow requests when a profile goes public | Week 7 | DB, UX | **Approved:** accepted automatically when a private profile becomes public. Specified in `accept_pending_on_public()`. It is not in the migrations generated earlier, so a follow-up migration is needed (not generated). | Approved |

### 2.3 Deferred beyond the MVP

| ID | Decision | Recommended default when scheduled | Status |
| --- | --- | --- | --- |
| D13 | Who may message whom | Mutual followers only, with blocks applied | Deferred |

## 3. Required PRD and user story changes

**Status (3 Dec 2026): approved.** Every change in this section is approved and forms the authoritative amendment set for the PRD draft. FR-045 is P0 (ruling B), and FR-044 requires re-authentication with no grace period (ruling G). The PRD PDF itself still has to be edited to match.

If the §2 defaults are approved, the PRD needs 7 new requirements, 12 changes to existing ones, a split of US-008, and 5 new user stories. All are **Recommended**. FR and US numbers continue from the PRD's last IDs (FR-038, US-012).

### 3.1 New functional requirements

| Proposed ID | Requirement (proposed wording) | Priority | Decision |
| --- | --- | --- | --- |
| FR-039 | The system shall let users set their profile to public or private (default: public). Users who do not follow a private profile see only its profile card. | P0 | D1, D19 |
| FR-040 | The system shall send a follow request when a user follows a private profile, and let the profile owner accept or decline it. When a profile becomes public, its pending requests are accepted. | P1 (with following) | D1, D19 |
| FR-041 | The system shall let users publish a reading update (started, progress, or finished) for a book. "Started" and "progress" set the shelf to Currently Reading, including on a book already marked Read (a re-read, D3a); "finished" sets it to Read. Earlier reviews and updates are kept. | P0 (the feed already shows updates under FR-028) | D3 |
| FR-042 | The system shall require users to confirm they are 13 or older during registration. | P0 | D15 |
| FR-043 | The system should let users block another user, hiding each user's profile card and content from the other and preventing follows and comments between them. | P1 | D12 |
| FR-044 | The system should let users permanently delete their account and its content, after re-authenticating, with no grace period (ruling G). | P1 | D16 |
| FR-045 | The system shall show a short explanation with each recommendation (for example "Because you like …") based on the matching reading-preference tags. | **P0** (ruling B) | D9 |

Priority note for FR-039: privacy (NFR-008) is a P0 quality requirement, so profile visibility is P0. Follow requests (FR-040) are P1 because following itself is P1. Until following ships, a private profile shows only its card to everyone else.

### 3.2 Changes to existing PRD items

| PRD item | Current text (approved) | Proposed change | Decision |
| --- | --- | --- | --- |
| FR-020 / FR-021 | Bookshelves, P1 | Split out "Save a book to Want to Read" as **P0** (FR-020a). Organizing shelves stays P1. | D18 |
| FR-023 / FR-024, §8.5 criteria | Rating and review; "validates required review information" | A 1–5 star rating is required. Written text is optional. A rating without text is not shown in the feed. | D2 |
| FR-025, §8.5 | Show ratings and reviews on the book page | Review text from private profiles is shown only to their followers. The average and the count both appear only once a book has 3 or more ratings (D4a). | D4 |
| FR-028 / FR-033, OD-005 | Feed shows community content and followed activity | The feed shows every post the viewer may see, newest first. | D7 |
| FR-030 | Like community posts | Show the like count and "liked by you"; no list of likers in the MVP. | D5 |
| FR-031 | Comment on community posts | Comments are flat. They are visible to anyone who can see the post, and private users are told so. | D5, D14 |
| FR-034 – FR-036, §8.8 | Suggest readers with shared preferences | Add a criterion: private profiles are not suggested to other users. | D6 |
| FR-006, OD-008 | Profile image | Upload supported: JPEG, PNG, or WebP up to 2 MB. Avatars can be viewed publicly. | D11 |
| FR-009 – FR-013, OD-002 | Quiz collects genres, themes, interests | About 10 questions in 3 groups. The genre question is required. Retaking keeps interests added by hand. | D8 |
| FR-016, OD-004 | Personalized recommendations | 10 recommendations per user. | D9 |
| §9.2 / §9.3 assumption 4, OD-003 | Google Books or Open Library | Open Library is primary, subject to the one-day test. A curated starter catalog of about 2,000 books. | D10 |
| FR-037, OD-010 (P2) | One-to-one messaging | Only between mutual followers, with blocks applied. Update when messaging is scheduled. | D13 |

The project plan needs two edits as well: §3 ("readers of all ages" becomes "readers 13 and older", D15), and Phase 3 (week 4) gains the task "seed and tag the starter catalog" (D10).

### 3.3 User stories

| ID | User story (proposed) | Priority | Decision |
| --- | --- | --- | --- |
| US-008a | As a reader, I want to save a book to Want to Read so that I can come back to it later. | P0 | D18 |
| US-008b | As a user, I want to organize books by reading status so that I can keep track of my reading (the existing US-008). | P1 | — |
| US-013 | As a reader, I want to post that I started, am partway through, or finished a book so that others can follow my reading. | P0 | D3 |
| US-014 | As a user, I want to make my profile private so that only readers I approve can see my reading activity. | P0 | D1 |
| US-015 | As a user with a private profile, I want to accept or decline follow requests so that I control who sees my activity. | P1 | D1, D19 |
| US-016 | As a user, I want to block someone so that they can no longer see or interact with my content. | P1 | D12 |
| US-017 | As a user, I want to delete my account so that my data is removed. | P1 | D16 |

## 4. Final architecture

The architecture stays a Next.js + Supabase modular monolith, as approved in the PRD's stack (§9.2). Every design review finding has been applied. The result has fewer moving parts: no scheduled jobs, no Edge Functions, no cache tables beyond recommendations, and no messaging infrastructure in the MVP.

| Component | Responsibility in the MVP | Label |
| --- | --- | --- |
| Web client (Next.js, React, Tailwind) | Home feed, Discover, Matching, Profile, onboarding, and quiz. Messages appears only as a "coming later" placeholder if the design needs it. | Approved (PRD) |
| Next.js server layer | Server Components and Server Actions. Every data call runs as the signed-in user, who is verified with `getUser()`. Input is validated with zod. | Technical |
| Catalog module (server only) | Searches the local catalog. Imports a book from Open Library only when a user opens or saves an external result. Also runs the one-time starter catalog script. The only code that holds the service-role key. | Technical; provider is D10 |
| Supabase Auth | Email and password sign-up with a 13+ confirmation, verification, login, logout, and reset | Approved (PRD); age check is D15 |
| Supabase Postgres | 16 tables with RLS on all of them, 11 SQL functions, and 8 small trigger functions (§5, §9.4) | Technical |
| Supabase Storage | The `avatars` bucket | Approved (FR-006); details D11 |
| Open Library API | Book metadata and cover images | Recommended (D10) |

**Main flows**

1. **Onboarding:** sign up (age confirmed) → trigger creates the profile → choose visibility → quiz → `user_preferences` rebuilt → `refresh_recommendations()` → recommendations shown.
2. **Discover:** search the local catalog by title or author (full-text and trigram). "Search more books" queries Open Library on request. Opening or saving a result imports it.
3. **Feed:** `get_feed(cursor)` returns one page of 20 finished cards (post, author card, book, counts, liked-by-me) in a single call. RLS still applies inside it.
4. **Recommendations:** recomputed when the quiz is submitted, preferences are edited, or the user presses Refresh. No scheduled jobs.

**Design review findings and how they were applied**

| Finding (review severity) | Change made | Where |
| --- | --- | --- |
| Undefined book identity (High) | One provider; one work = one book; unique key on the work ID | D10, §5 books |
| `SECURITY DEFINER` functions could bypass RLS (High) | Small hardened functions, helpers kept in a private schema, and no client-callable function accepts a user ID (§9.4); each has role-switching tests | §6, §8 |
| Follower could set their own follow to accepted (High) | A trigger forces `status`; only the followee can accept | §6 |
| Logic spread across too many places for a student (High) | Supabase CLI migrations, local stack, generated types, seed script; 8 small trigger functions | §8 |
| Schema too large; supertype needs transactions (Medium) | 25 tables cut to 16. One `posts` table with type CHECKs. Authors stored as an array. Subject map, quiz submissions, match cache, and messaging tables dropped. | §5 |
| Feed scans and filters too many rows; N+1 queries (Medium) | `get_feed()` puts the visibility filter in the query, uses keyset pagination, and returns cards | §4, §6 |
| Reading updates duplicate the shelf (Medium) | The shelf is the source of truth; updates set it | D3, §5 |
| Rating-only reviews; retaking the quiz overwrites interests (Medium) | Body is optional and feed-filtered; preferences rebuilt only where `source = 'quiz'` | D2, D8, §5 |
| No blocking hook (Medium) | `blocks` table included in `can_view_profile()` from day one | D12, §6 |
| Sign-up fails on a taken username (Medium) | Availability is checked before sign-up, and the unique-constraint error is mapped to a friendly message | §6 |
| Search fallback is noisy and slow (Medium) | Local search by default; external search only on request; debounced with a 3-character minimum | §4 flow 2 |
| Free-tier pausing (Medium) | Keep-alive plan or a paid month for the evaluation | §8 |
| Unverified session on the server (Medium) | `getUser()` only; part of the review checklist | §8 |
| Public avatars, private users' comments, a single rating revealing a user (Medium/Low) | Handled by D11, D5, and D4 | §2 |
| Scheduled jobs, weights, rating trigger (Low) | Removed. Preference weights are integer counts. Ratings come from `book_rating_stats()`. | §5 |
| Messaging open to everyone (High when shipped) | Deferred; mutual followers only when built | D13 |

The diagram below shows the MVP components and the two kinds of database access.

&#91;embedded content: Booked. MVP architecture · 3 tiers, 2 access paths\]

User requests reach Postgres with the user's JWT, so RLS filters every row. Only the catalog module uses the service role, and only to write books. There are no scheduled jobs or messaging services in the MVP.

## 5. MVP database schema

The MVP schema has 16 tables, 11 SQL functions, and 8 trigger functions, down from 25 tables. Every table is in `public` with RLS enabled. Columns that depend on a pending decision are tagged *\[Dn\]*.

**Conventions (Technical):** `uuid` keys from `gen_random_uuid()` for user data and `integer` identity keys for reference data. `timestamptz` for every time. `text` with CHECK length limits. snake\_case names. Extensions: `citext`, `pg_trgm`.

**Enumerated types**

| Type | Values | Label |
| --- | --- | --- |
| `profile_visibility` | public, private | Recommended *\[D1\]* (public/private comes from the personas and journeys; making it an FR is new) |
| `follow_status` | pending, accepted | Approved (Journey 3) + Recommended *\[D1\]* |
| `shelf_status` | want\_to\_read, currently\_reading, read | Approved (FR-021) |
| `post_type` | review, reading\_update | Approved (FR-028) |
| `reading_update_type` | started, progress, finished | Recommended *\[D3\]* |
| `tag_type` | genre, theme, reading\_style | Approved (FR-010) |
| `quiz_category` / `answer_type` | direct, fun / single\_choice, multi\_choice | Approved (Journey 1) |

### 5.1 Tables

**1. profiles**: one row per account, created by a trigger at sign-up.

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| id | uuid | PK, FK → auth.users.id | ON DELETE CASCADE |
| username | citext | Unique | 3–30 characters from \[a-z0-9\_\] |
| display\_name | text |  | Not null; 1–50 characters |
| bio | text |  | 300 characters or fewer |
| avatar\_path | text |  | Path in the `avatars` bucket *\[D11\]* |
| visibility | profile\_visibility |  | Not null; default `public` *\[D1\]* |
| age\_confirmed\_at | timestamptz |  | Not null; set at sign-up *\[D15\]* |
| onboarding\_completed\_at | timestamptz |  | Set by `submit_quiz()` |
| created\_at / updated\_at | timestamptz |  | Not null |

**2. books**: a local copy of the catalog.

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| id | uuid | PK |  |
| ol\_work\_id | text | Unique | Not null; one work = one book *\[D10, conditional\]* |
| title | text |  | Not null; trigram index |
| authors | text\[\] |  | Not null; default empty |
| description | text |  | Work-level; HTML removed at import |
| cover\_id | integer |  | Representative cover (`cover_i`); the URL is built when rendering; null shows a placeholder (§9.1) |
| cover\_edition\_key | text |  | Which edition the cover came from; never displayed |
| first\_published\_year | smallint |  | Work-level |
| page\_count\_median | integer |  | Median across editions; shown as "about N pages"; never used for progress |
| search\_vector | tsvector |  | Maintained by the trigger private.set\_books\_search\_vector() (a generated column is not possible; §12.2); GIN index |
| source\_fetched\_at | timestamptz |  | Last import or refresh |
| created\_at / updated\_at | timestamptz |  |  |

**3. tags**: the shared genre, theme, and reading style vocabulary.

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| id | integer identity | PK |  |
| tag\_type | tag\_type |  | Not null |
| name | text |  | Unique together with `tag_type` |
| slug | text | Unique |  |
| is\_active | boolean |  | Default true |

**4. book\_tags**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| book\_id | uuid | PK, FK → books | ON DELETE CASCADE |
| tag\_id | integer | PK, FK → tags | ON DELETE CASCADE; index on (tag\_id, book\_id) |
| source | text |  | `curated` or `subject_suggested` *\[D10\]* |

**5. quiz\_questions**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| id | integer identity | PK |  |
| prompt | text |  | Not null |
| category | quiz\_category |  | direct or fun |
| answer\_type | answer\_type |  | single\_choice or multi\_choice |
| min\_selections | smallint |  | Not null, default 0; required means ≥ 1 (replaces `is_required`) |
| max\_selections | smallint |  | Null = no limit. CHECKs: single\_choice ⇒ 1; multi\_choice ⇒ null or ≥ 2; ≥ greatest(min, 1) (§9.3) |
| group\_no / position | smallint |  | Splits the quiz into groups (Journey 1) |
| is\_active | boolean |  | Deactivate, never delete, once answered |

**6. quiz\_options**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| id | integer identity | PK | Also unique on (id, question\_id), so answers can reference both together |
| question\_id | integer | FK → quiz\_questions | ON DELETE CASCADE |
| label | text |  | Not null |
| image\_url | text |  | Optional, for a visual quiz |
| position | smallint |  |  |

**7. quiz\_option\_tags**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| option\_id | integer | PK, FK → quiz\_options | ON DELETE CASCADE |
| tag\_id | integer | PK, FK → tags | ON DELETE CASCADE |

**8. quiz\_answers**: the user's latest answers; retaking the quiz replaces them.

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| user\_id | uuid | PK, FK → profiles | ON DELETE CASCADE |
| option\_id | integer | PK | Composite FK (option\_id, question\_id) → quiz\_options (id, question\_id): an answer cannot point at another question's option, so no trigger is needed. ON DELETE RESTRICT (§12.3) |
| question\_id | integer |  | Part of that composite FK |
| answered\_at | timestamptz |  |  |

**9. user\_preferences**: the reading profile used by recommendations, matching, and the profile page.

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| user\_id | uuid | PK, FK → profiles | ON DELETE CASCADE |
| tag\_id | integer | PK, FK → tags | ON DELETE CASCADE |
| quiz\_weight | smallint |  | Not null, default 0, ≥ 0; written only by `submit_quiz()` |
| is\_manual | boolean |  | Not null, default false; set by the user on their profile |
| updated\_at | timestamptz |  |  |

CHECK (`quiz_weight > 0 OR is_manual`). Effective weight = quiz\_weight + (1 if is\_manual). Retaking the quiz never removes a manual row (§9.2).

**10. shelf\_entries**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| user\_id | uuid | PK, FK → profiles | ON DELETE CASCADE |
| book\_id | uuid | PK, FK → books | ON DELETE CASCADE; one status per book per user |
| status | shelf\_status |  | Not null; Want to Read is P0 *\[D18\]*; the other statuses are set by reading updates *\[D3\]* |
| added\_at / updated\_at | timestamptz |  |  |

**11. posts**: reviews and reading updates in one table.

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| id | uuid | PK |  |
| author\_id | uuid | FK → profiles | ON DELETE CASCADE |
| book\_id | uuid | FK → books | Not null; ON DELETE RESTRICT |
| post\_type | post\_type |  | Not null; cannot be changed |
| rating | smallint |  | 1–5; required for reviews, null for updates |
| body | text |  | Optional for reviews *\[D2\]* (5,000 characters or fewer); optional note for updates (500 or fewer) |
| update\_type | reading\_update\_type |  | Required for updates, null for reviews *\[D3\]* |
| progress\_percent | smallint |  | 0–100; only when update\_type = progress |
| like\_count / comment\_count | integer |  | Default 0; trigger-maintained |
| created\_at / updated\_at | timestamptz |  |  |

CHECK constraints enforce the review and update rules above. A partial unique index on (author\_id, book\_id) WHERE post\_type = 'review' allows one review per user per book. Indexes: (created\_at desc, id desc) for the feed; (author\_id, created\_at desc) for profiles; (book\_id) WHERE post\_type = 'review' for book pages.

**12. post\_likes**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| post\_id | uuid | PK, FK → posts | ON DELETE CASCADE |
| user\_id | uuid | PK, FK → profiles | ON DELETE CASCADE; the composite key prevents duplicate likes |
| created\_at | timestamptz |  |  |

**13. comments**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| id | uuid | PK |  |
| post\_id | uuid | FK → posts | ON DELETE CASCADE; index on (post\_id, created\_at) |
| author\_id | uuid | FK → profiles | ON DELETE CASCADE |
| body | text |  | 1–1,000 characters; flat, no replies *\[D14\]* |
| created\_at / updated\_at | timestamptz |  |  |

**14. follows**

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| follower\_id | uuid | PK, FK → profiles | ON DELETE CASCADE |
| followee\_id | uuid | PK, FK → profiles | ON DELETE CASCADE; CHECK follower\_id <> followee\_id |
| status | follow\_status |  | Set by trigger: accepted for public profiles, pending for private *\[D1\]* |
| created\_at / responded\_at | timestamptz |  | Index on (followee\_id, status) |

**15. blocks** *\[D12\]*

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| blocker\_id | uuid | PK, FK → profiles | ON DELETE CASCADE |
| blocked\_id | uuid | PK, FK → profiles | ON DELETE CASCADE; CHECK blocker\_id <> blocked\_id |
| created\_at | timestamptz |  | Creating a block also deletes follows in both directions |

**16. recommendations**: a rebuildable cache.

| Column | Type | Key | Constraints and notes |
| --- | --- | --- | --- |
| user\_id | uuid | PK, FK → profiles | ON DELETE CASCADE |
| book\_id | uuid | PK, FK → books | ON DELETE CASCADE |
| score | smallint |  | Sum of matching preference weights |
| matched\_tag\_ids | integer\[\] |  | Used for "Because you like …" *\[D9\]* |
| generated\_at | timestamptz |  |  |

### 5.2 Relationships

| Relationship | Cardinality | Through |
| --- | --- | --- |
| auth.users → profiles | 1 : 1 | profiles.id |
| profiles → posts, comments, quiz\_answers | 1 : many | author\_id / user\_id |
| books → posts | 1 : many (at most one review per user) | posts.book\_id |
| posts → comments | 1 : many | comments.post\_id |
| profiles ↔ posts (likes) | many : many | post\_likes |
| profiles ↔ profiles (follows, blocks) | many : many, directed | follows, blocks |
| profiles ↔ books (shelf, recommendations) | many : many | shelf\_entries, recommendations |
| books ↔ tags | many : many | book\_tags |
| quiz\_questions → quiz\_options ↔ tags | 1 : many; many : many | quiz\_options.question\_id; quiz\_option\_tags |
| profiles ↔ tags (preferences) | many : many | user\_preferences |

### 5.3 Functions and triggers

| Name | Kind | Purpose | Label |
| --- | --- | --- | --- |
| `private.can_view_profile(owner)` | DEFINER, STABLE; not exposed | The single visibility rule (§6) | Technical; rule set by D1, D12 |
| `public.get_profile_card(username)` | DEFINER, STABLE | Card columns only, for one exact username. Returns no row when either user has blocked the other (D12), the same result as an unknown username. | Technical; columns set by D1 |
| `public.get_feed(cursor, limit)` | INVOKER, STABLE | One page of feed cards with keyset pagination; rating-only reviews left out | Technical; D7, D2 |
| `public.submit_quiz(option_ids)` | DEFINER | The only writer of quiz answers and quiz preferences; validates, rebuilds, refreshes (§9.2, §9.3) | Technical |
| `public.refresh_recommendations()` | DEFINER, no parameters | Recomputes the caller's top 10 | Approved (FR-016/017); count D9 |
| `private.rebuild_recommendations(uid)` | DEFINER; no client grant | Shared worker for the two functions above | Technical |
| `public.suggest_readers(limit)` | DEFINER, STABLE | Overlap of preferences; leaves out private profiles, blocks in either direction, and the caller | Approved (FR-034–036, D6): private profiles and blocked users are excluded; shared tags are returned as the explanation. |
| `public.book_rating_stats(book_ids)` | DEFINER, STABLE | Anonymous count and average, shown only at 3 or more ratings | Approved *\[D4\]*; D4a |
| `private.handle_new_user()` | Trigger, DEFINER | Creates the profile; reads only username, display name, and the age flag | Technical; D15 |
| `private.set_follow_status()` | Trigger, DEFINER | Pending or accepted from visibility; rejects follows across a block | Technical; D1, D12 |
| `private.bump_post_counters()` | Trigger, DEFINER | Like and comment counts | Technical |
| `private.set_updated_at()` | Trigger, INVOKER | Timestamps | Technical |
| `private.sync_shelf_from_update()` | Trigger, INVOKER | Started or progress → Currently Reading; finished → Read | Approved with change *\[D3\]*; D3a |
| `private.accept_pending_on_public()` | Trigger, INVOKER | Accepts pending requests when a profile goes public (D19 approved; needs a follow-up migration) | Approved *\[D19\]* |
| `private.remove_follows_on_block()` | Trigger, INVOKER | Removes follows in both directions when a block is created | Approved *\[D12\]* |

Every DEFINER function follows the hardening checklist in §9.4.

**Added in v1.3, scope set in v1.4:** `public.get_blocked_users()` (DEFINER, STABLE, no parameters, EXECUTE for authenticated). For the caller's own blocks only, it returns `blocked_user_id`, `username`, `display_name`, `avatar_path`, and `blocked_at`, and nothing else: no bio, visibility, counts, follow status, or content. It supports the P1 Block feature's Unblock list (D12b, approved).

**Added at schema sign-off (§12):** `public.get_comments(post_id, cursor, limit)` and `public.get_follow_list(username, list_kind, cursor, limit)` (both DEFINER, STABLE, EXECUTE for authenticated, explicit card-limited return columns), and the trigger function `private.set_books_search_vector()` (INVOKER; no client EXECUTE). The totals are now 11 SQL functions and 8 trigger functions.

**Recorded when the migrations were generated (3 Dec 2026):**

- **One added helper, `private.has_block_with(other_user)`** (DEFINER, STABLE, not exposed by the API; EXECUTE for authenticated, for use in policies only). The approved `comments` read rule needs a block-only check, because `can_view_profile()` would also apply privacy. There are now **12 SQL functions**.
- **The D19 trigger `accept_pending_on_public()` is not in the generated migrations.** D19 was approved afterwards (3 Dec 2026), so a follow-up migration that adds it is required. It has not been generated.
- **D6 in the migrations now matches the approved ruling** (approved after generation): private profiles and blocked users are not suggested, and shared tags are returned.

### 5.4 Designed but not built in the MVP

These stay in the exploratory design and do not affect any MVP table: `conversations`, `conversation_participants`, and `messages` (P2, *\[D13\]*); a `reader_matches` cache (on demand is enough at MVP scale); separate `authors` tables (only needed if author pages are added); `reports` (after D12's Block feature).

### 5.5 Decision coverage

Every approved decision is reflected in a specific table, column, function, or policy, and each has a test. The check found one gap: D5's "no likers list" was not enforced by a policy. §6.3 now limits `post_likes` reads to the user's own rows. Tests T17–T22 were added in v1.2 and v1.3.

| Decision | Status | Where the schema reflects it | Test |
| --- | --- | --- | --- |
| D1 Private profile shows only the card | Approved | `profiles.visibility` (default public); `private.can_view_profile()`; `get_profile_card()` returns card columns and counts only; read policies on `user_preferences`, `shelf_entries`, `posts` | T4, T15 |
| D2 Rating without text | Approved | `posts.body` nullable for reviews; `get_feed()` leaves out reviews with no body; `book_rating_stats()` counts them | **T17** |
| D3 Update types; started or progress → Currently Reading; finished → Read | Approved with change | `reading_update_type` enum; posts CHECKs; `private.sync_shelf_from_update()` | **T18** |
| D3a Re-read moves Read → Currently Reading; history kept | Approved | The same trigger changes only `shelf_entries.status`; it never updates or deletes `posts` | **T18** |
| D4 Private review text hidden; ratings counted anonymously | Approved | `posts` read policy via `can_view_profile()`; `book_rating_stats()` (DEFINER) aggregates all ratings; see also T21 | T6 |
| D4a Average and count hidden below 3 | Approved | `book_rating_stats()` returns null for both average and count below 3 | T6 |
| D5 Comments visible with the post; likes as count and "liked by you" | Approved | `comments` read policy follows the post; `post_likes` read limited to own rows (fixed in v1.2); `posts.like_count` | **T19** |
| D7 Feed of every visible post, newest first, 20 per page | Approved | `get_feed()` (INVOKER, keyset); index on posts (created\_at desc, id desc) | T15 |
| D10 One work = one book | Conditionally approved | `books.ol_work_id` unique; `cover_id`, `cover_edition_key`, `page_count_median` | §11 test |
| D11 Avatar upload | Approved | `profiles.avatar_path`; `avatars` bucket policies (own folder, type, 2 MB) | **T20** |
| D12 Blocking (reporting deferred) | Approved | `blocks` table; `can_view_profile()`; `set_follow_status()` rejects; `remove_follows_on_block()`; `suggest_readers()` excludes both directions; get\_profile\_card() returns no row across a block; comments hidden across a block (v1.3) | T12, T13, T15, T22 |
| D15 13 or older | Approved | `profiles.age_confirmed_at` not null; `handle_new_user()` rejects sign-ups without it | T14 |
| D18 Want to Read is P0 | Approved | `shelf_entries` with `want_to_read`; owner-only writes | **T20** |
| §9.1 Book identity | Approved | `books` columns as above | §11 test |
| §9.2 Two preference sources | Approved (with clarification) | `user_preferences.quiz_weight` and `is_manual`; corrected retake transaction | T9, T10 |
| §9.3 Quiz validation | Approved | `quiz_questions.min_selections` / `max_selections` CHECKs; composite FK; no client writes to `quiz_answers` | T8, T9 |
| §9.4 Function security | Approved | `private` schema; hardening checklist; grants | T1–T5, T11 |

**Previously proposed, approved 3 Dec 2026:**

| Decision | Where it is implemented | Migration status |
| --- | --- | --- |
| D6 Private and blocked users are not suggested; shared tags explain each match | `suggest_readers()`; tested in T12 | In the generated migrations |
| D19 Pending requests are accepted when a profile goes public | `private.accept_pending_on_public()` (trigger on `profiles` visibility change) | **Follow-up migration required** (not generated) |

**Approved in v1.4 and covered:** D12b in `get_blocked_users()` (five-column return; caller's own blocks only), tested by T22(d) and T23. D12c in `posts.like_count` with the own-rows-only `post_likes` policy, tested by T19 and T24.

**New tests in v1.2 and v1.3**

| # | Test | Expected |
| --- | --- | --- |
| T17 | A posts a rating-only review | Absent from every user's feed; included in `book_rating_stats()` |
| T18 | A's book is on Read; A posts a progress update; then a finished update | Shelf becomes Currently Reading, then Read. A's earlier review and every earlier update still exist and are unchanged. |
| T19 | C likes B's post; A and C read `post_likes` | Each sees only their own like rows; `like_count` is correct |
| T20 | A uploads an avatar to B's folder, a file over 2 MB, and a PDF; B tries to add a book to A's shelf | All rejected; A can save to Want to Read |
| T21 | **Private review visibility.** Seed book K with reviews by B (private, rating 4, with text), A (5), and E (3). (a) A, not a follower of B, reads K's reviews. (b) C, B's accepted follower, reads K's reviews. (c) A calls `book_rating_stats(K)`. | (a) A's and E's reviews are returned; no row from B, so B's text cannot be read. (b) B's review is returned with its full text. (c) Count 3, average 4.0, which includes B's rating. |
| T22 | **Blocked profile cards.** A blocks D. (a) D calls `get_profile_card('a')`. (b) A calls `get_profile_card('d')`. (c) D reads A's comment on E's public post. (d) A calls `get_blocked_users()`. | (a) and (b) return no row, the same as `get_profile_card('no_such_user')`. (c) The comment is not returned. (d) D is listed with exactly five fields: ID, username, display name, avatar path, date blocked. |
| **T23** | **Blocked list grants nothing more.** A has blocked D. Using D's ID from the list, A tries to: read D's posts, shelves, interests, and follows; call `get_profile_card('d')`; follow D; comment on or like a known D post. D calls `get_blocked_users()`. A then unblocks D. | Every read returns zero rows; the card returns no row; the follow, comment, and like are rejected. D's list does not include A (unless D has also blocked A). After unblocking, normal visibility rules apply again. |
| **T24** | **Like identities stay hidden.** D likes E's public post; A has blocked D. (a) A reads the post's `like_count`. (b) A reads `post_likes` for that post. (c) Catalog check of every client-callable function's return columns. | (a) The count includes D's like. (b) Only A's own like rows (none). (c) No function returns `post_likes.user_id` or any list of likers. |

## 6. Access control and privacy rules

RLS is the authority for every read and write. One visibility rule decides who sees a user's content, and blocking is part of it from the first migration.

```sql
-- conceptual rule, not implementation
can_view_profile(owner) =
      owner = auth.uid()
  OR ( no blocks row exists in either direction between auth.uid() and owner   -- [D12]
       AND ( owner.visibility = 'public'                                        -- [D1]
             OR accepted follows row (auth.uid() → owner) exists ) )
```

### 6.1 Authentication (Approved: NFR-006, FR-001–004; additions labeled)

- Supabase Auth with email and password, email verification, and password reset. Sessions are stored in HTTP-only cookies through `@supabase/ssr`.
- Server code identifies the user only with `getUser()` (or verified claims), never `getSession()`. *Technical*
- Sign-up collects the username, display name, and the 13+ confirmation *\[D15\]*. Username availability is checked before the account is created, and a taken name returns a friendly error. *Technical*
- Login errors are generic. Supabase's auth rate limits stay on. Guests are redirected from app routes (§8.1 acceptance criteria).

### 6.2 What each viewer can see

| Data | Public profile | Private profile, viewed by the owner or an accepted follower | Private profile, viewed by anyone else | Label |
| --- | --- | --- | --- | --- |
| Profile card (name, username, avatar, "Private" label, counts, follow button) | Visible | Visible | Visible | Approved *\[D1\]* |
| Bio, reading interests, shelves, reviews, reading updates | Visible | Visible | Hidden | Approved *\[D1\]* |
| Review text on book pages | Visible | Visible | Hidden; rating counted anonymously; average and count hidden below 3 ratings | Approved *\[D4, D4a\]* |
| Their comments on public posts | Visible | Visible | Visible to anyone who can see the post | Approved *\[D5\]* |
| Likes | Count (includes likes from blocked users) and "liked by you"; who liked is never readable | Same | Same | Approved *\[D5, D12c\]* |
| Appears in other users' reader matches | Yes | Not suggested | Not suggested | Approved *\[D6\]* |
| Quiz answers, recommendations | Owner only | Owner only | Owner only | Approved (PRD §3.1) |
| **When either user has blocked the other:** profile card, bio, interests, shelves, posts, comments, follows, and reader matches | Hidden in both directions. Looking up the card returns nothing, exactly as if the account did not exist. | Same | Same | Approved with change *\[D12\]* |
| **Blocked list entry** (seen only by the blocker) | Username, display name, avatar, and date blocked. No profile content and no action except Unblock. | Same | Same | Approved *\[D12b\]* |

### 6.3 Policies by table

| Table | Read | Create | Update | Delete |
| --- | --- | --- | --- | --- |
| profiles | `can_view_profile(id)`; the card for everyone through `get_profile_card()` | Trigger only | Owner; column grant on `username`, `display_name`, `bio`, `avatar_path`, `visibility` only. Not `id`, `age_confirmed_at`, `onboarding_completed_at`, `created_at`, or `updated_at` (§12.4). | Account deletion *\[D16\]* |
| books, tags, book\_tags, quiz\_questions, quiz\_options, quiz\_option\_tags | Authenticated users | Service role | Service role | Service role |
| quiz\_answers, recommendations | Owner | Through `submit_quiz()` / `refresh_recommendations()` | Same | Same |
| user\_preferences, shelf\_entries | `can_view_profile(user_id)` | Owner | Owner | Owner |
| posts | `can_view_profile(author_id)` | Owner (`author_id` defaults to `auth.uid()`) | Owner; only `rating`, `body`, and `progress_percent` | Owner |
| post\_likes | Own like rows only; counts come from \`posts.like\_count\`, so no list of likers can be queried (D5) | Owner, on a visible post | — | Owner |
| comments | The parent post is visible, and no block exists between the viewer and the comment's author (D12) | Owner, on a visible post, with no block between the two users | Owner | Comment author or post author |
| follows | Either party only. Third-party follower and following lists go through `get_follow_list()` (§12.1). | Follower, with no block; status set by trigger | Followee, only from pending to accepted | Either party |
| blocks | Blocker only | Blocker | — | Blocker |

Guests (`anon`) cannot read or write any table *\[D17\]*. Counter columns and `post_type` cannot be updated by clients.

**Blocked list (D12b).** `get_blocked_users()` reads only the caller's own `blocks` rows (blocker = `auth.uid()`). It returns five fields per entry: the blocked user's ID (needed to unblock), username, display name, avatar path, and the date blocked. It changes no access rule. Every other policy still calls `can_view_profile()`, which returns false across a block, so the list cannot be used to open the profile, read posts, shelves, or interests, follow, comment, or like. The only write the blocker can make is deleting their own `blocks` row (Unblock).

**Like counts (D12c).** `posts.like_count` is a number that includes likes from blocked users. The `post_likes` read policy returns only the caller's own rows, and no client-callable function returns `post_likes.user_id`. A count therefore never identifies who liked a post.

### 6.4 Storage

The `avatars` bucket is publicly readable. Users can write only under `avatars/{user id}/`, and only JPEG, PNG, or WebP up to 2 MB. Location data is removed before upload *\[D11\]*. The privacy screen in onboarding says that profile photos are visible to everyone (Journey 1, stage 3).

### 6.5 Required security tests

The full test list (T1–T16, seed users A–E) is in §9.4. Column-level limits also apply. In `user_preferences`, clients can write only `tag_id` and `is_manual` (§9.2). In `quiz_answers` and `recommendations`, clients have no write privileges at all (§9.3). All tests must pass in CI before any feature is merged.

## 7. P0 requirements traceability

The revised design supports all 23 P0 functional requirements in the PRD and the P0-related nonfunctional requirements. Three depend on the starter catalog task (D10) being done, and none depends on a feature that was removed.

### 7.1 Approved P0 requirements (PRD)

| Requirement | How the design supports it | Verified by | Result |
| --- | --- | --- | --- |
| FR-001 Create an account | Supabase Auth sign-up; trigger creates the profile | §8.1 acceptance criteria | Supported |
| FR-002 Log in and log out | Supabase Auth, cookie sessions | §8.1 | Supported |
| FR-003 Validate registration fields | zod in the Server Action; username availability check | §8.1 | Supported |
| FR-004 Block guests from protected features | Middleware redirect; `anon` has no table access | §8.1; security test 6 | Supported |
| FR-005 Create a profile | `profiles` row created at sign-up; profile setup step | §8.2 | Supported |
| FR-006 Edit name, bio, image, interests | `profiles` owner update; `avatars` bucket; `user_preferences` with source = manual | §8.2 | Supported (image upload per D11) |
| FR-007 Show interests and activity on the profile | `user_preferences`, `posts`, and `shelf_entries`, filtered by `can_view_profile` | §8.2 | Supported |
| FR-008 View other users' accessible profiles | Full profile through RLS; card through `get_profile_card()` | §8.2; security tests 1 and 4 | Supported ("accessible" defined by D1) |
| FR-009 Provide a preference quiz | `quiz_questions`, `quiz_options` | §8.3 | Supported (content per D8) |
| FR-010 Collect genres, themes, interests | `tag_type` genre, theme, reading\_style; `quiz_option_tags` | §8.3 | Supported |
| FR-011 Validate responses | zod plus `submit_quiz()` required-question check; composite FK | §8.3 | Supported |
| FR-012 Save responses to the account | `quiz_answers`, `user_preferences` | §8.3 | Supported |
| FR-014 Browse books | `books` and Discover pages over the starter catalog | §8.4 | Supported **if the starter catalog is seeded** (D10) |
| FR-015 Show title, author, description, cover | `books` columns; placeholder for missing covers | §8.4 | Supported |
| FR-016 Personalized recommendations | `refresh_recommendations()` reading `user_preferences` | §8.4 | Supported **if books are tagged** (D10) |
| FR-017 Compare preferences with book attributes | Tag overlap between `user_preferences` and `book_tags`; every result shares at least one tag | §8.4 ("at least one preference") | Supported if books are tagged (D10) |
| FR-018 Open book details from results | Book detail route by `books.id` | §8.4 | Supported |
| FR-023 Submit a rating | `posts.rating` 1–5 | §8.5 | Supported |
| FR-024 Write and publish reviews | `posts` with type review; one per user per book | §8.5 | Supported (text optional per D2) |
| FR-025 Show ratings and reviews on the book page | `book_rating_stats()`; reviews query under RLS | §8.5 | Supported (display rules per D4) |
| FR-027 Authenticated community feed | `get_feed()`; Home route requires a session | §8.6 | Supported |
| FR-028 Feed shows reviews and reading updates | `posts` of both types | §8.6 | Supported; creating updates needs FR-041 (§3) |
| FR-029 Identify each post's author | `get_feed()` returns the author card | §8.6 | Supported |
| NFR-002 / NFR-005 Responsive; no noticeable delays | Server rendering; one feed call per page; indexes; `next/image` | Week 9 testing | Supported by design |
| NFR-006 Established authentication | Supabase Auth | — | Supported |
| NFR-007 / NFR-008 Authorization and privacy | RLS, `can_view_profile()`, §6 matrix | Security tests 1–6 | Supported once D1, D4, D5, D12 are approved |

### 7.2 Recommended new P0 requirements (pending approval)

| Proposed requirement | How the design supports it | Result |
| --- | --- | --- |
| FR-020a Save to Want to Read *\[D18\]* | `shelf_entries` | Supported |
| FR-039 Public or private profile *\[D1\]* | `profiles.visibility`; `can_view_profile()` | Supported |
| FR-041 Publish a reading update *\[D3\]* | `posts` (reading\_update); shelf trigger | Supported |
| FR-042 13+ confirmation *\[D15\]* | Sign-up form; `profiles.age_confirmed_at` | Supported |

### 7.3 MVP definition of done (PRD §12)

Every item in the PRD's definition of done maps to rows above. "The application and its architecture are documented" is met by this document together with the migration files. "Authentication and authorization protect user data" is met once the §6.5 tests pass in CI.

P1 features (following, likes, comments, matching, shelf organization) use tables that already exist in the schema, so adding them in weeks 7–8 requires no schema redesign.

## 8. Implementation guardrails

The guardrails keep a student codebase debuggable.

### 8.1 Guardrails (Technical)

1. **Schema only through migrations.** Use the Supabase CLI (`supabase start` locally, migrations in Git, generated TypeScript types). The dashboard is for reading only.
2. **Clear split of logic.** Authorization and data integrity live in SQL. Everything else lives in TypeScript. No new trigger functions beyond the 8 in §5.3 and §12 without updating this document.
3. **RLS in every migration.** A new table ships with RLS enabled, its policies, and a test in the same pull request. Run the Supabase Security Advisor before each release.
4. **Verified identity.** Use `getUser()` on the server. The service-role key exists only in the catalog module's server environment.
5. **Render user text as plain text.** No `dangerouslySetInnerHTML`. Strip provider HTML at import.
6. **Build a vertical slice first.** Sign-up → profile → quiz → recommendations end to end in week 5, before widening features.
7. **Plan for the free tier.** Free projects pause after a week of low activity. Open the dashboard weekly during quiet periods, or upgrade for the evaluation month.

## 9. Review issues resolved in v1.1

All four issues are resolved without adding tables. Book rows describe works and label any edition-derived values as representative. Each preference source has its own column. Quiz answers can be written only through a validating function. Every `SECURITY DEFINER` function follows one hardening checklist and has tests. These are **Technical** changes; §5 reflects them.

### 9.1 Book identity and edition data

**Problem.** A `books` row is an Open Library *work*, but page count and cover come from *editions*. A work can have dozens of editions with different page counts and covers.

**Resolution: the row is the work; edition-derived values are representative and named that way.**

| Field | Level | Source (Open Library search, per work) | How it is used |
| --- | --- | --- | --- |
| `ol_work_id` | Work | `key` (for example /works/OL27482W) | Identity. Reviews, ratings, shelves, and tags all attach to the work, so every edition's readers share one book page. |
| title, authors, first\_published\_year, description, subjects | Work | Work record and search fields | Display and tagging |
| `cover_id` (replaces `cover_url`) | Representative edition | `cover_i`, the cover Open Library itself shows for the work | The URL is built when the page renders (Covers API, size chosen by the UI). A missing value shows a placeholder. |
| `cover_edition_key` | Representative edition | `cover_edition_key` | Records which edition the cover came from; never displayed |
| `page_count_median` (replaces `page_count`) | All editions | `number_of_pages_median` | Shown as "about N pages". **Never used for progress.** |
| ISBN | Edition | — | **Not stored.** Searching by ISBN is not an MVP requirement (FR-019 covers title and author). |

**Why this stays consistent:**

- Reading progress is a percentage (D3), so it means the same thing whatever edition a reader holds. A 300-page paperback and a 450-page hardcover at 50% are both halfway.
- The names `page_count_median` and `cover_edition_key` tell developers these are not exact edition facts, so no feature will treat them as exact.
- Re-importing a work refreshes only these representative fields. `ol_work_id` never changes. If Open Library merges two works, the team merges the duplicate rows by hand (rare; done through the dashboard).
- **Future, additive only:** an `editions` table (edition key, book\_id, ISBN, pages, cover) can be added later, for example for ISBN scanning or page-based progress, without changing any existing foreign key.
- **If D10's test fails and Google Books is used instead:** Google volumes are editions, so `books` would need its own work key (normalized title + first author) plus a mapping of volume IDs. That would change only the `books` table, which is why D10 is the one remaining schema blocker.

Source: [Open Library Search API](https://openlibrary.org/dev/docs/api/search).

### 9.2 User preferences from two sources

**Problem.** In v1.0, `(user_id, tag_id)` was the primary key and `source` held a single value, so a tag that came from both the quiz and a manual edit could only record one of them. Retaking the quiz could then delete an interest the user had added by hand.

**Resolution: one row per user and tag, with a separate column for each source.**

| Column | Type | Rule |
| --- | --- | --- |
| user\_id, tag\_id | uuid, integer | Primary key (unchanged) |
| quiz\_weight | smallint | Not null, default 0, at least 0. How many current quiz answers map to this tag. **Written only by `submit_quiz()`.** |
| is\_manual | boolean | Not null, default false. True when the user added the interest on their profile. |
| updated\_at | timestamptz |  |
| CHECK | — | `quiz_weight > 0 OR is_manual`: a row always has at least one source |

The **effective weight** used by recommendations and matching is `quiz_weight + (1 if is_manual)`, calculated inside those functions. The profile shows each tag once, whatever its sources.

**Quiz-retake transaction (verified and corrected in v1.2)**

You were right that old quiz weights must be cleared before new results are applied. Checking the v1.1 steps also found a second fault. Step 1 set `quiz_weight = 0` on *every* row, which breaks the CHECK (`quiz_weight > 0 OR is_manual`) for quiz-only rows. Postgres CHECK constraints cannot be deferred, so every retake would have failed. The corrected order, all inside `submit_quiz()` as one transaction:

1. **Lock:** take a transaction-level advisory lock keyed on the user, so two quiz submissions by the same user run one after the other.
2. **Remove old quiz-only preferences:** delete the user's rows where `is_manual = false`. This removes every old quiz-derived preference that has no manual flag, including those with positive weights.
3. **Reset quiz weights on manual rows:** set `quiz_weight = 0` on the user's rows where `is_manual = true`. The rows stay, and the CHECK holds because `is_manual` is true.
4. **Apply the new results:** for each tag with a new weight above 0, insert (user, tag, new weight, `is_manual = false`). If the row already exists, which can only be a manual row after steps 2–3, update **only** `quiz_weight` to the new weight.

**Why manual interests are always kept:** step 2 never matches a manual row. Steps 3 and 4 never write `is_manual`. A manual add by the client sets `is_manual = true`, and if it touches the same row at the same moment, Postgres row locking makes it wait and apply afterwards, so it is never lost.

**Why old weights are always replaced:** after step 4, every row's `quiz_weight` equals the new result exactly. Rows with no new result are either deleted (step 2) or left at 0 with their manual flag (step 3).

**Worked example: user E retakes the quiz.** The new results are Z = 2, W = 1, V = 1.

| Tag | Before (quiz\_weight, manual) | After step 2 | After step 3 | After step 4 (final) | Correct because |
| --- | --- | --- | --- | --- | --- |
| X | 2, no | deleted | — | — | Quiz-only and not chosen again: removed |
| V | 3, no | deleted | — | 1, no | Old positive weight 3 replaced by the new 1 |
| Y | 0, yes | 0, yes | 0, yes | 0, yes | Manual only: kept |
| Z | 1, yes | 1, yes | 0, yes | 2, yes | New weight applied; manual flag kept |
| W | — | — | — | 1, no | New quiz tag added |

Test T10 (§9.4) seeds exactly the "Before" column and checks the final column row by row.

**What clients can change.** Column privileges allow clients to insert or upsert only `tag_id` and `is_manual = true`, and to delete rows. `quiz_weight` has no client grant. Removing an interest on the profile deletes the row (both sources), because that is what the user asked for. If they later pick matching quiz answers, the quiz part comes back.

### 9.3 Enforcing single-choice and multiple-choice answers

**Resolution: the rules live in the question data, and the only way to write answers is a function that checks them.**

**Schema (§5 table 5):** `quiz_questions` replaces `is_required` with `min_selections` and `max_selections`:

| Rule | Enforced by |
| --- | --- |
| `min_selections` ≥ 0; `max_selections` is null (no limit) or ≥ greatest(min, 1) | CHECK |
| `single_choice` ⇒ `max_selections = 1` | CHECK |
| `multi_choice` ⇒ `max_selections` is null or ≥ 2 | CHECK |
| A question is required exactly when `min_selections ≥ 1` | One source of truth, with no separate flag |
| An answer's option belongs to the answer's question | Composite FK (option\_id, question\_id) → quiz\_options (id, question\_id) |
| The same option cannot be chosen twice | Primary key (user\_id, option\_id) |

**Write path.** Clients have **no** INSERT, UPDATE, or DELETE privilege on `quiz_answers`. The only way to write answers is `submit_quiz(option_ids)`, which checks everything before writing anything:

1. The caller is signed in (`auth.uid()` is not null).
2. The array is not null, has 100 entries or fewer, and contains no duplicates.
3. Every option exists and belongs to an active question.
4. For every active question, the number of chosen options is between `min_selections` and `max_selections`. This catches two options on a single-choice question, and a required question with no answer.
5. Any failure raises an error naming the question, and nothing is changed. On success, the function replaces the answers, rebuilds preferences (§9.2), refreshes recommendations, and sets `onboarding_completed_at`.

**Application layer (user experience, not security).** Single-choice questions render as radio buttons. Multiple-choice questions render as checkboxes that disable once the maximum is reached. A zod schema built from the same min and max values shows inline messages before submission (FR-011). If the two layers ever disagree, the database check wins.

### 9.4 Security review of database functions

**Two schemas.** `public` is exposed through Supabase's Data API, so it holds only functions that clients are meant to call. A `private` schema, **not** exposed, holds helper and trigger functions. Authenticated users get USAGE on `private` only so that RLS policies can call `private.can_view_profile()`. Without this split, a direct call to `can_view_profile(someone)` would reveal whether that person has blocked you.

**Function inventory**

| Function | Mode | Why this mode | Callable by clients | EXECUTE granted to |
| --- | --- | --- | --- | --- |
| `private.can_view_profile(owner)` | DEFINER, STABLE | Reads profiles, follows, and blocks without RLS recursion; returns only true or false | No (schema not exposed) | authenticated (for policies) |
| `public.get_profile_card(username)` | DEFINER, STABLE | Must show the card of a private profile; returns only card columns | Yes | authenticated |
| `public.book_rating_stats(book_ids)` | DEFINER, STABLE | Aggregates ratings the caller cannot read; returns aggregates only, above the threshold (D4, D4a) | Yes | authenticated |
| `public.submit_quiz(option_ids)` | DEFINER | The only writer of `quiz_answers` and `quiz_weight` | Yes | authenticated |
| `public.refresh_recommendations()` | DEFINER | Recommendations have no client write grant; takes no parameters | Yes | authenticated |
| `private.rebuild_recommendations(uid)` | DEFINER | Shared worker for the two functions above; takes a user ID, so it is not callable by clients | No | none (definer callers only) |
| `public.suggest_readers(limit)` | DEFINER, STABLE | Must leave out users who blocked the caller, which RLS hides; returns cards and shared tags only | Yes | authenticated |
| `private.handle_new_user()` | DEFINER, trigger | Inserts the profile from sign-up; reads only username, display name, and the age flag from the metadata | No | none |
| `private.set_follow_status()` | DEFINER, trigger | Reads the followee's visibility, which a non-follower cannot read; rejects follows across a block | No | none |
| `private.bump_post_counters()` | DEFINER, trigger | Updates counter columns that clients cannot write | No | none |
| `public.get_feed(cursor, limit)` | INVOKER, STABLE | RLS applies as usual | Yes | authenticated |
| `private.set_updated_at()`, `private.sync_shelf_from_update()`, `private.accept_pending_on_public()`, `private.remove_follows_on_block()` | INVOKER, triggers | Each acts only on rows the user may already change | No | none |

**Hardening checklist, applied to every DEFINER function**

1. `SET search_path = ''` in the function definition.
2. Every table, type, and function name is fully qualified: `public.profiles`, `private.can_view_profile`, `auth.uid()`, and `extensions.citext`. On Supabase, extensions such as citext live in the `extensions` schema, so the type must be qualified too.
3. Default privileges are changed so new functions are **not** executable by PUBLIC, anon, or authenticated. Each function then gets `REVOKE EXECUTE … FROM PUBLIC, anon, authenticated` and an explicit GRANT only where the table above lists one.
4. The caller's identity comes only from `auth.uid()`. If it is null, the function raises an error. No client-callable function accepts a user ID.
5. Return types are explicit (`RETURNS TABLE (…)` with named columns), never a whole table row type that would expose columns added later.
6. Inputs are bounded: array length 100 or less, limit between 1 and 50, and nulls rejected.
7. No dynamic SQL (`EXECUTE`).
8. Functions are owned by the migration role. anon and authenticated have no CREATE privilege on `public` or `private`.

**Tests.** These are pgTAP or SQL scripts that run as the `authenticated` role with JWT claims set for each user. Seed users: **A** public, **B** private, **C** an accepted follower of B, **D** blocked by A, **E** a user with both manual and quiz preferences.

| # | Test | Expected |
| --- | --- | --- |
| T1 | Catalog check: every function with `prosecdef` has `search_path=''` in `proconfig` | Zero exceptions |
| T2 | Catalog check: no function in `public` or `private` is executable by anon; trigger functions are not executable by authenticated | Zero exceptions |
| T3 | Call `can_view_profile` through the Data API | Not found or permission denied |
| T4 | A calls `get_profile_card('b')` | Card columns only; the result type has no bio column |
| T5 | A creates a temporary table named `profiles`, then calls `get_profile_card` | Result unaffected (search\_path is pinned) |
| T6 | A calls `book_rating_stats` for a book rated by B and one other user | No average and no exact count (D4, D4a) |
| T7 | A calls `submit_quiz` | Only A's rows change; row counts for B through E unchanged |
| T8 | `submit_quiz` with two options on a single-choice question; with a required question missing; with an option from an inactive question; with a duplicate | Error each time; A's earlier answers unchanged |
| T9 | A inserts directly into `quiz_answers` or `recommendations`, updates `user_preferences.quiz_weight`, or updates `posts.like_count` | Permission denied |
| T10 | E retakes the quiz with the §9.2 worked example (Before column, new results Z = 2, W = 1, V = 1) | Final rows match the example exactly: X removed, V replaced (3 → 1), Y kept, Z = 2 with its manual flag, W added; no CHECK violation |
| T11 | A calls `refresh_recommendations()` | Only A's recommendation rows change |
| T12 | A calls `suggest_readers()` | Never returns A, B (private), D (blocked by A), or anyone who blocked A; no bio or preference list beyond shared tags |
| T13 | A inserts a follow of B with status `accepted`; A then updates it to accepted; D tries to follow A | Stored as pending; update denied; D's follow rejected |
| T14 | Sign-up with extra metadata (`visibility`, `id`) or without the age confirmation | Extra keys ignored; sign-up without the age confirmation fails |
| T15 | A, C, and D each call `get_feed()` | C sees B's posts; A and D do not; D sees none of A's posts |
| T16 | anon calls any RPC or reads any table | Permission denied or zero rows |

Tests T17–T24 (decision coverage, private review visibility, blocked profile cards, Blocked list limits, like identities) are listed in §5.5. **Inventory changes since v1.2:** `get_profile_card()` returns no row when either user has blocked the other. `public.get_blocked_users()` is added (DEFINER, STABLE, no parameters, EXECUTE for authenticated) under the same hardening checklist, with an explicit five-column return type (§5.3).

**Sign-off additions (§12):** `get_comments()` and `get_follow_list()` follow the same hardening checklist. Neither takes a user ID, and both return only username, display name, and avatar for any person. Tests T25–T30 are in §12.8.

## 10. Readiness checklist and remaining blockers

The schema is final except for the `books` table, which waits on the D10 provider test. Implementation has two gates: that test passing, and your review of the final schema (§5, with decision coverage in §5.5).

### 10.1 Readiness checklist

**Done (owner rulings 3 Dec 2026)**

- [x] All 11 pre-implementation decisions settled (10 approved, D10 conditional)
- [x] Follow-ups D3a and D4a approved
- [x] The four §9 fixes approved; the retake transaction corrected and verified (§9.2)
- [x] D10 pass criteria approved and the test defined (§11)
- [x] Every approved decision mapped to the schema (§5.5); one gap found and fixed

**Gate 1: finalize the schema**

- [ ] Write the tag vocabulary (its 8 quiz genres set the 40 typical titles), fix the 50-title list, then run the D10 provider test and record results in §11.5
- [ ] Result passes: the `books` table is final as written. Result fails: revise only `books` (§9.1) and return it for review.

**Gate 2: owner approval to start implementation**

- [ ] Owner reviews §5 and §5.5 and confirms every approved decision is reflected

**Before or alongside the first migration**

- [ ] Apply the approved PRD and user story changes (§3)
- [ ] Create the Supabase development and production projects; set up the CLI and local stack
- [ ] Write the seed script for users A–E, including the §9.2 worked example for E
- [ ] Write tests T1–T30 to run in CI with the first migration
- [ ] Draft the onboarding privacy text (visibility, public avatars, public comments)

**Before the related sprint**

- [ ] Week 3: D17 (landing page)
- [ ] Week 4–5: tag vocabulary (30–40 tags); starter catalog imported and tagged once D10 passes
- [ ] Week 5: D8 (quiz length and skipping) and D9 (recommendations)
- [ ] Week 7: D14 (comments) and D19 (pending requests)
- [ ] Week 8–9: D6 (matching) and D16 (account deletion)

### 10.2 What still prevents finalizing the schema

| Item | Why it blocks | What closes it | Tables affected |
| --- | --- | --- | --- |
| D10 provider test | Confirms that Open Library work IDs can identify books reliably | At least 45 of 50 titles resolve automatically to the correct work, and at least 40 of 50 have a cover (§11) | `books` only |

Nothing else blocks the schema. Rulings R2–R9 are applied (§12). D6, D8, D9, D14, D17, and D19 are approved, and D16 is deferred to P1 (3 Dec 2026). None of them changes a table. The §12.7 merge procedure must be rehearsed (T30) before the starter catalog import.

This document contains no migrations or application code.

## 11. D10 provider test: protocol and results

The test passes when the import procedure picks the **correct, human-verified Open Library work** for at least 45 of 50 representative titles, and a cover is available for at least 40 of 50. Status: **not yet run**.

### 11.1 What counts as correct resolution (approved definition)

A title counts as resolved only when the work chosen by the import procedure is **the same work a team member verified before the test ran**. Getting a search result does not count.

- **Verified work (ground truth).** Before running anything, a team member finds each book on openlibrary.org and records its work key. They confirm the title, primary author, and original publication year, and that the work is the book itself, not a study guide, summary, box set, anthology, or adaptation.
- **Resolver.** The test uses the same rule the import will use: the deterministic selection rule in §11.1a, the same version the import will use. Testing a different procedure would prove nothing about the real one.
- **Duplicates.** Open Library sometimes has more than one work record for the same book. In that case the team designates one as canonical before the test: the record with the most editions. Picking the canonical record counts as correct, with the duplicate noted. Picking another record counts as a mismatch.

Every title ends in exactly one of three **paths**: *Automatic* (the resolver selected a work), *Manual review* (no confident match), or *Failed*. The path counts always add up to 50.

| Path | Outcome | Counts toward 45 correct? | Counts toward 40 covers? | Meaning |
| --- | --- | --- | --- | --- |
| Automatic | Correct | Yes | Yes, if the cover is available | The selected work equals the verified work |
| Automatic | Correct, duplicate exists | Yes | Yes, if the cover is available | The canonical work was selected; another record for the same book exists (record its key) |
| Automatic | Wrong work | No; **failure** | No | A different book was imported automatically: same title by another author, a study guide, an omnibus, an adaptation. The most serious outcome; each case is reviewed. |
| Automatic | Duplicate split | No; **failure** | No | A non-canonical duplicate record was selected automatically |
| Manual review | Correct work in candidates | No | No | No confident match. A reviewer could pick the right work from the candidates. Reported separately. |
| Manual review | Correct work not in candidates | No | No | No confident match, and the right work was not among the candidates |
| Failed | No candidate passed | No | No | No candidate passed the author gate or the title classes |
| Failed | Ambiguous ground truth | No | No | The team could not designate a single verified work; flag it for the catalog rules |

### 11.1a Resolver selection rule (approved 3 Dec 2026; D10 thresholds unchanged)

The resolver picks a work by checking **title and primary author together**, using publication year as a secondary signal. It is deterministic: the same inputs and the same Open Library data always give the same choice. It runs only for title-based imports, meaning the starter catalog and this test. When a user opens or saves an external search result, they have already chosen a specific work, so no resolution step runs.

**Inputs per title:** the title as commonly known in English, the primary author, and the original publication year. The year is recorded for every starter catalog title.

1. **Normalize.** Input and candidate strings are normalized the same way: Unicode normalization, accents removed, lowercase, "&" changed to "and", punctuation removed, spaces collapsed, and a leading "the", "a", or "an" dropped. Titles are split at the first colon or spaced dash into a main title and a subtitle. Series markers such as "(Book 2)" or "#2" are left out of the comparison. Author names are rewritten as given name then surname ("Tolkien, J.R.R." becomes "j r r tolkien"); the comparison key is the surname plus the first initial.
2. **Retrieve.** One search by title and author, returning up to 20 works with their key, title, authors, first publication year, edition count, cover, and edition titles. If that returns nothing, one fallback search by title only. The queries are the same, in the same order, on every run.
3. **Author gate (identical titles by different authors).** A candidate stays only if one of its authors has the same surname as the input and a compatible first initial. The primary author may be any listed author on the work, which covers co-authors listed in a different order. For transliterated names (Dostoevsky, Dostoyevsky), a surname similarity of 0.90 or more (Jaro-Winkler) counts as a match, and the log notes it.
4. **Title class (similar titles, subtitles, translations).** The input main title is compared with the work's title *and* with the titles of its editions, so an English input can match a work whose main record uses the original-language title.
   - **Class A, exact:** the normalized main titles are equal.
   - **Class B, subtitle variant:** one side's full title (with subtitle) equals the other side's main title.
   - **Class C, close:** word-set similarity of 0.90 or more.
   - **Otherwise excluded.** "Dune" therefore never matches "Dune Messiah" (similarity 0.67). Titles marked as a summary, study guide, analysis, workbook, box set, collection, or omnibus are excluded unless the input title has the same marker.
5. **Year signal.** When an input year exists: **Match** if the candidate's first publication year is within 2 years; **Conflict** if it differs by more than 10; otherwise **Neutral**. A Conflict lowers the ranking but does not exclude by itself, because Open Library's earliest year can be a reprint or simply wrong.
6. **Rank, in this fixed order:** title class (A, then B, then C) → year signal (Match, then Neutral or missing, then Conflict) → more editions first (the canonical record) → lowest work key number, as a final tie-break so the choice is always the same.
7. **Confidence condition (approved 3 Dec 2026).** A work is selected automatically only when the top candidate is Class A or B and its year signal is not Conflict. If another candidate ties on class and year, the two are treated as possible duplicates. The one with more editions is selected, and the row is flagged for the reviewer. Anything else is **no confident match**: the resolver never imports its best guess. The title goes to the manual review queue and is counted in the *Manual review* path (§11.1), never as a correct resolution.

**Same logic in the test and the import.** The resolver is one module with a versioned configuration (normalization rules, thresholds, marker list). The test records that version and the date, and the starter catalog import must use the same version. Each test row logs all candidates considered and the rule that decided, and nobody adjusts results by hand during the run. A change to the rule after the test means running the test again.

### 11.2 Choosing the 50 titles

The list is fixed before the test runs and is not changed after results come in.

- **40 typical titles:** 5 from each of 8 quiz genres (the genres come from the tag vocabulary, which must exist before the test), mixing well-known and less-known books.
- **10 hard cases** (mix approved 3 Dec 2026), because they show where a resolver breaks: 3 identical titles by different authors, 2 later entries in a series, 2 translated works, 1 book often listed with different subtitles, 1 author whose name appears in different formats (initials, surname first, or transliterated), and 1 book published in the last two years.

### 11.3 Procedure

1. Record the ground truth for all 50 titles (verified work key, canonical choice for duplicates).
2. Run the resolver for each title and record the work key it returns.
3. **Cover check:** the selected work has a cover ID, *and* the medium-size image loads and is not a placeholder.
4. Record the metadata quality fields listed in §11.5.
5. Set each title's outcome using the §11.1 categories.
6. A second person spot-checks 10 randomly chosen rows; any disagreement is settled before the totals are counted.

### 11.4 Pass rule (approved 3 Dec 2026)

| Criterion | Threshold (unchanged) | What counts |
| --- | --- | --- |
| Correct work resolutions | At least 45 of 50 (90%) | Automatic path, Correct or Correct with duplicate. Manual-review and failed titles never count, even if a reviewer later finds the right work. |
| Covers available | At least 40 of 50 (80%) | Correctly resolved titles whose selected work has a working cover. Every other title counts as having no cover. |

**Not pass/fail.** Description, page-count median, subject mapping, author accuracy, and publication year are measured and reported only. Earlier drafts proposed thresholds for them, but those were not approved. Their results tell us how much manual tagging and cleanup the starter catalog will need.

**If the test fails:** record the failure categories, revise only the `books` table and import rules (§9.1, Google Books fallback), and return them for review.

### 11.5 Results summary

| Metric | Threshold | Result | Pass? |
| --- | --- | --- | --- |
| Correct work resolutions (Automatic, correct) | ≥ 45 of 50 |  |  |
| Covers on correctly resolved works | ≥ 40 of 50 |  |  |
| **Automatic resolution accuracy** = automatic correct ÷ all automatic selections | Reported only |  | — |
| Automatic selections (of 50) | Reported only |  | — |
| Automatic wrong selections (wrong work + duplicate split); each reviewed | Reported only |  | — |
| **Manual-review cases** (of 50), and how many had the correct work among the candidates | Reported only |  | — |
| Failed (no candidate passed / ambiguous ground truth) | Reported only |  | — |
| Check: automatic + manual review + failed = 50 | Must hold |  | — |
| Description present (on the verified work) | Reported only |  | — |
| Page-count median present | Reported only |  | — |
| Subjects map to at least one genre tag | Reported only |  | — |
| Author name correct | Reported only |  | — |
| First publication year correct | Reported only |  | — |
| Duplicate work records found | Reported only |  | — |

Metadata quality is measured on each title's *verified* work, so it describes Open Library's data whatever the resolver chose.

### 11.6 Results log

One row per title. **Metadata issues:** list any of missing description, missing page median, unmapped subjects, wrong author, wrong year. **Notes:** the rule that decided (title class, year signal, tie-break), duplicate keys, what the wrong work actually was, or why the title was ambiguous.

| # | Title / author | Genre or hard case | Verified work key | Returned work key | Path and outcome | Cover | Metadata issues | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 |  | Genre 1 |  |  |  |  |  |  |
| 2 |  | Genre 1 |  |  |  |  |  |  |
| 3 |  | Genre 1 |  |  |  |  |  |  |
| 4 |  | Genre 1 |  |  |  |  |  |  |
| 5 |  | Genre 1 |  |  |  |  |  |  |
| 6 |  | Genre 2 |  |  |  |  |  |  |
| 7 |  | Genre 2 |  |  |  |  |  |  |
| 8 |  | Genre 2 |  |  |  |  |  |  |
| 9 |  | Genre 2 |  |  |  |  |  |  |
| 10 |  | Genre 2 |  |  |  |  |  |  |
| 11 |  | Genre 3 |  |  |  |  |  |  |
| 12 |  | Genre 3 |  |  |  |  |  |  |
| 13 |  | Genre 3 |  |  |  |  |  |  |
| 14 |  | Genre 3 |  |  |  |  |  |  |
| 15 |  | Genre 3 |  |  |  |  |  |  |
| 16 |  | Genre 4 |  |  |  |  |  |  |
| 17 |  | Genre 4 |  |  |  |  |  |  |
| 18 |  | Genre 4 |  |  |  |  |  |  |
| 19 |  | Genre 4 |  |  |  |  |  |  |
| 20 |  | Genre 4 |  |  |  |  |  |  |
| 21 |  | Genre 5 |  |  |  |  |  |  |
| 22 |  | Genre 5 |  |  |  |  |  |  |
| 23 |  | Genre 5 |  |  |  |  |  |  |
| 24 |  | Genre 5 |  |  |  |  |  |  |
| 25 |  | Genre 5 |  |  |  |  |  |  |
| 26 |  | Genre 6 |  |  |  |  |  |  |
| 27 |  | Genre 6 |  |  |  |  |  |  |
| 28 |  | Genre 6 |  |  |  |  |  |  |
| 29 |  | Genre 6 |  |  |  |  |  |  |
| 30 |  | Genre 6 |  |  |  |  |  |  |
| 31 |  | Genre 7 |  |  |  |  |  |  |
| 32 |  | Genre 7 |  |  |  |  |  |  |
| 33 |  | Genre 7 |  |  |  |  |  |  |
| 34 |  | Genre 7 |  |  |  |  |  |  |
| 35 |  | Genre 7 |  |  |  |  |  |  |
| 36 |  | Genre 8 |  |  |  |  |  |  |
| 37 |  | Genre 8 |  |  |  |  |  |  |
| 38 |  | Genre 8 |  |  |  |  |  |  |
| 39 |  | Genre 8 |  |  |  |  |  |  |
| 40 |  | Genre 8 |  |  |  |  |  |  |
| 41 |  | Identical title, different author |  |  |  |  |  |  |
| 42 |  | Identical title, different author |  |  |  |  |  |  |
| 43 |  | Identical title, different author |  |  |  |  |  |  |
| 44 |  | Later series entry |  |  |  |  |  |  |
| 45 |  | Later series entry |  |  |  |  |  |  |
| 46 |  | Translated work |  |  |  |  |  |  |
| 47 |  | Translated work |  |  |  |  |  |  |
| 48 |  | Subtitle variant |  |  |  |  |  |  |
| 49 |  | Alternate author-name format |  |  |  |  |  |  |
| 50 |  | Recent (last two years) |  |  |  |  |  |  |

## 12. Schema sign-off rulings R2–R9 (3 Dec 2026)

All six gaps are resolved and both recommendations are approved, **without adding, removing, or re-linking any table or column**. The changes are:

- two read functions
- one trigger function
- one foreign key delete rule
- one CHECK constraint plus NOT NULL on `book_tags.source`
- two indexes
- column grants on `profiles`
- a narrower `follows` read policy

R2b and R9a were approved on 3 Dec 2026. The schema was formally Approved with Conditions the same day (see the Schema Sign-Off Package).

### 12.1 R2: private comment authors and follower lists

**Comments.** `public.get_comments(post_id, cursor, limit)` is DEFINER and STABLE, with EXECUTE for authenticated.

1. It returns nothing if the caller cannot view the post's author (`can_view_profile` is false, including any block).
2. It returns only comments whose author has no block with the caller in either direction, oldest first, with keyset pagination.
3. Each comment includes only `comment_id`, `body`, `created_at`, `updated_at`, `author_username`, `author_display_name`, `author_avatar_path`, `is_own`, and `can_delete` (true for the comment's author or the post's author). There is no author ID, bio, visibility, count, or preference data.

The `profiles` SELECT policy is **not** widened.

**Follower and following lists.** `public.get_follow_list(username, list_kind, cursor, limit)` is DEFINER and STABLE, with EXECUTE for authenticated. `list_kind` is one of `followers`, `following`, or `requests`.

- **The list owner's privacy setting controls access.** A list is returned only when `can_view_profile(list owner)` is true: the caller is the owner, the owner is public, or the caller is an accepted follower, and there is no block in either direction. Otherwise the function returns nothing. The counts stay on the card (D1).
- **`requests`** returns pending requesters, only when the list owner is the caller.
- **`followers` and `following`** contain only accepted follows. Each entry has only `username`, `display_name`, and `avatar_path`.
- **Blocks** are preserved in both directions: an entry whose user has a block with the caller is left out.
- **Private users in someone else's list (R2b; approved 3 Dec 2026):** a private user is listed only when the caller is that user or one of their accepted followers. Otherwise they are left out of the list but still counted. The alternative is to show them with the same three fields as any card, since D1 already makes cards public, but that reveals whom a private user follows. Either choice is function logic only.
- **`follows` SELECT is narrowed** to rows where the caller is the follower or the followee. Every third-party list goes through this function.

### 12.2 R3: `books.search_vector` (verified)

Tested on 3 Dec 2026 on **PostgreSQL 16.15**:

- `array_to_string` is marked STABLE (`provolatile = 's'`).
- A stored generated column over `title` and `array_to_string(authors, ' ')` is rejected with "generation expression is not immutable".
- A generated column over the title alone would work, but it would break author search (FR-019).

**Ruling applied: maintain the column with a trigger.** `private.set_books_search_vector()` is INVOKER (books are written only by the service role). It runs BEFORE INSERT OR UPDATE OF `title`, `authors` ON `books` and sets:

`search_vector = setweight(to_tsvector('pg_catalog.english', title), 'A') || setweight(to_tsvector('pg_catalog.simple', array_to_string(authors, ' ')), 'B')`

In the same test, the trigger filled the column on insert, rebuilt it when `authors` changed, and stemmed the title in English. The column stays `search_vector tsvector`, now not generated, and its GIN index is unchanged. The Supabase project's Postgres major version is set when the project is created. The trigger does not depend on that version, but T29 must be re-run on it.

### 12.3 R4: quiz answers

The composite FK (`option_id`, `question_id`) → `quiz_options` (`id`, `question_id`) is **ON DELETE RESTRICT**. An option with saved answers cannot be deleted; it is retired with `is_active = false`. One consequence: because `quiz_options` → `quiz_questions` stays CASCADE, deleting a question whose options have answers also fails. Questions are retired the same way.

### 12.4 R5: profile columns

The client UPDATE grant on `profiles` covers only `username`, `display_name`, `bio`, `avatar_path`, and `visibility`. No client can write the other columns:

- `id`, `age_confirmed_at`: set by `handle_new_user()`.
- `onboarding_completed_at`: set only by `submit_quiz()` (DEFINER).
- `created_at`: default `now()`.
- `updated_at`: set by the `set_updated_at()` trigger.

Clients have no INSERT or DELETE on `profiles`.

### 12.5 R6 and R7: shelf statuses and book tag sources

**Shelf statuses.** The design specifies exactly three statuses anywhere: `want_to_read`, `currently_reading`, `read` (PRD FR-021; SDD §5). No other status exists in the design. The `shelf_status` enum enforces them, and any other value is rejected.

- Owners may set any of the three directly; that policy is unchanged.
- "Save" in Discover sets `want_to_read` (D18).
- A started or progress update sets `currently_reading`, including from `read` (D3, D3a).
- A finished update sets `read`.

**Book tag sources.** The design names exactly two: `curated` and `subject_suggested` (SDD §5, D10). They are enforced with `CHECK (source IN ('curated', 'subject_suggested'))` plus NOT NULL, because a CHECK alone still allows null. No other source is added.

### 12.6 R8: indexes (approved)

- `blocks (blocked_id, blocker_id)`: the reverse lookup for block checks in both directions.
- `user_preferences (tag_id, user_id)`: the tag-overlap join in `suggest_readers()`.

### 12.7 R9: duplicate-work merge procedure (required before the starter catalog import)

**S** is the surviving canonical record (the one with more editions). **X** is the duplicate. The service role runs the whole procedure as one transaction, after a database backup.

1. **Confirm and record.** Two people confirm that S and X are the same work. Export every row that references X, and every S row that conflicts with one, to a merge log, so both original records are preserved kept in the repository: `posts`, the `comments` and `post_likes` on those posts, `shelf_entries`, `book_tags`, and `recommendations`.
2. **Lock** both `books` rows.
3. **Tags.** Add each of X's tags that S lacks. If either side is `curated`, the kept source is `curated`.
4. **Reading updates.** Point X's reading-update posts at S. No constraint can conflict.
5. **Reviews.** If the reviewer has no review on S, point the review at S. If they have reviews on both, apply the R9a rule below. Comments move to the kept review; likes move except where they would duplicate; the other review and its remaining rows are archived in the merge log and then deleted. Then **recompute** `like_count` and `comment_count` on every kept review, because the counter trigger does not run when rows are re-pointed.
6. **Shelves.** If the user has no entry on S, point the entry at S. If they have entries on both, apply R9a and archive the other entry in the log.
7. **Recommendations.** Delete X's cached rows.
8. **Verify before committing.** No rows may still reference X in `posts`, `shelf_entries`, `book_tags`, or `recommendations`. Every exported row must be either present under S or archived as a conflict. Any mismatch rolls back the whole transaction.
9. **Delete X.** RESTRICT on `posts.book_id` guarantees no review is lost, and no shelf or tag rows remain to cascade.
10. **Prevent re-import.** Add X's work ID → S to the resolver's redirect list, which is versioned configuration in the repository next to the resolver rules. Every import, including user-opened results, checks this list. No table is needed.
11. **Rebuild recommendations** for the affected users.

Ratings live on reviews, so `book_rating_stats()` reflects the merge immediately: one rating per user on S.

**R9a (approved 3 Dec 2026):** when one user has rows on both records, keep the **more recently updated** review and shelf entry, because they reflect the user's current opinion and status. The other is archived in the merge log, not silently discarded. The alternative is to keep the older review (the original date). This is procedure only; no schema change.

### 12.8 New tests T25–T30

| # | Test | Expected |
| --- | --- | --- |
| T25 | B (private) comments on A's public post. E (not B's follower) calls `get_comments`. D (blocked by A) calls it. Then B blocks E, and both call it again. | E gets B's comment with only the nine listed fields: no author ID, bio, or visibility. D gets nothing. After the block, neither B nor E sees the other's comments. |
| T26 | `get_follow_list`: E reads B's followers; C reads them; E and C read A's followers, which include B; A and D read each other's lists; E asks for A's `requests`; E selects directly from `follows`. | E gets nothing for B's list; C gets entries with three fields. B is hidden from E but shown to C in A's list (R2b default). A and D are excluded from each other's results. E's `requests` call returns nothing. A direct SELECT returns only rows involving E. |
| T27 | A updates `onboarding_completed_at`, `created_at`, `updated_at`, and `age_confirmed_at`, then `display_name` | All four rejected; `display_name` succeeds and `updated_at` changes through the trigger |
| T28 | Delete an answered quiz option; insert into `book_tags` with source `manual` and with null; set a shelf status outside the enum | RESTRICT error with the answers intact; both inserts rejected; the status is rejected |
| T29 | Insert a book; change its `authors`; search by the new author name and by a stemmed title word, on the project's Postgres version | Both found |
| T30 | Merge rehearsal on a seeded pair: one user with reviews on both records (with comments and likes), one with shelf entries on both, an update on X, and tags on both | X is deleted and nothing references it. The kept review has the moved comments and recomputed counts. Conflict losers are in the log. `book_rating_stats(S)` counts one rating per user. Re-importing X's work ID resolves to S. |

### 12.9 Decision coverage additions

| Ruling | Where it is reflected | Tests |
| --- | --- | --- |
| R2 | `get_comments()`, `get_follow_list()`, narrowed `follows` SELECT; `profiles` SELECT unchanged | T25, T26 |
| R3 | `private.set_books_search_vector()`; `books.search_vector` not generated | T29 |
| R4 | `quiz_answers` composite FK ON DELETE RESTRICT | T28 |
| R5 | `profiles` UPDATE column grant | T27 |
| R6 | `shelf_status` enum (3 values); owner policy; `sync_shelf_from_update()` | T18, T28 |
| R7 | `book_tags.source` NOT NULL + CHECK | T28 |
| R8 | Two indexes | Checked with EXPLAIN on seeded data |
| R9 | Procedure §12.7; resolver redirect list | T30 |

## 13. Final schema and security summary (v1.5)

The final schema has 16 tables, 12 SQL functions, and 8 trigger functions, with RLS on every table. No decision in v1.5 changed a table, column, or relationship. Full column definitions are in §5 and §12; full policies are in §6.3 and the Sign-Off Package §3.

### 13.1 Tables and relationships

| Table | Primary key | Foreign keys (on delete) | Key constraints |
| --- | --- | --- | --- |
| `profiles` | `id` | → auth.users (CASCADE) | `username` unique, 3–30 of \[a-z0-9\_\]; `visibility` default public; `age_confirmed_at` not null |
| `books` | `id` | — | Core only. `ol_work_id` (unique), `cover_id`, `cover_edition_key`, `page_count_median` **conditional on D10** |
| `tags` | `id` | — | `slug` unique; (`tag_type`, `name`) unique |
| `book_tags` | (`book_id`, `tag_id`) | → books, tags (CASCADE) | `source` NOT NULL, IN (`curated`, `subject_suggested`) |
| `quiz_questions` | `id` | — | min/max selection CHECKs; single choice ⇒ max 1 |
| `quiz_options` | `id` | → quiz\_questions (CASCADE) | unique (`id`, `question_id`) |
| `quiz_option_tags` | (`option_id`, `tag_id`) | → quiz\_options, tags (CASCADE) | — |
| `quiz_answers` | (`user_id`, `option_id`) | → profiles (CASCADE); (`option_id`, `question_id`) → quiz\_options (**RESTRICT**) | — |
| `user_preferences` | (`user_id`, `tag_id`) | → profiles, tags (CASCADE) | `quiz_weight` ≥ 0; `quiz_weight > 0 OR is_manual` |
| `shelf_entries` | (`user_id`, `book_id`) | → profiles, books (CASCADE) | `status` enum: want\_to\_read, currently\_reading, read |
| `posts` | `id` | → profiles (CASCADE); → books (**RESTRICT**) | Review/update CHECKs; one review per user per book |
| `post_likes` | (`post_id`, `user_id`) | → posts, profiles (CASCADE) | — |
| `comments` | `id` | → posts, profiles (CASCADE) | `body` 1–1,000; flat (D14) |
| `follows` | (`follower_id`, `followee_id`) | → profiles ×2 (CASCADE) | no self-follow; `status` set by trigger |
| `blocks` | (`blocker_id`, `blocked_id`) | → profiles ×2 (CASCADE) | no self-block |
| `recommendations` | (`user_id`, `book_id`) | → profiles, books (CASCADE) | top 10 per user (D9) |

**Indexes beyond the keys:**

- `books`: GIN on `search_vector`, trigram on `title`.
- `book_tags`: (`tag_id`, `book_id`).
- `posts`: one review per user per book (partial unique); (`created_at` desc, `id` desc) for the feed; (`author_id`, `created_at` desc); (`book_id`) for reviews.
- `comments`: (`post_id`, `created_at`).
- `follows`: (`followee_id`, `status`).
- `blocks`: (`blocked_id`, `blocker_id`).
- `user_preferences`: (`tag_id`, `user_id`).

### 13.2 RLS summary

- **anon:** no access to any table or function.
- **Owner-only reads:** `quiz_answers`, `recommendations`, own `post_likes`, own `blocks`, and `follows` rows involving the caller.
- **Visibility-gated reads (`can_view_profile`):** `profiles`, `user_preferences`, `shelf_entries`, `posts`. Comments require a visible post and no block with the comment's author.
- **Writes:** owner-only, with column grants. Clients cannot write `quiz_answers`, `recommendations`, `quiz_weight`, counters, `post_type`, `book_id`, `onboarding_completed_at`, or any timestamp.
- **Reference tables:** read-only for clients; written by the service role.

### 13.3 Database functions

| Function | Mode | EXECUTE | Purpose |
| --- | --- | --- | --- |
| `private.can_view_profile` | DEFINER, STABLE | authenticated (policies only; not API-exposed) | Visibility rule |
| `private.has_block_with` | DEFINER, STABLE | authenticated (policies only; not API-exposed) | Block check for comments and lists |
| `private.rebuild_recommendations` | DEFINER | none | Recommendation worker |
| `public.get_profile_card` | DEFINER, STABLE | authenticated | Card; nothing across a block |
| `public.get_feed` | INVOKER, STABLE | authenticated | Chronological feed, keyset pagination |
| `public.submit_quiz` | DEFINER | authenticated | Validate quiz, rebuild preferences and recommendations |
| `public.refresh_recommendations` | DEFINER | authenticated | Caller's top 10 |
| `public.suggest_readers` | DEFINER, STABLE | authenticated | Matches with shared tags; no private or blocked users (D6) |
| `public.book_rating_stats` | DEFINER, STABLE | authenticated | Anonymous count and average, hidden below 3 |
| `public.get_blocked_users` | DEFINER, STABLE | authenticated | Blocked list (5 fields) |
| `public.get_comments` | DEFINER, STABLE | authenticated | Comments with card-limited authors |
| `public.get_follow_list` | DEFINER, STABLE | authenticated | Follower, following, and request lists (R2b) |

Trigger functions, all in `private` and executable by no client: `handle_new_user`, `set_updated_at`, `set_books_search_vector`, `set_follow_status`, `bump_post_counters`, `sync_shelf_from_update`, `remove_follows_on_block`, and `accept_pending_on_public` (D19, approved; **needs a follow-up migration**).

### 13.4 Account deletion (D16, deferred to P1): expected behavior and data handling

When it is built, deleting an account must do the following:

1. Be started by the signed-in user from settings and confirmed by typing their username. It is immediate and cannot be undone.
2. Run server-side with the service role. The steps are: delete the user's files under `avatars/{user id}/` (Storage does not cascade), then delete the `auth.users` row.
3. Rely on the existing cascades to remove the profile, preferences, quiz answers, shelves, posts, the comments and likes on those posts, the user's comments and likes elsewhere (counters are decremented by trigger), follows, blocks in both directions, and recommendations. The user's ratings leave the book aggregates automatically.
4. Remove the user's rows from any R9 merge log in the repository.
5. Tell the user, in the privacy text, that platform backups expire on Supabase's retention schedule.

**Ruling G (approved):** the user must re-authenticate immediately before deletion, and there is **no grace period**: deletion is immediate and permanent. The confirmation screen must say that plainly and list what is removed. No schema change is needed. Test T31 is written when D16 is scheduled.

### 13.5 The four §9 fixes in the actual schema

| Fix | Where it is in the schema and specifications | Verified |
| --- | --- | --- |
| Book identity and editions | `books` holds work-level fields; edition-derived fields named as representative and gated on D10; progress stored as a percentage only | Schema review; D10 test pending |
| Quiz and manual preferences | `user_preferences.quiz_weight` + `is_manual` + CHECK; `submit_quiz` four-step rebuild with an advisory lock; client grants exclude `quiz_weight` | T9, T10; the §9.2 worked example reproduced on PostgreSQL 16.15 |
| Database-level quiz validation | `min_selections` / `max_selections` CHECKs; composite FK with RESTRICT; no client writes to `quiz_answers`; all checks in `submit_quiz` | T8, T9, T28 reproduced locally |
| Function security | `private` schema; `search_path = ''` on every DEFINER function; EXECUTE revoked by default; no user-ID parameters on client functions | T1, T2, T16 reproduced locally |

### 13.6 Security review and test index

**All 30 security and behavior tests have documented expected results.** The original 16 (T1–T16) are in §9.4, T17–T24 are in §5.5, and T25–T30 are in §12.8. A subset was reproduced against the generated migrations on a local PostgreSQL 16.15 with Supabase stand-ins: T1, T2, T4, T8–T10, T13, T14, T16–T19, T21, T22, T25–T29. The full pgTAP suite still has to be written and run on the real Supabase project.

**Residual risks (none blocks the schema):**

- 14 SECURITY DEFINER functions (11 SQL functions and 3 trigger functions): their correctness depends on the tests above.
- Avatars are public by design (D11).
- No reporting or moderation UI (D12): the team moderates through the dashboard.
- No per-user rate limits for posts, comments, likes, and follows beyond Supabase Auth's own limits (§15).
- Leaked-password protection and backups depend on the Supabase plan.

### 13.7 Rate limits (ruling F, P1)

**Purpose.** Limit spam and harassment by capping how often one signed-in user can perform write actions.

**Enforcement points.** The Next.js Server Actions and Route Handlers for: publishing a review or reading update, commenting, liking, following or requesting, blocking, submitting the quiz, refreshing recommendations, external book search, and avatar upload. Limits are keyed by the verified user ID. Sign-up and login keep Supabase Auth's built-in limits.

**Behavior.** An action over the limit is rejected with HTTP 429 and a friendly "Please slow down" message. Thresholds are set and tuned during P1 implementation; no numbers are fixed here.

**Known limitation (no scope change).** A client can call the Supabase Data API directly with the public key and its own session, which bypasses Next.js, so app-level limits do not cover those calls. Closing that gap would need database-level limits, which are out of scope unless you approve them later. No schema change; the MVP scope is unchanged.

## 14. Functionality by priority

P0 is the PRD's approved P0 list plus five additions approved through decisions (§3). Every item is ruled (3 Dec 2026).

### P0: MVP

| Area | Functionality | Source |
| --- | --- | --- |
| Accounts | Register, log in, log out, field validation, protected routes; **13+ confirmation** | FR-001–004; FR-042 (D15) |
| Profiles | Create and edit name, bio, **avatar upload**, reading interests; view accessible profiles; **public or private setting** | FR-005–008 (D11); FR-039 (D1) |
| Quiz | 10 questions (6 direct, 4 fun); at least one genre required, the rest skippable; validated; saved | FR-009–012 (D8) |
| Discovery | Browse books and book details. Covers arrive after D10; placeholders until then | FR-014, 015, 018 |
| Recommendations | 10 personalized recommendations from saved preferences; **"Because you like …" explanation from matched tags (P0, ruling B)** | FR-016, 017 (D9); FR-045 |
| Shelf | **Save to Want to Read** | FR-020a (D18) |
| Ratings and reviews | 1–5 rating required, text optional; one review per book; book page shows reviews (private text hidden) and the average and count only at 3+ ratings | FR-023–025 (D2, D4, D4a) |
| Feed | Authenticated, chronological feed of visible reviews and reading updates, 20 per page; author shown | FR-027–029 (D7) |
| Reading updates | **Publish** started, progress (%), or finished; shelf updated automatically, including re-reads | FR-041 (D3, D3a) |
| Guest landing | Static page with curated examples; no app data without signing in | D17; PRD §3 |

### P1: simplified, as time permits

- Update preferences: retake the quiz, add or remove interests by hand (FR-013)
- Search by title or author (FR-019)
- Shelf organization and shelves on the profile (FR-020–022)
- Edit and delete reviews (FR-026)
- Likes, as a count and "liked by you" only (FR-030, D5)
- Flat comments (FR-031, D14)
- Follow; follow requests for private profiles; auto-accept when a profile goes public (FR-032, 033, 040; D19)
- Reader matching with shared-tag explanations, excluding private and blocked users (FR-034–036, D6)
- Blocking and the Blocked list (FR-043, D12, D12b)
- Account deletion (FR-044, **D16 deferred to P1**; behavior in §13.4)
- App-level per-user rate limits (ruling F; §13.7)

### P2

- One-to-one messaging between mutual followers (FR-037–038, D13)
- Notifications (project plan §5.1)

### Deferred or out of scope

- Reporting content or users (D12)
- An admin interface (OD-012): the team moderates through the dashboard
- Recommendations from other users and resharing in the feed (ruling D)
- Broader genre exploration or a diversity cap in recommendations (ruling E)
- Real-time features, advanced recommendations or AI, book clubs, gamification, native apps (PRD §10)
- **Conditional:** the Open Library fields (`ol_work_id`, `cover_id`, `cover_edition_key`, `page_count_median`) and the starter catalog import wait for D10 and the T30 merge rehearsal.

## 15. Consistency review: PRD, project plan, and SDD

No contradiction affects the schema. Most are already resolved by approved decisions and only need the §3 PRD edits applied. **The seven remaining items were ruled on 3 Dec 2026 (§15.2).** None blocks finalizing the schema.

### 15.1 Contradictions resolved by approved decisions (PRD or plan text still to be updated)

| # | Contradiction | Sources | Resolution |
| --- | --- | --- | --- |
| 1 | Shelves are P1, but saving to a reading list is a success outcome | PRD FR-020–022 vs. Journeys 1 and 2 | D18: Want to Read is P0 (FR-020a) |
| 2 | The feed shows reading updates, but no FR creates them | PRD FR-028 | D3: FR-041 at P0 |
| 3 | Public and private profiles appear in the personas and journeys but have no FR | Personas, Journey 3; PRD OD-001 | D1: FR-039 at P0; FR-040 at P1 |
| 4 | "Readers of all ages" | Project plan §3 vs. D15 | 13 or older; plan text to update |
| 5 | "Validates required review information" | PRD §8.5 vs. D2 | Rating required, text optional |
| 6 | Likes and comments acceptance criteria | PRD §8.7 vs. D5, D14 | Counts only, no likers list; flat comments |
| 7 | The matching criteria do not mention privacy | PRD §8.8 vs. D6 | Add: private and blocked users are excluded |
| 8 | "Available cover image" acceptance criterion | PRD §8.4 vs. D10 (conditional) | Placeholder until D10; the criterion is met after D10 |
| 9 | Administrator role "not defined" | PRD §3, OD-012 | No admin in the MVP; dashboard moderation |
| 10 | Report or block open decision | PRD OD-011 | Blocking at P1; reporting deferred |
| 11 | Messaging appears in the navigation | Project plan §4.1; Personas §3.4 vs. P2 | Messaging is P2; how the nav item appears is a UI decision (§16) |
| 12 | "16 security tests" | Earlier versions vs. now | 30 tests, all with expected results (§13.6) |
| 13 | The migrations lag the approvals | Generated migrations vs. D19 | Follow-up migration for D19 (not generated) |

### 15.2 Final rulings on the remaining items (3 Dec 2026)

| # | Item | Final ruling |
| --- | --- | --- |
| A | D10 success definition | The provider must return the **correct, human-verified work**. Thresholds unchanged (45 of 50 correct, 40 of 50 covers). D10 stays conditional until the test is run and documented. |
| B | Recommendation explanations | **P0.** Each recommendation shows a short "Because you like …" explanation from matching preference tags (FR-045). |
| C | D3a reading history | History means the user's existing reading-update posts. Earlier Started, Progress, and Finished updates stay visible on a re-read. No separate history table. |
| D | Additional feed content | Recommendations from other users and sharing are **post-MVP**. The MVP feed contains only reviews and reading updates. |
| E | Exploring outside familiar genres | **Post-MVP.** No diversity cap in the MVP algorithm. |
| F | Rate limits | App-level per-user limits at **P1**; protection and enforcement points in §13.7. |
| G | Account deletion | Re-authentication required; **no grace period**; permanence communicated clearly; data handling in §13.4. |

## 16. Carry-forward to the UI/UX Design Plan

These are the behaviors the database enforces, so the interface must show them clearly. They are listed by flow, and each item traces to a decision.

| Flow | What the UI must reflect | Source |
| --- | --- | --- |
| Sign-up and login | A 13+ checkbox; username rules (3–30 characters, a–z, 0–9, \_), checked for availability before submitting; a friendly "username taken" message; generic login errors; email verification | D15, §6.1 |
| Privacy explanation (onboarding and settings) | What non-followers see on a private profile (the card only); avatars are public; comments on public posts are visible to everyone; switching to public accepts pending requests | D1, D11, D5, D19 |
| Quiz | 10 questions in 3 groups (6 direct, 4 fun); progress indicator; radio buttons for single choice, checkboxes with a limit for multiple choice; genre question required, the others skippable; inline validation; retaking keeps hand-added interests | D8, §9.2, §9.3 |
| Recommendations | 10 cards, each with a P0 "Because you like …" explanation from matched tags; no diversity mixing; a refresh action; an empty state when nothing matches | D9, FR-016 |
| Discover and book page | Placeholder covers until D10; the rating appears only at 3+ ratings, otherwise "Fewer than 3 ratings"; private users' review text hidden from non-followers; a "Save to Want to Read" confirmation | D10, D4a, D4, D18 |
| Search (P1) | Searches the local catalog by title or author; a separate, clearly labeled "Search more books" for external results | FR-019, §4 |
| Reviews | A 1–5 rating is required and text is optional; tell users that a rating without text does not appear in the feed; one review per book, so on a re-read the user edits their review | D2, §5 posts, D3a |
| Reading updates | Started, progress (%), finished; the shelf changes automatically; a progress update on a book marked Read is treated as a re-read, and earlier Started, Progress, and Finished updates stay visible | D3, D3a |
| Feed | Reviews and reading updates only (no shared recommendations or resharing); chronological, 20 per page with "load more" or infinite scroll; new users with no follows still see public posts; an empty state | D7 |
| Profiles | Public view vs. private locked view (card, counts, follow or request button); follow states: follow, requested, following | D1, FR-040 |
| Follower lists (P1) | Counts can be higher than the entries shown, because private users are hidden from people who cannot see them; the copy should explain this | R2b |
| Likes and comments (P1) | A count and "liked by you", no list of likers; flat comments; a notice before a private user comments on a public post | D5, D12c, D14 |
| Matching (P1) | Cards showing the shared tags; private and blocked users never appear; an empty state | D6 |
| Blocking (P1) | A Block action; blocked accounts behave as if they do not exist; a Blocked list with username, display name, avatar, date, and Unblock | D12, D12b |
| Account deletion (P1) | Settings flow: re-authenticate, then type the username to confirm; no grace period; copy states that it is permanent and lists what is removed | D16, §13.4 |
| Guest landing | Static curated examples only; sign-up and login calls to action | D17 |
| Navigation | Home, Discover, Matching, Profile. **Messages is P2:** the UI plan must decide whether to hide it or show a "coming later" state | D13, §15.1 #11 |
| All screens | Loading, empty, and error states; keyboard access, contrast, and labels; responsive layouts for mobile, tablet, and desktop | NFR-001–005 |

**Also:** rate-limited actions (P1) show a friendly "Please slow down" message (ruling F). **Every §15.2 item is ruled.** The only conditional item the design must accommodate is D10: placeholder covers until the Open Library fields exist.

## 17. Final sign-off summary

**The system design and requirements-planning phase closed on Dec 3, 2026.** Every MVP decision is ruled. The only conditional item is D10. The next phase is UI/UX design, starting from Doc.

### 17.1 Approved baseline

| Baseline | Content | Source |
| --- | --- | --- |
| Architecture | Next.js (App Router) and Tailwind; Supabase Auth, Postgres with RLS, and Storage; Open Library as provider (conditional, D10); Vercel hosting assumed; a modular monolith with no scheduled jobs, Edge Functions, or real-time | §4, §8 |
| Schema | 16 tables, 12 SQL functions, 8 trigger functions, constraints and indexes, RLS on every table | §5, §12, §13 |
| Access rules | Visibility, blocking, column grants, storage | §6, §12, §13.2 |
| Requirements | PRD draft plus the approved §3 amendments; P0, P1, and P2 in §14 | §3, §14 |
| Decisions | Register in §2; final rulings A–G in §15.2 | §2, §15 |
| Schema sign-off | Approved with Conditions | Doc |
| Tests | T1–T30 with documented expected results | §9.4, §5.5, §12.8 |

### 17.2 Remaining conditional and follow-up items

| Item | Type | Gate |
| --- | --- | --- |
| **D10 Open Library test** (correct human-verified work for at least 45 of 50; cover for at least 40 of 50) | Conditional approval | Gates `ol_work_id`, `cover_id`, `cover_edition_key`, `page_count_median`, covers in the UI, and the starter catalog import |
| Tag vocabulary and the 10 quiz questions | Content | Needed before the D10 test and the final quiz design |
| T30 merge rehearsal | Test | Before the starter catalog import |
| Follow-up migrations: D19 auto-accept; D10 fields | Implementation, not generated | After approval to resume implementation |
| pgTAP suite T1–T30 on the Supabase project; re-run T29 there | Verification | Before features are merged |
| PRD document edited to match §3 | Documentation | Before implementation sprints |
| D16 account deletion; rate limits | P1, specified | When P1 is scheduled |

No new product decisions were made in closing this phase.
