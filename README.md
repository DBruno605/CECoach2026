# Critical Evaluation Coach: Credibility & Worldview

A step-by-step web coach that walks each ENG 101 student through the two gaps in the Critical Evaluation drafts:

1. **Credibility from outside the essay**: find a cited source on Zadie Smith's background, collect the facts, judge them, and build a CSET paragraph with an APA reference entry.
2. **Worldview**: separate Smith's claim from her worldview, hunt for clues in "Joy," name the worldview, test it against the student's second source, and build a CSET paragraph.

A final **Polish** step checks both paragraphs for clarity: possible comma splices, sentences over about 35 words, vague openers ("This shows," "There is"), weak verbs, casual wording and contractions, quotations dropped in without a signal phrase, punctuation around citations, the essay title in quotation marks, and transitions between sentences. These are suggestions, not grades; students decide what to fix and tick a box when they've reviewed them.

Students sign in with their **first and last name and a 4-digit PIN** they choose. Work autosaves to Upstash Redis (with a backup in the browser). You read everything at **/review.html**.

## Files

| File | What it is |
|---|---|
| `index.html` | The student coach |
| `review.html` | Instructor review page (progress, both paragraphs, working notes, notes to students, CSV export) |
| `api/load.js` | Student sign-in: creates the record on first visit and checks the PIN after that |
| `api/save.js` | Autosave |
| `api/review.js` | Instructor-only: list all records, save a note, reset a PIN, delete a record |
| `api/_redis.js` | Shared helper. It calls Upstash's REST API with `fetch`, so there are **no npm packages to install** |

## Deploy on Vercel

1. Put this folder in a GitHub repo (or run `vercel` from inside it).
2. In Vercel, **Add New → Project**, import the repo. Framework preset: **Other**. No build command is needed.
3. **Storage → Marketplace → Upstash (Redis)**, create a database, and connect it to this project. That adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables automatically. If you made the database at upstash.com instead, add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` yourself. Either pair works.
4. **Settings → Environment Variables**: add `TEACHER_KEY` (any password you choose; you'll type it on the review page).
5. Optional: add `COACH_PREFIX` (e.g., `ce-fall26`) to keep this class's data separate if you reuse the same Upstash database for other tools. The default is `cecoach`.
6. Redeploy after adding variables.

The student link is `https://<your-project>.vercel.app/` and your review page is `https://<your-project>.vercel.app/review.html`.

## Posting it

- **Brightspace (Del Tech):** in the unit's content area, add a link to the coach and set it to open in a new window or tab. A new tab avoids the storage problems pages can have inside an LMS frame.
- **Try it without saving anything:** add `?demo=1` to the URL (`https://<your-project>.vercel.app/?demo=1`). Demo mode saves only in your browser and never touches Upstash.

## Using the review page

- The list shows each student's progress and last save; **Submitted** appears once they press **Submit to my instructor**.
- Click a student to read both paragraphs, the polish suggestions still open at their last save, the reference entry, and all their working notes (sort-quiz scores, facts, clues, verdicts).
- **Note to student**: type feedback and press **Save note**. It appears at the top of the coach the next time they sign in.
- **Reset PIN**: for a student who forgot theirs. Their next sign-in sets a new PIN and keeps their work.
- **Download CSV**: one row per student with both paragraphs, for your records or the gradebook.

## Notes

- A student's record is keyed to their name. If someone signs in with a different spelling, they get a fresh record. Delete the stray one from the review page.
- PINs are stored only as salted hashes.
- The automatic checks (citation present, third person, length, and so on) are guidance, not grading. They're deliberately forgiving.
