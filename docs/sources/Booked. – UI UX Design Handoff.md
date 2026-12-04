# Booked. – UI/UX Design Handoff

Dec 3, 2026 · @Imani

The system design and requirements phase is closed. This handoff turns Doc into what the UI/UX phase needs: the sitemap, every MVP screen, the core flows, the states each screen must handle, and the rules the database will enforce. Design starts with information architecture and low-fidelity wireframes for P0 screens. Labels: **P0** = MVP; **P1** = simplified, as time permits; **P2** = later.

## 1. Scope

Design every P0 screen first, then the P1 screens in simplified form. Messaging is P2 and is not designed now.

|  | Detail |
| --- | --- |
| **Fixed by approved decisions** | Which data exists, who can see it, and what each action does (SDD §2, §6, §13, §16). The design can choose layout, wording, and visual treatment, but cannot change these rules. |
| **Open for design** | Information architecture details, navigation pattern per breakpoint, card layouts, quiz presentation, copy and tone, visual identity (the Figma design system), and how Messages appears in navigation (hidden, or a "coming later" state). |
| **Conditional** | Book covers: the cover field arrives only after the D10 Open Library test passes. Until then, design with placeholder covers that also work as the permanent fallback for missing covers. |
| **Out of scope for MVP design** | Messaging, notifications, reporting, admin screens, resharing or recommending books to others in the feed, and broader genre exploration. |
| **Inputs** | Personas (Jordan, Taylor, Alex), Journeys 1–3, the PRD with the §3 amendments, SDD v1.5 (Final) |

## 2. Information architecture

The navigation from the personas document (Home, Discover, Matching, Profile, Messages) is kept. Messages is P2, so it is shown dashed. Onboarding runs once, before the tabs.

&#91;embedded content: Booked. sitemap · guest area, onboarding, 4 tabs + Messages (P2)\]

Other users' profiles open from any card or list. Book detail opens from Discover, the feed, and profiles. Settings lives under Profile. The navigation pattern per breakpoint (bottom bar or sidebar) is a design choice.

## 3. Screen inventory

The MVP needs 22 screens or views: 15 at P0 and 7 at P1 (P2 also has P1 parts). The IDs are used in the flows and states below.

| ID | Screen | Priority | Purpose and key content | Key actions | Rules (SDD) |
| --- | --- | --- | --- | --- | --- |
| G1 | Landing | P0 | Value proposition; curated static book examples | Sign up, log in | No live data for guests (D17) |
| G2 | Sign up | P0 | Email, password, username, display name, 13+ checkbox | Create account | Username 3–30, a–z 0–9 \_, checked for availability; age required (D15) |
| G3 | Log in / password reset | P0 | Email and password; reset request | Log in, reset | Generic error on failure (§6.1) |
| O1 | Profile setup | P0 | Display name, avatar, bio | Save, skip optional fields | Avatar JPEG/PNG/WebP ≤ 2 MB, public (D11) |
| O2 | Privacy choice | P0 | Public vs. private, with what each means | Choose | Copy from §6 of this handoff (D1, D5, D11) |
| O3 | Reading quiz | P0 | 10 questions in 3 groups, progress indicator | Answer, skip, submit | Genre question required; others skippable (D8) |
| H1 | Home feed | P0 | Review and reading-update cards, newest first | Open book or profile; compose; like and comment (P1) | Reviews and updates only; rating-only reviews never appear (D7, D2) |
| H2 | Write review | P0 | Book, 1–5 rating, optional text | Publish, edit (P1), delete (P1) | One review per book (§5) |
| H3 | Post reading update | P0 | Book, Started / Progress (%) / Finished, optional note | Publish | Shelf updates automatically; re-reads supported (D3, D3a) |
| D1 | Discover | P0 | 10 recommendations with "Because you like …"; browse the catalog | Open book, refresh recommendations | Explanation is P0 (ruling B) |
| D2 | Book detail | P0 | Cover or placeholder, title, authors, year, description, rating summary, reviews | Save to Want to Read, review, post update | Rating hidden below 3 ratings; private review text hidden from non-followers (D4, D4a) |
| D3 | Search results | P1 | Local results; separately labeled external results | Open, import by opening or saving | FR-019 |
| P1 | My profile | P0 | Card, bio, interests, reviews, updates, Want to Read | Edit, view lists (P1) | Shelf organization is P1 (FR-020–022) |
| P2 | Edit profile and interests | P0 / P1 | Profile fields (P0); add or remove interests and retake the quiz (P1) | Save | Retaking keeps hand-added interests (§9.2) |
| P3 | Other user's profile | P0 | Public: full profile. Private, not following: card only. | Follow or request (P1), block (P1) | Blocked users see "not found" (D1, D12) |
| P4 | Followers / following lists | P1 | Username, display name, avatar per entry | Open profile | Private users hidden from people who cannot see them; counts include them (R2b) |
| P5 | Follow requests | P1 | Pending requesters | Accept | Only the owner sees it |
| H4 | Post detail and comments | P1 | Post, flat comments, like count and "liked by you" | Comment, like, delete own | No likers list (D5, D14) |
| M1 | Matching | P1 | Reader cards with shared tags | Open profile, follow | Private and blocked users never shown (D6) |
| S1 | Settings | P0 | Privacy setting, log out | Change visibility | Switching to public accepts pending requests (D19) |
| S2 | Blocked list | P1 | Username, display name, avatar, date blocked | Unblock | Nothing else is shown (D12b) |
| S3 | Delete account | P1 | What is deleted, permanence | Re-authenticate, type username, delete | No grace period (ruling G) |
| — | Messages | P2 | Not designed | — | Decide only how the nav item appears |

