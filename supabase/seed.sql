-- Booked. FND-6 fixture seed: LOCAL AND TEST ONLY. Never run against production (spec 01 §4).
--
-- *** DRAFT CONTENT ***
-- The real quiz questions and tag vocabulary are an external dependency (spec 04, SDD §17.2).
-- Everything below is a draft stand-in that follows the approved structure (D8: 10 questions in
-- 3 groups, 6 direct and 4 fun, genre question required). These fixture books are test data,
-- not the starter catalog import (which waits for D10 and T30). Book descriptions are short
-- original summaries written for testing.
--
-- Deferred (approved slice plan): seed users A–E for the security suite (FND-3).
--
-- Loaded automatically by `supabase db reset`. Runs as the postgres role, so RLS does not apply.

do $$
declare
  q_id integer;
  o_id integer;
  b_id uuid;
  rec  record;
  opt  record;
begin
  ----------------------------------------------------------------------------------------------
  -- Tags (DRAFT vocabulary: 12 genres, 10 themes, 8 reading styles = 30)
  ----------------------------------------------------------------------------------------------
  insert into public.tags (tag_type, name, slug) values
    ('genre', 'Fantasy', 'fantasy'),
    ('genre', 'Science fiction', 'science-fiction'),
    ('genre', 'Mystery', 'mystery'),
    ('genre', 'Thriller', 'thriller'),
    ('genre', 'Romance', 'romance'),
    ('genre', 'Historical fiction', 'historical-fiction'),
    ('genre', 'Literary fiction', 'literary-fiction'),
    ('genre', 'Horror', 'horror'),
    ('genre', 'Nonfiction', 'nonfiction'),
    ('genre', 'Memoir', 'memoir'),
    ('genre', 'Young adult', 'young-adult'),
    ('genre', 'Classics', 'classics'),
    ('theme', 'Found family', 'found-family'),
    ('theme', 'Coming of age', 'coming-of-age'),
    ('theme', 'Adventure', 'adventure'),
    ('theme', 'Friendship', 'friendship'),
    ('theme', 'Identity', 'identity'),
    ('theme', 'Justice', 'justice'),
    ('theme', 'Survival', 'survival'),
    ('theme', 'Love and loss', 'love-and-loss'),
    ('theme', 'Humor', 'humor'),
    ('theme', 'Magic', 'magic'),
    ('reading_style', 'Fast-paced', 'fast-paced'),
    ('reading_style', 'Slow burn', 'slow-burn'),
    ('reading_style', 'Short reads', 'short-read'),
    ('reading_style', 'Epic length', 'epic-length'),
    ('reading_style', 'Character-driven', 'character-driven'),
    ('reading_style', 'Plot-driven', 'plot-driven'),
    ('reading_style', 'Atmospheric', 'atmospheric'),
    ('reading_style', 'Cozy', 'cozy');

  ----------------------------------------------------------------------------------------------
  -- Quiz (DRAFT): 10 questions, 3 groups. Q1 (genre) is the only required question.
  -- Each option maps to one or more tags through quiz_option_tags.
  ----------------------------------------------------------------------------------------------
  for rec in
    select * from (values
      -- group, position, category, answer type, min, max, prompt, options as 'Label=tag1,tag2|...'
      (1, 1, 'direct', 'multi_choice', 1, 3, 'Which genres do you enjoy most?',
       'Fantasy=fantasy|Science fiction=science-fiction|Mystery=mystery|Thriller=thriller|Romance=romance|Historical fiction=historical-fiction|Literary fiction=literary-fiction|Horror=horror|Nonfiction=nonfiction|Memoir=memoir|Young adult=young-adult|Classics=classics'),
      (1, 2, 'direct', 'multi_choice', 0, 3, 'Which themes pull you in?',
       'Found family=found-family|Coming of age=coming-of-age|Adventure=adventure|Friendship=friendship|Identity=identity|Justice=justice|Survival=survival|Love and loss=love-and-loss|Humor=humor|Magic=magic'),
      (1, 3, 'direct', 'single_choice', 0, 1, 'What pace do you prefer?',
       'Fast and gripping=fast-paced,plot-driven|Slow and immersive=slow-burn,atmospheric|Somewhere in between=character-driven'),
      (2, 1, 'direct', 'single_choice', 0, 1, 'How long do you like your books?',
       'Short (under 250 pages)=short-read|Medium=character-driven|Long and epic=epic-length'),
      (2, 2, 'direct', 'multi_choice', 0, 2, 'What do you read for?',
       'Escape to another world=fantasy,magic|Learn something new=nonfiction|Feel all the feelings=love-and-loss,romance|Solve a puzzle=mystery|A good laugh=humor,cozy'),
      (2, 3, 'direct', 'multi_choice', 0, 2, 'Which main characters do you root for?',
       'Underdogs finding their place=coming-of-age,identity|A team of misfits=found-family,friendship|Detectives and sleuths=mystery,justice|Survivors against the odds=survival,thriller'),
      (3, 1, 'fun', 'single_choice', 0, 1, 'Pick a perfect weekend.',
       'Hiking somewhere wild=adventure,survival|A rainy day under a blanket=cozy,atmospheric|Exploring a museum=historical-fiction,nonfiction|A late-night movie marathon=thriller,horror'),
      (3, 2, 'fun', 'single_choice', 0, 1, 'Pick a drink to read with.',
       'Hot cocoa=cozy,romance|Black coffee=mystery,fast-paced|Herbal tea=literary-fiction,slow-burn|Something fizzy=humor,young-adult'),
      (3, 3, 'fun', 'single_choice', 0, 1, 'Choose a place to live for a year.',
       'A castle with a library=fantasy,classics|A space station=science-fiction|A seaside village=romance,cozy|A busy city=literary-fiction,character-driven'),
      (3, 4, 'fun', 'single_choice', 0, 1, 'Pick a superpower.',
       'Time travel=historical-fiction,science-fiction|Reading minds=thriller,mystery|Talking to animals=magic,adventure|Never needing sleep=epic-length')
    ) as t(group_no, pos, category, answer_type, min_sel, max_sel, prompt, options)
  loop
    insert into public.quiz_questions (prompt, category, answer_type, min_selections, max_selections, group_no, position)
    values (rec.prompt, rec.category::public.quiz_category, rec.answer_type::public.answer_type,
            rec.min_sel, rec.max_sel, rec.group_no, rec.pos)
    returning id into q_id;

    for opt in
      select o.ordinality as pos, split_part(o.item, '=', 1) as label, split_part(o.item, '=', 2) as tag_slugs
      from unnest(string_to_array(rec.options, '|')) with ordinality as o(item, ordinality)
    loop
      insert into public.quiz_options (question_id, label, position)
      values (q_id, opt.label, opt.pos)
      returning id into o_id;

      insert into public.quiz_option_tags (option_id, tag_id)
      select o_id, t.id from public.tags t where t.slug = any (string_to_array(opt.tag_slugs, ','));
    end loop;
  end loop;

  ----------------------------------------------------------------------------------------------
  -- Fixture books (test data; curated tags). Covers are set below (migration 13).
  ----------------------------------------------------------------------------------------------
  for rec in
    select * from (values
      ('The Hobbit', array['J.R.R. Tolkien'], 1937, 'A homebody is swept into a quest with a company of dwarves.', 'fantasy,adventure,classics,cozy'),
      ('A Wizard of Earthsea', array['Ursula K. Le Guin'], 1968, 'A gifted young wizard must face the shadow his pride released.', 'fantasy,magic,coming-of-age,short-read'),
      ('The Name of the Wind', array['Patrick Rothfuss'], 2007, 'A legendary figure tells the true story of his early life.', 'fantasy,magic,epic-length,character-driven'),
      ('Dune', array['Frank Herbert'], 1965, 'A young heir is caught in a struggle over a desert planet.', 'science-fiction,epic-length,survival,atmospheric'),
      ('The Martian', array['Andy Weir'], 2011, 'A stranded astronaut uses science and stubbornness to stay alive.', 'science-fiction,survival,humor,fast-paced'),
      ('The Left Hand of Darkness', array['Ursula K. Le Guin'], 1969, 'An envoy tries to understand a world without fixed genders.', 'science-fiction,identity,slow-burn'),
      ('Project Hail Mary', array['Andy Weir'], 2021, 'A lone teacher wakes on a spaceship with a mission to save Earth.', 'science-fiction,friendship,humor,plot-driven'),
      ('The Hound of the Baskervilles', array['Arthur Conan Doyle'], 1902, 'Holmes investigates a family curse on the misty moors.', 'mystery,classics,atmospheric,short-read'),
      ('And Then There Were None', array['Agatha Christie'], 1939, 'Ten strangers on an island are accused of past crimes.', 'mystery,thriller,plot-driven,short-read'),
      ('The Thursday Murder Club', array['Richard Osman'], 2020, 'Four retirees take on a real murder case.', 'mystery,humor,cozy,friendship'),
      ('Gone Girl', array['Gillian Flynn'], 2012, 'A marriage unravels after a wife disappears.', 'thriller,fast-paced,plot-driven'),
      ('Rebecca', array['Daphne du Maurier'], 1938, 'A new bride lives in the shadow of her husband''s first wife.', 'thriller,classics,atmospheric,slow-burn'),
      ('Pride and Prejudice', array['Jane Austen'], 1813, 'Two proud people misjudge each other in Regency England.', 'romance,classics,humor,character-driven'),
      ('The Rosie Project', array['Graeme Simsion'], 2013, 'A precise professor designs a survey to find a wife.', 'romance,humor,cozy'),
      ('Outlander', array['Diana Gabaldon'], 1991, 'A nurse falls through time into eighteenth-century Scotland.', 'romance,historical-fiction,epic-length,adventure'),
      ('All the Light We Cannot See', array['Anthony Doerr'], 2014, 'Two young lives cross during the Second World War.', 'historical-fiction,love-and-loss,literary-fiction'),
      ('The Book Thief', array['Markus Zusak'], 2005, 'A girl in wartime Germany finds comfort in stolen books.', 'historical-fiction,coming-of-age,love-and-loss,young-adult'),
      ('Wolf Hall', array['Hilary Mantel'], 2009, 'Thomas Cromwell rises through the court of Henry VIII.', 'historical-fiction,literary-fiction,slow-burn,epic-length'),
      ('Never Let Me Go', array['Kazuo Ishiguro'], 2005, 'Friends from a boarding school slowly learn their purpose.', 'literary-fiction,love-and-loss,identity,slow-burn'),
      ('To Kill a Mockingbird', array['Harper Lee'], 1960, 'A child watches her father defend a man in a Southern town.', 'classics,justice,coming-of-age,literary-fiction'),
      ('Frankenstein', array['Mary Shelley'], 1818, 'A scientist creates life and flees from what he made.', 'horror,classics,science-fiction,atmospheric'),
      ('The Haunting of Hill House', array['Shirley Jackson'], 1959, 'Four guests stay in a house with a dark reputation.', 'horror,atmospheric,short-read'),
      ('Mexican Gothic', array['Silvia Moreno-Garcia'], 2020, 'A socialite visits a decaying mansion to check on her cousin.', 'horror,atmospheric,historical-fiction'),
      ('Sapiens', array['Yuval Noah Harari'], 2011, 'A brief history of how humans came to rule the planet.', 'nonfiction'),
      ('Educated', array['Tara Westover'], 2018, 'A woman raised off the grid finds her way to university.', 'memoir,nonfiction,identity,survival'),
      ('Born a Crime', array['Trevor Noah'], 2016, 'Stories from a childhood in South Africa under apartheid.', 'memoir,humor,coming-of-age'),
      ('The Hate U Give', array['Angie Thomas'], 2017, 'A teenager speaks out after witnessing a police shooting.', 'young-adult,justice,identity,coming-of-age'),
      ('Six of Crows', array['Leigh Bardugo'], 2015, 'A crew of outcasts plans an impossible heist.', 'young-adult,fantasy,found-family,plot-driven'),
      ('The House in the Cerulean Sea', array['TJ Klune'], 2020, 'A caseworker visits an orphanage for magical children.', 'fantasy,found-family,cozy,magic'),
      ('Little Women', array['Louisa May Alcott'], 1868, 'Four sisters grow up during and after the Civil War.', 'classics,friendship,coming-of-age,character-driven'),
      ('The Hunger Games', array['Suzanne Collins'], 2008, 'A girl volunteers for a televised fight to the death.', 'young-adult,science-fiction,survival,fast-paced'),
      ('Anxious People', array['Fredrik Backman'], 2019, 'A failed robbery turns into an unlikely hostage situation.', 'literary-fiction,humor,friendship,character-driven')
    ) as t(title, authors, year, description, tag_slugs)
  loop
    insert into public.books (title, authors, first_published_year, description)
    values (rec.title, rec.authors, rec.year, rec.description)
    returning id into b_id;

    insert into public.book_tags (book_id, tag_id, source)
    select b_id, t.id, 'curated' from public.tags t where t.slug = any (string_to_array(rec.tag_slugs, ','));
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------------------------
-- Book covers (migration 13; D10 narrowed to these 32 seed books, owner decision 2026-12-04).
-- Open Library work key, cover ID and cover edition for each fixture book, found by title and first
-- author and checked one by one (Frankenstein corrected by hand to the 1818 work; Outlander and All
-- the Light We Cannot See have work-level covers, so no edition). Evidence and the owner's verification:
-- docs/testing/D10-SEED-COVER-CHECK.md. Future catalog imports stay conditional on the full D10 test.
-- ----------------------------------------------------------------------------------------------
update public.books b
set ol_work_id = v.ol_work_id, cover_id = v.cover_id, cover_edition_key = v.cover_edition_key
from (values
  ('The Hobbit'                   , '/works/OL27482W'   , 14627509, 'OL51711263M'),
  ('A Wizard of Earthsea'         , '/works/OL59798W'   , 13617691, 'OL9137999M'),
  ('The Name of the Wind'         , '/works/OL8479867W' , 11480483, 'OL7993641M'),
  ('Dune'                         , '/works/OL893414W'  , 11481354, 'OL32848840M'),
  ('The Martian'                  , '/works/OL17091839W', 11447888, 'OL32815550M'),
  ('The Left Hand of Darkness'    , '/works/OL59800W'   , 10618463, 'OL31935740M'),
  ('Project Hail Mary'            , '/works/OL21745884W', 11200092, 'OL32553390M'),
  ('The Hound of the Baskervilles', '/works/OL262454W'  ,  8063264, 'OL22882960M'),
  ('And Then There Were None'     , '/works/OL471565W'  , 11172296, 'OL32520899M'),
  ('The Thursday Murder Club'     , '/works/OL20878311W', 10201431, 'OL28274140M'),
  ('Gone Girl'                    , '/works/OL16239762W',  8368314, 'OL25651771M'),
  ('Rebecca'                      , '/works/OL36633W'   ,  8238729, 'OL20941526M'),
  ('Pride and Prejudice'          , '/works/OL66554W'   , 14348537, 'OL47044678M'),
  ('The Rosie Project'            , '/works/OL16813583W', 10186221, 'OL25972501M'),
  ('Outlander'                    , '/works/OL3261155W' , 14428230, null),
  ('All the Light We Cannot See'  , '/works/OL16821606W', 14559680, null),
  ('The Book Thief'               , '/works/OL5819456W' , 15267110, 'OL16514196M'),
  ('Wolf Hall'                    , '/works/OL464512W'  ,  8345848, 'OL23230303M'),
  ('Never Let Me Go'              , '/works/OL59038W'   ,  1047334, 'OL9129121M'),
  ('To Kill a Mockingbird'        , '/works/OL3140822W' , 14351077, 'OL26467746M'),
  ('Frankenstein'                 , '/works/OL450063W'  , 12356249, 'OL35649409M'),
  ('The Haunting of Hill House'   , '/works/OL3171069W' ,  4289014, 'OL3558861M'),
  ('Mexican Gothic'               , '/works/OL20759125W', 10239163, 'OL28091195M'),
  ('Sapiens'                      , '/works/OL17075811W',  8634250, 'OL26234146M'),
  ('Educated'                     , '/works/OL18139176W',  8314077, 'OL26620627M'),
  ('Born a Crime'                 , '/works/OL17824318W',  8294078, 'OL26412866M'),
  ('The Hate U Give'              , '/works/OL17714701W', 11521588, 'OL26246256M'),
  ('Six of Crows'                 , '/works/OL17332479W', 12667417, 'OL25908319M'),
  ('The House in the Cerulean Sea', '/works/OL20656224W',  9312772, 'OL27930457M'),
  ('Little Women'                 , '/works/OL29983W'   ,  8775559, 'OL27300715M'),
  ('The Hunger Games'             , '/works/OL5735363W' , 12646537, 'OL37079404M'),
  ('Anxious People'               , '/works/OL20793817W', 10087939, 'OL28146704M')
) as v(title, ol_work_id, cover_id, cover_edition_key)
where b.title = v.title and b.ol_work_id is null;
