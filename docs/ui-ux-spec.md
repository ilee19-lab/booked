# Booked. UI/UX Specification

| | |
|---|---|
| **Status** | Implementation reference for the MVP (P0). P1 items are noted where they affect P0 layouts. |
| **Version** | 1.3, 3 December 2026 (owner implementation decisions I-1, I-2, I-6, I-8, I-9, I-14, I-15 applied; see `decisions/OPEN-DECISIONS.md`) |
| **Sources, in order of authority** | 1. System Design Document v1.5 (Final) (SDD), including its §3 PRD amendments and §15 rulings · 2. UI/UX Design Handoff · 3. PRD draft, where not amended · 4. Booked. UI/UX design plan (the Lovable plan) |
| **Prototype** | The Lovable prototype is incomplete and is a design artifact only. Where it differs from this document, this document wins. It does not change the production stack (Next.js App Router, Tailwind, Supabase). |

## 0. How to read this document

Every requirement carries one of four labels. Open items also carry their category inline, so the status is visible where the item appears:

| Label | Meaning | Who can change it |
|---|---|---|
| **[Approved]** | An approved product decision or requirement (SDD, handoff, amended PRD). The database or the approved scope enforces it. | Only the product owner, through the decision register |
| **[Design plan]** | Proposed in the UI/UX design plan. Consistent with approved requirements, but **pending design approval** at the wireframe and visual review gates. | Design review |
| **[Open · Visual review]** | A design decision pending visual review (§11.2). Settle at or before the visual review gate. Build it behind tokens or component variants; do not finalize it. | Design review |
| **[Open · Wireframing]** | A design choice resolvable during wireframing (§11.3). The suggested default may be used in wireframes; confirm it before high fidelity. | Design review |
| **[External dependency]** | Waits on work outside UI/UX design: D10, quiz questions, tag vocabulary (§11.4, §12). Use the stated stand-in until resolved. | Project team |

