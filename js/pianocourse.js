'use strict';
/*
 * The rest of the piano course: levels 2 to 6. Level 1, and how to write a lesson, are in
 * pianolessons.js. Every tune here is original. The chord patterns are the everyday ones that
 * thousands of songs share, and nobody owns them.
 *
 * The chords use the same shapes, in the same places, as the parts Veytra writes for a person's
 * own songs (V.chordShape in pianosongs.js), so what is learnt here carries straight over.
 */
(function (V) {
  // Right-hand chords in one bar: hold('C', 2, 2) is two C chords of two beats each.
  function chordToken(name, beats) {
    var s = V.chordShape(name);
    return s.keys.map(function (k, i) { return V.keyToken(k, s.fingers[i]); }).join('+') + ':' + beats;
  }
  function hold(name) { return [].slice.call(arguments, 1).map(function (b) { return chordToken(name, b); }).join(' '); }
  function change(a, b) { return hold(a, 2) + ' ' + hold(b, 2); }
  // The same chord one key at a time: low, middle, high, middle.
  function roll(name) {
    var s = V.chordShape(name);
    return [0, 1, 2, 1, 0, 1, 2, 1].map(function (i) { return V.keyToken(s.keys[i], s.fingers[i]) + ':.5'; }).join(' ');
  }
  // The left hand's low note for each chord, and the key five letters up from it.
  var LOW = { C: 'C3/1', F: 'F2/5', G: 'G2/4', Am: 'A2/3', Dm: 'D3/1', Em: 'E3/1' };
  var ROCK = { C: 'C3/5 G3/1', F: 'F2/5 C3/1', G: 'G2/5 D3/1', Am: 'A2/5 E3/1', Em: 'E2/5 B2/1' };
  function low(name) { return LOW[name] + ':4'; }
  function rock(name) { return ROCK[name] + ' ' + ROCK[name]; }
  var LEFT = { C: 'C3/5+E3/3+G3/1:4', F: 'C3/5+F3/2+A3/1:4', G: 'B2/5+D3/3+G3/1:4' };   // left-hand chords

  var beat = {
    id: 'piano-beat', title: 'Finding the beat', color: '#2ED3B7', gentle: true, instrument: 'piano',
    blurb: 'Rests, quick notes and long ones. The same five keys, with much more life in them.',
    lessons: [
      {
        id: 'piano-rests', title: 'Mind the gap', bpm: 80, startBpm: 60, skill: 'Rests: counting through the silence',
        steps: ['Right thumb on middle C, one finger on each key up to G.', 'An empty space is a rest. Lift your finger and let it be quiet.', 'Keep counting 1, 2, 3, 4 through the rests, so you know when to come back in.', 'Some bars start with a rest, so wait for count 2.'],
        tip: 'Tap your foot on every count. Your foot keeps going even when your fingers stop.',
        patterns: { A: { R: 'C - E -' }, B: { R: 'G:2 -:2' }, C: { R: 'D D - F' }, D: { R: 'C:2 -:2' }, E: { R: '- E - G' } },
        names: { A: 'Play, rest', B: 'Long, then rest', C: 'Rest on 3', D: 'Home', E: 'Wait for 2' },
        form: ['A', 'B', 'C', 'D', 'E', 'B', 'C', 'D'], chords: ['C', 'C', 'G', 'C'], style: 'walk'
      },
      {
        id: 'piano-quick', title: 'Two to a count', bpm: 75, startBpm: 55, skill: 'Quick notes: two in one count',
        steps: ['A short block is half a count, so two of them fit where one note was.', 'Count “1 and 2 and”. The quick notes land on the number and the “and”.', 'Start with one key repeated, so only the timing is new.', 'Use a small, loose movement. Big movements are slow.'],
        tip: 'Say “ap-ple pear, ap-ple pear” along with the first bar.',
        patterns: { A: { R: 'C:.5 C:.5 C C:.5 C:.5 C' }, B: { R: 'E:.5 E:.5 E D:2' }, C: { R: 'G G:.5 G:.5 F F:.5 F:.5' }, D: { R: 'E D C:2' } },
        names: { A: 'Quick, quick, slow', B: 'On E', C: 'Slow, quick, quick', D: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'C', 'G', 'C'], style: 'walk'
      },
      {
        id: 'piano-running', title: 'Running up, running down', bpm: 72, startBpm: 52, skill: 'Quick notes, moving between fingers',
        steps: ['Run up four keys and land on G. Hold it.', 'Run back down and land on C.', 'Every note in the run gets the same length, even with fingers 4 and 5.', 'Aim for the landing note, and let the run carry you there.'],
        tip: 'Slow and even beats fast and bumpy. Drop the speed until it sounds smooth.',
        patterns: { A: { R: 'C:.5 D:.5 E:.5 F:.5 G:2' }, B: { R: 'G:.5 F:.5 E:.5 D:.5 C:2' }, C: { R: 'C:.5 D:.5 E C:.5 D:.5 E' }, D: { R: 'G:.5 F:.5 E D:2' } },
        names: { A: 'Run up', B: 'Run down', C: 'Short runs', D: 'Stop on D' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'B'], chords: ['C', 'C', 'C', 'G', 'C', 'C', 'C', 'C'], style: 'walk'
      },
      {
        id: 'piano-dotted', title: 'Long, then short', bpm: 76, startBpm: 56, skill: 'A note and a half',
        steps: ['The first note lasts one and a half counts.', 'The second is a quick one that tips into the next long note.', 'Count “1 and 2 and”. Play on 1, hold through 2, and play again on the “and”.', 'You’ll hear this rhythm in a great many songs.'],
        tip: 'Think “laaa-di daaa”. Singing it is easier than counting it.',
        patterns: { A: { R: 'E:1.5 F:.5 G:2' }, B: { R: 'G:1.5 F:.5 E:2' }, C: { R: 'D:1.5 E:.5 F:2' }, D: { R: 'E:1.5 D:.5 C:2' } },
        names: { A: 'Up to G', B: 'Back to E', C: 'Up to F', D: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'C', 'G', 'C'], style: 'soft'
      },
      {
        id: 'piano-between', title: 'In between', bpm: 72, startBpm: 52, skill: 'Playing on the “and”',
        steps: ['Here some notes land between the counts instead of on them.', 'Count “1 and 2 and”, and play on the “and”.', 'Feel the count in your foot, then play as your foot comes up.', 'Each bar settles on a long note, so there’s time to find your place.'],
        tip: 'Use Listen first. This is much easier to copy than to work out.',
        patterns: { A: { R: '-:.5 C:.5 -:.5 C:.5 E:2' }, B: { R: 'G -:.5 G:.5 E:2' }, C: { R: '-:.5 D:.5 -:.5 D:.5 F:2' }, D: { R: 'E -:.5 D:.5 C:2' } },
        names: { A: 'And, and, long', B: 'On, then off', C: 'And, and, on D', D: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'C', 'G', 'C'], style: 'walk'
      },
      {
        id: 'piano-left-beat', title: 'Left hand keeps time', bpm: 78, startBpm: 60, skill: 'A steady left hand',
        steps: ['Left little finger on the C below middle C, thumb on G.', 'Play every count, as even as a clock.', 'Then rock between your little finger and your thumb.', 'F is finger 2, right beside your thumb.'],
        tip: 'Rock your wrist from side to side, as if you were turning a door handle.',
        patterns: { A: { L: 'C C C C' }, B: { L: 'C:2 G:2' }, C: { L: 'C G C G' }, D: { L: 'F:2 F:2' }, E: { L: 'G G G G' }, F: { L: 'C:4' } },
        names: { A: 'Every count on C', B: 'Slow rock', C: 'Rocking', D: 'On F', E: 'Every count on G', F: 'Home' },
        form: ['A', 'B', 'D', 'E', 'A', 'C', 'E', 'F'], chords: ['C', 'C', 'F', 'G', 'C', 'C', 'G', 'C'], style: 'walk'
      },
      {
        id: 'piano-kite-weather', title: 'Kite weather', bpm: 84, startBpm: 60, skill: 'A song with quick notes and gaps',
        steps: ['Intro: the left hand rocks on its own.', 'Verse: quick notes in the tune, long notes in the left hand.', 'Chorus: the left hand plays twice in each bar.', 'Ending: the first tune again, then a big C chord.'],
        tip: 'If one bar keeps catching you, choose its part and loop it in Practice.',
        patterns: {
          i1: { L: 'C G C G' }, i2: { L: 'C:4' },
          v1: { R: 'C:.5 D:.5 E G:2', L: 'C:4' }, v2: { R: 'F:.5 E:.5 D D:2', L: 'G:4' }, v3: { R: 'E:1.5 F:.5 G:2', L: 'C:4' }, v4: { R: 'E D C:2', L: 'C:4' },
          c1: { R: 'G G:.5 G:.5 E:2', L: 'C:2 C:2' }, c2: { R: 'F F:.5 F:.5 D:2', L: 'G:2 G:2' }, c3: { R: 'E:.5 F:.5 G E C', L: 'C:2 C:2' }, c4: { R: 'D D:.5 E:.5 D:2', L: 'G:2 G:2' },
          c7: { R: 'F E D:2', L: 'G:4' }, big: { R: 'C+E+G:4', L: 'C:4' }
        },
        names: { i1: 'Intro rock', i2: 'Hold C', v1: 'Verse, up to G', v2: 'Verse, down to D', v3: 'Long, then short', v4: 'Verse, home', c1: 'Chorus on G', c2: 'Chorus on F', c3: 'Chorus run', c4: 'Chorus on D', c7: 'Nearly home', big: 'The big chord' },
        song: [
          { name: 'Intro', key: 'intro', feel: 'soft', chords: ['C'], bars: ['i1', 'i2'] },
          { name: 'Verse', key: 'verse', feel: 'walk', chords: ['C', 'G', 'C', 'C'], bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'v4'] },
          { name: 'Chorus', key: 'chorus', feel: 'lift', chords: ['C', 'G', 'C', 'G', 'C', 'G', 'G', 'C'], bars: ['c1', 'c2', 'c3', 'c4', 'c1', 'c2', 'c7', 'big'] },
          { name: 'Ending', key: 'ending', feel: 'walk', chords: ['C', 'G', 'G', 'C'], bars: ['v1', 'v2', 'c7', 'big'] }
        ],
        learn: ['i1', 'i2', 'v1', 'v2', 'v3', 'v4', 'c1', 'c2', 'c3', 'c4', 'c7', 'big'], practice: 1, roles: { big: 'end' }
      }
    ]
  };

  var hands = {
    id: 'piano-both', title: 'Two hands together', color: '#FF9F1C', gentle: true, instrument: 'piano', basics: true,
    blurb: 'Get each hand doing its own job, a little at a time.',
    lessons: [
      {
        id: 'piano-anchor', title: 'A steady floor', bpm: 78, startBpm: 56, skill: 'A moving tune over one long note',
        steps: ['The left hand presses one key on count 1 and holds it for the whole bar.', 'The right hand plays a tune over the top.', 'Only count 1 needs both hands. After that, think about the right.', 'Get the left hand ready for its next key during count 4.'],
        tip: 'Practise only the first note of every bar with both hands, then fill in the rest.',
        patterns: { A: { R: 'E F G E', L: 'C:4' }, B: { R: 'D E F D', L: 'G:4' }, C: { R: 'C:.5 D:.5 E G:2', L: 'C:4' }, D: { R: 'F E D:2', L: 'G:4' }, E: { R: 'C:4', L: 'C:4' } },
        names: { A: 'Tune over C', B: 'Tune over G', C: 'Quick start', D: 'Down to D', E: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'D', 'E'], chords: ['C', 'G', 'C', 'G', 'C', 'G', 'G', 'C'], style: 'walk'
      },
      {
        id: 'piano-halves', title: 'Left hand on the move', bpm: 76, startBpm: 54, skill: 'The left hand plays twice in each bar',
        steps: ['The left hand now plays on count 1 and again on count 3.', 'The right hand plays on every count.', 'So the hands meet on 1 and 3, and the right plays alone on 2 and 4.', 'Say “both, right, both, right” as you go.'],
        tip: 'Tap the pattern on your knees first: both, right, both, right.',
        patterns: { A: { R: 'C E G E', L: 'C:2 G:2' }, B: { R: 'F:2 D:2', L: 'G:2 G:2' }, C: { R: 'G F E D', L: 'C:2 G:2' }, D: { R: 'E:2 C:2', L: 'C:2 C:2' }, E: { R: 'F E F G', L: 'F:2 F:2' } },
        names: { A: 'Up and back', B: 'Together', C: 'Walk down', D: 'Home', E: 'Over F' },
        form: ['A', 'B', 'C', 'D', 'A', 'E', 'C', 'D'], chords: ['C', 'G', 'C', 'C', 'C', 'F', 'C', 'C'], style: 'walk'
      },
      {
        id: 'piano-mirror', title: 'Mirror hands', bpm: 74, startBpm: 52, skill: 'Hands moving in opposite directions',
        steps: ['Put both thumbs in place: right on middle C, left on the G below it.', 'Both hands start with the thumb and move outwards.', 'The same finger plays in each hand, like a reflection.', 'Then both hands walk back in to the thumbs.'],
        tip: 'This is easier than it sounds, because your hands like doing the same thing.',
        patterns: { A: { R: 'C D E F', L: 'G F E D' }, B: { R: 'G:4', L: 'C:4' }, C: { R: 'G F E D', L: 'C D E F' }, D: { R: 'C:4', L: 'G:4' } },
        names: { A: 'Outwards', B: 'Little fingers', C: 'Back in', D: 'Thumbs' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C'], style: 'soft'
      },
      {
        id: 'piano-parallel', title: 'Side by side', bpm: 70, startBpm: 48, skill: 'Hands moving in the same direction',
        steps: ['Both hands play the same letters at the same time.', 'Now the fingers don’t match. The right starts on its thumb, and the left on its little finger.', 'Learn each hand by itself until it runs on its own.', 'Then put them together, much slower than feels necessary.'],
        tip: 'This one is hard for nearly everybody. A few minutes a day works better than one long push.',
        patterns: { A: { R: 'C D E:2', L: 'C D E:2' }, B: { R: 'E F G:2', L: 'E F G:2' }, C: { R: 'G F E D', L: 'G F E D' }, D: { R: 'C:4', L: 'C:4' } },
        names: { A: 'C to E', B: 'E to G', C: 'All the way down', D: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'C', 'G', 'C'], style: 'soft'
      },
      {
        id: 'piano-answers', title: 'Question and answer', bpm: 80, startBpm: 60, skill: 'Swapping hands in the middle of a bar',
        steps: ['The right hand asks on counts 1 and 2.', 'The left hand answers on counts 3 and 4.', 'Leave no gap in the middle. It should sound like one line.', 'Keep both hands resting on their keys, even while they wait.'],
        tip: 'Listen for the join. If you can’t hear which hand is playing, you’ve got it.',
        patterns: { A: { R: 'E G -:2', L: '-:2 C:2' }, B: { R: 'F D -:2', L: '-:2 G:2' }, C: { R: 'G:.5 F:.5 E -:2', L: '-:2 C G' }, D: { R: 'D:2 -:2', L: '-:2 G G' }, E: { R: 'E D C:2', L: '-:2 C:2' } },
        names: { A: 'Answer on C', B: 'Answer on G', C: 'Quick question', D: 'Two in the left', E: 'Together at last' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'E'], chords: ['C', 'G', 'C', 'G', 'C', 'G', 'C', 'C'], style: 'walk'
      },
      {
        id: 'piano-walking', title: 'The walking left hand', bpm: 76, startBpm: 54, skill: 'The left hand moves while the right hand holds',
        steps: ['The jobs swap over. The right hand holds long notes.', 'The left hand walks on every count.', 'Keep the right-hand key pressed while the left hand moves.', 'Play the left hand a little softer, so the tune stands out.'],
        tip: 'Loop the left hand alone until you can talk while you play it.',
        patterns: { A: { R: 'E:4', L: 'C E G E' }, B: { R: 'D:4', L: 'G F E D' }, C: { R: 'G:2 E:2', L: 'C E G E' }, D: { R: 'F:2 D:2', L: 'G F E D' }, E: { R: 'C:4', L: 'C G C:2' } },
        names: { A: 'Walk under E', B: 'Walk down', C: 'Two in the tune', D: 'Two, walking down', E: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'D', 'E'], chords: ['C', 'G', 'C', 'G', 'C', 'G', 'G', 'C'], style: 'walk'
      },
      {
        id: 'piano-lantern-street', title: 'Lantern Street', bpm: 80, startBpm: 56, skill: 'A song with two busy hands',
        steps: ['The verse is moodier, because it’s built around D instead of C.', 'Chorus: the left hand rocks while the tune skips along.', 'Look for the bar where both hands run down side by side.', 'Verse, chorus, a quieter middle, then the ending.'],
        tip: 'Learn the chorus first. It’s the busiest part, and it comes back at the end.',
        patterns: {
          i1: { L: 'D:2 D:2' }, i2: { L: 'G:4' },
          v1: { R: 'D:1.5 E:.5 F:2', L: 'D:4' }, v2: { R: 'E:1.5 D:.5 C:2', L: 'C:4' }, v3: { R: 'D F G F', L: 'D:2 D:2' }, v4: { R: 'E:2 D:2', L: 'G:4' },
          c1: { R: 'G:.5 F:.5 E G:2', L: 'C G C G' }, c2: { R: 'F:.5 E:.5 D F:2', L: 'F:2 F:2' }, c3: { R: 'E:2 G:2', L: 'C G C G' }, c4: { R: 'F E D:2', L: 'G:2 G:2' },
          c7: { R: 'G F E D', L: 'G F E D' }, big: { R: 'C+E+G:4', L: 'C:4' }
        },
        names: { i1: 'Left hand on D', i2: 'Left hand on G', v1: 'Verse, up to F', v2: 'Verse, down to C', v3: 'Verse, up to G', v4: 'Lean on D', c1: 'Chorus, rocking', c2: 'Chorus over F', c3: 'Long notes', c4: 'Down to D', c7: 'Side by side', big: 'The big chord' },
        song: [
          { name: 'Intro', key: 'intro', feel: 'soft', chords: ['Dm', 'G'], bars: ['i1', 'i2'] },
          { name: 'Verse', key: 'verse', feel: 'walk', chords: ['Dm', 'C', 'Dm', 'G'], bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'v4'] },
          { name: 'Chorus', key: 'chorus', feel: 'lift', chords: ['C', 'F', 'C', 'G', 'C', 'F', 'G', 'C'], bars: ['c1', 'c2', 'c3', 'c4', 'c1', 'c2', 'c7', 'big'] },
          { name: 'Middle', key: 'middle', feel: 'soft', chords: ['Dm', 'C', 'Dm', 'G'], bars: ['v1', 'v2', 'v3', 'v4'] },
          { name: 'Ending', key: 'ending', feel: 'lift', chords: ['C', 'F', 'G', 'C'], bars: ['c1', 'c2', 'c7', 'big'] }
        ],
        learn: ['i1', 'i2', 'v1', 'v2', 'v3', 'v4', 'c1', 'c2', 'c3', 'c4', 'c7', 'big'], practice: 2, roles: { big: 'end' }
      }
    ]
  };

  var chords = {
    id: 'piano-chords', title: 'Chords for songs', color: '#FF4F79', gentle: true, instrument: 'piano',
    blurb: 'The shapes behind most popular songs, and the ones Veytra uses for songs of your own.',
    lessons: [
      {
        id: 'piano-c-and-g', title: 'C and G', bpm: 72, startBpm: 50, skill: 'Moving between two chords',
        steps: ['You know C already: C, E and G with fingers 1, 3 and 5.', 'For G, slide your thumb up to D. The other fingers play G and B.', 'Lift your whole hand a little, move it, then drop onto the new shape.', 'Use the end of the bar to travel. Arriving on time matters more than holding on.'],
        tip: 'Practise the move in silence first: touch the keys of C, then of G, without pressing.',
        patterns: { C: { R: hold('C', 4) }, G: { R: hold('G', 4) }, C2: { R: hold('C', 2, 2) }, G2: { R: hold('G', 2, 2) } },
        names: { C: 'C, held', G: 'G, held', C2: 'C, twice', G2: 'G, twice' },
        form: ['C', 'G', 'C', 'G', 'C2', 'G2', 'C2', 'C'], chords: ['C', 'G', 'C', 'G', 'C', 'G', 'C', 'C'], style: 'soft'
      },
      {
        id: 'piano-f-chord', title: 'F, with your thumb at home', bpm: 72, startBpm: 50, skill: 'The F chord',
        steps: ['F uses C, F and A.', 'Your thumb stays on middle C the whole time.', 'The other fingers open out: 3 to F, and 5 to A.', 'Then close back to C. It should feel like a hand opening and closing.'],
        tip: 'Keep the thumb touching its key. It’s your anchor.',
        patterns: { C: { R: hold('C', 4) }, F: { R: hold('F', 4) }, C2: { R: hold('C', 2, 2) }, F2: { R: hold('F', 2, 2) }, G: { R: hold('G', 4) } },
        names: { C: 'C, held', F: 'F, held', C2: 'C, twice', F2: 'F, twice', G: 'G, held' },
        form: ['C', 'F', 'C2', 'F2', 'C', 'F', 'G', 'C'], chords: ['C', 'F', 'C', 'F', 'C', 'F', 'G', 'C'], style: 'soft'
      },
      {
        id: 'piano-a-minor', title: 'A minor', bpm: 72, startBpm: 50, skill: 'Your first minor chord',
        steps: ['A minor uses C, E and A.', 'From a C chord, only the top note moves, from G up to A.', 'Use fingers 1, 2 and 5, so the hand is ready to stretch.', 'Listen to the change. Minor chords usually sound darker than major ones.'],
        tip: 'Go back and forth between C and A minor until the change feels like nothing.',
        patterns: { C: { R: hold('C', 4) }, Am: { R: hold('Am', 4) }, F: { R: hold('F', 4) }, G: { R: hold('G', 4) } },
        names: { C: 'C', Am: 'A minor', F: 'F', G: 'G' },
        form: ['C', 'Am', 'C', 'Am', 'F', 'Am', 'G', 'C'], chords: ['C', 'Am', 'C', 'Am', 'F', 'Am', 'G', 'C'], style: 'soft'
      },
      {
        id: 'piano-four-chords', title: 'Four chords, many songs', bpm: 76, startBpm: 52, skill: 'C, G, A minor and F in a loop',
        steps: ['These four chords, in this order, sit under a very long list of songs.', 'Hold each one for a whole bar.', 'Then play each one twice.', 'Learn the order by heart: C, G, A minor, F.'],
        tip: 'Hum something over the top. You may recognise it.',
        patterns: { C: { R: hold('C', 4) }, G: { R: hold('G', 4) }, Am: { R: hold('Am', 4) }, F: { R: hold('F', 4) }, C2: { R: hold('C', 2, 2) }, G2: { R: hold('G', 2, 2) }, Am2: { R: hold('Am', 2, 2) }, F2: { R: hold('F', 2, 2) } },
        names: { C: 'C', G: 'G', Am: 'A minor', F: 'F', C2: 'C, twice', G2: 'G, twice', Am2: 'A minor, twice', F2: 'F, twice' },
        form: ['C', 'G', 'Am', 'F', 'C2', 'G2', 'Am2', 'F2', 'C', 'G', 'F', 'C'], chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], style: 'walk'
      },
      {
        id: 'piano-quick-changes', title: 'Two chords in a bar', bpm: 70, startBpm: 46, skill: 'Changing halfway through a bar',
        steps: ['Now the chord changes on count 3 as well as count 1.', 'Hold each chord for two counts, then move.', 'Look at the next shape while you hold this one.', 'If a change is late, keep going. The next one is the one that matters.'],
        tip: 'Find the hardest change and swap between just those two chords for a minute.',
        patterns: { A: { R: change('C', 'G') }, B: { R: change('Am', 'F') }, C: { R: change('C', 'F') }, D: { R: change('G', 'C') }, E: { R: change('F', 'G') }, F: { R: hold('C', 4) } },
        names: { A: 'C to G', B: 'A minor to F', C: 'C to F', D: 'G to C', E: 'F to G', F: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'E', 'F'], chords: ['C|G', 'Am|F', 'C|F', 'G|C', 'C|G', 'Am|F', 'F|G', 'C'], style: 'walk'
      },
      {
        id: 'piano-more-minors', title: 'D minor and E minor', bpm: 74, startBpm: 50, skill: 'Two more minor chords',
        steps: ['D minor is D, F and A. E minor is E, G and B.', 'Both use the same open shape as C, with fingers 1, 3 and 5.', 'So from C, slide up one key for D minor, or two for E minor.', 'You now have six chords, which is enough for most songs in C.'],
        tip: 'Keep your hand in the same shape and move your whole arm, not just your fingers.',
        patterns: { C: { R: hold('C', 4) }, Dm: { R: hold('Dm', 4) }, Em: { R: hold('Em', 4) }, F: { R: hold('F', 4) }, G: { R: hold('G', 4) } },
        names: { C: 'C', Dm: 'D minor', Em: 'E minor', F: 'F', G: 'G' },
        form: ['C', 'Dm', 'Em', 'Dm', 'C', 'Em', 'F', 'G', 'C', 'Dm', 'G', 'C'], chords: ['C', 'Dm', 'Em', 'Dm', 'C', 'Em', 'F', 'G', 'C', 'Dm', 'G', 'C'], style: 'soft'
      },
      {
        id: 'piano-chord-bass', title: 'Add the low note', bpm: 72, startBpm: 48, skill: 'Chords on the right, one low note on the left',
        steps: ['The left hand plays the letter in the chord’s name, lower down.', 'Find them first: left thumb on C, then 3 on A, 4 on G and 5 on F.', 'That makes four neighbouring places, so the hand barely moves.', 'Press both hands together on count 1, and hold.'],
        tip: 'Say the chord’s name as you land. It tells the left hand where to go.',
        patterns: { C: { R: hold('C', 4), L: low('C') }, G: { R: hold('G', 4), L: low('G') }, Am: { R: hold('Am', 4), L: low('Am') }, F: { R: hold('F', 4), L: low('F') }, l1: { L: low('C') }, l2: { L: low('G') }, l3: { L: low('Am') }, l4: { L: low('F') } },
        names: { l1: 'Low C', l2: 'Low G', l3: 'Low A', l4: 'Low F', C: 'C, both hands', G: 'G, both hands', Am: 'A minor, both hands', F: 'F, both hands' },
        form: ['l1', 'l2', 'l3', 'l4', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], style: 'soft'
      },
      {
        id: 'piano-steady-chords', title: 'Keep the pulse', bpm: 80, startBpm: 54, skill: 'A chord on every count',
        steps: ['The left hand holds one low note for the bar.', 'The right hand plays the chord on 1, 2, 3 and 4.', 'Lift only a little between chords, and stay loose.', 'Make the change on count 1 as smooth as the repeats.'],
        tip: 'Let your hand bounce, like patting a ball. A stiff wrist gets tired quickly.',
        patterns: { C: { R: hold('C', 1, 1, 1, 1), L: low('C') }, G: { R: hold('G', 1, 1, 1, 1), L: low('G') }, Am: { R: hold('Am', 1, 1, 1, 1), L: low('Am') }, F: { R: hold('F', 1, 1, 1, 1), L: low('F') }, end: { R: hold('C', 4), L: low('C') } },
        names: { C: 'C', G: 'G', Am: 'A minor', F: 'F', end: 'Home' },
        form: ['C', 'C', 'G', 'G', 'Am', 'Am', 'F', 'F', 'C', 'G', 'F', 'end'], chords: ['C', 'C', 'G', 'G', 'Am', 'Am', 'F', 'F', 'C', 'G', 'F', 'C'], style: 'walk'
      },
      {
        id: 'piano-open-road', title: 'Open road', bpm: 84, startBpm: 56, skill: 'Playing chords through a whole song',
        steps: ['Intro: low notes only.', 'Verse: hold each chord while the band plays.', 'Chorus: a chord on every count.', 'Bridge: D minor and E minor, held, before the last chorus.'],
        tip: 'This is how a pianist plays in a band. Steady chords are the job.',
        patterns: {
          l1: { L: low('C') }, l2: { L: low('G') }, l3: { L: low('Am') }, l4: { L: low('F') },
          C: { R: hold('C', 4), L: low('C') }, G: { R: hold('G', 4), L: low('G') }, Am: { R: hold('Am', 4), L: low('Am') }, F: { R: hold('F', 4), L: low('F') },
          pC: { R: hold('C', 1, 1, 1, 1), L: low('C') }, pG: { R: hold('G', 1, 1, 1, 1), L: low('G') }, pAm: { R: hold('Am', 1, 1, 1, 1), L: low('Am') }, pF: { R: hold('F', 1, 1, 1, 1), L: low('F') },
          Dm: { R: hold('Dm', 2, 2), L: low('Dm') }, Em: { R: hold('Em', 2, 2), L: low('Em') }, end: { R: hold('C', 4), L: low('C') }
        },
        names: { l1: 'Low C', l2: 'Low G', l3: 'Low A', l4: 'Low F', C: 'C, held', G: 'G, held', Am: 'A minor, held', F: 'F, held', pC: 'C, pulsing', pG: 'G, pulsing', pAm: 'A minor, pulsing', pF: 'F, pulsing', Dm: 'D minor', Em: 'E minor', end: 'Last chord' },
        song: [
          { name: 'Intro', key: 'intro', feel: 'soft', chords: ['C', 'G', 'Am', 'F'], bars: ['l1', 'l2', 'l3', 'l4'] },
          { name: 'Verse', key: 'verse', feel: 'walk', chords: ['C', 'G', 'Am', 'F'], bars: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F'] },
          { name: 'Chorus 1', key: 'chorus', feel: 'lift', chords: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C'], bars: ['pF', 'pG', 'pC', 'pAm', 'pF', 'pG', 'pC', 'pC'] },
          { name: 'Bridge', key: 'bridge', feel: 'soft', chords: ['Dm', 'Em', 'F', 'G'], bars: ['Dm', 'Em', 'F', 'G'] },
          { name: 'Chorus 2', key: 'chorus', feel: 'lift', chords: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C'], bars: ['pF', 'pG', 'pC', 'pAm', 'pF', 'pG', 'pC', 'end'] }
        ],
        learn: ['l1', 'l2', 'l3', 'l4', 'C', 'G', 'Am', 'F', 'Dm', 'Em', 'pF', 'pG', 'pC', 'pAm', 'end'], practice: 1, roles: { end: 'end' }
      }
    ]
  };

  var around = {
    id: 'piano-around', title: 'Around the keyboard', color: '#4E7BFF', instrument: 'piano',
    blurb: 'Move to new places, use the black keys, and play your first full scale.',
    lessons: [
      {
        id: 'piano-home-g', title: 'A new home on G', bpm: 78, startBpm: 58, skill: 'The same five fingers in a new place', place: { R: 'G4' },
        steps: ['Move your right thumb up to the G above middle C.', 'One finger on each white key: G, A, B, C and D.', 'The fingers do exactly what they did from C. Only the place is new.', 'Climb to D, then walk back down.'],
        tip: 'The picture shows which G. It’s just left of the middle of a group of three black keys.',
        patterns: { A: { R: 'G A B C' }, B: { R: 'D:4' }, C: { R: 'D C B A' }, D: { R: 'G:4' }, E: { R: 'B D B:2' }, F: { R: 'A C A:2' } },
        names: { A: 'Climb', B: 'Hold D', C: 'Walk down', D: 'Home on G', E: 'Skip from B', F: 'Skip from A' },
        form: ['A', 'B', 'C', 'D', 'E', 'F', 'C', 'D'], chords: ['G', 'G', 'D', 'G', 'G', 'D', 'D', 'G'], style: 'walk'
      },
      {
        id: 'piano-f-sharp', title: 'Your first black key', bpm: 74, startBpm: 54, skill: 'F sharp', place: { R: 'D4' },
        steps: ['Put your right thumb on the D next to middle C.', 'Your middle finger plays F sharp, the black key just to the right of F.', 'Slide your whole hand a little further in, so the finger reaches it easily.', 'Sharp means the very next key up.'],
        tip: 'Play black keys with the pad of the finger, not the tip. They’re narrow and easy to slip off.',
        patterns: { A: { R: 'D E F# G' }, B: { R: 'A:4' }, C: { R: 'A G F# E' }, D: { R: 'D:4' }, E: { R: 'F#:2 A:2' } },
        names: { A: 'Climb', B: 'Hold A', C: 'Walk down', D: 'Home on D', E: 'F sharp, then A' },
        form: ['A', 'B', 'C', 'D', 'E', 'B', 'C', 'D'], chords: ['D', 'D', 'A', 'D', 'D', 'D', 'A', 'D'], style: 'walk'
      },
      {
        id: 'piano-b-flat', title: 'B flat', bpm: 74, startBpm: 54, skill: 'A black key for finger 4', place: { R: 'F4' },
        steps: ['Right thumb on the F above middle C.', 'Finger 4 plays B flat, the black key just to the left of B.', 'Flat means the very next key down.', 'Fingers 1, 2, 3 and 5 stay on F, G, A and C.'],
        tip: 'Rest finger 4 on the black key before you start, so it never has to search.',
        patterns: { A: { R: 'F G A Bb' }, B: { R: 'C:4' }, C: { R: 'C Bb A G' }, D: { R: 'F:4' }, E: { R: 'Bb:2 G:2' } },
        names: { A: 'Climb', B: 'Hold C', C: 'Walk down', D: 'Home on F', E: 'B flat, then G' },
        form: ['A', 'B', 'C', 'D', 'A', 'E', 'C', 'D'], chords: ['F', 'F', 'C', 'F', 'F', 'Gm', 'C', 'F'], style: 'walk'
      },
      {
        id: 'piano-thumb-under', title: 'Tuck the thumb', bpm: 66, startBpm: 44, skill: 'Passing the thumb under',
        steps: ['Five fingers only cover five keys. To go further, the thumb passes underneath.', 'Play C, D and E with fingers 1, 2 and 3.', 'While 3 holds E, slide your thumb under your hand to F.', 'Coming back, finger 3 crosses over the thumb to E.'],
        tip: 'Move the thumb early. Start tucking as soon as finger 2 plays.',
        patterns: { A: { R: 'C/1 D/2 E/3 F/1' }, B: { R: 'F/1 E/3 D/2 C/1' }, C: { R: 'E/3 F/1 E/3 F/1' }, D: { R: 'C/1:4' } },
        names: { A: 'Tuck under', B: 'Cross over', C: 'Just the tuck', D: 'Home' },
        form: ['A', 'B', 'C', 'B', 'A', 'B', 'C', 'B', 'A', 'B', 'D'], chords: ['C', 'F|C', 'F', 'F|C', 'C', 'F|C', 'F', 'F|C', 'C', 'F|C', 'C'], style: 'soft'
      },
      {
        id: 'piano-c-scale', title: 'The C major scale', bpm: 66, startBpm: 44, skill: 'Eight notes in a row',
        steps: ['This is every white key from middle C to the next C.', 'Go up with 1, 2, 3, then tuck: 1, 2, 3, 4, 5.', 'Come down with 5, 4, 3, 2, 1, then cross over: 3, 2, 1.', 'Aim for no bump at the tuck. Nobody should hear where it is.'],
        tip: 'One slow scale at the start of each practice makes everything else easier.',
        patterns: { A: { R: 'C/1 D/2 E/3 F/1' }, B: { R: 'G/2 A4/3 B4/4 C5/5' }, C: { R: 'C5/5 B4/4 A4/3 G/2' }, D: { R: 'F/1 E/3 D/2 C/1' } },
        names: { A: 'Up, first half', B: 'Up, second half', C: 'Down, first half', D: 'Down, second half' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'G', 'F', 'F|C'], style: 'soft'
      },
      {
        id: 'piano-left-scale', title: 'The scale, left hand', bpm: 64, startBpm: 42, skill: 'The left hand crosses over',
        steps: ['Left little finger on the C below middle C.', 'Go up with 5, 4, 3, 2, 1, so all five fingers are used first.', 'Then finger 3 crosses over your thumb to A, followed by 2 and 1.', 'Coming down, the thumb tucks under after A.'],
        tip: 'The left hand is usually a week or two behind the right. That’s normal.',
        patterns: { A: { L: 'C/5 D/4 E/3 F/2' }, B: { L: 'G/1 A3/3 B3/2 C4/1' }, C: { L: 'C4/1 B3/2 A3/3 G/1' }, D: { L: 'F/2 E/3 D/4 C/5' } },
        names: { A: 'Up, first half', B: 'Up, second half', C: 'Down, first half', D: 'Down, second half' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'G', 'F', 'F|C'], style: 'soft'
      },
      {
        id: 'piano-sharp-chords', title: 'Chords with black keys', bpm: 70, startBpm: 46, skill: 'D, A and E',
        steps: ['D is D, F sharp and A. It’s D minor with the middle note one key higher.', 'A is C sharp, E and A, with fingers 1, 2 and 5.', 'E is B, E and G sharp. Its lowest note is just left of middle C.', 'Slide your hand further in for these, so the black keys are easy to reach.'],
        tip: 'Songs with guitars often live on these chords, so they’re worth the effort.',
        patterns: { D: { R: hold('D', 4) }, A: { R: hold('A', 4) }, E: { R: hold('E', 4) }, G: { R: hold('G', 4) } },
        names: { D: 'D', A: 'A', E: 'E', G: 'G' },
        form: ['D', 'A', 'D', 'A', 'E', 'A', 'E', 'A', 'D', 'G', 'A', 'D'], chords: ['D', 'A', 'D', 'A', 'E', 'A', 'E', 'A', 'D', 'G', 'A', 'D'], style: 'soft'
      },
      {
        id: 'piano-harbour-lights', title: 'Harbour lights', bpm: 80, startBpm: 56, skill: 'A song away from middle C', place: { R: 'G4', L: 'G2' },
        steps: ['Both hands move to G. Right thumb on the G above middle C, left little finger on a low G.', 'Verse: quick notes in the tune, long low notes underneath.', 'Chorus: the left hand moves twice in each bar.', 'The last chord is G, B and D.'],
        tip: 'Find both hand positions before you press play, and leave your fingers resting there.',
        patterns: {
          i1: { L: 'G:2 D:2' }, i2: { L: 'C:2 D:2' },
          v1: { R: 'G:.5 A:.5 B D:2', L: 'G:4' }, v2: { R: 'C:.5 B:.5 A C:2', L: 'A:4' }, v3: { R: 'B:1.5 A:.5 G:2', L: 'G:4' }, v4: { R: 'A:4', L: 'D:4' },
          c1: { R: 'D D:.5 C:.5 B:2', L: 'G:2 D:2' }, c2: { R: 'C C:.5 B:.5 A:2', L: 'C:2 D:2' }, c3: { R: 'B:.5 C:.5 D B G', L: 'G:2 D:2' }, c4: { R: 'A:2 D:2', L: 'D:2 D:2' },
          c7: { R: 'C B A:2', L: 'C:2 D:2' }, big: { R: 'G+B+D:4', L: 'G:4' }
        },
        names: { i1: 'Low G and D', i2: 'Low C and D', v1: 'Verse, up to D', v2: 'Verse, down to A', v3: 'Long, then short', v4: 'Rest on A', c1: 'Chorus from D', c2: 'Chorus from C', c3: 'Chorus run', c4: 'A, then D', c7: 'Nearly home', big: 'The G chord' },
        song: [
          { name: 'Intro', key: 'intro', feel: 'soft', chords: ['G', 'C|D'], bars: ['i1', 'i2'] },
          { name: 'Verse', key: 'verse', feel: 'walk', chords: ['G', 'Am', 'G', 'D'], bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'v4'] },
          { name: 'Chorus', key: 'chorus', feel: 'lift', chords: ['G', 'C|D', 'G', 'D', 'G', 'C|D', 'C|D', 'G'], bars: ['c1', 'c2', 'c3', 'c4', 'c1', 'c2', 'c7', 'big'] },
          { name: 'Ending', key: 'ending', feel: 'walk', chords: ['G', 'Am', 'C|D', 'G'], bars: ['v1', 'v2', 'c7', 'big'] }
        ],
        learn: ['i1', 'i2', 'v1', 'v2', 'v3', 'v4', 'c1', 'c2', 'c3', 'c4', 'c7', 'big'], practice: 1, roles: { big: 'end' }
      }
    ]
  };

  var feel = {
    id: 'piano-feel', title: 'Playing with feel', color: '#FBBF24', instrument: 'piano',
    blurb: 'Rolling chords, pushed rhythms and a stronger left hand, so chords start to sound like music.',
    lessons: [
      {
        id: 'piano-rolling', title: 'Rolling chords', bpm: 70, startBpm: 46, skill: 'A chord, one key at a time',
        steps: ['Shape your hand for the chord, as if you were about to play it.', 'Now play it low, middle, high, middle, over and over.', 'Two notes to every count, all the same length.', 'Your hand keeps the chord’s shape. Only the fingers take turns.'],
        tip: 'Play the block chord first, then roll it. You’ll feel that the shape is the same.',
        patterns: { C: { R: roll('C') }, F: { R: roll('F') }, G: { R: roll('G') }, end: { R: hold('C', 4) } },
        names: { C: 'Rolling C', F: 'Rolling F', G: 'Rolling G', end: 'Home' },
        form: ['C', 'C', 'F', 'C', 'G', 'F', 'C', 'end'], chords: ['C', 'C', 'F', 'C', 'G', 'F', 'C', 'C'], style: 'soft'
      },
      {
        id: 'piano-rolling-on', title: 'Rolling with a low note', bpm: 72, startBpm: 46, skill: 'Rolling chords over a held bass note',
        steps: ['The left hand presses one low note on count 1 and holds it.', 'The right hand rolls the chord above it.', 'The order is C, G, A minor, F: the same four chords as before.', 'Move to the next chord right after the last quick note.'],
        tip: 'A quiet right hand over a clear low note sounds best.',
        patterns: { C: { R: roll('C'), L: low('C') }, G: { R: roll('G'), L: low('G') }, Am: { R: roll('Am'), L: low('Am') }, F: { R: roll('F'), L: low('F') }, end: { R: hold('C', 4), L: low('C') } },
        names: { C: 'Rolling C', G: 'Rolling G', Am: 'Rolling A minor', F: 'Rolling F', end: 'Home' },
        form: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'end'], chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], style: 'soft'
      },
      {
        id: 'piano-push', title: 'Push the beat', bpm: 80, startBpm: 54, skill: 'A chord rhythm that leans forward',
        steps: ['Three chords in each bar: on 1, on the “and” after 2, and on 4.', 'Count “1 and 2 and 3 and 4 and”, and clap it before you play it.', 'Hold each chord until the next one.', 'You’ll hear this rhythm all through pop music.'],
        tip: 'Say “long, long, short”. Two long chords, then a short one.',
        patterns: { C: { R: hold('C', 1.5, 1.5, 1) }, F: { R: hold('F', 1.5, 1.5, 1) }, G: { R: hold('G', 1.5, 1.5, 1) }, Am: { R: hold('Am', 1.5, 1.5, 1) }, end: { R: hold('C', 4) } },
        names: { C: 'C, pushed', F: 'F, pushed', G: 'G, pushed', Am: 'A minor, pushed', end: 'Home' },
        form: ['C', 'C', 'F', 'F', 'Am', 'G', 'F', 'end'], chords: ['C', 'C', 'F', 'F', 'Am', 'G', 'F', 'C'], style: 'walk'
      },
      {
        id: 'piano-rocking', title: 'The rocking left hand', bpm: 78, startBpm: 52, skill: 'Little finger and thumb, on every count',
        steps: ['The left hand rocks between the chord’s low note and the key five letters above it.', 'Little finger, thumb, little finger, thumb.', 'The distance is always the same, so your hand keeps one shape and moves sideways.', 'Then the right hand adds held chords on top.'],
        tip: 'Learn this until it runs by itself. It will carry a whole song.',
        patterns: { l1: { L: rock('C') }, l2: { L: rock('F') }, l3: { L: rock('G') }, C: { R: hold('C', 4), L: rock('C') }, G: { R: hold('G', 4), L: rock('G') }, Am: { R: hold('Am', 4), L: rock('Am') }, F: { R: hold('F', 4), L: rock('F') } },
        names: { l1: 'Rock on C', l2: 'Rock on F', l3: 'Rock on G', C: 'C, both hands', G: 'G, both hands', Am: 'A minor, both hands', F: 'F, both hands' },
        form: ['l1', 'l2', 'l3', 'l1', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], chords: ['C', 'F', 'G', 'C', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], style: 'walk'
      },
      {
        id: 'piano-left-chords', title: 'A tune over your own chords', bpm: 72, startBpm: 48, skill: 'Left-hand chords under a tune',
        steps: ['This time the left hand plays the chords and the right hand has the tune.', 'C is 5, 3, 1 on C, E and G. For F, open out to C, F and A with 5, 2, 1.', 'For G, the little finger drops to B, with D and G above it.', 'Press the chord softly, and let the tune sing over it.'],
        tip: 'Learn the three left-hand shapes as a loop before you add any tune.',
        patterns: { C: { R: 'E:1.5 F:.5 G:2', L: LEFT.C }, F: { R: 'F:1.5 E:.5 C:2', L: LEFT.F }, G: { R: 'D E F D', L: LEFT.G }, C2: { R: 'G E C E', L: LEFT.C }, G2: { R: 'F E D:2', L: LEFT.G }, end: { R: 'C:4', L: LEFT.C } },
        names: { C: 'Tune over C', F: 'Tune over F', G: 'Tune over G', C2: 'Down and back', G2: 'Nearly home', end: 'Home' },
        form: ['C', 'F', 'C2', 'G', 'C', 'F', 'G2', 'end'], chords: ['C', 'F', 'C', 'G', 'C', 'F', 'G', 'C'], style: 'soft'
      },
      {
        id: 'piano-groove', title: 'Two hands, one groove', bpm: 80, startBpm: 50, skill: 'Pushed chords over a rocking left hand',
        steps: ['This puts together the last three ideas.', 'The left hand rocks on every count: low, high, low, high.', 'The right hand plays on 1, on the “and” after 2, and on 4.', 'The hands meet on 1 and 4. The chord in the middle falls between two left-hand notes.'],
        tip: 'Go very slowly, and trust the left hand to keep going while you place the middle chord.',
        patterns: { C: { R: hold('C', 1.5, 1.5, 1), L: rock('C') }, G: { R: hold('G', 1.5, 1.5, 1), L: rock('G') }, Am: { R: hold('Am', 1.5, 1.5, 1), L: rock('Am') }, F: { R: hold('F', 1.5, 1.5, 1), L: rock('F') }, end: { R: hold('C', 4), L: 'C3/5:4' } },
        names: { C: 'Groove on C', G: 'Groove on G', Am: 'Groove on A minor', F: 'Groove on F', end: 'Home' },
        form: ['C', 'C', 'F', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'end'], chords: ['C', 'C', 'F', 'F', 'C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'], style: 'walk'
      },
      {
        id: 'piano-last-train', title: 'Last train home', bpm: 84, startBpm: 54, skill: 'Everything in one song',
        steps: ['Intro: rolling chords, nice and quiet.', 'Verse: a tune in the right hand over left-hand chords.', 'Chorus: the full groove, with both hands driving.', 'Bridge: rolling again, through A minor and E minor, then one more chorus.'],
        tip: 'Learn one part a day. By the end of the week you have a whole song.',
        patterns: {
          rC: { R: roll('C'), L: low('C') }, rG: { R: roll('G'), L: low('G') }, rAm: { R: roll('Am'), L: low('Am') }, rF: { R: roll('F'), L: low('F') }, rEm: { R: roll('Em'), L: low('Em') },
          v1: { R: 'E:1.5 F:.5 G:2', L: LEFT.C }, v2: { R: 'F:1.5 E:.5 C:2', L: LEFT.F }, v3: { R: 'G E C E', L: LEFT.C }, v4: { R: 'F E D:2', L: LEFT.G },
          gC: { R: hold('C', 1.5, 1.5, 1), L: rock('C') }, gG: { R: hold('G', 1.5, 1.5, 1), L: rock('G') }, gAm: { R: hold('Am', 1.5, 1.5, 1), L: rock('Am') }, gF: { R: hold('F', 1.5, 1.5, 1), L: rock('F') },
          end: { R: hold('C', 4), L: 'C3/5:4' }
        },
        names: { rC: 'Rolling C', rG: 'Rolling G', rAm: 'Rolling A minor', rF: 'Rolling F', rEm: 'Rolling E minor', v1: 'Verse over C', v2: 'Verse over F', v3: 'Verse, down and back', v4: 'Verse over G', gC: 'Groove on C', gG: 'Groove on G', gAm: 'Groove on A minor', gF: 'Groove on F', end: 'Last chord' },
        song: [
          { name: 'Intro', key: 'intro', feel: 'soft', chords: ['C', 'G', 'Am', 'F'], bars: ['rC', 'rG', 'rAm', 'rF'] },
          { name: 'Verse', key: 'verse', feel: 'walk', chords: ['C', 'F', 'C', 'G'], bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'v4'] },
          { name: 'Chorus 1', key: 'chorus', feel: 'lift', chords: ['F', 'G', 'Am', 'C', 'F', 'G', 'C', 'C'], bars: ['gF', 'gG', 'gAm', 'gC', 'gF', 'gG', 'gC', 'gC'] },
          { name: 'Bridge', key: 'bridge', feel: 'soft', chords: ['Am', 'Em', 'F', 'G'], bars: ['rAm', 'rEm', 'rF', 'rG'] },
          { name: 'Chorus 2', key: 'chorus', feel: 'lift', chords: ['F', 'G', 'Am', 'C', 'F', 'G', 'C', 'C'], bars: ['gF', 'gG', 'gAm', 'gC', 'gF', 'gG', 'gC', 'end'] }
        ],
        learn: ['rC', 'rG', 'rAm', 'rF', 'v1', 'v2', 'v3', 'v4', 'gF', 'gG', 'gAm', 'gC', 'rEm', 'end'], practice: 2, roles: { end: 'end' }
      }
    ]
  };

  var touch = {
    id: 'piano-touch', title: 'Soft and loud', color: '#F97316', gentle: true, instrument: 'piano',
    blurb: 'The piano’s full name means “soft-loud”. Learn to use both, and to let a tune sing out.',
    lessons: [
      {
        id: 'piano-soft-loud', title: 'Soft, then strong', bpm: 72, startBpm: 56, skill: 'Playing softly and strongly on purpose',
        steps: ['Bright-edged notes marked LOUD are strong. See-through ones are soft.', 'For a soft note, press the key slowly, all the way down.', 'For a strong one, let the weight of your arm fall into the key.', 'Play two bars softly, then two bars strongly. The count stays the same.'],
        tip: 'Strong isn’t the same as hard. If your shoulder goes up, let it drop and use the weight of your arm.',
        patterns: { A: { R: 'C? D? E?:2' }, B: { R: 'E? D? C?:2' }, C: { R: 'C! D! E!:2' }, D: { R: 'E! D! C!:2' } },
        names: { A: 'Softly up', B: 'Softly down', C: 'Strongly up', D: 'Strongly down' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'G', 'C', 'G'], style: 'soft'
      },
      {
        id: 'piano-echo', title: 'Echo', bpm: 76, startBpm: 56, skill: 'A strong call and a soft echo',
        steps: ['Play a short tune strongly, as if calling across a valley.', 'Then play exactly the same tune softly, like the echo coming back.', 'The echo has the same fingers and the same timing. Only the touch changes.', 'Get the soft touch ready during the last long note.'],
        tip: 'Stay close to the keys for the echo. Fingers that start low land softly.',
        patterns: { A: { R: 'G! E! C!:2' }, A2: { R: 'G? E? C?:2' }, B: { R: 'D! F! E!:2' }, B2: { R: 'D? F? E?:2' } },
        names: { A: 'Call', A2: 'Echo', B: 'Second call', B2: 'Second echo' },
        form: ['A', 'A2', 'B', 'B2', 'A', 'A2', 'B', 'B2'], chords: ['C', 'C', 'G', 'C'], style: 'soft'
      },
      {
        id: 'piano-sing', title: 'Let the tune sing', bpm: 70, startBpm: 50, skill: 'A strong right hand over a soft left',
        steps: ['The tune is in the right hand, so it should be the one you hear most.', 'The left hand holds long, soft notes underneath.', 'On count 1 both hands play together, one strong and one soft. Go slowly.', 'Try each hand on its own first, with the touch it needs.'],
        tip: 'Lean your weight a little to the right. It helps more than you’d expect.',
        patterns: { A: { R: 'E! F! G!:2', L: 'C?:4' }, B: { R: 'F! E! D!:2', L: 'G?:4' }, C: { R: 'E! G! E!:2', L: 'C?:4' }, D: { R: 'D! D! C!:2', L: 'G?:2 C?:2' } },
        names: { A: 'Up to G', B: 'Down to D', C: 'Skip up', D: 'Home' },
        form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'], chords: ['C', 'G', 'C', 'G|C'], style: 'soft'
      },
      {
        id: 'piano-tide', title: 'Tide coming in', bpm: 72, startBpm: 50, skill: 'A song that swells and settles', sound: 'ballad',
        steps: ['Verse: soft and still, like the sea a long way out.', 'Chorus: strong, with a chord at the end of each line.', 'The verse comes back softly.', 'Finish with one soft chord, and let it fade.'],
        tip: 'Make the soft parts really soft. Then the chorus doesn’t need to be loud to feel big.',
        patterns: {
          v1: { R: 'E?:2 D?:2', L: 'C?:4' }, v2: { R: 'C? D? E?:2', L: 'C?:4' }, v3: { R: 'F?:2 E?:2', L: 'F?:4' }, v4: { R: 'D?:4', L: 'G?:4' },
          c1: { R: 'G! G! E!:2', L: 'C:4' }, c2: { R: 'F! F! D!:2', L: 'G:4' }, c3: { R: 'E! F! G!:2', L: 'C:4' }, c4: { R: 'C+E+G!:4', L: 'C:4' }, end: { R: 'C+E+G?:4', L: 'C?:4' }
        },
        names: { v1: 'Still water', v2: 'A small step up', v3: 'Over F', v4: 'Rest on D', c1: 'Chorus, down to E', c2: 'Chorus, down to D', c3: 'Chorus, up to G', c4: 'Strong chord', end: 'Soft last chord' },
        song: [
          { name: 'Verse', key: 'verse', feel: 'verse', chords: ['C', 'C', 'F', 'G'], bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'v4'] },
          { name: 'Chorus', key: 'chorus', feel: 'chorus', chords: ['C', 'G', 'C', 'C'], bars: ['c1', 'c2', 'c3', 'c4', 'c1', 'c2', 'c3', 'c4'] },
          { name: 'Ending', key: 'ending', feel: 'intro', chords: ['C', 'C', 'F', 'C'], bars: ['v1', 'v2', 'v3', 'end'] }
        ],
        learn: ['v1', 'v2', 'v3', 'v4', 'c1', 'c2', 'c3', 'c4', 'end'], practice: 1, roles: { end: 'end' }
      }
    ]
  };

  V.addPianoWorlds([beat, hands, touch, chords, around, feel]);

  // Someone who knows the basics can skip to here.
  V.pianoBasicsFrom = function () { return V.COURSES.piano.lessons.find(function (l) { return l.world.basics; }); };
})(window.V);