## 4. Core user flows

Flows F1–F4 are P0 and come from Journeys 1–3. F5–F11 are P1. Each step names the screen and the rule the design must show.

**F1 · Onboarding (P0, Journey 1)**

1. G1 Landing → Sign up.
2. G2: enter the fields. The username is checked as the user types, and the 13+ box is required.
3. Verify the email, then log in (G3).
4. O1 profile setup (display name required; avatar and bio optional).
5. O2 privacy choice: public or private, with plain consequences.
6. O3 quiz: 10 questions in 3 groups. The genre question is required, and the others can be skipped.
7. D1 shows 10 recommendations, each with "Because you like …".
8. Open one (D2) → Save to Want to Read → confirmation → Home feed (H1).

**F2 · Discover and save (P0, Journey 2)**

1. D1 recommendations or catalog → D2 book detail.
2. Evaluate the rating summary ("Fewer than 3 ratings" until there are 3) and the reviews.
3. Save to Want to Read → confirmation → back to D1.

**F3 · Rate and review (P0, Journey 3)**

1. From D2 or the composer → H2.
2. Choose a rating (required) and optionally write text.
3. Publish. With text, the review appears in the feed; without text, it counts only on the book page, and the UI says so before publishing.
4. If the user already reviewed the book, H2 opens their existing review for editing (one review per book).

**F4 · Reading updates and re-reads (P0)**

1. D2 → H3 Started → the shelf shows Currently Reading.
2. H3 Progress (%) → still Currently Reading.
3. H3 Finished → Read.
4. Later, a Started or Progress update on the same book is a re-read: the shelf returns to Currently Reading, and every earlier update stays visible.

**F5 · Follow (P1)**

1. P3 public profile → Follow → Following.
2. P3 private profile → Request → Requested.
3. The owner accepts in P5 → Following.
4. If the owner switches to public, pending requests are accepted automatically.

**F6 · Like and comment (P1)**

1. H1 → H4 post detail.
2. Like (count and "liked by you") or comment.
3. A private user sees a one-time notice before commenting on a public post: their comment will be visible to everyone who can see that post.

**F7 · Matching (P1)**

1. M1 → reader card with shared tags.
2. P3 profile → Follow or Request (F5).

**F8 · Change privacy (P0 setting)**

1. S1 → switch visibility.
2. Confirm the consequences: going public accepts pending requests; going private keeps existing followers and hides content from everyone else.

**F9 · Block and unblock (P1)**

1. P3 → Block → confirm.
2. Each account now behaves as if the other does not exist, and follows in both directions are removed.
3. S2 Blocked list → Unblock.

**F10 · Delete account (P1)**

1. S1 → S3: read what is deleted and that it is permanent.
2. Re-authenticate.
3. Type the username to confirm → delete → signed out to G1.

**F11 · Update interests (P1)**

1. P2 → add or remove interests, or retake the quiz (O3).
2. Hand-added interests are kept, and recommendations refresh.

## 5. States by screen

Every data screen needs loading, empty, and error states (NFR-009 reliability; personas §3.4). The "restricted" column covers states that only exist because of the privacy and blocking rules; designs that forget them will look broken.

| Screen | Loading | Empty | Error | Restricted or special |
| --- | --- | --- | --- | --- |
| G2 Sign up | Submitting | — | Field errors; "username taken"; age box not checked | Waiting for email verification |
| G3 Log in | Submitting | — | One generic "email or password is incorrect" | Reset email sent |
| O3 Quiz | Loading questions | — | Genre answer missing; too many selections | Submitting, then recommendations being prepared |
| H1 Feed | Skeleton cards; loading more | New user, nothing visible yet: point to Discover and public posts | Could not load; retry | — |
| D1 Discover | Recommendations loading | No book matches the preferences: suggest editing interests | Could not load; retry | Every card shows its "Because you like …" line |
| D2 Book detail | Skeleton | No reviews yet | Book not found | "Fewer than 3 ratings" instead of an average or count; cover placeholder (D10); some reviews hidden for privacy, without saying whose |
| H2 / H3 Compose | Publishing | — | Validation (rating required, length limits); "Please slow down" (P1) | Existing review opens for editing; rating-only notice |
| P3 Other profile | Skeleton | No reviews or updates yet | Could not load | **Private, not following:** locked view with the card and Request. **Requested:** pending state. **Blocked in either direction:** the same "not found" as a missing account |
| P4 Lists (P1) | Loading | No followers or following yet | — | The count can exceed the entries shown (private users hidden); short explanatory copy. Lists of private profiles are not viewable by non-followers |
| H4 Comments (P1) | Loading | No comments yet | Could not post | Private user's first-comment notice; comments from blocked accounts are absent |
| M1 Matching (P1) | Loading | No matches yet: suggest completing the quiz | Could not load | Every card shows its shared tags |
| S2 Blocked list (P1) | Loading | No blocked accounts | — | Entries show only username, display name, avatar, date |
| S3 Delete account (P1) | Deleting | — | Re-authentication failed; username mismatch | Permanent-action warning; signed out afterwards |
| Rate-limited actions (P1) | — | — | "Please slow down" (HTTP 429) | — |