**[Approved]** includes the owner-approved design decisions of 3 December 2026: the **Post** action (#4) and **no username changes in P0** (#11).

No open item is a product decision. None may change an [Approved] rule, and none may add functionality. A suggested default is a proposal, not a decision.

**Scope:**
- **In scope:** the 15 P0 screens. P1 screens are summarized in §10 for layout continuity only.
- **Out of scope:** Messages and notifications, reporting and admin screens, resharing, recommendations from other users, broader genre exploration, and everything P2.

**Screen IDs:**
- **G** = guest, **O** = onboarding, **H** = Home, **D** = Discover, **P** = Profile, **S** = Settings, **M** = Matching.
- Profile screens use IDs P1–P5, which are **not** priority labels.

---

## 1. Application layout and navigation

### 1.1 Areas

| Area | Screens | Navigation shown |
|---|---|---|
| Guest | G1 Landing, G2 Sign up, G3 Log in / reset | Minimal header: wordmark, Log in, Sign up. No app navigation. |
| Onboarding (first run, once) | O1 → O2 → O3 → D1 | Step header only: step name, progress, Back. No app navigation until onboarding completes. |
| Signed-in app | H1–H3, D1–D2, P1–P3, S1 (P0) | Full app navigation |

**[Approved]**
- Guests get no app data. The landing page shows static, curated examples only (D17).
- Onboarding runs before the main navigation: profile setup, then the privacy choice, then the quiz, then the first recommendations.
- Settings lives under Profile.
- The main navigation labels are Home, Discover, Matching, Profile, and Messages. Messages is P2.

### 1.2 Navigation by breakpoint

| Breakpoint | Pattern | Contents |
|---|---|---|
| Desktop | **[Design plan]** Labeled left sidebar **[Open · Visual review #2]** | Wordmark; Home, Discover, Profile (Matching when P1 ships); the **Post** action (§1.2); the user's avatar linking to P1 |
| Tablet | **[Design plan]** Compact, accessible navigation rail **[Open · Visual review #2]** | Icons **with visible labels or accessible names**; same items |
| Mobile | **[Design plan]** Labeled bottom bar plus a top app bar **[Open · Visual review #2]** | Bottom: Home, Discover, Profile (Matching when P1 ships). Top: page title, back where relevant, the **Post** action on Home |

**Navigation rules:**
- **[Approved]** Labels are consistent on every main page (NFR-001).
- **[Open · Wireframing #3]** Messages is hidden, so there are no unsupported dead ends (the design plan's proposal). *The handoff left "hide" vs. "coming later" open.* Either way, Messages is P2 and has no screen in the MVP.
- **[Design plan]** Matching appears only once P1 matching is implemented and is left out of P0-only builds.
- **[Design plan]** After sign-in, returning readers land on Home and new readers on Discover (end of onboarding).
- **[Design plan]** Back restores the previous scroll position and grid position.
- **[Approved]** There is no "following only" feed filter: the feed shows every visible post (D7).
- **[Approved]** Any book card opens D2. Any reader identity (avatar or name) opens P3, or P1 for the user's own profile.

- **[Open · Visual review #2]** **Breakpoint widths.** Suggested default: mobile < 768 px, tablet 768–1023 px, desktop ≥ 1024 px.
- **[Open · Wireframing]** **Icon set.**

**[Approved] Post action (decision #4, 3 Dec 2026)**
- The navigation and action label is **Post**.
- Selecting Post presents exactly two options:
  - **Write a review** → H2
  - **Post a reading update** → H3
- Do not use "Share" anywhere for this action. It could imply resharing, which is outside the approved MVP scope (ruling D).
- **[Open · Visual review #4a]** The presentation of the two options, for example a menu, popover, or bottom sheet on mobile. Whichever is chosen must be keyboard and screen-reader accessible.

### 1.3 Page frame

- **Content column:** **[Open · Wireframing]** a maximum width for reading content. Suggested: a 640–720 px feed and form column; Discover grids may use the full content width.
- **[Design plan]** The mobile on-screen keyboard and the navigation must never cover primary actions such as Publish, Continue, and Save.
- **[Design plan]** A skip-to-content link on every page.

---

## 2. Global display rules

### 2.1 Privacy-dependent display rules [Approved]

The database enforces these. The UI must show the restricted state rather than hide it silently or reveal it.

| Situation | What is shown | Source |
|---|---|---|
| Viewing a **public** profile | The full profile: card, bio, interests, reviews, reading updates, Want to Read | D1 |
| Viewing a **private** profile without being an accepted follower | **Card only:** display name, username, avatar, "Private" label, follower and following counts, Request (P1). Bio, interests, shelves, reviews, and updates are hidden. | D1 |
| Viewing a private profile as an accepted follower | The full profile | D1 |
| **Either user has blocked the other** | The profile behaves exactly like a missing account ("not found"): no card, no content, no hint of a block | D12 |
| Private user's **review on a book page** | Text hidden from non-followers. The rating still counts anonymously in the summary. **Never** indicate that hidden reviews exist or who wrote them. | D4 |
| **Rating summary** | The average **and** count are shown only at 3 or more ratings; otherwise "Fewer than 3 ratings" | D4a |
| Private user's **comment on a public post** (P1) | Visible to everyone who can see the post | D5 |
| **Likes** (P1) | A count and "liked by you" only; no list of likers anywhere | D5, D12c |
| **Avatars** | Always public, including on private profiles | D11 |
| Follower and following lists (P1) | Private entries are hidden from viewers who cannot see that profile but are still counted. Lists of private profiles are not viewable by non-followers. | R2b |
| Reader matching (P1) | Private and blocked users never appear | D6 |
| Rating-only review (no text) | Counts on the book page; **never appears in the feed** | D2 |
| Guests | No app data at all | D17 |

**[Design plan] UI principles that follow from these rules:**
- No previews or blurred teasers of hidden content.
- No "N reviews hidden" counts.
- A block always looks the same as a missing account.

### 2.2 Content restrictions [Approved]

- The feed contains **only reviews and reading updates**. There are no free-form posts, no resharing, and no recommending books to other users (ruling D).
- Every recommendation shows an explanation ("Because you like …"), which is P0 (ruling B). There is no "explore other genres" section and no diversity mixing (ruling E).
- Comments are flat (P1, D14).
- One review per user per book. A re-read does not create a second review (§5, D3a).
- Reading history is the user's reading-update posts. Earlier Started, Progress, and Finished updates remain visible on a re-read (ruling C).

### 2.3 Field limits [Approved]

| Field | Rule | UI requirement |
|---|---|---|
| Username | 3–30 characters; lowercase a–z, 0–9, underscore; unique | **Set at sign-up only (G2):** live format hint, availability check before submit, "Username taken" error. **[Approved]** Not editable in P0 (decision #11). |
| Display name | 1–50 characters | Required; character counter |
| Bio | 0–300 characters | Optional; counter |
| Avatar | JPEG, PNG, or WebP; ≤ 2 MB; publicly visible | File validation message; public disclosure next to the control |
| Review rating | Integer 1–5, required | Star input with a text alternative |
| Review text | Optional; ≤ 5,000 characters | Counter; a rating-only notice when empty |
| Reading-update type | Started / Progress / Finished, required | Segmented control or radio group |
| Progress | 0–100 %; only for Progress | Shown only when Progress is selected |
| Update note | Optional; ≤ 500 characters | Counter |
| Quiz | Genre question: at least 1 answer. Single choice: exactly 1 if answered. Multiple choice: up to that question's maximum. | Radio buttons vs. limited checkboxes |
| Password | Set by Supabase Auth configuration; **not specified in the approved documents** | **[Open · Wireframing #14]** Show the configured rule; do not invent one |

---

## 3. Visual direction and design tokens

### 3.1 Direction

- **[Approved]** (personas and project plan):
  - Social-first, inspired by Instagram and Pinterest, and **not** a bookstore or library catalog.
  - Prominent book covers and profile pictures.
  - Consistent spacing and typography; rounded, repeated cards.
- **[Design plan]**:
  - Bright neutral surfaces, dark readable text, one distinctive accent color, and expressive headings.
  - Home is a single-column chronological feed so reviews stay readable.
  - Discover uses a regular grid, not masonry, so the scanning order is predictable.
  - Book covers use a stable portrait ratio.
- **[Open · Visual review #1]** The final palette, typefaces, and logo. These come from the visual review (design plan, gate 6).

### 3.2 Recommended tokens [Open · Visual review #1: starting defaults only]

| Token group | Recommended default | Rationale |
|---|---|---|
| Spacing | 4 px base; a scale of 4, 8, 12, 16, 24, 32, 48 | Consistent rhythm; maps to Tailwind |
| Radius | Cards 12–16 px; inputs and buttons 8–12 px; avatars fully round; covers 4–8 px | "Rounded cards" direction |
| Type scale | 12 / 14 / 16 (body) / 18 / 20 / 24 / 32 px | Readable body text at 16 px; at most 2 typefaces (an expressive heading face and a neutral body face) |
| Line length | 60–75 characters for review text | Reading comfort |
| Cover ratio | 2:3 portrait | Stable grid; placeholder uses the same ratio |
| Avatar sizes | 24 (inline), 40 (cards), 96–128 (profile header) | Hierarchy |
| Elevation | Flat cards with a subtle border; at most one shadow level for dialogs | Calm, social feel |
| Color roles | Surface, surface-alt, text, text-muted, border, accent, accent-contrast, success, warning, danger, focus | Role-based for theming; every pair must meet WCAG AA |
| Motion | 150–250 ms ease-out; respect reduced motion | Accessibility |

---

## 4. Component specifications

### 4.1 Book card

| | |
|---|---|
| **Used on** | D1 (recommendations and catalog), D2 (header variant), P1 and P3 (Want to Read and review context), H1 (the book reference inside a post card) |
| **Content hierarchy** | 1. Cover (or placeholder) · 2. Title · 3. Authors · 4. Rating summary (when eligible) · 5. Explanation (recommendation variant only) |
| **Variants** | **Grid** (D1 catalog) · **Recommendation** (adds "Because you like …") · **Compact row** (inside post cards and lists) · **Header** (D2) |
| **Data** | `books.title`, `books.authors`, `book_rating_stats()`; `recommendations.matched_tag_ids` resolved to tag names for the explanation |
| **Interaction** | The whole card is one link to D2, with a single focus target. No secondary actions on the card in P0. |

- **[Approved]**
  - Recommendation cards **always** show the explanation (ruling B).
  - The rating summary follows the 3-rating rule (D4a).
  - The cover is conditional on D10 and must fall back to the placeholder.
- **[Design plan]**
  - Show the full explanation; do not truncate it to an ellipsis.
  - The placeholder is deliberate and typographic: title and author on a generated background.
- **[Open · Wireframing #13]**
  - How many explanation tags to show before wrapping (suggested: up to 3 names, then "and N more").

### 4.2 Placeholder cover [Approved requirement; visual Open · Wireframing #5]

- **[Approved]** Every book uses it until D10 passes, and it remains the permanent fallback for any book without a cover.
- **[Design plan]** Same 2:3 ratio as real covers. It shows the title (and the author if space allows) as text.
- **[Open · Wireframing #5]** How the background is generated. Suggested: derived deterministically from the book, so the same book always looks the same.
- **Accessibility:** it is decorative when the title is already shown on the card, so it needs no duplicate alt text.

### 4.3 Rating summary and star rating input

- **Summary, eligible (≥ 3 ratings):** star visual plus "4.2 · 12 ratings", with the number also in text.
- **Summary, ineligible (< 3 ratings):** "Fewer than 3 ratings". **[Approved]** No average and no count, not even "2 ratings".
- **Star input (H2):** **[Design plan]** keyboard operable, with each value announced ("3 of 5 stars"). Required, with an inline error if missing.

### 4.4 Review card

| | |
|---|---|
| **Used on** | H1 (feed), D2 (reviews list), P1 and P3 (activity) |
| **Hierarchy** | 1. Reader identity (avatar, display name, @username) · 2. Book (compact book card, except on D2) · 3. Rating · 4. Review text · 5. Timestamp |
| **Rules** | **[Approved]** Rating-only reviews never appear in H1. On D2 a rating-only review appears without text **[Open · Visual review #8: whether rating-only rows are listed on D2 or only counted; suggested: listed as rating-only rows]**. Private authors' reviews are omitted for non-followers, with no placeholder. |
| **Long text** | **[Open · Wireframing #7]** Truncation length in the feed. Suggested: 6 lines with "Read more", which expands in place. |
| **Social controls** | Like and comment are P1 and absent from P0 cards. **[Design plan]** Reserve no visual slot in P0. |
| **Owner variant** | P0: no actions (editing is P1, FR-026). P1: Edit / Delete. |

### 4.5 Reading-update card

| | |
|---|---|
| **Used on** | H1, P1, P3 |
| **Hierarchy** | 1. Reader identity · 2. Update type label (Started / Progress / Finished) · 3. Book (compact) · 4. Progress bar and percentage (Progress only) · 5. Note (optional) · 6. Timestamp |
| **Rules** | **[Approved]** Every update stays visible after a re-read. A re-read is shown simply as new Started or Progress updates after an earlier Finished. **[Open · Wireframing #12]** Whether to add a "Re-reading" label; it must be derived from existing posts, with no new data. |
| **Progress bar** | Shows the percentage in text as well as visually |

### 4.6 Profile card and profile header

| Variant | Used on | Content | Notes |
|---|---|---|---|
| **Header, own** | P1 | Avatar (large), display name, @username, bio, follower and following counts, interests (tag chips), Edit profile, Settings | Counts link to lists in P1 |
| **Header, public other** | P3 | Same, without Edit and Settings; Follow (P1) | — |
| **Header, locked** | P3 | Avatar, display name, @username, a "Private" label, counts, Request (P1) | **[Approved]** No bio, interests, or activity |
| **Inline identity** | Post cards, comments, lists | Avatar (24–40 px), display name, @username | Links to P3 |
| **Minimal entry** | Lists, Blocked list (P1) | Avatar, display name, @username (plus the date blocked on S2) | **[Approved]** Nothing else |

- **[Approved]** P3 has four states: public, locked, requested (P1), and not found (including blocked).
- **[Approved]** In P0, the Follow and Request buttons are P1. **[Design plan]** The locked state still shows the "Private" label and explanatory copy in P0.

### 4.7 Forms and inputs

| Component | Requirements |
|---|---|
| Text field | Visible label (not placeholder-only); helper text; inline error below the field; error associated with the field for assistive technology; counter where limited |
| Text area | Same, plus counter (bio 300, review 5,000, note 500) |
| Username field (G2 sign-up only) | Format hint; availability state (checking, available, taken); rejects uppercase with a clear message. Not used on P2 (decision #11). |
| Avatar uploader | Choose, preview, replace, remove; type and size validation; public-visibility note **[Approved]** |
| Radio group | Privacy choice (O2, S1); quiz single choice. Visible labels; the default is visible (public) |
| Checkbox group | Quiz multiple choice; disables further choices at the question's maximum, with announced feedback |
| Segmented control | Update type (Started / Progress / Finished) |
| Required 13+ checkbox | **[Approved]** Required to submit G2, with an inline error |
| Buttons | Primary, secondary, destructive (P1 deletion), text. Disabled while submitting, to prevent duplicates **[Design plan]** |
| Form behavior | **[Design plan]** Keep the input after a failed submit; announce success; prevent double submission |

### 4.8 Navigation components

- **Sidebar (desktop), rail (tablet), bottom bar (mobile):**
  - The current location is shown with more than color (shape or weight plus `aria-current`).
  - **[Design plan]** Touch targets ≥ 44 × 44 px.
- **Top app bar (mobile):** title, Back, contextual action.
- **Step header (onboarding):** step label ("Step 2 of 3"), progress, Back.
- **Load more (feed):** **[Approved]** 20 per page, keyset pagination; a "Load more" button **[Design plan]**, chosen instead of infinite scroll for keyboard and screen-reader use.

### 4.9 Feedback and status components

| Component | Use |
|---|---|
| Skeleton | Loading placeholders that match the final layout (cards, lists, profile header) |
| Empty state | A message plus one next-step action |
| Error banner | Load failures, with a Retry button |
| Inline error | Field validation |
| Toast / status message | Success confirmations (Saved, Published). Announced politely to assistive technology and not the only signal of success **[Design plan]** |
| Notice / callout | Privacy disclosures (O1, O2, H2 rating-only, S1) |
| Confirmation dialog | Privacy change (S1). P1: block, delete account. Focus moves into the dialog and returns afterwards **[Design plan]** |

### 4.10 Tag chip and quiz components

- **Tag chip:** read-only in P0, used for recommendation explanations and profile interests. Selectable chips are for P1 interest editing.
- **Quiz question:**
  - Prompt, answer options, and a requirement indicator (Required / Optional).
  - Single choice uses radio buttons; multiple choice uses checkboxes with "Choose up to N".
- **Quiz progress:** group indicator ("Group 1 of 3") plus question progress.

---

## 5. Screen specifications (P0)

Each screen lists its purpose, layout, content hierarchy, components, interactions, states, and the rules it must respect.

### G1 · Landing (P0)

- **Purpose:** introduce Booked. and route to sign-up or log-in.
- **Layout:**
  - Header (wordmark, Log in, Sign up).
  - Hero (value proposition, primary Sign up, secondary Log in).
  - A static section of curated book examples.
  - A static section illustrating readers' activity.
  - Footer.
- **Hierarchy:** value proposition → Sign up → examples.
- **Components:** book card (grid, static), placeholder cover, buttons.
- **Interactions:** Sign up → G2; Log in → G3. The example cards are **not** links to app data.
- **States:** static page; no loading or empty states.
- **Rules:**
  - **[Approved]** No live data, and no guest access to app tables (D17).
  - **[Design plan]** Example readers and books are clearly illustrative.
- **[Open · Wireframing]** Hero copy, illustration style, and how many examples to show.

### G2 · Sign up (P0)

- **Purpose:** create an account.
- **Layout:** a centered single-column form. Fields: email, password, username, display name, 13+ checkbox. Then the primary "Create account" button and a link to log in.
- **Hierarchy:** form title → fields in the order above → 13+ checkbox → submit.
- **Components:** text fields, username field, checkbox, primary button, inline errors.
- **Interactions:**
  - Username availability is checked before submit.
  - On submit, show a **verification-pending** state: "Check your email to verify your account", with resend **[Open · Wireframing]** per the Supabase configuration.
- **States:**
  - **Loading:** submitting.
  - **Error:** field errors, "Username taken", 13+ not checked.
  - **Success:** verification pending.
- **Rules:**
  - **[Approved]** 13+ confirmation required (D15).
  - **[Approved]** Username rules (§2.3).
  - **[Design plan]** No invented password rules.

### G3 · Log in and password reset (P0)

- **Purpose:** sign in, and recover access.
- **Layout:**
  - Log-in form (email, password, Log in, "Forgot password?", link to sign up).
  - Reset sub-views: request (email) → "Email sent" → set new password.
- **Interactions:**
  - A successful log-in goes to Home for returning readers, or into onboarding if it is not complete.
- **States:**
  - **Loading:** submitting.
  - **Error:** **[Approved]** one generic "Email or password is incorrect". Unverified email: a verification-pending message.
  - **Success:** reset email sent; password updated.
- **Rules:** **[Approved]** Generic errors only, so the page never reveals which emails are registered.

### O1 · Profile setup (P0, onboarding step 1)

- **Purpose:** give the reader an identity.
- **Layout:** step header → avatar uploader with preview → display name (required) → bio (optional, counter) → Continue.
- **Hierarchy:** avatar and name first (identity), bio second.
- **Components:** avatar uploader, text field, text area with counter, notice, primary button.
- **Interactions:**
  - Live avatar preview; validation on file selection.
  - Continue → O2. Avatar and bio can be skipped.
- **States:**
  - **Error:** invalid file type or size; display name missing or too long.
  - **Loading:** uploading.
- **Rules:** **[Approved]** Avatar disclosure next to the uploader: "Your profile photo is visible to everyone." (D11)

### O2 · Privacy choice (P0, onboarding step 2)

- **Purpose:** choose public or private with informed consent.
- **Layout:** step header → two large radio options (Public, Private), each with a plain-language description → a notice on what is always public → Continue.
- **Hierarchy:** the two choices, then the consequences, then Continue.
- **Components:** radio group (card-style options), notice, primary button.
- **Interactions:** **[Approved]** Public is preselected and that default is visible. Continue → O3.
- **Required copy [Approved]:**
  - **Private:** people who don't follow you see only your name, username, avatar, follower and following counts, and a Request button.
  - **Always visible:** your avatar, and your comments on public posts (to people who can see that post).
  - **Ratings:** your ratings count toward a book's average anonymously.
  - You can change this later in Settings.
- **States:** saving.

### O3 · Reading quiz (P0, onboarding step 3)

- **Purpose:** collect preferences for recommendations.
- **Layout:** step header with group progress ("Group 1 of 3") → question block(s) → Back / Skip (optional questions only) / Continue → Submit on the last group.
- **Hierarchy:** question prompt → options → requirement indicator.
- **Components:** quiz question (single or multiple), progress indicator, buttons, inline error.
- **Interactions [Approved]:**
  - 10 questions in 3 groups: 6 direct and 4 fun (D8).
  - The genre question is required (at least 1 answer); every other question can be skipped.
  - Single choice uses radio buttons; multiple choice uses checkboxes capped at the question's maximum.
  - On submit, preferences are saved, recommendations are prepared, and the user goes to D1.
- **States:**
  - **Loading:** questions; submitting ("Preparing your recommendations").
  - **Error:** genre missing; over the maximum; submit failure (answers kept).
- **[Open · Visual review #6]** One question per view or one group per view. Suggested: one group per view on desktop, one question per view on mobile.
- **[External dependency]** The question and answer copy. **The 10 questions and tag vocabulary are not written yet; use draft content.**

### H1 · Home feed (P0)

- **Purpose:** the community feed, the center of the social experience.
- **Layout:** a single-column feed (**[Design plan]** reader-led) → the **Post** action, at the top on desktop and tablet or in the top bar on mobile → review cards and reading-update cards, newest first → Load more.
- **Hierarchy:** reader identity → activity (rating or update type) → book → text → time.
- **Components:** review card, reading-update card, book card (compact), Load more, skeleton, empty state.
- **Interactions:**
  - **[Approved]** **Post** offers two options: "Write a review" (H2) and "Post a reading update" (H3) (decision #4).
  - A card's book opens D2; the reader opens P3, or P1 for the user's own posts.
  - **[Approved]** 20 posts per page; "Load more".
- **States:**
  - **Loading:** skeleton cards; loading more.
  - **Empty:** **[Approved]** new readers still see public posts. If nothing is visible at all, show an empty state pointing to Discover.
  - **Error:** retry banner.
- **Rules [Approved]:**
  - Reviews and reading updates only.
  - No rating-only reviews.
  - Visibility follows the privacy rules.
  - No following-only filter.
  - Social controls are P1.

### H2 · Write review (P0; editing P1)

- **Purpose:** rate and review a book.
- **Layout:** book (selected, or a picker when opened from Post: **[Approved, I-15]** "Your books" from the shelf plus "Browse books" using the D1 catalog list; no search field in P0) → star rating input (required) → review text area (optional, counter) → rating-only notice (shown while the text is empty) → Publish.
- **Hierarchy:** book → rating → text → Publish.
- **Components:** book card (compact), star input, text area, notice, primary button.
- **Interactions:**
  - Publish succeeds → success message → return to the origin (D2 or H1).
  - **[Approved]** With text, the review appears in the feed and on the book page. Without text, it counts on the book page only, and the notice says so before publishing.
- **Existing review [Approved rule; presentation Open · Visual review #9]:**
  - The rule: one review per book, so a user who already reviewed the book cannot create a duplicate. Editing is P1 (FR-026).
  - **[Open · Visual review #9]** What P0 shows in that case. Suggested: open H2 in a read-only "You've already reviewed this book" state, with the editing variant reserved for P1. *Stage boundary flagged in the design plan, §8.*
- **States:**
  - **Error:** rating missing; text over 5,000 characters; publish failure (input kept).
  - **Loading:** publishing (button disabled).
  - **Success:** "Review published".

### H3 · Post reading update (P0)

- **Purpose:** post reading progress.
- **Layout:** book → update type (Started / Progress / Finished) → progress percentage (only for Progress) → note (optional, counter) → a resulting-shelf preview → Publish.
- **Hierarchy:** type → progress → note → Publish.
- **Components:** book card (compact), segmented control, number or slider input with a text value, text area, notice, primary button.
- **Interactions [Approved]:**
  - Started and Progress set the shelf to Currently Reading. Finished sets it to Read.
  - A Started or Progress update on a book marked Read is a re-read: the shelf returns to Currently Reading, and every earlier update stays visible (D3, D3a, ruling C).
  - **[Design plan]** The shelf preview states the outcome, for example "This will move the book to Currently Reading (re-read)".
- **States:**
  - **Error:** type missing; progress outside 0–100; note over 500 characters.
  - **Loading:** publishing.
  - **Success:** "Update posted".

### D1 · Discover (P0)

- **Purpose:** personalized recommendations and catalog browsing.
- **Layout:** page header → **Recommended for you** (up to 10 recommendation cards, each with its explanation; a Refresh action) → **Browse** (catalog grid) → (P1: a search field in the header).
- **Hierarchy:** recommendations first (the personal value), then browsing.
- **Components:** book card (recommendation, grid), tag chips inside explanations, placeholder cover, skeleton, empty state, button.
- **Interactions:**
  - A card opens D2.
  - Refresh recomputes the recommendations.
  - **[Design plan]** Returning from D2 restores the grid position.
- **States:**
  - **Loading:** skeleton grid; refreshing.
  - **Empty (recommendations):** no book matches the reader's preferences. Suggest editing interests (P1) or retaking the quiz (P1). **[Open · Wireframing #10]** P0 wording, since those actions are P1.
  - **Empty (catalog):** "No books yet" (until the starter catalog is imported).
  - **Error:** retry.
- **Rules [Approved]:**
  - Up to 10 recommendations, each with "Because you like …" (D9, ruling B). Fewer are shown when fewer books match; never padded with unrelated books (I-14).
  - No diversity or "explore" section (ruling E).
  - Placeholder covers until D10.
- **[Open · Wireframing]** Number of grid columns per breakpoint. Suggested: 2 on mobile, 3–4 on tablet, 5–6 on desktop.

### D2 · Book detail (P0)

- **Purpose:** help the reader decide and act.
- **Layout:**
  - **Header:** cover or placeholder; title; authors; first published year; rating summary.
  - **Actions:** Save to Want to Read (primary), Write review, Post update.
  - Description.
  - Reviews list.
- **Hierarchy:** cover, title, and author → rating summary → actions → description → reviews.
- **Components:** book card (header), rating summary, buttons, review cards, skeleton, empty state, toast.
- **Interactions:**
  - **[Approved]** Save to Want to Read shows a confirmation, and the saved book reads back on P1 (D18).
  - **[Approved, I-2]** Saving never overwrites an existing status. If the book is Currently Reading or Read, no Save action is shown; the current status is shown instead (e.g. "You're currently reading this"; **[Open · Wireframing]** exact wording).
  - Write review → H2. Post update → H3.
- **States:**
  - **Loading:** skeleton.
  - **Empty:** "No reviews yet".
  - **Error:** book not found; load failure.
  - **Success:** "Saved to Want to Read".
- **Rules [Approved]:**
  - Below 3 ratings, show "Fewer than 3 ratings", with no average or count (D4a).
  - Private reviewers' text is omitted for non-followers, without saying so (D4).
  - Placeholder cover until D10.
  - No page count until D10.
  - **[Design plan]** No assumed page counts or imports in the prototype.

### P1 · My profile (P0; shelf organization P1)

- **Purpose:** the reader's own reading identity.
- **Layout:**
  - Profile header: avatar, name, @username, bio, counts, interests, Edit profile, Settings.
  - Sections: Want to Read, Reviews, Reading updates.
- **Hierarchy:** identity → interests → Want to Read → activity.
- **Components:** profile header (own), tag chips, book cards (compact or grid), review cards, update cards, empty states.
- **Interactions:**
  - Edit → P2. Settings → S1.
  - Cards open D2.
  - **[Approved]** Counts link to lists only in P1.
- **States:**
  - **Loading:** skeleton.
  - **Empty sections:** "No reviews yet", "Nothing saved yet", each with a next step.
  - **Error:** retry.
- **Rules [Approved]:**
  - Full shelf organization (the Currently Reading and Read views) is P1 (FR-020–022). P0 shows Want to Read (D18).
  - **[Open · Wireframing]** Whether P0 also shows the shelf status derived from updates. Suggested: no, to keep the P1 boundary.

### P2 · Edit profile (P0; interests and quiz retake P1)

- **Purpose:** update the display name, bio, and avatar.
- **Layout:** avatar uploader → display name → bio → (P1: interests editor, Retake quiz) → Save / Cancel.
- **[Approved]** The username **cannot be changed** in P0. There is no editable username field, no availability check, and no username editing (decision #11). Whether it appears read-only here is **[Open · Visual review #11a]** (below).
- **Components:** avatar uploader, text field, text area, notice, buttons.
- **Interactions:**
  - Save → success message → P1. Cancel discards changes.
  - **[Approved]** P1 retaking the quiz preserves hand-added interests (§9.2).
- **States:**
  - **Error:** validation; save failure (input kept).
  - **Loading:** saving.
  - **Success:** "Profile updated".
- **Rules [Approved]:**
  - The avatar public disclosure is repeated here.
  - **[Approved]** Username changes are excluded from P0. The database would allow them, but FR-006 does not require them. They are a possible future enhancement that needs separate approval (decision #11).
  - **[Open · Visual review #11a]** Whether the read-only username appears on P2 at all, or only on P1. Suggested: show it read-only on P2 for context.

### P3 · Other user's profile (P0; actions P1)

- **Purpose:** view another reader.
- **Variants [Approved]:**

| Variant | Shown when | Content |
|---|---|---|
| **Public** | Public profile, or the viewer is an accepted follower | Full header, interests, Want to Read, reviews, updates |
| **Locked** | Private profile, viewer not following | Avatar, display name, @username, "Private" label, counts, explanatory copy; Request is P1 |
| **Requested** (P1) | The viewer's request is pending | Locked content with a "Requested" status |
| **Not found** | The account doesn't exist, **or a block exists in either direction** | An identical "This account isn't available" page |

- **Layout:** matches P1 without the owner actions. Follow, Request, and Block are P1.
- **Interactions:** cards open D2.
- **States:**
  - **Loading:** skeleton.
  - **Empty:** "No reviews or updates yet" (public variant).
  - **Error:** retry.
- **Rules [Approved]:**
  - Nothing beyond card fields in the locked variant.
  - Blocked and missing accounts are indistinguishable.

### S1 · Settings (P0; blocked list and deletion P1)

- **Purpose:** the privacy setting and logging out.
- **Layout:**
  - Sections: **Privacy** (current setting, Change) · **Account** (Log out) · P1 links: Blocked list (S2), Delete account (S3).
- **Interactions [Approved]:**
  - Changing visibility always opens a confirmation dialog that states the consequences.
  - **To public:** your profile and activity become visible to everyone. **[Approved, I-9]** The sentence "pending follow requests will be accepted automatically" (D19) is hidden in P0 and appears only once follow requests ship in P1.
  - **To private:** current followers stay; everyone else sees only the card.
  - Log out ends the session and goes to G1.
- **States:**
  - **Loading:** saving.
  - **Success:** "Privacy updated".
  - **Error:** save failure.

---

## 6. User flows

**P0 flows** (Journeys 1–3):

| Flow | Steps | Success read-back |
|---|---|---|
| **F1 Onboarding** | G1 → G2 (13+, username check) → verify email → G3 → O1 → O2 → O3 (genre required) → D1 (up to 10 explained recommendations) → D2 → Save → confirmation → H1 | The saved book appears on P1 |
| **F2 Discover and save** | D1 → D2 → evaluate the rating summary and reviews → Save → confirmation → back to D1 at the same grid position | The saved book appears on P1 |
| **F3 Rate and review** | D2, or Post → "Write a review" → H2 → rating (required), text (optional) → Publish | With text: the review appears in H1 and D2. Rating only: D2 summary only |
| **F4 Reading updates and re-reads** | D2 → H3 Started → Currently Reading → Progress → Finished → Read → later Started or Progress → Currently Reading (re-read) | Every update visible on P1 and H1 |
| **F8 Change privacy** | S1 → change → confirmation (consequences) → saved | P3 variants change for other viewers |

**P1 flows** (layout continuity only): F5 Follow and requests (Accept or Decline, FR-040) · F6 Like and comment · F7 Matching · F9 Block and unblock (unblocking restores visibility, not follows) · F10 Delete account (re-authenticate, typed username, no grace period) · F11 Update interests and retake the quiz.

---

## 7. States reference

| Screen | Loading | Empty | Error | Success | Restricted or special |
|---|---|---|---|---|---|
| G1 | — | — | — | — | Static only |
| G2 | Submitting | — | Field errors; username taken; 13+ unchecked | Verification pending | — |
| G3 | Submitting | — | Generic credentials error | Reset email sent; password updated | Unverified-email message |
| O1 | Uploading; saving | — | File type or size; name missing | — | Public-avatar notice |
| O2 | Saving | — | Save failure | — | Consequence copy |
| O3 | Questions; submitting | — | Genre missing; too many selections; submit failure | Preparing recommendations | — |
| H1 | Skeleton; loading more | Nothing visible: point to Discover | Retry | — | Rating-only never shown |
| H2 | Publishing | — | Rating missing; length; failure | Review published | Existing review (one per book); rating-only notice |
| H3 | Publishing | — | Type or progress or note invalid; failure | Update posted | Re-read preview |
| D1 | Skeleton; refreshing | No matches; empty catalog | Retry | — | Explanation on every card |
| D2 | Skeleton | No reviews yet | Not found; retry | Saved to Want to Read | "Fewer than 3 ratings"; hidden private reviews (unmarked); placeholder cover |
| P1 | Skeleton | Per-section empty states | Retry | — | — |
| P2 | Saving | — | Validation; failure | Profile updated | Public-avatar notice |
| P3 | Skeleton | No activity yet | Retry | — | Public / locked / requested (P1) / not found (missing or blocked) |
| S1 | Saving | — | Failure | Privacy updated | Consequence dialog |
| Rate-limited actions (P1) | — | — | "Please slow down" | — | No invented thresholds |

**[Design plan] Test fixtures for prototypes:**
- Feed: public posts for new readers, and a truly empty feed.
- Discover: no recommendations; books with 0, 2, and 3 ratings; a missing cover.
- Profiles: locked, requested, following, and blocked; hidden list entries.
- Content: a rating-only review; re-read history.
- Other: privacy transitions, an invalid avatar, a deletion failure (P1).

---

## 8. Accessibility requirements

- **[Approved]** (PRD NFR-001–004):
  - Keyboard operation of every action.
  - Accessible labels on every control and field.
  - Sufficient contrast for text and interactive elements.
  - Consistent navigation labels.
  - No reliance on color alone (follow states, ratings, current navigation item).
  - Alternative text for meaningful images (avatars and covers where they carry information).
- **[Design plan]** Targets:
  - WCAG 2.1 AA contrast.
  - Touch targets ≥ 44 × 44 px.
  - Visible focus indicators.
  - Content reflows at 320 px width and 200 % zoom without loss.
  - Reduced-motion support.
- **[Design plan]** Dialogs trap focus and return it to the triggering control. Errors and success messages are announced (live regions). Inline errors are linked to their fields.
- Star rating, progress, and quiz limits all have text equivalents.
- Skeletons are hidden from assistive technology; a single "Loading" status is announced instead.
- "Load more" is a real button, and new items are announced.

## 9. Responsive requirements

- **[Approved]** Layouts for mobile, tablet, and desktop. The feed and Discover stay usable on small screens (NFR-002).
- **[Design plan]**
  - Mobile: the feed, book detail, and forms stack in a single column.
  - Book grids expand with the available width.
  - The navigation switches between bottom bar, rail, and sidebar.
  - The keyboard and navigation never cover actions.
- **Performance:** **[Approved as a PRD validation target]** LCP ≤ 2.5 s. Size images, reserve cover space (2:3) to avoid layout shift, and use skeletons.
- **[Open · Visual review #2]** Breakpoint values (default in §1.2). **[Open · Wireframing]** Grid columns (default in D1).

---

## 10. P1 screens (layout continuity only)

| Screen | Layout summary | Key rules |
|---|---|---|
| D3 Search | Search field → local results → a separate, labeled "Search more books" → external results | Opening or saving an external result imports it |
| P4 Lists | Minimal entries (avatar, name, @username) | Private entries hidden but counted, with explanatory copy; private profiles' lists restricted |
| P5 Requests | Requester entries with Accept and Decline (FR-040) | Owner only |
| H4 Post and comments | Post → like count and "liked by you" → flat comments → input | First-comment notice for private users; author or post owner can delete |
| M1 Matching | Reader cards with shared tags | No private or blocked users |
| S2 Blocked list | Minimal entries with the date blocked and Unblock | No profile links or content |
| S3 Delete account | Disclosure of what is removed → re-authenticate → type username → Delete | Immediate and permanent; no grace period; signed out to G1 |

---

## 11. Decision status (summary)

### 11.1 Approved decisions (owner, 3 Dec 2026)

| # | Decision | Ruling |
|---|---|---|
| 4 | Compose action | **Post.** Selecting it presents two options: "Write a review" (H2) and "Post a reading update" (H3). Never "Share", because it could imply resharing, which is outside the MVP. |
| 11 | Username changes | **Excluded from P0.** Edit Profile changes display name, bio, and avatar only. Username changes are a possible future enhancement requiring separate approval. Enforced in the database as well (I-6, migration M-2). |

Implementation decisions affecting screens (owner, 3 Dec 2026; full records in `decisions/OPEN-DECISIONS.md`): **I-1** live username check at G2 via a narrow database function · **I-2** D2 never overwrites an existing shelf status · **I-8** interests editing and quiz retake stay P1 · **I-9** S1 follow-request sentence hidden until P1 · **I-14** D1 shows up to 10 recommendations, never padded · **I-15** Post picker uses shelf books and catalog browsing, no search.

### 11.2 Design decisions pending visual review

These change component structure or the overall look, so settle them at or before the visual review gate. They are not product decisions.

| # | Decision | Suggested default |
|---|---|---|
| 1 | Palette, typography, logo | From the visual review, using the role-based tokens in §3.2 |
| 2 | Responsive breakpoints and navigation behavior | < 768 / 768–1023 / ≥ 1024 px; bottom bar, rail, sidebar (design plan) |
| 6 | Quiz pagination | One group per view on desktop, one question per view on mobile |
| 8 | Rating-only reviews on book detail | Listed as rating-only rows |
| 9 | P0 state when the user has already reviewed the book | A read-only "You've already reviewed this book" state; editing arrives in P1 |
| 4a | Presentation of the Post options | Menu or popover on desktop and tablet; bottom sheet on mobile; accessible either way |
| 11a | Read-only username on Edit Profile | Show it read-only for context |

### 11.3 Design choices resolved during wireframing

| # | Choice | Suggested default |
|---|---|---|
| 3 | Messages navigation visibility | Hidden (design plan) |
| 5 | Placeholder cover style | Typographic, generated the same way every time for each book, 2:3 |
| 7 | Feed text truncation | 6 lines with an in-place "Read more" |
| 10 | Discover empty-state copy | Copy only in P0; edit actions arrive with P1 |
| 12 | Optional re-read label | Optional; derived from existing posts only |
| 13 | Number of recommendation explanation tags | Up to 3, then "and N more" |
| 14 | Password hint text | Match the Supabase Auth configuration |
| — | Minor layout details not on the owner's list, placed here as the nearest category and tagged inline [Open · Wireframing]: icon set, content column width, landing hero copy and examples, verification resend, D1 grid columns, whether P0 shows a shelf status | Defaults as stated inline |

### 11.4 External dependencies

| Dependency | Affects | Until resolved |
|---|---|---|
| D10 Open Library provider test | Covers, page counts, the production catalog | Placeholder covers; mock or fixture books |
| Final quiz questions | O3 content | Draft questions |
| Final tag vocabulary | Quiz options, explanations, interests | Draft tags |

## 12. Dependencies

**[External dependency]** items. None blocks wireframing or P0 development, which use the stand-ins in §11.4.

- **D10 (conditional):** covers and page counts. Use placeholders until the 50-title Open Library test passes.
- **Quiz questions:** 10 questions (6 direct, 4 fun, in 3 groups), not written yet.
- **Tag vocabulary:** 30–40 genre, theme, and reading-style tags, not written yet. The D10 test also needs it.
- **Starter catalog:** imported only after D10 and the T30 merge rehearsal. Until then, Discover uses mock or fixture data.
- **Personas validation:** walk F1–F4 and F8 with Jordan, Alex, and Taylor before high fidelity.
