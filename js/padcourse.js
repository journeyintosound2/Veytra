'use strict';
/*
 * The pad course. Every beat, bass line and song here was written for Veytra, or is a basic
 * pattern that belongs to everyone.
 *
 * Lessons are written as the drum lessons are (see js/lessons.js), with these differences:
 *   patterns  use the pads' names: kick snare hat open, clap tom shaker crash, bass1 to bass4,
 *             and ch1 to ch4 for the chords. X is a loud hit and s a soft one.
 *   kit       which sounds: studio | night | dusty | arcade (see js/pads.js). Studio if left out.
 *   chords    the band's chords, for lessons where the player only plays drums.
 *   groove    quiet drums, eight steps a bar, for lessons where the player has the bass or chords.
 *
 * Fingers: the four pads in a row sit under left middle, left pointer, right pointer and right
 * middle. Higher rows use the same fingers, one for each column.
 */
(function (V) {
  var PADS = { ch1: 'p1', ch2: 'p2', ch3: 'p3', ch4: 'p4', bass1: 'p5', bass2: 'p6', bass3: 'p7', bass4: 'p8',
    clap: 'p9', tom: 'p10', shaker: 'p11', crash: 'p12', kick: 'p13', snare: 'p14', hat: 'p15', open: 'p16' };
  function lanes(pat) {
    var out = {};
    Object.keys(pat).forEach(function (k) { if (!PADS[k]) throw new Error('No pad called ' + k); out[PADS[k]] = pat[k]; });
    return out;
  }
  // The same bar on each of the four columns: four({ bass: 'x---' }) -> [{ bass1: 'x---' }, { bass2: ... }, ...]
  // Names without a column (kick, hat) stay as they are.
  function four(pat, names) {
    var out = {}, label = {};
    [1, 2, 3, 4].forEach(function (n) {
      var bar = {};
      Object.keys(pat).forEach(function (k) { bar[k === 'bass' || k === 'ch' ? k + n : k] = pat[k]; });
      out['c' + n] = bar;
      label['c' + n] = (names || 'Column') + ' ' + n;
    });
    return { patterns: out, names: label };
  }
  var ROUND = ['c1', 'c2', 'c3', 'c4', 'c1', 'c2', 'c3', 'c4'];
  var BEAT = { hat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x---' };
  var FINISH = { crash: 'x---', kick: 'x---' };
  var FILL = { hat: 'xxxx----', snare: '--x-xx--', tom: '------xx', kick: 'x---x---' };
  var bassRound = four({ bass: 'x---x---', kick: 'x---x---' }, 'Bass'), chordRound = four({ ch: 'x---' }, 'Chord');
  var pushRound = four({ ch: 'x--x----' }, 'Chord'), columnRound = four({ bass: 'x---', ch: '--x-' }), rockRound = four({ bass: 'x-x-x-x-', ch: '--x---x-' });
  var beatBass = four({ kick: 'x---x---', snare: '--x---x-', bass: 'x-------' }), beatChord = four({ kick: 'x---x---', snare: '--x---x-', ch: 'x-------' });

  var ROCKET_TUNE = [
    [76, 0, 0, 0, 79, 0, 0, 0], [74, 0, 0, 0, 71, 0, 0, 0], [72, 0, 0, 0, 76, 0, 0, 0], [74, 0, 72, 0, 0, 0, 0, 0],
    [76, 0, 0, 0, 79, 0, 0, 0], [83, 0, 0, 0, 79, 0, 0, 0], [81, 0, 0, 0, 77, 0, 0, 0], [79, 0, 0, 0, 0, 0, 0, 0]
  ];
  var ROOF_TUNE = [
    [76, 0, 0, 76, 0, 0, 72, 0], [77, 0, 0, 77, 0, 0, 72, 0], [79, 0, 0, 76, 0, 0, 72, 0], [74, 0, 0, 0, 71, 0, 0, 0],
    [76, 0, 0, 76, 0, 0, 81, 0], [77, 0, 0, 81, 0, 0, 77, 0], [79, 0, 76, 0, 79, 0, 83, 0], [81, 0, 0, 0, 0, 0, 0, 0]
  ];

  var worlds = [
    {
      id: 'pads-first', title: 'First pads', color: '#FFD23F', gentle: true,
      blurb: 'Rest four fingers on the bottom row, find each sound, then play a song.',
      lessons: [
        {
          id: 'pads-home', title: 'Four in a row', bpm: 70, startBpm: 50,
          skill: 'The bottom row, one finger each',
          steps: [
            'Rest four fingers on the bottom row: left middle, left pointer, right pointer, right middle.',
            'From the left, they play the kick, the snare, the hi-hat and the open hi-hat.',
            'Tap when the note reaches the line. On the picture of the pads, tap as the pad fills up.',
            'Use the soft part of your fingertip and bounce straight off.'
          ],
          tip: 'Keep your fingers resting where they are. Nobody has to look for a pad that’s already under a finger.',
          patterns: { A: { kick: 'x---', snare: '--x-' }, B: { hat: 'x---', open: '--x-' }, C: { kick: 'x---', snare: '-x--', hat: '--x-', open: '---x' } },
          names: { A: 'Left hand', B: 'Right hand', C: 'All four' },
          form: ['A', 'A', 'B', 'B', 'A', 'B', 'C', 'C'], chords: ['C', 'F', 'G', 'C'], style: 'pulse'
        },
        {
          id: 'pads-steady', title: 'Right on time', bpm: 85, startBpm: 65,
          skill: 'A steady pointer finger',
          steps: ['Your right pointer finger plays the hi-hat on every count.', 'Count out loud: 1, 2, 3, 4.', 'Some bars only have 1 and 3. Keep counting through the gaps.', 'Aim to land with the click, not after it.'],
          tip: 'Small taps are easier to keep even than big ones.',
          patterns: { A: { hat: 'xxxx' }, B: { hat: 'x-x-' } },
          names: { A: 'Every count', B: 'Counts 1 and 3' },
          form: ['A', 'A', 'B', 'B', 'A', 'B', 'A', 'A'], chords: ['Am', 'F', 'C', 'G'], style: 'pulse'
        },
        {
          id: 'pads-boom', title: 'Boom, snap', bpm: 85, startBpm: 60,
          skill: 'Kick and snare, taking turns',
          steps: ['Left middle finger plays the kick on 1 and 3.', 'Left pointer plays the snare on 2 and 4.', 'Say “boom, snap, boom, snap” as you play.', 'Rock your hand gently from one finger to the other.'],
          tip: 'Most songs you know have a snare or a clap on 2 and 4. Listen for it.',
          patterns: { A: { kick: 'x---', snare: '--x-' }, B: { kick: 'x-x-', snare: '-x-x' } },
          names: { A: 'Slow', B: 'Boom, snap' },
          form: ['A', 'A', 'B', 'B', 'B', 'B', 'B', 'B'], chords: ['Em', 'G', 'D', 'C'], style: 'pulse'
        },
        {
          id: 'pads-together', title: 'Two at once', bpm: 85, startBpm: 60,
          skill: 'Kick and hi-hat together',
          steps: ['The hi-hat keeps going on every count.', 'On count 1, the kick lands with it.', 'Then the kick joins on 1 and 3.', 'The two taps should make one sound. If you hear “ka-dunk”, slow down.'],
          tip: 'Tap both hands on your knees first: together, right, together, right.',
          patterns: { A: { hat: 'xxxx', kick: 'x---' }, B: { hat: 'xxxx', kick: 'x-x-' } },
          names: { A: 'Together on 1', B: 'Together on 1 and 3' },
          form: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'], chords: ['C', 'G', 'Am', 'F'], style: 'pulse'
        },
        {
          id: 'pads-first-beat', title: 'Your first pad beat', bpm: 85, startBpm: 58,
          skill: 'Three fingers, one beat',
          steps: ['The right pointer plays the hi-hat on every count.', 'The left hand plays boom, snap underneath.', 'Every count has two fingers: the hi-hat, and either the kick or the snare.', 'That’s a real beat, and it’s in thousands of songs.'],
          tip: 'Stuck? Loop it with just the left hand first, then bring the hi-hat back.',
          patterns: { A: { hat: 'xxxx', kick: 'x-x-' }, B: { hat: 'xxxx', kick: 'x-x-', snare: '-x-x' } },
          names: { A: 'Kick and hi-hat', B: 'The whole beat' },
          form: ['A', 'A', 'B', 'B', 'B', 'B', 'B', 'B'], chords: ['F', 'G', 'Am', 'C'], style: 'pulse'
        },
        {
          id: 'pads-gap', title: 'Mind the gap', bpm: 88, startBpm: 62,
          skill: 'Leaving a space on purpose',
          steps: ['Two bars of the beat, then a bar with a hole in it.', 'In that bar, play counts 1 and 2, then lift your fingers.', 'Keep counting 3, 4 in the silence.', 'Come back in right on 1.'],
          tip: 'A gap makes the next beat feel bigger. It only works if you come back on time.',
          patterns: { A: { hat: 'xxxx', kick: 'x-x-', snare: '-x-x' }, G: { hat: 'xx--', kick: 'x---', snare: '-x--' } },
          names: { A: 'The beat', G: 'Stop after 2' },
          form: ['A', 'A', 'A', 'G', 'A', 'G', 'A', 'G'], chords: ['Am', 'Am', 'F', 'G'], style: 'pulse'
        },
        {
          id: 'pads-song-rocket', title: 'Cardboard rocket', bpm: 92, startBpm: 65, sound: 'pop',
          skill: 'Your first whole song',
          steps: ['Intro: only the hi-hat.', 'Verse: the kick joins the hi-hat.', 'Chorus: the whole beat.', 'Ending: the beat, a gap, then one last hit on the kick and open hi-hat.'],
          tip: 'Listen for the tune arriving. That’s the chorus, and that’s when the snare comes in.',
          patterns: { hats: { hat: 'xxxx' }, two: { hat: 'xxxx', kick: 'x-x-' }, beat: { hat: 'xxxx', kick: 'x-x-', snare: '-x-x' }, gap: { hat: 'xx--', kick: 'x---', snare: '-x--' }, end: { kick: 'x---', open: 'x---' } },
          names: { hats: 'Hi-hat', two: 'Kick and hi-hat', beat: 'The whole beat', gap: 'Stop after 2', end: 'Last hit' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['C', 'G', 'Am', 'F'], bars: ['hats', 'hats', 'hats', 'hats'] },
            { name: 'Verse', key: 'verse', feel: 'verse', chords: ['C', 'G', 'Am', 'F'], bars: ['two', 'two', 'two', 'two', 'two', 'two', 'two', 'gap'] },
            { name: 'Chorus', key: 'chorus', feel: 'chorus', chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'], melody: ROCKET_TUNE, bars: ['beat', 'beat', 'beat', 'gap', 'beat', 'beat', 'beat', 'gap'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['F', 'G', 'G', 'C'], bars: ['beat', 'beat', 'gap', 'end'] }
          ],
          learn: ['hats', 'two', 'beat', 'gap', 'end'], practice: 2, roles: { end: 'end' }
        }
      ]
    },
    {
      id: 'pads-beats', title: 'Build a beat', color: '#FF9F1C', gentle: true,
      blurb: 'Quicker hi-hats, extra kicks, the second row, and your first fill.',
      lessons: [
        {
          id: 'pads-eighths', title: 'Twice the hats', bpm: 82, startBpm: 55,
          skill: 'Hi-hats on the “ands”',
          steps: ['Count “1 and 2 and 3 and 4 and”. The hi-hat plays every word.', 'Start with only the hi-hat and get it even.', 'The kick lands on 1 and 3, the snare on 2 and 4.', 'The hi-hats in between are on their own.'],
          tip: 'If your finger gets tired, you’re pressing too hard. Let the pad bounce it back.',
          patterns: { H: { hat: 'xxxxxxxx' }, B: BEAT }, names: { H: 'Hi-hat', B: 'The beat' },
          form: ['H', 'H', 'B', 'B', 'B', 'B', 'B', 'B'], chords: ['Em', 'C', 'G', 'D'], style: 'eighths'
        },
        {
          id: 'pads-extra-kick', title: 'One more kick', bpm: 84, startBpm: 58,
          skill: 'A kick between the counts',
          steps: ['The same beat, with one more kick on the “and” after 3.', 'Say it: “boom, snap, boom-boom, snap”.', 'Then try the second beat, where the extra kick comes just before 3.', 'The hi-hat never changes. Let it carry you.'],
          tip: 'Loop the left hand on its own until you can say it and play it at the same time.',
          patterns: { A: { hat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---xx--' }, B: { hat: 'xxxxxxxx', snare: '--x---x-', kick: 'x--xx---' } },
          names: { A: 'Kick after 3', B: 'Kick before 3' },
          form: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'], chords: ['C', 'Am', 'F', 'G'], style: 'eighths'
        },
        {
          id: 'pads-open-hat', title: 'Let it ring', bpm: 84, startBpm: 58,
          skill: 'The open hi-hat',
          steps: ['The last hi-hat of the bar is an open one, on pad 16.', 'That’s your right middle finger, next door to the closed hi-hat.', 'The next closed hi-hat cuts it off, as it would on a real drum kit.', 'It gives the end of the bar a lift.'],
          tip: 'Leave your middle finger resting on pad 16 the whole time, ready to go.',
          patterns: { A: { hat: 'xxxxxxx-', open: '-------x', snare: '--x---x-', kick: 'x---x---' } }, names: { A: 'Beat with a lift' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'], chords: ['Am', 'G', 'F', 'G'], style: 'eighths'
        },
        {
          id: 'pads-second-row', title: 'One row up', bpm: 76, startBpm: 52,
          skill: 'Clap, tom, shaker and crash',
          steps: ['The next row up has the clap, the tom, the shaker and the crash.', 'Each finger just slides up. The columns stay the same.', 'Go up for one sound, then come straight back home.', 'Look up a moment before you move.'],
          tip: 'Think of the bottom row as home. Visit the other rows, then come back.',
          patterns: { A: { clap: 'x---', tom: '--x-' }, B: { shaker: 'x---', crash: '--x-' }, C: { kick: 'x---', clap: '--x-' }, D: { hat: 'x---', crash: '--x-' } },
          names: { A: 'Left hand, row 2', B: 'Right hand, row 2', C: 'Kick, up to the clap', D: 'Hi-hat, up to the crash' },
          form: ['A', 'B', 'A', 'B', 'C', 'C', 'D', 'D'], chords: ['F', 'C', 'G', 'C'], style: 'pulse'
        },
        {
          id: 'pads-dance', title: 'Everybody up', bpm: 104, startBpm: 72, kit: 'night',
          skill: 'A kick on every count',
          steps: ['The kick plays 1, 2, 3, 4 and never stops.', 'The clap lands on 2 and 4, one row up.', 'The open hi-hat fills every “and”.', 'Left middle plays the kick, left pointer the clap, right middle the open hi-hat.'],
          tip: 'Tap your foot with the kick. If your foot keeps going, so will your finger.',
          patterns: { K: { kick: 'x-x-x-x-', open: '-x-x-x-x' }, B: { kick: 'x-x-x-x-', clap: '--x---x-', open: '-x-x-x-x' } },
          names: { K: 'Kick and open hi-hat', B: 'Add the clap' },
          form: ['K', 'K', 'B', 'B', 'B', 'B', 'B', 'B'], chords: ['Am', 'F', 'C', 'G'], style: 'dance'
        },
        {
          id: 'pads-fill', title: 'Roll into it', bpm: 82, startBpm: 56,
          skill: 'A fill, then a crash',
          steps: ['Three bars of the beat, then a fill.', 'The fill starts halfway through the bar: snare, snare, tom, tom.', 'The next bar begins with a crash and a kick together.', 'Look at the crash while you’re still playing the toms.'],
          tip: 'The fill is only four taps. Don’t rush them; they sit on the same counts as your hi-hat.',
          patterns: { B: BEAT, F: FILL, C: { crash: 'x-------', hat: '-xxxxxxx', snare: '--x---x-', kick: 'x---x---' } }, names: { B: 'The beat', F: 'Fill', C: 'Crash, then the beat' },
          form: ['B', 'B', 'B', 'F', 'C', 'B', 'B', 'F'], chords: ['C', 'F', 'Am', 'G'], style: 'eighths', roles: { F: 'fill' }
        },
        {
          id: 'pads-song-rooftop', title: 'Rooftop radio', bpm: 96, startBpm: 66, kit: 'night', sound: 'synth',
          skill: 'A song with a fill in every corner',
          steps: ['Intro: kick and open hi-hat.', 'Verse: the beat with a lift at the end of each bar.', 'Chorus: a kick on every count, with claps.', 'A fill leads into each new part. The band leaves you room.'],
          tip: 'Practise the step from verse to chorus. Your left pointer moves up a row, from snare to clap.',
          patterns: {
            open: { kick: 'x-x-x-x-', open: '-x-x-x-x' }, lift: { hat: 'xxxxxxx-', open: '-------x', snare: '--x---x-', kick: 'x---x---' },
            fill: FILL, dance: { kick: 'x-x-x-x-', clap: '--x---x-', open: '-x-x-x-x' }, end: FINISH
          },
          names: { open: 'Kick and open hi-hat', lift: 'Beat with a lift', fill: 'Fill', dance: 'Kick on every count', end: 'Last hit' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Am', 'F', 'C', 'G'], bars: ['open', 'open', 'open', 'fill'] },
            { name: 'Verse', key: 'verse', feel: 'verse', chords: ['Am', 'F', 'C', 'G'], bars: ['lift', 'lift', 'lift', 'lift', 'lift', 'lift', 'lift', 'fill'] },
            { name: 'Chorus', key: 'chorus', feel: 'chorus', chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'Am'], melody: ROOF_TUNE, bars: ['dance', 'dance', 'dance', 'dance', 'dance', 'dance', 'dance', 'fill'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['F', 'G', 'G', 'Am'], bars: ['lift', 'lift', 'fill', 'end'] }
          ],
          learn: ['open', 'lift', 'fill', 'dance', 'end'], practice: 1, roles: { fill: 'fill', end: 'end' }
        }
      ]
    },
    {
      id: 'pads-touch', title: 'Light and heavy', color: '#F97316', gentle: true,
      blurb: 'Pads feel how hard you tap. Use that, and a beat starts to breathe.',
      lessons: [
        {
          id: 'pads-loud-soft', title: 'Whisper and shout', bpm: 76, startBpm: 58,
          skill: 'Two sizes of tap',
          steps: ['Big notes are loud and small ones are soft.', 'For a soft tap, start with your finger almost touching the pad.', 'For a loud one, lift a little higher and drop.', 'Listen for the difference as well as looking for it.'],
          tip: 'Work on the soft ones. Loud is easy.',
          patterns: { A: { snare: 'X-s-' }, B: { snare: 'XsXs' }, C: { snare: 'ssXX' } }, names: { A: 'Loud, soft', B: 'Taking turns', C: 'Two of each' },
          form: ['A', 'A', 'B', 'B', 'C', 'C', 'B', 'C'], chords: ['C', 'G', 'F', 'G'], style: 'pulse'
        },
        {
          id: 'pads-accents', title: 'Hats that breathe', bpm: 80, startBpm: 58,
          skill: 'Louder on the count',
          steps: ['Hi-hats on the counts are loud. The “ands” are soft.', 'Say “ONE and TWO and”, and let your finger copy your voice.', 'The kick comes in on 1 and 3.', 'It should sound like something bouncing along.'],
          tip: 'Think of one drop and one bounce: the loud tap falls, and the soft one is the rebound.',
          patterns: { A: { hat: 'XsXsXsXs' }, B: { hat: 'XsXsXsXs', kick: 'x---x---' } }, names: { A: 'Hi-hat', B: 'With the kick' },
          form: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'], chords: ['Am', 'Em', 'F', 'G'], style: 'eighths'
        },
        {
          id: 'pads-ghosts', title: 'Ghost taps', bpm: 74, startBpm: 52, kit: 'dusty',
          skill: 'Snare taps you can hardly hear',
          steps: ['The loud snares are on 2 and 4, as always.', 'Straight after each one comes a very soft tap on the same pad.', 'Let your finger stay close after the loud hit, then just touch it.', 'The kick stays on 1 and 3.'],
          tip: 'If you took the soft taps away, you’d miss them. That’s how quiet they should be.',
          patterns: { A: { snare: '--Xs--Xs' }, B: { snare: '--Xs--Xs', kick: 'x---x---' } }, names: { A: 'Snare', B: 'With the kick' },
          form: ['A', 'A', 'B', 'B', 'B', 'B', 'B', 'B'], chords: ['Dm', 'G', 'C', 'Am'], style: 'half'
        },
        {
          id: 'pads-song-tiptoe', title: 'Tiptoe, stomp', bpm: 84, startBpm: 60, sound: 'disco',
          skill: 'A song that gets quiet, then doesn’t',
          steps: ['Verse: everything on tiptoe. All the hi-hats are soft.', 'Chorus: loud hi-hats on the counts, soft ones between.', 'The last bar of each part is two big snares.', 'Finish on the crash.'],
          tip: 'Make the verse even quieter than you think. It’s what makes the chorus sound big.',
          patterns: { tip: { hat: 'ssssssss', kick: 'x---x---' }, stomp: { hat: 'XsXsXsXs', kick: 'x---x---', snare: '--X---X-' }, turn: { kick: 'x---', snare: '--XX' }, end: FINISH },
          names: { tip: 'Tiptoe', stomp: 'Stomp', turn: 'Two big snares', end: 'Last hit' },
          song: [
            { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['Dm', 'G', 'C', 'Am'], bars: ['tip', 'tip', 'tip', 'turn'] },
            { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'Am', 'G'], bars: ['stomp', 'stomp', 'stomp', 'stomp', 'stomp', 'stomp', 'stomp', 'turn'] },
            { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['Dm', 'G', 'C', 'Am'], bars: ['tip', 'tip', 'tip', 'turn'] },
            { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'Am', 'G', 'F', 'G', 'G', 'C'], bars: ['stomp', 'stomp', 'stomp', 'stomp', 'stomp', 'stomp', 'turn', 'end'] }
          ],
          learn: ['tip', 'turn', 'stomp', 'end'], practice: 1, roles: { turn: 'fill', end: 'end' }
        }
      ]
    },
    {
      id: 'pads-notes', title: 'Bass and chords', color: '#38BDF8', gentle: true,
      blurb: 'The top two rows play notes. Learn how they match, and write with them.',
      lessons: [
        {
          id: 'pads-bass', title: 'Down low', bpm: 78, startBpm: 56, groove: { hat: 'x-x-x-x-', kick: 'x-------' },
          skill: 'The four bass pads',
          steps: ['The bass pads are the third row up, pads 5 to 8.', 'Use the same four fingers, one for each column.', 'Each new note stops the one before, so they never blur.', 'The drums play quietly underneath to keep you in time.'],
          tip: 'Hum the notes as you play. It helps your fingers remember where they are.',
          patterns: { A: { bass1: 'x---', bass2: '--x-' }, B: { bass3: 'x---', bass4: '--x-' }, C: { bass1: 'x---', bass2: '-x--', bass3: '--x-', bass4: '---x' } },
          names: { A: 'Left hand', B: 'Right hand', C: 'All four' }, form: ['A', 'A', 'B', 'B', 'A', 'B', 'C', 'C']
        },
        {
          id: 'pads-bass-kick', title: 'Best friends', bpm: 82, startBpm: 58, groove: { hat: 'xxxxxxxx', snare: '--x---x-' },
          skill: 'Bass and kick as one',
          steps: ['The bass and the kick play at exactly the same time.', 'Left middle finger stays on the kick for the whole lesson.', 'The other fingers share the bass. For pad 5, use your left pointer.', 'The bass changes at the start of each bar.'],
          tip: 'When bass and kick land together, they sound like one huge instrument.',
          patterns: bassRound.patterns, names: bassRound.names, form: ROUND
        },
        {
          id: 'pads-chords', title: 'Top floor', bpm: 80, startBpm: 58, groove: { hat: 'x-x-x-x-', kick: 'x---x---', snare: '--x---x-' },
          skill: 'The four chord pads',
          steps: ['The top row plays whole chords, one on each pad.', 'Play one on count 1 of each bar and let it ring.', 'Go left to right: pads 1, 2, 3, 4.', 'The names on the pads are the names of the chords.'],
          tip: 'These four chords, in this order, are enough for a whole song. Try singing something over them.',
          patterns: chordRound.patterns, names: chordRound.names, form: ROUND
        },
        {
          id: 'pads-columns', title: 'Same column, same chord', bpm: 80, startBpm: 56, kit: 'night', groove: { kick: 'x-x-x-x-', hat: '-x-x-x-x' },
          skill: 'How the two rows match',
          steps: ['Each bass pad is the main note of the chord right above it.', 'So if they’re in the same column, they always sound good together.', 'Bass on 1, chord on 3. Left hand low, right hand high.', 'Then both hands move across to the next column.'],
          tip: 'This is the most useful thing to know about these pads. In the Pad studio it works with every sound kit.',
          patterns: columnRound.patterns, names: columnRound.names, form: ROUND
        },
        {
          id: 'pads-push', title: 'Push it', bpm: 86, startBpm: 60, groove: { hat: 'xxxxxxxx', kick: 'x---x---', snare: '--x---x-' },
          skill: 'A chord just before the count',
          steps: ['Each bar has the same chord twice.', 'The first is on 1. The second is on the “and” after 2, a little earlier than you expect.', 'Count “ONE and two AND”.', 'Leave the second half of the bar alone.'],
          tip: 'Tap your foot on the counts. The second chord lands when your foot is up.',
          patterns: pushRound.patterns, names: pushRound.names, form: ROUND
        },
        {
          id: 'pads-low-high', title: 'Left low, right high', bpm: 84, startBpm: 56, kit: 'arcade', groove: { kick: 'x---x---', hat: '-x-x-x-x' },
          skill: 'Two hands, two jobs',
          steps: ['Your left pointer plays the bass on every count.', 'Your right pointer adds the chord on 2 and 4.', 'Stay in one column for the whole bar.', 'Move both hands together at the start of the next.'],
          tip: 'Get the left hand going by itself first, until you can talk while you play it.',
          patterns: rockRound.patterns, names: rockRound.names, form: ROUND
        },
        {
          id: 'pads-song-porch', title: 'Porch light', bpm: 78, startBpm: 56, kit: 'dusty', groove: { hat: 'xxxxxxxx', kick: 'x--x----', snare: '--x---x-' },
          skill: 'A whole song on the top two rows',
          steps: ['Intro: a chord at the start of each bar.', 'Verse: bass on 1, chord on 3.', 'Chorus: the pushed chords, with the bass underneath on 1.', 'Ending: fewer notes. Let the last chord ring.'],
          tip: 'Nothing here is fast. Take your time getting across, and land gently.',
          patterns: {
            a1: { ch1: 'x---' }, a2: { ch2: 'x---' }, a3: { ch3: 'x---' }, a4: { ch4: 'x---' },
            v1: columnRound.patterns.c1, v2: columnRound.patterns.c2, v3: columnRound.patterns.c3, v4: columnRound.patterns.c4,
            r1: { bass1: 'x-------', ch1: 'x--x----' }, r2: { bass2: 'x-------', ch2: 'x--x----' }, r3: { bass3: 'x-------', ch3: 'x--x----' }, r4: { bass4: 'x-------', ch4: 'x--x----' },
            end: { bass3: 'x---', ch3: 'x---' }
          },
          names: { a1: 'Chord 1', a2: 'Chord 2', a3: 'Chord 3', a4: 'Chord 4', v1: 'Verse, column 1', v2: 'Verse, column 2', v3: 'Verse, column 3', v4: 'Verse, column 4', r1: 'Chorus, column 1', r2: 'Chorus, column 2', r3: 'Chorus, column 3', r4: 'Chorus, column 4', end: 'Last chord' },
          song: [
            { name: 'Intro', key: 'intro', bars: ['a1', 'a2', 'a3', 'a4'] },
            { name: 'Verse', key: 'verse', bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'v3'] },
            { name: 'Chorus', key: 'chorus', bars: ['r1', 'r2', 'r3', 'r4', 'r1', 'r2', 'r3', 'r4'] },
            { name: 'Ending', key: 'ending', bars: ['a1', 'a2', 'a2', 'end'] }
          ],
          learn: ['a1', 'a2', 'a3', 'a4', 'v1', 'v2', 'v3', 'v4', 'r1', 'r2', 'r3', 'r4', 'end'], practice: 1, roles: { end: 'end' }
        }
      ]
    },
    {
      id: 'pads-tracks', title: 'Whole tracks', color: '#A06BFF',
      blurb: 'Drums, bass and chords from one pair of hands. Extra taps count now.',
      lessons: [
        {
          id: 'pads-beat-bass', title: 'Three jobs', bpm: 82, startBpm: 54, groove: { hat: 'xxxxxxxx' },
          skill: 'A beat with a bass note',
          steps: ['The left hand plays boom, snap: kick, snare, kick, snare.', 'The right hand plays one bass note on count 1.', 'So count 1 is kick and bass together. The rest is just the left hand.', 'Use the right pointer for pads 5, 6 and 7, and the right middle for pad 8.'],
          tip: 'While the left hand plays 3 and 4, move the right hand to its next pad and wait there.',
          patterns: beatBass.patterns, names: beatBass.names, form: ROUND
        },
        {
          id: 'pads-beat-chords', title: 'Beat below, chords above', bpm: 84, startBpm: 54, kit: 'night', groove: { hat: '-x-x-x-x' },
          skill: 'A beat with chords on top',
          steps: ['The left hand stays home and plays the beat.', 'The right hand goes right up to the top row for the chords.', 'Each chord lands on count 1, with the kick.', 'Your hands are far apart now, so sit back and give them room.'],
          tip: 'Trust your left hand. Keep your eyes on the top row.',
          patterns: beatChord.patterns, names: beatChord.names, form: ROUND
        },
        {
          id: 'pads-sixteenths', title: 'Quick fingers', bpm: 72, startBpm: 48, chords: ['Am', 'G', 'F', 'G'], style: 'half', kit: 'night',
          skill: 'Two pointers on one pad',
          steps: ['Four hi-hats to every count: “1 e and a”.', 'That’s too quick for one finger, so take turns: right, left, right, left.', 'Both pointers share pad 15. Put one near the top and one near the bottom.', 'Then the left hand leaves for a moment, to play the kick or the snare.'],
          tip: 'Even is better than fast. Start slowly and let auto speed-up do the rest.',
          patterns: { A: { hat: 'RLRLRLRLRLRLRLRL' }, B: { hat: 'RLRLR-RLRLRLR-RL', kick: 'x-------x-------' }, C: { hat: 'RLRLR-RLRLRLR-RL', kick: 'x-------x-------', snare: '----x-------x---' } },
          names: { A: 'Hi-hat only', B: 'Add the kick', C: 'Add the snare' }, form: ['A', 'A', 'B', 'B', 'C', 'C', 'C', 'C']
        },
        {
          id: 'pads-broken', title: 'Off the rails', bpm: 86, startBpm: 58, chords: ['Dm', 'G', 'Am', 'Am'], style: 'half', kit: 'dusty',
          skill: 'Kicks in surprising places',
          steps: ['The snare still lands on 2 and 4. Hold on to that.', 'The kicks are on 1, the “and” after 2, and the “and” after 3.', 'Say it: “boom, snap-boom, boom-snap”.', 'Add the hi-hat once your left hand knows it.'],
          tip: 'The gaps are the groove. Don’t be tempted to fill them.',
          patterns: { A: { kick: 'x--x-x--', snare: '--x---x-' }, B: { kick: 'x--x-x--', snare: '--x---x-', hat: 'xxxxxxxx' } }, names: { A: 'Left hand', B: 'With hi-hats' },
          form: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B']
        },
        {
          id: 'pads-layers', title: 'Layer by layer', bpm: 88, startBpm: 58, kit: 'arcade', groove: { hat: 'x-x-x-x-' },
          skill: 'Bringing parts in one at a time',
          steps: ['Two bars of kick and snare.', 'Then the bass joins on count 1.', 'Then the chord joins on count 3, in the same column.', 'This is how a lot of tracks are made. Next stop, the Pad studio.'],
          tip: 'Each time something new arrives, listen to the kick. If that’s steady, the rest will fit.',
          patterns: {
            d: { kick: 'x---x---', snare: '--x---x-' }, b1: beatBass.patterns.c1, b2: beatBass.patterns.c2,
            t1: { kick: 'x---x---', snare: '--x---x-', bass1: 'x-------', ch1: '----x---' }, t2: { kick: 'x---x---', snare: '--x---x-', bass2: 'x-------', ch2: '----x---' },
            t3: { kick: 'x---x---', snare: '--x---x-', bass3: 'x-------', ch3: '----x---' }, t4: { kick: 'x---x---', snare: '--x---x-', bass4: 'x-------', ch4: '----x---' }
          },
          names: { d: 'Kick and snare', b1: 'Bass, column 1', b2: 'Bass, column 2', t1: 'Everything, column 1', t2: 'Everything, column 2', t3: 'Everything, column 3', t4: 'Everything, column 4' },
          form: ['d', 'd', 'b1', 'b2', 't1', 't2', 't3', 't4', 't1', 't2', 't3', 't4']
        },
        {
          id: 'pads-song-city', title: 'City at one a.m.', bpm: 92, startBpm: 60, kit: 'night', groove: { shaker: '-x-x-x-x' },
          skill: 'Everything you’ve learnt, in one track',
          steps: ['Intro: chords on their own.', 'Verse: the beat, with a bass note at the start of each bar.', 'Chorus: a kick on every count, claps on 2 and 4, and a chord on 1.', 'A fill ends each part. Finish on the crash.'],
          tip: 'Practise one part at a time. Nobody learns a whole track in one go.',
          patterns: {
            i1: chordRound.patterns.c1, i2: chordRound.patterns.c2, i3: chordRound.patterns.c3, i4: chordRound.patterns.c4,
            v1: beatBass.patterns.c1, v2: beatBass.patterns.c2, v3: beatBass.patterns.c3, v4: beatBass.patterns.c4,
            r1: { kick: 'x-x-x-x-', clap: '--x---x-', ch1: 'x-------' }, r2: { kick: 'x-x-x-x-', clap: '--x---x-', ch2: 'x-------' }, r3: { kick: 'x-x-x-x-', clap: '--x---x-', ch3: 'x-------' }, r4: { kick: 'x-x-x-x-', clap: '--x---x-', ch4: 'x-------' },
            fill: { kick: 'x---x---', snare: '--x-xx--', tom: '------xx' }, end: FINISH
          },
          names: { i1: 'Chord 1', i2: 'Chord 2', i3: 'Chord 3', i4: 'Chord 4', v1: 'Verse, column 1', v2: 'Verse, column 2', v3: 'Verse, column 3', v4: 'Verse, column 4', r1: 'Chorus, column 1', r2: 'Chorus, column 2', r3: 'Chorus, column 3', r4: 'Chorus, column 4', fill: 'Fill', end: 'Last hit' },
          song: [
            { name: 'Intro', key: 'intro', bars: ['i1', 'i2', 'i3', 'i4'] },
            { name: 'Verse 1', key: 'verse', bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'fill'] },
            { name: 'Chorus 1', key: 'chorus', bars: ['r1', 'r2', 'r3', 'r4', 'r1', 'r2', 'r3', 'fill'] },
            { name: 'Verse 2', key: 'verse', bars: ['v1', 'v2', 'v3', 'v4', 'v1', 'v2', 'v3', 'fill'] },
            { name: 'Chorus 2', key: 'chorus', bars: ['r1', 'r2', 'r3', 'r4', 'r1', 'r2', 'fill', 'end'] }
          ],
          learn: ['i1', 'i2', 'i3', 'i4', 'v1', 'v2', 'v3', 'v4', 'r1', 'r2', 'r3', 'r4', 'fill', 'end'], practice: 2, roles: { fill: 'fill', end: 'end' }
        }
      ]
    }
  ];

  worlds.forEach(function (w) {
    w.lessons.forEach(function (l) {
      var out = {};
      Object.keys(l.patterns).forEach(function (k) { out[k] = lanes(l.patterns[k]); });
      l.patterns = out;
      if (l.groove) l.groove = lanes(l.groove);
      l.kit = l.kit || 'studio';
    });
  });
  V.addCourse('pads', worlds);

  // Special exercise for "Check my timing" on the pads.
  V.PAD_CALIBRATION = { id: '_calibrate_pads', title: 'Timing check', bpm: 90, startBpm: 90, instrument: 'pads', kit: 'studio', patterns: { A: { p14: 'xxxx' } }, form: ['A', 'A', 'A', 'A'] };

  // Time in the Pad studio is kept in the practice history like a lesson, so it needs a name there.
  V.STUDIO = { id: 'pads-studio', title: 'Pad studio', instrument: 'pads', free: true, bpm: 90, startBpm: 90, patterns: {}, form: [], world: worlds[0], index: NaN };
  var before = V.lessonById;
  V.lessonById = function (id) { return id === V.STUDIO.id ? V.STUDIO : before(id); };
})(window.V);
