# Veytra

Learn to play drums with an electronic drum kit, piano with a digital piano, or pads on a keyboard like the Arturia KeyLab. Notes fall towards the line; play each one as it lands. Lessons build up step by step, with stars, tempo goals and a player profile for each person, and you can play along with songs you own.

Each player picks an instrument, and can swap at any time with the Drums, Piano and Pads buttons on the home screen.

## Play it

### 1. Put it on GitHub Pages (once)

1. Push this folder to a GitHub repository (for example with GitHub Desktop).
2. On GitHub, open the repository, then **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/Veytra/`.

Every time you push changes, the site updates. If a device keeps showing an old version, bump `VERSION` in `sw.js`.

### 2. Plug in the kit

1. Connect the USB port on the back of the Alesis Turbo module to the computer. The module has a square USB-B port, so you need a USB-B to USB-C (or USB-A) cable, the same kind printers use.
2. Turn the module on.
3. Open the site in **Chrome** or **Edge**. Go to **Your kit** and tap **Connect kit**. Allow MIDI devices when the browser asks.
4. Hit each pad. The matching drum lights up on screen. If a pad lights the wrong drum, use **Map my kit**.
5. Run **Check my timing** once. It measures any delay in your setup and corrects for it.

The kit's own sound still comes from the module (its headphone or output jack). By default Veytra only plays its own drum sounds for the on-screen pads, so you don't hear everything twice.

To choose where Veytra's sound plays, go to **Your kit → Sound**. Pick the speakers (for example the Mac's built-in speakers if sound is going to the drum module's headphones). Chrome only lists speakers after you allow the microphone once; Veytra switches it straight off and never records. Turn **Hear your kit through these speakers** to **On** to hear the kit through those speakers too.

### 3. Plug in the piano

Written for the Yamaha Portable Grand DGX-620. Most digital pianos with a USB socket work the same way. If the piano already works with Melodics on this computer, the cable and driver are already right: skip to step 4.

1. Use a cable from the piano's **USB TO HOST** socket (the square one) to the computer, with no hub in between. The flat USB TO DEVICE socket is for memory sticks and won't work.
2. The DGX-620's manual asks for Yamaha's **USB-MIDI driver** to be installed first, on both Mac and Windows. Get it from Yamaha's support site.
3. Connect the cable, then switch the piano on. If you unplug or switch off, wait about six seconds before going again.
4. Close Melodics and any other music program, because on some computers only one program can use the piano at a time.
5. Open the site in **Chrome** or **Edge**, choose **Piano**, then **Set up my piano**. Allow MIDI devices when the browser asks. The three steps connect the piano, find middle C and check the timing.

If the piano is connected but no keys arrive, check its **PC Mode**: hold DEMO for more than a second and choose OFF. PC1 stops the keys being sent.

The piano makes its own sound, so Veytra stays quiet when you play. The song and the backing band come out of the computer.

### 4. Plug in a keyboard with pads

Written for the Arturia KeyLab 61 MkII, and set up to recognise other common keyboards with pads by name. The keys play the piano lessons and the 16 pads play the pad lessons.

1. Run a USB cable from the keyboard to the computer. A KeyLab needs no driver.
2. Close Analog Lab, or you may hear everything twice.
3. On the KeyLab, press the small round **Pad** button just left of the pads.
4. Open the site in **Chrome** or **Edge**, choose **Pads**, then **Set up my pads**. Allow MIDI devices when the browser asks.
5. Hit all 16 pads. If one lights up the wrong picture, use **Teach Veytra my pads** and hit them in order, 1 to 16.
6. For the keys, choose **Piano**, then **Set up my piano**. If the notes sound an octave out, press **Oct −** and **Oct +** together.

A KeyLab makes no sound of its own, so Veytra plays both the piano and the pads. Turn the piano sound off under **Your piano** if another music app is playing it. On a computer keyboard, the block from **1 2 3 4** down to **Z X C V** is laid out like the pads.

### The iPad question

Safari, and every other browser on iPad and iPhone, doesn't support Web MIDI, so a web app on the iPad can't hear the kit, the piano or the pads. Apple hasn't committed to adding it. Options, from easiest to most work:

| Option | What it takes | Kit works? |
|---|---|---|
| Chrome on a Mac, Windows PC, Chromebook or Android tablet | Nothing extra | Yes |
| iPad with on-screen pads | Nothing extra. Good for trying lessons without the kit | No, touch only |
| Native iPad wrapper (Capacitor or a small Swift app around this web app) | A Mac with Xcode. Free Apple ID installs to your own iPad but must be re-installed every 7 days; the Apple Developer Program removes that limit | Yes |

The app is built for the wrapper route: any native shell only needs to forward MIDI bytes by calling `window.veytraMidi(status, note, velocity, performance.now())`. Nothing else changes.

### Without a kit

On a computer keyboard: **A S D F G H J** play hi-hat, crash, snare, tom 1, tom 2, floor tom and ride. **Space** is the kick. On a tablet, the on-screen pads appear automatically when no kit is connected.

### Running it locally

Web MIDI needs a secure page, so open it through a small local server rather than double-clicking the file:

```
cd Veytra
python3 -m http.server 8000
```

Then open `http://localhost:8000` in Chrome.

