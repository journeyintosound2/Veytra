# Veytra: architecture, decisions and roadmap

Last updated: 12 Oct 2026

## What exists (prototype v1, drums)
- Static web app, no build step, in `Documents/GitHub/Veytra` on Jeff's Mac. Intended host: GitHub Pages. Installable as a home-screen web app, works offline.
- Kit: Alesis Turbo drum module (USB-MIDI out, USB-B port). Pieces: snare, 3 toms, hi-hat, crash, ride, kick, hi-hat pedal.
- 19 original lessons in 4 worlds: Meet the kit, First grooves, Around the toms, Dance floor.
- Modes per lesson: Listen, Learn slowly (wait mode), Practice (loops, auto speed-up +5 BPM at 90% or better), Play for stars (60/80/92% for 1/2/3 stars; the 3rd star needs full tempo). One star unlocks the next lesson.
- Player profiles per device (localStorage). Settings: timing strictness, note speed, click, backing, app drum sounds, on-screen pads, unlock all.
- Your kit page: connect, live pad test, Map my kit wizard, Check my timing (latency calibration).

## Key technical decisions
- **iPad limitation:** Safari/WebKit on iPad and iPhone has no Web MIDI API (WebKit bug 107250 still open as of Oct 2026). So the web app can't hear the kit on the iPad. It works in Chrome or Edge on Mac/Windows/Chromebook/Android. The iPad gets touch pads only.
- **Path to iPad:** wrap the same web app in a native shell (Capacitor or a small Swift WKWebView app) on the Mac with Xcode. The shell forwards CoreMIDI bytes with `window.veytraMidi(status, note, velocity, performance.now())`. No other app changes are needed.
- Timing: the song clock is in beats from performance.now(). MIDI event timestamps are used for judging. Audio is scheduled on the Web Audio clock through getOutputTimestamp. Judging windows at Normal: perfect ±40 ms, good ±85 ms, ok ±135 ms.
- Sounds are synthesised in Web Audio (no samples). Fonts (Unbounded, Atkinson Hyperlegible, OFL) are self-hosted.
- Copyright stance: original grooves and basic shared patterns only. No recreating recorded songs. Melodics is the reference for the experience, not for any assets or names.

## Lesson format (js/lessons.js)
- Each bar is a set of grid strings per lane. String length sets the grid: 4/8/16/12. Symbols: `x` hit, `R`/`L` sticking, `o` open hi-hat, `-` rest.
- `form` sets the bar order. `bpm` is full speed, `startBpm` is where practice starts. `chords` + `style` drive the backing band.

## Roadmap ideas
1. Test on the real Alesis Turbo in Chrome on the Mac. Check the default note map and the timing calibration.
2. Native iPad wrapper.
3. MIDI keyboard / piano track on the same engine.
4. Velocity/accent lessons, a lesson editor, practice streaks.

## Upgrade, stage 1 (23 Dec 2026)
Plan: five stages, each played on the real kit before the next starts. 1 one outstanding lesson, 2 practice tools and every screen, 3 full course of about 40 lessons, 4 daily goal, streaks and badges, 5 the family's own audio tracks (kept on the computer, never pushed to GitHub).

Stage 1 changes:
- Lessons can be songs: `song` is a list of named sections, each with bars, chords and a feel. `buildChart` turns either format into notes, bars and sections. "Your first rock beat" is now a 40-bar song (about 1 min 53 s at 85 BPM).
- The engine counts every note three ways: per loop, per drum and per section. Results show each drum and each part, one coach tip, and "Practise this bit" for the weakest part. `Session` takes a `section` to loop one part; a single part never earns stars.
- `gentle: true` on a world or lesson means extra hits cost nothing. Set on the first two worlds.
- Drums are recordings from Virtuosity Drums (CC0), 28 MP3s, about 660 KB, with 2 to 4 loudness layers per drum. Synthesised drums remain as the fallback. Recordings have their own service-worker cache.
- Backing band moved to `js/band.js`: bass, electric piano, pad, lead and shaker, arranged per section.
- Play screen: notes and stage are pre-drawn pictures, song bar across the top, timing meter under the strike line, Early and Late in their own colours with the word. `effects` setting (auto, full, simple); auto drops to simple if frames run slow.
- Hi-hat pedal position (controller 4) is read and shown on Your kit but not yet used, because the Turbo's behaviour is unconfirmed.

