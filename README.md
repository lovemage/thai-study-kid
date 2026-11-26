# Thai Sprout

An iPad-friendly Thai consonant introduction for ages 6–8. Eleven island chapters teach all 44 consonants in the ก→ฮ order used in Thai classrooms, four letters per island; the parent explorer also opens any letter directly. The home screen is an adventure map: each chapter is an island that starts grey and withered and comes alive with an animation once its four letters are done; the next island unlocks after the previous one. Each lesson follows Listen → Write → Play with large buttons, English or Traditional Chinese hints, animated vocabulary and finger/Pencil practice.

## Teacher voice (built-in files)

**What is said shows and lights up.** While a Thai clip plays, a caption slides in at the top (`#say-caption`): the kind of clip (letter name, word, spelling out, vowel, rhyme) and its parts with what each part is (กอ the letter → ไก่ chicken; รอ letter → เอือ vowel → เรือ whole word; สระอัว vowel name → อัว vowel sound); the part being said jumps and turns honey, parts already said fade. It is never shown in the matching game. Also, the part being said lights up (`dist/say-sync.js`): on a letter page กอ lights the big letter and ไก่ the picture word; a word card lights its word and pops its letter; in This week's words each step of the spelling-out (รอ… เอือ… เรือ) lifts its pieces and the rhyme lights each word in turn. Elements join with `data-say="<clip>:<parts>"`; part start times come from `dist/assets/voice/timings.json`, made from the pauses in the audio by `node tools/voice-timings.mjs` (run it after building voice files; clips without a clear pause are shared out evenly). For school words, `hl` in `spelling.js` says which pieces each spoken part lights. The matching game never lights anything, so it cannot give the answer away.

The teacher voice is AI speech (`google/gemini-3.8-flash-tts`, voice `Sulafat`, through OpenRouter), made ahead of time for the fixed lesson scripts in `netlify/voice-catalog.json` and shipped as `dist/assets/voice/<clip>.mp3` (mono 64 kb/s). The app plays these files (`clipURL` in `dist/voice.js`), so no voice server or API key is needed at run time, on any host, and nothing is sent to a speech service. The service worker keeps each clip once heard, for offline use.

After changing `dist/data.js`, `dist/vocab.js` or `dist/spelling.js`: run `node make-voice-catalog.cjs`, then `node tools/build-voice-files.mjs` (needs ffmpeg). It keeps existing files, downloads clips the Netlify site already generated, and generates new ones with `OPENROUTER_API_KEY` (from the environment or `C:\Users\admin\Documents\.env`; this uses OpenRouter credits). Delete a file to rebuild it. Original NIU Thai letter-name recordings remain the fallback for letter names; school-word clips fall back to the device's own voice. The Netlify Function `/api/voice` still exists but the app no longer calls it.

## Run and deploy

**GitHub Pages (main public copy):** every push to `main` publishes `dist/` to https://lovemage.github.io/thai-study-kid/ (`.github/workflows/pages.yml`). A static host has no sign-in server, so there the app opens as a guest straight to the island map, and progress stays in that browser (`staticHost` in `dist/app.js`; preview locally with `?static` on localhost). Paths in the manifest, service worker and legal pages are relative so the site works in the `/thai-study-kid/` sub-folder.

**Netlify (with member sign-in):** the instructions below.

**Every release that changes any file in `dist/` must bump `VERSION` in `dist/sw.js`.** Installed copies keep serving their cached release until a new worker installs; the new one waits until every window of the app is closed, then takes over and deletes older `sprout-pwa-*` caches (progress, lesson audio and the Whisper model are kept). Deploy only from this folder.

`npm ci`, then `npx netlify dev` for the complete application. For the static interface, `python -m http.server 5173 --directory dist`; static previews use the production Netlify voice API. Deploy with `npx netlify deploy --prod --site c4a2b956-8f82-43d1-ac2f-fbd084ca5a39 --no-build --dir dist --functions netlify/functions`.

The public site requires no ChatGPT account. Tap a sound button to unlock audio on iPad Safari. Use Safari's Add to Home Screen if desired. Drawing supports Pointer Events, pointer capture, touch-action:none and high-DPI canvases. Progress is saved in this browser and, for signed-in members, in their account. Drawings last for the visit and are never saved or exported. No handwriting grading is performed.

## Members: Google and LINE sign-in

The app opens on a sign-in page; a grown-up signs in with Google or LINE before the islands open. The page language follows the browser (any `zh` locale shows Traditional Chinese) until someone picks English or 中文. A returning member goes straight to the island map, also offline.

