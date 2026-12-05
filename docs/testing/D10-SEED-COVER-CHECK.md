# D10 (narrowed) · Open Library check for the 32 seed books

| | |
|---|---|
| **Decision** | Owner, 4 Dec 2026: D10 is narrowed to the 32 seed books, checked one by one ("option A"). Future catalog imports stay conditional on the full D10 test (50 titles) and the T30 merge rehearsal. See `docs/decisions/OPEN-DECISIONS.md` §6a. |
| **Used by** | Migration 13 (`20261204220013_book_covers.sql`) and the cover block at the end of `supabase/seed.sql` |
| **Status** | Checked by Claude Code against Open Library on 4 Dec 2026. **Verified by the owner on 4 Dec 2026: all 32 match** (works and covers). |

## Method

1. For each seed book, Open Library search by title and first author (`/search.json`), keeping only results with an exact title match.
2. Each match was checked by hand: same title and author, and the work is the original book (not a study guide, abridgement or later record).
3. `cover_id` is the work's main cover (`cover_i`). `cover_edition_key` is the edition that cover belongs to (from the search result, or the Covers API `olid` when the search had none).
4. Every cover was downloaded in the medium (M) and large (L) sizes: all 32 load. The app uses L, resized by the app server.
5. Next.js image handling was tested with a real cover: Open Library redirects to archive.org, the app server follows the redirect and serves the image (200, image/webp). Readers' browsers made no requests to Open Library or archive.org.

**Result:** automatic search 31/32 correct works (Frankenstein wrong), 32/32 covers. After the correction: **32/32 works and 32/32 covers** (the full D10 bar is 45/50 works and 40/50 covers).

## Owner check

Open the work link and confirm it is the same book (title and author); open the cover link and confirm the image is a cover of that book. The owner checked every row on 4 Dec 2026: all 32 match.

