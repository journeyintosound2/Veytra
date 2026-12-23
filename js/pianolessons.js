'use strict';
/*
 * The piano course: how lessons are written, and level 1. Levels 2 to 6 are in pianocourse.js.
 * Every tune and exercise here is original, or is a basic five-finger pattern that belongs to everyone.
 *
 * How to write a lesson
 *   patterns: named one-bar pieces. R is the right hand, L is the left. Each is a list of notes:
 *               C          one beat
 *               C:2        held for two beats (C:.5 is half a beat)
 *               C+E+G:4    a chord, held for four beats
 *               -          a one-beat rest (-:2 for two beats)
 *               C! or C?   play it loudly, or softly (C!:2 for two beats). How hard it is played is scored.
 *             The beats in each hand must add up to one bar. Leave a hand out if it rests all bar.
 *             Hands start in "C position": the right thumb is on middle C (C4), and the left little
 *             finger is on the C below (C3). Fingers are worked out from that. For any other note,
 *             give the octave and finger: A4/5:2.
 *   place:    moves the hands. { R: 'G4' } puts the right thumb on G4, with one finger on each white
 *             key up from there. { L: 'G2' } puts the left little finger on G2.
 *   form, song, bpm, startBpm, chords, learn, practice, roles, names, skill, steps, tip:
 *             the same as the drum lessons (see js/lessons.js).
 *   style / feel: the backing. soft | walk | lift.
 */