- Netlify Function `netlify/functions/account.mjs` serves `/api/me` (GET record, PUT save, DELETE sign out), `/api/auth/google` and `/api/auth/line[/callback]`. Shared logic and checks are in `netlify/account-core.mjs`.
- Google: Google Cloud project *Gemini API* (`gen-lang-client-0200659460`), OAuth web client *Thai Sprout Web*. The browser gets a Google ID token (popup; redirect inside the installed app) and the server checks it against Google's keys. LINE: channel `2012186443` under provider *WACA login*; code flow with state and nonce, verified with LINE's verify endpoint.
- Either way the server then sets its own HttpOnly session cookie for 60 days. Records live in Netlify Blobs store `thai-sprout-members` at `google/<sub>` or `line/<sub>`: profile (name, email for Google, picture) and the learning record. Saves merge, so finished steps never disappear when two devices meet; a grown-up's reset replaces the record.
- Only the same member's own progress in the browser (e.g. made offline) merges into the account. Anything else (another member's, or progress left from before sign-in was required) is replaced by the account's record, so a new account starts at the first island and ก. Signing out clears progress from the device.
- Environment variables (Netlify, all scopes): `SESSION_SECRET` (32+ random characters) and `LINE_CHANNEL_SECRET`. Client and channel IDs are public and set in `account.mjs`. Allowed origins / callback URLs are the production site and `http://localhost:8888`; add any new domain in both consoles.
- Terms and privacy pages (English and Chinese): `dist/terms.html`, `dist/privacy.html`. Tests: `node --test tests/account.test.mjs`.

## Learning and sources

Consonant introduction; vowels and tone rules are outside these starter lessons. Letter-name words do not always start with the target letter. ฃ and ฅ are historical. Use the writing animation for direction; the pale tracing letter guides shape.

Thai letter-name recordings and writing models: NIU SEAsite, https://seasite.niu.edu/Thai/basic/alpha_cons_table.htm. The stroke-order GIFs were traced into vector stroke paths (dist/assets/writing.json, with each source URL); the same path drives the smooth writing demo, the pale tracing guide and the copy model. Starter illustrations are original SVG; additional explorer pictures use device emoji. Fonts: DM Sans and Noto Sans Thai Looped (looped letterforms, matching handwriting), with system fallbacks. No analytics.

## Verification

Run `node --test tests/voice.test.mjs` and `node check-assets.cjs`. Tests cover API request construction, PCM/WAV integrity, invalid input/origin rejection, missing credentials, provider failures, response size limits and all 44 lesson assets. Browser verification covers drawing, progression, matching feedback and language switching. Actual iPad Safari / Pencil hardware and a native speaker review of generated pronunciation remain separate checks.

API references: https://openrouter.ai/docs/guides/overview/multimodal/tts and https://ai.google.dev/gemini-api/docs/speech-generation.

## Spoken prompt on every page

Every page opens with its own spoken English prompt, and the Hint button repeats the prompt of the page on screen (`pagePrompt()` in `app.js`): the map (`intro-map`, not while an island wakes up), each letter's Listen page (`explain-<id>`, a sentence about that letter's picture; ฃ and ฅ say they are no longer written), Write (`hint-write`), the game (`hint-play`, then the question), a correct answer (`well-done`), the word cards (`intro-words`, then `words-done` once all three are heard), a finished island (`island-done`) and the 44-letter explorer (`intro-library`). `introThen()` plays the prompt and starts the next sound when it ends; if it has not started within 6 s or cannot play, the page carries on without it. Texts are in `make-voice-catalog.cjs`.

## Landscape, letter names twice, word friends

Thai Sprout is played sideways. Upright phones and tablets (portrait with a touch screen) see a turn-the-device screen and sound stops; the installed app asks for landscape (`orientation` in the manifest; iPadOS ignores it, so the screen covers that case).

Arriving at a letter plays its name automatically, twice with a short breath between (`TeacherVoice.play(id, fallback, button, 2)`); Listen, the card and the game question also say it twice. Each clip says the name once (`กอ ไก่`), so the AI voice and the original recordings repeat the same way. Every one of the 44 names starts with the consonant + อ (กอ, ขอ, … ฮอ).

After the matching game is solved, three everyday words that use the letter appear (animals, food, fruit, plants, family, school…), from `dist/vocab.js`, with the letter highlighted together with its vowel and tone marks. Tap a card to hear it (`vocab-<letter>-<1..3>` clips). Next letter stays locked until each card has been tapped and heard to the end (the voice announces `ended` after the last reading; an interrupted word must be heard again). A word whose sound cannot load counts once tapped, so missing audio never blocks a child. Every letter ends with its words: tapping Next before they appear, or without solving the game, brings them up first (a skipped game leaves the letter unfinished).

In a lesson, the top-left **Map** (選擇小島) button returns to the island map; the bottom **Previous letter** button goes to the previous letter on the island from any step (wrapping in the explorer), and reads **Map** on an island's first letter. Tests: `node --test tests/word-friends.test.mjs`. ฃ and ฅ are no longer written and ฌ is almost unused, so their cards use the sound twin (ข, ค, ช) and say so. The word list needs a native speaker's review.

## Look: Korean sticker style