| # | Seed title | First author | Open Library work | Cover | Edition | Note | Owner check |
|---|---|---|---|---|---|---|---|
| 1 | A Wizard of Earthsea | Ursula K. Le Guin | [OL59798W](https://openlibrary.org/works/OL59798W) | [13617691](https://covers.openlibrary.org/b/id/13617691-M.jpg) | [OL9137999M](https://openlibrary.org/books/OL9137999M) |  | ✅ |
| 2 | All the Light We Cannot See | Anthony Doerr | [OL16821606W](https://openlibrary.org/works/OL16821606W) | [14559680](https://covers.openlibrary.org/b/id/14559680-M.jpg) | — | Cover is attached to the work, not an edition, so no edition key. | ✅ |
| 3 | And Then There Were None | Agatha Christie | [OL471565W](https://openlibrary.org/works/OL471565W) | [11172296](https://covers.openlibrary.org/b/id/11172296-M.jpg) | [OL32520899M](https://openlibrary.org/books/OL32520899M) |  | ✅ |
| 4 | Anxious People | Fredrik Backman | [OL20793817W](https://openlibrary.org/works/OL20793817W) | [10087939](https://covers.openlibrary.org/b/id/10087939-M.jpg) | [OL28146704M](https://openlibrary.org/books/OL28146704M) |  | ✅ |
| 5 | Born a Crime | Trevor Noah | [OL17824318W](https://openlibrary.org/works/OL17824318W) | [8294078](https://covers.openlibrary.org/b/id/8294078-M.jpg) | [OL26412866M](https://openlibrary.org/books/OL26412866M) |  | ✅ |
| 6 | Dune | Frank Herbert | [OL893414W](https://openlibrary.org/works/OL893414W) | [11481354](https://covers.openlibrary.org/b/id/11481354-M.jpg) | [OL32848840M](https://openlibrary.org/books/OL32848840M) |  | ✅ |
| 7 | Educated | Tara Westover | [OL18139176W](https://openlibrary.org/works/OL18139176W) | [8314077](https://covers.openlibrary.org/b/id/8314077-M.jpg) | [OL26620627M](https://openlibrary.org/books/OL26620627M) |  | ✅ |
| 8 | Frankenstein | Mary Shelley | [OL450063W](https://openlibrary.org/works/OL450063W) | [12356249](https://covers.openlibrary.org/b/id/12356249-M.jpg) | [OL35649409M](https://openlibrary.org/books/OL35649409M) | Automatic match picked a 2017 record; corrected by hand to the main work. | ✅ |
| 9 | Gone Girl | Gillian Flynn | [OL16239762W](https://openlibrary.org/works/OL16239762W) | [8368314](https://covers.openlibrary.org/b/id/8368314-M.jpg) | [OL25651771M](https://openlibrary.org/books/OL25651771M) |  | ✅ |
| 10 | Little Women | Louisa May Alcott | [OL29983W](https://openlibrary.org/works/OL29983W) | [8775559](https://covers.openlibrary.org/b/id/8775559-M.jpg) | [OL27300715M](https://openlibrary.org/books/OL27300715M) | Right work; Open Library lists a wrong first-publish year (1848). Not used by the app. | ✅ |
| 11 | Mexican Gothic | Silvia Moreno-Garcia | [OL20759125W](https://openlibrary.org/works/OL20759125W) | [10239163](https://covers.openlibrary.org/b/id/10239163-M.jpg) | [OL28091195M](https://openlibrary.org/books/OL28091195M) |  | ✅ |
| 12 | Never Let Me Go | Kazuo Ishiguro | [OL59038W](https://openlibrary.org/works/OL59038W) | [1047334](https://covers.openlibrary.org/b/id/1047334-M.jpg) | [OL9129121M](https://openlibrary.org/books/OL9129121M) |  | ✅ |
| 13 | Outlander | Diana Gabaldon | [OL3261155W](https://openlibrary.org/works/OL3261155W) | [14428230](https://covers.openlibrary.org/b/id/14428230-M.jpg) | — | Cover is attached to the work, not an edition, so no edition key. | ✅ |
| 14 | Pride and Prejudice | Jane Austen | [OL66554W](https://openlibrary.org/works/OL66554W) | [14348537](https://covers.openlibrary.org/b/id/14348537-M.jpg) | [OL47044678M](https://openlibrary.org/books/OL47044678M) |  | ✅ |
| 15 | Project Hail Mary | Andy Weir | [OL21745884W](https://openlibrary.org/works/OL21745884W) | [11200092](https://covers.openlibrary.org/b/id/11200092-M.jpg) | [OL32553390M](https://openlibrary.org/books/OL32553390M) |  | ✅ |
| 16 | Rebecca | Daphne du Maurier | [OL36633W](https://openlibrary.org/works/OL36633W) | [8238729](https://covers.openlibrary.org/b/id/8238729-M.jpg) | [OL20941526M](https://openlibrary.org/books/OL20941526M) |  | ✅ |
| 17 | Sapiens | Yuval Noah Harari | [OL17075811W](https://openlibrary.org/works/OL17075811W) | [8634250](https://covers.openlibrary.org/b/id/8634250-M.jpg) | [OL26234146M](https://openlibrary.org/books/OL26234146M) |  | ✅ |
| 18 | Six of Crows | Leigh Bardugo | [OL17332479W](https://openlibrary.org/works/OL17332479W) | [12667417](https://covers.openlibrary.org/b/id/12667417-M.jpg) | [OL25908319M](https://openlibrary.org/books/OL25908319M) |  | ✅ |
| 19 | The Book Thief | Markus Zusak | [OL5819456W](https://openlibrary.org/works/OL5819456W) | [15267110](https://covers.openlibrary.org/b/id/15267110-M.jpg) | [OL16514196M](https://openlibrary.org/books/OL16514196M) | Right work; Open Library lists a wrong first-publish year (1998). Not used by the app. | ✅ |
| 20 | The Hate U Give | Angie Thomas | [OL17714701W](https://openlibrary.org/works/OL17714701W) | [11521588](https://covers.openlibrary.org/b/id/11521588-M.jpg) | [OL26246256M](https://openlibrary.org/books/OL26246256M) |  | ✅ |
| 21 | The Haunting of Hill House | Shirley Jackson | [OL3171069W](https://openlibrary.org/works/OL3171069W) | [4289014](https://covers.openlibrary.org/b/id/4289014-M.jpg) | [OL3558861M](https://openlibrary.org/books/OL3558861M) |  | ✅ |
| 22 | The Hobbit | J.R.R. Tolkien | [OL27482W](https://openlibrary.org/works/OL27482W) | [14627509](https://covers.openlibrary.org/b/id/14627509-M.jpg) | [OL51711263M](https://openlibrary.org/books/OL51711263M) |  | ✅ |
| 23 | The Hound of the Baskervilles | Arthur Conan Doyle | [OL262454W](https://openlibrary.org/works/OL262454W) | [8063264](https://covers.openlibrary.org/b/id/8063264-M.jpg) | [OL22882960M](https://openlibrary.org/books/OL22882960M) |  | ✅ |
| 24 | The House in the Cerulean Sea | TJ Klune | [OL20656224W](https://openlibrary.org/works/OL20656224W) | [9312772](https://covers.openlibrary.org/b/id/9312772-M.jpg) | [OL27930457M](https://openlibrary.org/books/OL27930457M) |  | ✅ |
| 25 | The Hunger Games | Suzanne Collins | [OL5735363W](https://openlibrary.org/works/OL5735363W) | [12646537](https://covers.openlibrary.org/b/id/12646537-M.jpg) | [OL37079404M](https://openlibrary.org/books/OL37079404M) |  | ✅ |
| 26 | The Left Hand of Darkness | Ursula K. Le Guin | [OL59800W](https://openlibrary.org/works/OL59800W) | [10618463](https://covers.openlibrary.org/b/id/10618463-M.jpg) | [OL31935740M](https://openlibrary.org/books/OL31935740M) |  | ✅ |
| 27 | The Martian | Andy Weir | [OL17091839W](https://openlibrary.org/works/OL17091839W) | [11447888](https://covers.openlibrary.org/b/id/11447888-M.jpg) | [OL32815550M](https://openlibrary.org/books/OL32815550M) |  | ✅ |
| 28 | The Name of the Wind | Patrick Rothfuss | [OL8479867W](https://openlibrary.org/works/OL8479867W) | [11480483](https://covers.openlibrary.org/b/id/11480483-M.jpg) | [OL7993641M](https://openlibrary.org/books/OL7993641M) |  | ✅ |
| 29 | The Rosie Project | Graeme Simsion | [OL16813583W](https://openlibrary.org/works/OL16813583W) | [10186221](https://covers.openlibrary.org/b/id/10186221-M.jpg) | [OL25972501M](https://openlibrary.org/books/OL25972501M) |  | ✅ |
| 30 | The Thursday Murder Club | Richard Osman | [OL20878311W](https://openlibrary.org/works/OL20878311W) | [10201431](https://covers.openlibrary.org/b/id/10201431-M.jpg) | [OL28274140M](https://openlibrary.org/books/OL28274140M) |  | ✅ |
| 31 | To Kill a Mockingbird | Harper Lee | [OL3140822W](https://openlibrary.org/works/OL3140822W) | [14351077](https://covers.openlibrary.org/b/id/14351077-M.jpg) | [OL26467746M](https://openlibrary.org/books/OL26467746M) |  | ✅ |
| 32 | Wolf Hall | Hilary Mantel | [OL464512W](https://openlibrary.org/works/OL464512W) | [8345848](https://covers.openlibrary.org/b/id/8345848-M.jpg) | [OL23230303M](https://openlibrary.org/books/OL23230303M) |  | ✅ |

## Notes

- The **first-publish year** shown on D2 comes from the seed, not from Open Library, so the two wrong Open Library years have no effect.
- **The Haunting of Hill House:** the large image is small (4.7 KB) but valid; it displays correctly.
- If a cover is later removed from Open Library, the app shows the typographic placeholder (UX §4.2), so a broken cover never breaks a page.
- Page counts (`page_count_median`) were not added (owner decision B).