Not yet verified on real hardware: timing feel, loudness balance by ear, frame rate on the old MacBook.

## Upgrade, stage 2 (23 Dec 2026)

Practice tools and every screen brought up to the stage 1 look.

- **Pause** (`js/play.js`, `Session.hold()` / `release()` in `js/engine.js`): the Pause button or Esc stops the song clock. Carry on counts 3, 2, 1 before the notes move again. From the pause panel a player can start again, loop one part (which switches to practice), or change speed. In practice the speed changes straight away; in a scored run a new speed starts the song again. Switching tabs pauses rather than ending the go.
- **Practice history** (`js/storage.js`, key `veytra.history`): every go adds `{t, lesson, mode, section, bpm, acc, stars, secs}`, capped at 600 entries per player. `js/progress.js` shows minutes per day, lessons and recent goes; results show the last eight scored goes for that lesson.
- **Backup and restore** (`V.store.exportData`, `describeBackup`, `importData`): one JSON file holding players, stars, history and settings (including the kit map and timing correction). Restore shows who is in the file and asks before replacing anything. This is how progress moves to another computer.
- **Setup steps** (`js/setup.js`): connect, check the pads, check the timing. Offered on the home screen until done or dismissed (`settings.setupDone`).
- **Screens**: home has an "up next" card and the week's practice; the lesson page leads with the four ways to play; the kit page is now "Kit and settings" with three tabs.
- Service worker cache is `veytra-v7`.

Checked with simulated drumming in Chrome (22 browser checks, 27 engine checks). Not yet confirmed on the real kit or the old MacBook.

## Upgrade, stage 3 part 1 (23 Dec 2026): level 1 for true beginners

Written for children aged 8 and 10 with very little drumming. One new skill per lesson, eight bars each (about 25 to 30 seconds), ending in a song that uses only what the level taught.

1. Hello, kit (finding each drum) 2. Steady snare (counting) 3. Stop and go (rests, new) 4. Boom (kick) 5. Boom chick (foot and hand taking turns) 6. Crash in (two things together, new) 7. Hi-hat highway (the "ands") 8. Kit parade (new, a 70-second song).

- Lesson ids are unchanged, so stars are kept. A lesson that has already been played stays unlocked even though new lessons now sit before it (`V.isUnlocked`).
- New optional lesson fields: `skill` (the "New skill" line) and `names` (plain names for patterns).
- Service worker cache is `veytra-v8`.
- Levels 2 onward are still the earlier lessons and will be reworked after the level 1 play test.

## Restyle and open mode (23 Dec 2026)

- The look now follows Mills Maths Tools: a navy board (header, "up next" card, player page and the whole play screen), sun-yellow main buttons, the rainbow rule, white rounded cards on a pale background, and Inter for all text (`fonts/inter-latin-wght-normal.woff2`, SIL Open Font Licence). The Unbounded and Atkinson files in `fonts/` are no longer used and can be deleted.
- `css/styles.css` is driven by tokens at the top. Light pages use the `:root` set; anything inside `.board`, `.play` or `.topbar` gets the navy set.
- Open mode: a small checkbox at the bottom of the home screen (also in Kit and settings) sets `settings.unlockAll`, which unlocks every lesson. An "Open mode" chip shows in the header while it is on. Meant for development.
- Service worker cache is `veytra-v9`.

## The full beginner course and teaching screens (23 Dec 2026)

Written for any beginner, not one age group. 37 lessons in 5 levels, each level ending in a song:

1. Meet the kit (8): finding drums, counting, rests, kick, boom chick, crash, hi-hat "ands"; song Kit parade.
2. First grooves (7): three at once, hand and foot, two hands, the rock beat, crash landing, first fill; song Your first rock beat.
3. Build the beat (7): extra kick, pop groove, swap the beat, ride, hat to ride, stop and start; song Backbeat boulevard.
4. Around the toms (8): tom tour, tom slide, floor tom beat, short fill, groove and fill, sixteenths, big finish; song Tom thunder.
5. New feels (7): kick on every count, four on the floor, half-time, gear change, fast hats, two-bar beat; song Encore.