The design follows Midjourney drafts chosen by the owner (`midjourney/`; prompts in `docs/design/midjourney-prompts.md`): die-cut stickers with white edges, puffy pill buttons, paper grain, pastel cards. Two SVG filters in `index.html` (`#sticker` for 300-unit island art, `#sticker-sm` for the mascot and small icons) draw the white die-cut edge and soft shadow; animated sky pieces on the islands stay outside the filter. The mascot is a bean-shaped sprout (`sprout` in `app.js`). The design system is the last block of `style.css`: tokens plus eight component families (page, sheet, panel, sticker tile, buttons, chips and progress, bubbles, sea map), documented in `docs/design/ui-system.md`. Paper and sea textures come from Codex (`docs/design/codex-backgrounds.md`, `dist/assets/ui/`) and switch on with `class="ui-art"` on `<html>`; until then CSS stand-ins show.

Each island also shows its four letter pictures on the beach as sticker residents (`islandResidents()` in `islands.js`): hidden while it sleeps, they grow back one by one when it wakes. Letter pictures (one per letter, on the Listen page and in the game) come from `docs/design/codex-letters.md` (`dist/assets/letters/<id>.webp`, switch `letterArt` in `data.js`; the built-in drawings are the fallback). Word-card illustrations are made outside the code: `docs/design/codex-assets.md` is the brief (132 WebP stickers in `dist/assets/vocab/<letter>-<1..3>.webp`). Until `vocabArt` in `dist/vocab.js` is `true` the cards show emoji, and a missing file falls back to its emoji. The service worker keeps seen illustrations for offline use.

## Letter reveal and illustrated writing modes

Each new letter starts with its card face down. Tap the card or Listen: the cover shows a waiting animation while audio downloads and decodes. Actual audio playback triggers a lifted 3D flip and short sparkle. Prefetching alone never reveals the card. Failed or cancelled playback leaves it covered; replay keeps an already revealed card open. Reduced-motion preferences show the result without the turn or sparkles.

Writing modes use illustrated buttons (dotted tracing, copying from a model, independent writing) with a selected check mark and accessible English/Chinese names. The coach hint and practice canvas change together. Run `node --test tests/reveal.test.mjs` for readiness, repeated taps, cancellation and failed audio checks.

## Matching game cards

Find my friend begins with all three choices covered. The question audio's playback-start event flips them in a short left-to-right sequence, then enables answering. Failed loading and unrelated hint/reward sounds never reveal answers. The answer labels are also hidden from accessibility names until the reveal. Replaying audio keeps the current question's positions stable.

Each new round samples two distinct distractors and shuffles all three choices. The previous full arrangement for that letter is saved in browser progress and cannot repeat immediately. Correct answers may naturally recur in the same column when the other choices change; there is no predictable left-middle-right cycle. Tests: `node --test tests/quiz-cards.test.mjs tests/reveal.test.mjs`.

## This week's words (school spelling list)

The 📒 **This week's words** button (header, and the grown-ups panel) opens the words the class teacher sends home each week for the Monday spelling test. Sets live in `dist/spelling.js` (`spellingSets`; the last set is shown); the screen is `dist/spell-app.js`. Set 3: เรือ เสือ เกลือ มะเขือ บัว วัว ตัว หัว มัว พวก.

Words are learned through their spelling patterns, not one by one. Each set is grouped into word families (set 3: the เ◌ือ "sandwich", the ◌ัว "hat", and ◌ัว + an ending letter, where the hat ◌ั disappears: พ + ◌ัว + ก = พวก). Four activities:

1. **Find the pattern**: the vowel frame has one empty place; each letter friend makes a rhyming word, heard spelled the classroom way (รอ… เอือ… เรือ), and the family ends with all its words read together.
2. **Build the word**: tap the pieces in writing order (เ before the letter friend). Coloured places show the pattern (letter friend green, vowel coral, ending teal, มะ lilac); look-alike decoys (◌ึ for ◌ื, ◌ั in พวก) make the pattern matter, and a wrong piece says why.
3. **Write it**: trace a pale model on four-line paper, or look, say, hide, write and check against an overlay. The child checks; nothing is graded. Each word is written three times.
4. **Monday test**: dictation without colours; words missed on the first try are then corrected three times each, as the teacher asks.

Progress per set (`spelling` in the learning record: families found, words built and written, best/last test, days practised) is saved with the member's account (`cleanSpelling`/`mergeData` in `netlify/account-core.mjs`); the days practised are shown to the grown-up who signs the word book. Clips are `sp<set>-w-<n>` (word), `sp<set>-s-<n>` (spelled out), `sp<set>-chant-<family>`, `sp-vowel-<family>` and `sp-*` page prompts, generated into the catalog by `make-voice-catalog.cjs`. If a clip cannot play, the device's own voice reads the same text. Word pictures: เรือ, เสือ and วัว reuse the letter and word-card art; the others are Codex stickers in `dist/assets/spelling/<set>-<n>.webp` (brief `docs/design/codex-spelling.md`), and a missing file falls back to the emoji. Tests: `node --test tests/spelling.test.mjs`. **To add next week's set**, append a set to `spellingSets` (words with pieces and types, families, decoys), run `node make-voice-catalog.cjs`, bump `VERSION` in `dist/sw.js` and deploy. The words, spellings-out and meanings need a native speaker's review.