## How the lessons work

Each lesson has four ways to play:

- **Listen** plays the pattern so you can hear it.
- **Learn slowly** stops each note on the line until you hit the right pad. No timing pressure.
- **Practice** loops the pattern. With auto speed-up on, every loop at 90% or better adds 5 BPM until full speed.
- **Play for stars** is one scored run. 60% earns one star, 80% two, 92% three. The third star needs full speed.

Some lessons are whole songs with named parts (intro, verse, chorus). For those, Practice loops one part at a time, the results show a score for each drum and each part, and **Practise this bit** loops the part that went worst. In the first two groups of lessons, extra hits don't take points off.

Earning one star unlocks the next lesson. **Unlock every lesson** in Settings is there for grown-ups.

### Daily goal, runs, badges and challenges

- The **Today** card shows minutes played against a daily goal. It starts at 5 minutes; change it under **My progress**. Stopping a lesson early still counts, and so does time spent finding notes in Learn slowly.
- Practising on different days builds a **run**. A day or two off doesn't break it.
- Three **challenges** are set each week. Nothing is lost if they aren't finished.
- **Badges** are kept for good. Players who already had stars were given the badges they'd earned.

### Loud and soft

The **Loud and soft** drum lessons and **Soft and loud** piano lessons score how hard you play as well as when. The first time, Veytra asks for five soft notes and five loud ones, because every player and every kit is different. Each player does this once, and can redo it under Kit (or Piano) and settings. On a computer keyboard, hold Shift for loud. On-screen pads are scored for timing only.

### Open and closed hi-hat

Some kits send a different signal when the hi-hat pedal is up, and some don't. **Kit and settings → Check my hi-hat** finds out. If the kit can tell, five **Open the hi-hat** lessons appear at the end of the course. If not, they stay hidden and nothing else changes.

### The pad course and the Pad studio

There are 31 pad lessons in five levels: **First pads**, **Build a beat**, **Light and heavy**, **Bass and chords** and **Whole tracks**. Five of them are whole songs. Beside the falling notes is a picture of the 16 pads, and each one fills with colour as its next note gets close. The bottom row is drums, the row above has more drums, then bass notes, then chords. Each bass note sits under the chord it matches.

The **Pad studio** has no notes and no score. Pick one of four sound kits, press Record, wait for four clicks and play. The loop goes round, and each time round is a new layer, so **Undo layer** takes off the last thing played. Save up to 30 loops for each player. They stay in that browser and go into the backup.

### Jam songs

Six original songs in six styles, with a full band. Each has parts from very easy to hard, for drums and for piano, plus **Free play**, where the band plays and you do what you like.

### Play along with a song you own

1. On the home screen, under **Play along**, press **Add a song** and pick an MP3, M4A or WAV. Songs bought from the iTunes Store work. Apple Music and Spotify downloads are locked and won't open.
2. Veytra finds the tempo and beat one. Listen to the click over the song, near the start and near the end, and fix it if needed. You can also choose which parts the drums play in.
3. Pick a beat, from **Slow and steady** up to **Rock beat**, and a speed (70%, 85% or full).

The song is kept in that browser on that computer. It is never uploaded, and it isn't in a backup, though its timing and stars are. On another computer, restore the backup and then add the same file again.

Keep song files out of this folder. `.gitignore` blocks common audio files as a safety net.

### The piano course

There are 51 short lessons in seven levels: **First notes**, **Finding the beat**, **Two hands together**, **Soft and loud**, **Chords for songs**, **Around the keyboard** and **Playing with feel**. Each level ends with a song. The chord lessons teach the same shapes that Veytra uses for a person's own songs.

The first time someone picks Piano, Veytra asks whether they've played before.

- **I'm new to this** starts at middle C and opens lessons one at a time.
- **I know the basics** opens every lesson and starts at Two hands together.

The **I know the basics** switch on the home screen changes this at any time, and each player has their own. Stars are never lost. Playing along with your own songs is open to everyone from the start.

To show less on the falling notes, go to **Piano and settings → Help on the notes** and choose letters only, or nothing.

### Playing along on the piano

Add a song the same way. After you save the beat, Veytra works out the song's chords from the recording and shows them bar by bar.