- All 22 earlier lesson ids are kept, so stars carry over. Some lessons moved level or changed content (Encore is now a full song).
- Every lesson has a `skill` line. Shared bar patterns (XK, POP, RIDE, HALF, fills) are constants at the top of `js/lessons.js`.
- Play screen: the highway only draws lanes for the drums the lesson uses (`Highway.lanes`). On-screen pads do the same.
- Lesson page: a kit picture with only the drums in use coloured in (`kitSvg(used)`).
- Home: each level is a guided path of lesson cards with the skill as a one-line description.
- Not done: accents (loud and soft) need hit-strength scoring in the engine; open hi-hat lessons wait until we know what the Turbo's pedal sends.
- Service worker cache is `veytra-v10`.

## Play-along songs (23 Dec 2026)

A recording the family owns, with a simple scored beat on top. The recorded drum part, melody and lyrics are not transcribed.

- `js/songs.js`: a song looks like a lesson, with id `song-<key>-<beat>` and an `audio` field. The key is a hash of the file, so the same file on another computer finds the same timing and stars. Recordings live in IndexedDB (`veytra-songs`); titles and timing live in localStorage (`veytra.songs`) and go into backups. Recordings never do.
- `js/beat.js` (background worker): onset detection, tempo to about 0.01 BPM, beat and bar position, tap-along correction, and WSOLA slowing at 70% and 85%.
- `Track` in `js/songs.js` keeps the notes in step with the recording by easing the note clock toward the audio clock.
- Four beats per song: slow and steady, boom chick, add the hi-hat, rock beat. Songs are split into eight-bar parts, and each can be switched off or renamed.
- Song stars are separate from course stars.
- Breaks: some songs stop the beat for a quiet middle section and restart off the old count. `steadyStretches` in `js/beat.js` finds each steady stretch, and `barAfterRestart` finds the new beat one by matching a part heard earlier, such as the chorus. The gap becomes one listen-only part (`meta.breaks`, `layout` in `js/songs.js`). `tempoMap` squeezes it to a whole number of bars, and `Session.setPace` follows that.
- Quiet opening and closing parts start switched off.
- Limits: 4/4 only, and the same tempo on both sides of a break. A song recorded without a click may drift.
- Tested with generated songs and one commercial recording, with simulated drumming only. Not yet played on the real kit.
- `.gitignore` blocks audio files except the drum recordings in `sounds/kit`.
- Service worker cache is `veytra-v12`.

## Piano (23 Dec 2026)

- Each player has an `instrument` (`drums` if missing, so older players are unchanged). Courses are registered with `V.addCourse`. One MIDI connection serves both; each device is judged a kit or a piano from its name, or by what the person says in setup, and only the one for the current screen is heard.
- `PianoSession` and `PianoRoll` extend the drum session and highway. A note's lane is its MIDI key number (middle C is 60). Notes of 1.5 beats or more must be held: the hold is 40% of the note's score, and 75% of the length counts as full.
- Play-along needs notes, and a recording has none, so `chords.js` drafts major and minor chords per half bar in a worker, and the chord page is where a person corrects them. Stored on the song as `chords` (one per bar: `C`, `C|F` or `-`), `chordGrid`, `chordCheck`, `songKey` and `cents`. If the beat is moved, the chords no longer match the grid and are worked out again.
- Four parts are made from the same chords: one note, chords, two hands, keep the pulse. Each chord has one fixed right-hand shape near middle C.
- Songs and their chords stay in the browser. Never put them in this public folder.
- `chords.js`: tones above 420 Hz count less (singing), pitches present all through the song are taken out of the bass (kick drums), and bars that repeat 8 or 16 half bars apart support each other.
- Measured: about 98% of half bars right on generated songs kept out of the tuning. On one real recording, scored against published charts, 76 of 77 bars and 92% of half bars; the finder was tuned on it, so other songs will do less well.
- `V.piano.warm(notes)` makes the piano sounds one at a time while a lesson or song page is open, so pressing Play doesn't stall an older computer. Tested with simulated playing, not yet on a real piano.
- Ideas: sevenths, songs in three, following a melody.

## The full piano course (23 Dec 2026)