(function (V) {
  var STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  var NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  V.MIDDLE_C = 60;
  V.noteName = function (n) { return NAMES[((n % 12) + 12) % 12]; };
  V.isBlackKey = function (n) { return [1, 3, 6, 8, 10].indexOf(((n % 12) + 12) % 12) >= 0; };

  V.HAND = {
    R: { name: 'Right hand', word: 'right', color: '#3EC6FF' },
    L: { name: 'Left hand', word: 'left', color: '#FF9F1C' }
  };
  var FINGERS = ['', 'thumb', 'pointer finger', 'middle finger', 'ring finger', 'little finger'];
  V.fingerName = function (hand, finger) { return V.HAND[hand].word + ' ' + FINGERS[finger]; };

  var FIVE = { R: { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 }, L: { 48: 5, 50: 4, 52: 3, 53: 2, 55: 1 } };

  // 'C+E:2' -> { beats: 2, keys: [{ note: 60, finger: 1 }, { note: 64, finger: 3 }] }
  // `place` is where the five fingers are: {MIDI note: finger}.
  function readToken(token, hand, place) {
    var bits = token.split(':'), dyn = /[!?]$/.exec(bits[0]);
    var out = { beats: bits[1] ? +bits[1] : 1, keys: [], dyn: dyn ? (dyn[0] === '!' ? 'loud' : 'soft') : null };
    if (dyn) bits[0] = bits[0].slice(0, -1);
    if (bits[0] === '-') return out;
    out.keys = bits[0].split('+').map(function (k) {
      var m = /^([A-G])(#|b)?(\d)?(?:\/([1-5]))?$/.exec(k);
      if (!m) throw new Error('Can’t read the note “' + k + '”');
      // Without an octave, a letter means the one under the hand.
      var under = Object.keys(place).map(Number).find(function (n) { return n % 12 === STEP[m[1]]; });
      var natural = m[3] ? 12 * (+m[3] + 1) + STEP[m[1]] : under;
      var note = natural + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
      var finger = m[4] ? +m[4] : place[natural];
      if (!finger) throw new Error('No finger for “' + k + '”');
      return { note: note, finger: finger };
    });
    return out;
  }
  // One bar's notes: [{ t (beats from the start of the bar), dur, lane (MIDI number), hand, finger }]
  V.readBar = function (pat, bpb, places) {
    if (pat.notes) return pat.notes;       // a song's chords come ready made (see pianosongs.js), and so do the course's bars once read
    var notes = [];
    ['R', 'L'].forEach(function (hand) {
      if (!pat[hand]) return;
      var t = 0;
      pat[hand].trim().split(/\s+/).forEach(function (token) {
        var tk = readToken(token, hand, (places || FIVE)[hand]);
        tk.keys.forEach(function (k) { notes.push({ t: t, dur: tk.beats, lane: k.note, hand: hand, finger: k.finger, dyn: tk.dyn }); });
        t += tk.beats;
      });
      if (Math.abs(t - bpb) > 1e-6) throw new Error('Bar “' + pat[hand] + '” has ' + t + ' beats');
    });
    return notes;
  };

  // 60, 1 -> 'C4/1', for building bars out of chords
  V.keyToken = function (note, finger) {
    return ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][note % 12] + (Math.floor(note / 12) - 1) + '/' + finger;
  };
  // 'G4' -> {67: 1, 69: 2, 71: 3, 72: 4, 74: 5} for the right hand; the left counts down from 5.
  function fiveFrom(start, hand) {
    var note = 12 * (+start.slice(-1) + 1) + STEP[start.charAt(0)], out = {};
    for (var i = 0; i < 5; note++) if (!V.isBlackKey(note)) { out[note] = hand === 'R' ? i + 1 : 5 - i; i++; }
    return out;
  }
  // Reads every bar once, so a mistake in a lesson shows up as soon as the page loads.
  function readLesson(l) {
    var p = l.place || {}, places = { R: p.R ? fiveFrom(p.R, 'R') : FIVE.R, L: p.L ? fiveFrom(p.L, 'L') : FIVE.L };
    Object.keys(l.patterns).forEach(function (k) {
      try { l.patterns[k] = { notes: V.readBar(l.patterns[k], l.beatsPerBar || 4, places) }; }
      catch (e) { throw new Error(l.id + ', ' + k + ': ' + e.message); }
    });
  }

  var WALK = ['C', 'F', 'G', 'C'];
  var worlds = [
    {
      id: 'piano-first', title: 'First notes', color: '#3EC6FF', gentle: true, instrument: 'piano',
      blurb: 'Find middle C, use all five fingers, wake up the left hand, then play a song.',
      lessons: [
        {
          id: 'piano-middle-c', title: 'Hello, middle C', bpm: 80, startBpm: 65,
          skill: 'Finding middle C',
          steps: [
            'Find the black keys. They come in twos and threes.',
            'Middle C is the white key just left of the two black keys nearest the middle of the piano.',
            'Rest your right thumb on it. Your thumb is finger 1.',
            'Press the key when the block reaches it. Count 1, 2, 3, 4 out loud.'
          ],
          tip: 'Sit up tall, and curve your hand as if it were resting on a tennis ball.',
          patterns: { A: { R: 'C - C -' }, B: { R: 'C C C -' } },
          names: { A: 'Play and rest', B: 'Three in a row' },
          form: ['A', 'A', 'B', 'B', 'A', 'A', 'B', 'B'],
          chords: ['C', 'F', 'C', 'C'], style: 'walk'
        },
        {
          id: 'piano-steps', title: 'Step by step', bpm: 80, startBpm: 65,
          skill: 'C, D and E with fingers 1, 2 and 3',
          steps: [
            'Put your right thumb on middle C, and let the next two fingers rest on D and E.',
            'Thumb plays C, pointer plays D, middle finger plays E.',
            'Go up the steps, then come back down.',
            'Each finger stays above its own key, so your hand never has to jump.'
          ],
          tip: 'Say the letter names as you play them: C, D, E.',
          patterns: { A: { R: 'C D E -' }, B: { R: 'E D C -' }, C: { R: 'C C D D' } },
          names: { A: 'Going up', B: 'Coming down', C: 'Two of each' },
          form: ['A', 'B', 'A', 'B', 'C', 'B', 'C', 'B'],
          chords: ['C', 'C', 'C', 'C', 'G', 'C', 'G', 'C'], style: 'walk'
        },
        {
          id: 'piano-hold', title: 'Hold on', bpm: 80, startBpm: 65,
          skill: 'Long notes: keep the key down',
          steps: [
            'A long block means a long note. Press the key and keep it down.',
            'Let go when the end of the block reaches the key.',
            'Some notes last two counts and some last four. Count them out loud.',
            'Move straight to the next key, with no gap between.'
          ],
          tip: 'Watch the block shrink while you hold. When it’s gone, you’re done.',
          patterns: { A: { R: 'C:2 D:2' }, B: { R: 'E:4' }, C: { R: 'E:2 D:2' }, D: { R: 'C:4' } },
          names: { A: 'Two counts each', B: 'Four counts on E', C: 'Coming down', D: 'Four counts on C' },
          form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'],
          chords: ['C', 'C', 'G', 'C'], style: 'soft'
        },
        {
          id: 'piano-five', title: 'Five fingers', bpm: 80, startBpm: 65,
          skill: 'All five fingers, C up to G',
          steps: [
            'Right thumb on middle C, and one finger on each white key up to G.',
            'Climb from your thumb to your little finger, then hold G for four.',
            'Walk back down and hold C for four.',
            'Fingers 4 and 5 are the weakest. Give them time.'
          ],
          tip: 'Keep your wrist level and loose. Only the fingers need to move.',
          patterns: { A: { R: 'C D E F' }, B: { R: 'G:4' }, C: { R: 'G F E D' }, D: { R: 'C:4' } },
          names: { A: 'Climb', B: 'Hold the top', C: 'Walk down', D: 'Home' },
          form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'],
          chords: ['C', 'C', 'G', 'C'], style: 'walk'
        },
        {
          id: 'piano-skips', title: 'Skip a step', bpm: 80, startBpm: 65,
          skill: 'Skipping over a key',
          steps: [
            'Keep all five fingers over C, D, E, F and G.',
            'C to E is a skip. Miss out D by going from your thumb to your middle finger.',
            'D to F is a skip as well, with fingers 2 and 4.',
            'Look one block ahead, so the next finger is ready.'
          ],
          tip: 'Trust your fingers. If they’re already over the keys, you don’t have to look down.',
          patterns: { A: { R: 'C E C E' }, B: { R: 'G E C:2' }, C: { R: 'D F D F' }, D: { R: 'G F D:2' }, E: { R: 'E D C:2' } },
          names: { A: 'Skip from C', B: 'Skip down', C: 'Skip from D', D: 'Skip and step', E: 'Home' },
          form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'E'],
          chords: ['C', 'C', 'G', 'G', 'C', 'C', 'G', 'C'], style: 'walk'
        },
        {
          id: 'piano-left', title: 'Left hand’s turn', bpm: 75, startBpm: 60,
          skill: 'The left hand, in its own place',
          steps: [
            'Find the next C to the left of middle C. Your left little finger lives there.',
            'Put one finger on each white key going up to G. Your thumb ends on G.',
            'Left-hand fingers count the other way: the little finger is 5, the thumb is 1.',
            'Left-hand blocks are orange, so you can always tell which hand to use.'
          ],
          tip: 'This hand usually plays the low, steady notes. Press them slowly and evenly.',
          patterns: { A: { L: 'C D E -' }, B: { L: 'C:4' }, C: { L: 'C:2 G:2' }, D: { L: 'F:2 G:2' } },
          names: { A: 'Step up', B: 'Hold C', C: 'Little finger, thumb', D: 'F and G' },
          form: ['A', 'B', 'C', 'B', 'A', 'B', 'D', 'B'],
          chords: ['C', 'C', 'C', 'C', 'C', 'C', 'G', 'C'], style: 'walk'
        },
        {
          id: 'piano-chord', title: 'Your first chord', bpm: 75, startBpm: 60,
          skill: 'Two and three notes at the same time',
          steps: [
            'Right hand back in its place, with your thumb on middle C.',
            'When two blocks land side by side, press both keys at the same moment.',
            'C, E and G together make a C chord. Use fingers 1, 3 and 5.',
            'Hold the chord for all four counts and listen to it ring.'
          ],
          tip: 'Shape your fingers first, then drop your whole hand gently onto the keys.',
          patterns: { A: { R: 'C E C+E:2' }, B: { R: 'E G E+G:2' }, C: { R: 'C E G:2' }, D: { R: 'C+E+G:4' } },
          names: { A: 'C and E', B: 'E and G', C: 'One at a time', D: 'The C chord' },
          form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'],
          chords: ['C'], style: 'soft'
        },
        {
          id: 'piano-hands', title: 'Two hands', bpm: 75, startBpm: 60,
          skill: 'Taking turns, then playing together',
          steps: [
            'Right thumb on middle C, left little finger on the C below.',
            'First the hands take turns: right, then left.',
            'Then the left hand holds one long note while the right hand plays the tune.',
            'If that’s tricky, choose Right only or Left only at the top and practise one hand at a time.'
          ],
          tip: 'Press both hands down together on count 1, then only think about the right.',
          patterns: {
            A: { R: 'C D E:2' }, B: { L: 'C D E:2' },
            C: { R: 'G F E:2', L: 'C:4' }, D: { R: 'E:2 D:2', L: 'G:4' }, E: { R: 'C:4', L: 'C:4' }
          },
          names: { A: 'Right hand', B: 'Left hand answers', C: 'Tune over C', D: 'Tune over G', E: 'Home together' },
          form: ['A', 'B', 'A', 'B', 'C', 'D', 'C', 'E'],
          chords: ['C', 'C', 'C', 'C', 'C', 'G', 'C', 'C'], style: 'walk'
        },
        {
          id: 'piano-morning-walk', title: 'Morning walk', bpm: 80, startBpm: 60,
          skill: 'Your first whole song',
          steps: [
            'Intro: the left hand plays four long notes on its own.',
            'Verse: the right hand joins in with skips and steps.',
            'Chorus: longer notes in the tune, finishing on a C chord.',
            'Ending: the first tune comes back, then one last big chord.'
          ],
          tip: 'Learn the right hand first, then the left, then put them together slowly.',
          patterns: {
            i1: { L: 'C:4' }, i2: { L: 'F:4' }, i3: { L: 'G:4' },
            v1: { R: 'C E G:2', L: 'C:4' }, v2: { R: 'F E D:2', L: 'G:4' }, v3: { R: 'E G E:2', L: 'C:4' }, v4: { R: 'D:4', L: 'G:4' },
            v7: { R: 'E D E D', L: 'G:4' }, home: { R: 'C:4', L: 'C:4' },
            c1: { R: 'G:2 E F', L: 'C:4' }, c2: { R: 'G:2 C:2', L: 'C:4' }, c3: { R: 'F:2 D E', L: 'G:4' }, c4: { R: 'F:2 D:2', L: 'G:4' },
            c6: { R: 'F F E D', L: 'F:4' }, c7: { R: 'E:2 D:2', L: 'G:4' }, big: { R: 'C+E+G:4', L: 'C:4' }
          },
          names: {
            i1: 'Left hand on C', i2: 'Left hand on F', i3: 'Left hand on G',
            v1: 'Verse, first bar', v2: 'Verse answer', v3: 'Verse, up and back', v4: 'Rest on D', v7: 'Back and forth', home: 'Home on C',
            c1: 'Chorus, first bar', c2: 'Chorus, down to C', c3: 'Chorus on F', c4: 'Chorus, down to D', c6: 'Run down', c7: 'Nearly home', big: 'The big chord'
          },
          song: [
            { name: 'Intro', key: 'intro', feel: 'soft', chords: WALK, bars: ['i1', 'i2', 'i3', 'i1'] },
            { name: 'Verse', key: 'verse', feel: 'walk', chords: ['C', 'G', 'C', 'G', 'C', 'G', 'G', 'C'],
              bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v7', 'home'] },
            { name: 'Chorus', key: 'chorus', feel: 'lift', chords: ['C', 'C', 'G', 'G', 'C', 'F', 'G', 'C'],
              bars: ['c1', 'c2', 'c3', 'c4', 'c1', 'c6', 'c7', 'big'] },
            { name: 'Ending', key: 'ending', feel: 'walk', chords: ['C', 'G', 'G', 'C'], bars: ['v1', 'v2', 'c7', 'big'] }
          ],
          learn: ['i1', 'i2', 'i3', 'v1', 'v2', 'v3', 'v4', 'v7', 'home', 'c1', 'c2', 'c3', 'c4', 'c6', 'c7', 'big'],
          practice: 1,
          roles: { big: 'end' }
        }
      ]
    }
  ];
  V.addPianoWorlds = function (more) {
    more.forEach(function (w) { w.lessons.forEach(readLesson); });
    V.addCourse('piano', (V.COURSES.piano ? V.COURSES.piano.worlds : []).concat(more));
  };
  V.addPianoWorlds(worlds);

  // Special exercise for "Check my timing" on the piano.
  V.PIANO_CALIBRATION = {
    id: '_calibrate_piano', title: 'Timing check', bpm: 90, startBpm: 90, instrument: 'piano',
    patterns: { A: { R: 'C C C C' } }, form: ['A', 'A', 'A', 'A']
  };
})(window.V);