**The chords are a draft to check.** Play the song with the chords on top and listen for clashes. Press a bar to change it, or play the right chord on the piano and Veytra fills it in. It can then change every other bar with the same mistake. A dotted outline marks bars it was less sure of.

There are six parts, easiest first: **One note**, **Chords**, **Two hands**, **Keep the pulse**, **Rolling chords** and **Full groove**.

Its limits: plain major and minor chords only, at most two chords in a bar, and songs with four beats in a bar and a steady tempo. It plays the song's chords, not its melody. On made-up test songs with known chords it got about 98% of half-bars right. On one bought pop song, checked against published chord charts, it got 76 of 77 bars and 92% of half-bars. It was tuned on that song, so expect more mistakes on others.

The chords stay in the browser with the song's timing, and go into a backup.

### Writing new lessons

Lessons live in `js/lessons.js`. Each bar is a drum grid, one character per step:

```js
{
  id: 'my-groove', title: 'My groove', bpm: 90, startBpm: 65,
  steps: ['First instruction.', 'Second.', 'Third.'],
  tip: 'A coaching tip.',
  patterns: {
    groove: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x---' },
    fill:   { snare: 'RL------', tom1: '--RL----', tom2: '----RL--', tom3: '------RL' }
  },
  form: ['groove', 'groove', 'groove', 'fill'],
  chords: ['C', 'G', 'Am', 'F'], style: 'eighths'
}
```

- String length sets the grid: 4 = quarter notes, 8 = eighths, 16 = sixteenths, 12 = triplets.
- `x` hit, `X` loud, `s` soft, `R` / `L` hit with that hand (shown on the note), `o` open hi-hat, `-` rest.
- Lanes: `hihat`, `crash`, `snare`, `tom1`, `tom2`, `tom3`, `ride`, `kick`.
- `chords` (one per bar) and `style` (`eighths`, `pulse`, `dance`, `half`) drive the backing band. Leave them out for click only.
- To write a whole song, use `song` instead of `form`. The notes at the top of `js/lessons.js` explain it, and "Your first rock beat" is a worked example.

The jam songs live in `js/jams.js`. Piano lessons live in `js/pianolessons.js` (level 1) and `js/pianocourse.js` (levels 2 to 7). In the first, the notes at the top explain the format: `R: 'C D E:2'` is right hand, C, D, then E held for two beats. `C!` is loud and `C?` is soft.

All grooves are original or are basic patterns every drummer learns. To keep clear of copyright, don't add lessons that recreate a specific recorded song's drum part or melody.

## Files

```
index.html            page shell
css/styles.css        all styling
js/core.js            lanes, colours, helpers
js/storage.js         players, progress, settings (saved in the browser)
js/input.js           USB-MIDI, on-screen pads, keyboard; note mapping
js/audio.js           the recorded drum kit (synthesised as a fallback) and the click
js/band.js            the backing band
js/lessons.js         the course
js/songs.js           play-along songs: storage, beats, keeping the recording in step with the notes
js/beat.js            finds the tempo and beat one, and slows a song without changing its pitch
js/songpages.js       the play-along screens
js/engine.js          song clock, timing judge, learn/practice/perform modes
js/highway.js         the falling-note display
js/chords.js          works out a song's chords from the recording
js/pianolessons.js    piano level 1, and how lessons are written
js/pianocourse.js     piano levels 2 to 7
js/pianoengine.js     piano timing: held notes, chords, one hand at a time
js/pianoroll.js       the falling notes over a keyboard
js/pianosound.js      Veytra's own piano sound
js/pianopages.js      choosing an instrument, piano setup and settings
js/pianosongs.js      piano parts for your songs, and the page for checking chords
js/jams.js            the six jam songs
js/touch.js           loud and soft, and the hi-hat check
js/rewards.js         daily goal, runs, weekly challenges and badges
js/play.js            the play screen
js/results.js         the results screen
js/setup.js           first-time kit setup steps
js/progress.js        practice history page
js/app.js             the other screens
sounds/kit/           drum recordings (Creative Commons 0; see CREDITS.md there)
sw.js, manifest.webmanifest, icons/   install-to-home-screen and offline support
fonts/                Unbounded and Atkinson Hyperlegible (SIL Open Font Licence)
```

No build step and no dependencies. Never add commercial songs to this folder: the site is public, so anything here is published. Progress is stored per browser, so each device keeps its own players and stars. To move it to another computer, open Kit and settings, choose Settings and backup, then Save a backup; on the other computer use Restore from a backup.

## Ideas for next steps

- Native iPad wrapper so the kit works on the iPad.
- A lesson editor so kids can write grooves for each other.
- Sevenths and songs in three for play-along piano.