- 47 lessons in six levels. Level 1 is in `js/pianolessons.js`, the rest in `js/pianocourse.js`, which loads after `pianosongs.js` so the chord lessons use `V.chordShape`: the same shapes as a person's own songs.
- Each player has `pianoStart`: `new`, `basics`, or missing until asked. `basics` opens every piano lesson and starts "Up next" at the level marked `basics: true`. It changes nothing else, so switching back and forth never touches stars.
- Play-along has two more parts, `roll` and `groove`, so stronger players have somewhere to go. Players who know the basics are first offered Chords instead of One note.
- `noteHelp` (`full`, `letters`, `none`) sets what is written on the falling notes.
- Backing chords can change halfway through a bar: `'C|G'`.
- Checked with simulated playing, not yet with a real beginner. Watch which lessons people get stuck on.

## The polished release (23 Dec 2026)

- **Rewards** (`js/rewards.js`, key `veytra.rewards`): per player, `{goal, log: {day: seconds}, badges, weekly, goalDay, touch}`. The log is built from the old practice history the first time. A run survives two rest days. Challenges are picked from the week, so everyone gets the same three. Rewards are in backups; older backups still restore.
- **Loud and soft** (`js/touch.js`): each player's soft and loud levels are measured once and the line is drawn between them. Notes carry `dyn` (`loud` or `soft`). A note at the right time but the wrong strength loses 40% of its points. When there is no way to tell (on-screen pads, or a kit that sends one strength), strength is not scored.
- **Hi-hat check** (`js/touch.js`, `settings.hat`): `{way: 'note', open, closed}`, `{way: 'pedal', ...}` or `{way: 'none'}`. Map my kit also fills it in. The `open-hats` world has `needs: 'hat'`; `V.worldOpen` hides it, and `V.courseLessons` is the list to use for counts and "next".
- **Band** (`js/band.js`): lessons and songs with `sound` use a named style (rock, pop, reggae, disco, ballad, synth) with plucked-string guitar, organ and bells worked out ahead in `V.band.prepare`. Lessons without `sound` use the earlier band.
- **Jam songs** (`js/jams.js`): six original songs. Lesson ids are `jam-<song>-<level>`, and their stars are counted apart from the course. The `free` level uses the engine's `free` mode: nothing is judged.
- **Screens**: lesson groups fold, and only the current one starts open; the lesson page marks one suggested step (Listen, then Learn slowly, Practice, Play for stars); results put the buttons straight under the score, and the numbers behind **All the numbers**. `V.ui.modeCards` draws the four ways to play for lessons and for a person's own songs.
- **Course sizes**: drums 43 lessons in 6 levels, plus 5 when the hi-hat check passes. Piano 51 in 7 levels. All earlier ids are kept.
- **Updates**: `sw.js` now always asks the server whether a file has changed, so an update can't mix old and new files. Cache is `veytra-v17`.
- Checked with simulated playing only: every lesson and jam level in every mode, the old data and backup, offline use, and a processor slowed four times. Not yet tried on the real kit or piano: how hard "soft" and "loud" are, what the Turbo's pedal sends, and the balance of the band by ear.

## Pads (23 Dec 2026)

- `instrument` can now be `pads`. Lanes are `p1` to `p16`, numbered as printed on the KeyLab (1 top left, 16 bottom right). `V.PAD_LANES` lists them from the bottom row up. `V.LANES` is still drums only.
- `js/pads.js` has the four sound kits, the picture of the pads and `PadSession`, which extends the drum session. `js/padcourse.js` has 31 lessons. `js/padpages.js` has setup, settings and the Pad studio with its looper.
- **One device, two instruments**: a keyboard with pads is recognised by name and is kind `both`. Pads arrive on MIDI channel 10 (notes 36 to 51, from the bottom left), keys on any other channel. Its second port, named DAW or MIDIIN2, carries transport buttons and is ignored. The note numbers come from published KeyLab MkII mappings, so a changed preset may differ: "Teach Veytra my pads" saves a layout in `padMap`.
- **Sound**: these keyboards are silent, so Veytra always plays the pads, and plays the piano when `controllerSound` is on. A digital piano still follows `pianoSounds`.
- `controllerShift` corrects the octave on a keyboard with pads, separately from a digital piano's `pianoShift`.
- Loops are in `veytra.loops`, `{playerId: [loop]}`, up to 30 each. They are checked when read, and are in the backup.
- Checked with simulated playing only, not yet on a real KeyLab.