## 6. Design constraints

### 6.1 Field limits the database enforces

| Field | Limit |
| --- | --- |
| Username | 3–30 characters, lowercase a–z, 0–9, underscore; unique |
| Display name | 1–50 characters |
| Bio | Up to 300 characters |
| Avatar | JPEG, PNG, or WebP; up to 2 MB; publicly visible |
| Review text | Optional; up to 5,000 characters; rating 1–5 required |
| Reading-update note | Optional; up to 500 characters; progress 0–100% |
| Comment | 1–1,000 characters |
| Quiz | Genre question needs at least 1 answer; single-choice questions exactly 1 if answered; multiple-choice up to each question's limit |

### 6.2 Privacy copy the design must carry

- **Private profile:** people who do not follow you see only your name, username, avatar, follower and following counts, and a Request button.
- **Avatars are visible to everyone**, including on private profiles.
- **Comments on public posts are visible to everyone who can see the post**, even if your profile is private.
- **Ratings count toward a book's average anonymously.** The average and count appear only once a book has 3 ratings.
- **Going public** accepts pending follow requests. **Going private** keeps your current followers.
- **Blocking** hides both accounts from each other completely. Your Blocked list shows only what you need to recognize and unblock someone.
- **Deleting your account** is immediate and permanent: list what is removed.

### 6.3 Content rules

- The feed holds only reviews and reading updates. There are no free-form posts, no resharing, and no recommending books to others (ruling D).
- Each recommendation always shows its explanation (ruling B). There is no "explore other genres" section in the MVP (ruling E).
- Likes show a count and "liked by you" only, never who liked.
- Comments are flat, with no replies to replies.

### 6.4 Visual direction (personas and project plan)

- Social-first, in the style of Instagram and Pinterest, and not like a bookstore or library catalog.
- Book covers and profile pictures are prominent; use consistent spacing and typography and rounded cards.
- Use visual book cards with enough detail for quick decisions: cover, title, author, and the rating summary when shown.
- **Design a strong placeholder cover.** It is used for every book until D10 passes, and for any book without a cover afterwards.

### 6.5 Accessibility and responsive (PRD NFR-001–005, NFR-011)

- Keyboard access to every action; visible focus; labels on every control and form field (NFR-003).
- Sufficient contrast for text and interactive elements (NFR-004). Do not rely on color alone, for example for follow states or rating.
- Alternative text for meaningful images, including covers and avatars.
- Layouts for mobile, tablet, and desktop. The feed and Discover must stay usable on small screens (NFR-002).
- Consistent navigation labels on every main page (NFR-001).
- Performance: the PRD proposes LCP of 2.5 s or less as a validation target, which affects image sizes and skeleton use.

## 7. Dependencies and wireframe order

### 7.1 Dependencies and conditional items

| Item | Effect on design | Status |
| --- | --- | --- |
| D10 Open Library test | Real covers and page counts appear only after it passes; design placeholders now | **Conditional**; test not yet run |
| Quiz content | The 10 questions and the 30–40-tag vocabulary are not written yet. O3 wireframes can use draft text; final copy comes from this work. | Content task (also needed before the D10 test) |
| Starter catalog | Realistic Discover and book-page content once about 2,000 books are imported (after D10 and the T30 merge rehearsal) | Waiting on D10 |
| Messages in navigation | Hide it, or show a "coming later" state | Design decision |
| PRD text | The approved amendments (SDD §3) still need to be written into the PRD document | Documentation task |
| Follow-up migrations | D19 auto-accept and the D10 fields are specified but not yet migrated; no design impact | Implementation task |

### 7.2 Recommended order for information architecture and low-fidelity wireframes

1. **IA and navigation:** confirm the sitemap (§2) and the navigation pattern for mobile and desktop.
2. **F1 onboarding (P0):** G1, G2, O1, O2, O3, D1, the path Persona Jordan takes.
3. **Book detail and composing (P0):** D2, H2, H3, including the rating threshold and placeholder cover.
4. **Home feed (P0):** H1 with both card types, plus the empty state for a new user.
5. **Profiles and privacy (P0):** P1, P3 in all four states (public, private locked, requested, blocked as "not found"), and S1.
6. **P1 screens:** H4, P4, P5, M1, D3, S2, S3.
7. **Usability check:** walk Journeys 1–3 through the wireframes with the three personas before moving to high fidelity.
