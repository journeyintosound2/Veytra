'use strict';
/*
 * The drum course. All grooves and exercises here are original or are basic
 * drumming patterns (rock beat, four-on-the-floor) that belong to everyone.
 *
 * How to write a lesson
 *   patterns: named one-bar grids. Each lane string is one bar long:
 *             4 characters = quarter notes, 8 = eighths, 16 = sixteenths.
 *             x = hit, R/L = hit with that hand, o = open hi-hat, - = rest.
 *             X = a loud hit, s = a soft one. Both are scored for how hard they are played.
 *             Spaces are ignored, so 'x-x- x-x-' is fine.
 *   form:     the order the bars are played in.
 *   bpm:      full speed (needed for the third star). startBpm: where practice starts.
 *   chords:   optional backing chords, one per bar. style: eighths | pulse | dance | half.
 *
 * A lesson can be a whole song instead of a short exercise. Leave out form and write
 *   song:     the sections in order. Each has a name, its bars, its chords (one per bar,
 *             repeating if there are fewer) and a feel: intro | verse | chorus | ending.
 *             A chorus can have a melody: one list per bar of eight notes (MIDI numbers, 0 = rest).
 *             Sections that share a key ('verse') are the same part played again.
 *   learn:    the bar order for Learn slowly, so it covers each new bar without the repeats.
 *   practice: which section Practice loops unless the player picks another.
 *   sound:    the band's style for this song: rock | pop | reggae | disco | ballad | synth (see band.js).
 *   roles:    what a bar is for. fill = the band drops out and leaves room; end = the last hit.
 *
 * names:    optional plain names for the patterns, shown on the lesson page.
 * skill:    a few words naming the one new thing the lesson teaches.
 * needs: 'hat' on a world means it only shows once the kit is known to tell an open hi-hat from a
 *           closed one (see touch.js), and that open and closed are scored.
 * gentle: true on a world or a lesson means extra hits don't take points off.
 */
(function (V) {
  var ROCK = { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x---' };
  var ROCK_CRASH = { crash: 'x-------', hihat: '-xxxxxxx', snare: '--x---x-', kick: 'x---x---' };
  var TOM_FILL_8 = { snare: 'RL------', tom1: '--RL----', tom2: '----RL--', tom3: '------RL', kick: 'x-------' };
  var TOM_FILL_16 = { snare: 'RLRL------------', tom1: '----RLRL--------', tom2: '--------RLRL----', tom3: '------------RLRL', kick: 'x---------------' };
  var FINISH = { crash: 'x---', kick: 'x---' };
  var XK = { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x-x-' };
  var CRASH_XK = { crash: 'x-------', hihat: '-xxxxxxx', snare: '--x---x-', kick: 'x---x-x-' };
  var POP = { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x--xx---' };
  var RIDE = { ride: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x-x-' };
  var RIDE_CRASH = { crash: 'x-------', ride: '-xxxxxxx', snare: '--x---x-', kick: 'x---x-x-' };
  var HALF = { hihat: 'xxxxxxxx', snare: '----x---', kick: 'x--x----' };
  var SNARE_FILL = { hihat: 'xxxx----', snare: '--x-RLRL', kick: 'x---x---' };
  var SHORT_FILL = { hihat: 'xxxx----', snare: '--x-RL--', tom3: '------RL', kick: 'x---x---' };
  var TOM_BEAT = { tom3: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x---' };

  // Chorus tunes and chords for the later songs.
  var BOULEVARD_CHORDS = ['F', 'G', 'Am', 'Am', 'F', 'G', 'C', 'C'];
  var BOULEVARD_TUNE = [
    [77, 0, 77, 0, 76, 0, 72, 0],
    [74, 0, 0, 71, 74, 0, 0, 0],
    [76, 0, 76, 0, 72, 0, 69, 0],
    [72, 0, 0, 69, 0, 0, 0, 0],
    [77, 0, 77, 0, 76, 0, 72, 0],
    [74, 0, 0, 79, 0, 74, 0, 0],
    [76, 0, 79, 0, 84, 0, 79, 0],
    [76, 0, 0, 0, 72, 0, 0, 0]
  ];
  var STORM_TUNE = [
    [74, 0, 0, 79, 0, 0, 78, 0], [74, 0, 0, 0, 69, 0, 0, 0], [71, 0, 0, 76, 0, 0, 74, 0], [72, 0, 0, 0, 0, 0, 0, 0],
    [74, 0, 0, 79, 0, 0, 78, 0], [81, 0, 0, 0, 78, 0, 0, 0], [79, 0, 0, 76, 0, 0, 72, 0], [76, 0, 0, 0, 0, 0, 0, 0]
  ];
  var SPLASH_TUNE = [
    [77, 0, 0, 77, 0, 76, 77, 0], [79, 0, 0, 79, 0, 77, 74, 0], [76, 0, 0, 72, 0, 0, 0, 0], [76, 0, 77, 0, 76, 0, 72, 0],
    [77, 0, 0, 77, 0, 76, 77, 0], [79, 0, 0, 83, 0, 0, 79, 0], [84, 0, 0, 79, 0, 0, 76, 0], [79, 0, 0, 0, 0, 0, 0, 0]
  ];
  var THUNDER_CHORDS = ['C', 'D', 'Em', 'Em', 'C', 'D', 'G', 'D'];
  var THUNDER_TUNE = [
    [79, 0, 76, 0, 72, 0, 76, 0],
    [78, 0, 0, 74, 78, 0, 0, 0],
    [79, 0, 76, 0, 71, 0, 76, 0],
    [76, 0, 0, 0, 0, 0, 0, 0],
    [79, 0, 76, 0, 72, 0, 76, 0],
    [78, 0, 0, 81, 0, 78, 0, 0],
    [79, 0, 83, 0, 86, 0, 83, 0],
    [81, 0, 0, 0, 78, 0, 74, 0]
  ];
  var ENCORE_CHORDS = ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'G'];
  var ENCORE_TUNE = [
    [76, 0, 72, 0, 69, 0, 72, 0],
    [77, 0, 0, 72, 77, 0, 0, 0],
    [76, 0, 79, 0, 76, 0, 72, 0],
    [74, 0, 0, 71, 74, 0, 0, 0],
    [76, 0, 72, 0, 69, 0, 72, 0],
    [77, 0, 0, 81, 0, 77, 0, 0],
    [79, 0, 74, 0, 79, 0, 83, 0],
    [79, 0, 0, 0, 74, 0, 0, 0]
  ];

  // The tune the band plays over the chorus of "Your first rock beat".
  var CHORUS_TUNE = [
    [72, 0, 77, 0, 72, 0, 69, 0],
    [76, 0, 0, 72, 76, 0, 0, 0],
    [74, 0, 79, 0, 74, 0, 71, 0],
    [72, 0, 0, 76, 0, 72, 69, 0],
    [72, 0, 77, 0, 72, 0, 69, 0],
    [76, 0, 0, 79, 0, 76, 0, 0],
    [74, 0, 79, 0, 83, 0, 79, 0],
    [74, 0, 0, 0, 71, 0, 74, 0]
  ];
  // The tune over the chorus of "Kit parade".
  var PARADE_TUNE = [
    [76, 0, 76, 0, 79, 0, 76, 0],
    [74, 0, 0, 71, 74, 0, 0, 0],
    [78, 0, 78, 0, 81, 0, 78, 0],
    [76, 0, 0, 79, 0, 76, 71, 0],
    [76, 0, 76, 0, 79, 0, 84, 0],
    [83, 0, 0, 79, 0, 74, 0, 0],
    [74, 0, 78, 0, 81, 0, 78, 0],
    [74, 0, 0, 0, 69, 0, 74, 0]
  ];
  var VERSE_CHORDS = ['C', 'G', 'Am', 'F'];
  var CHORUS_CHORDS = ['F', 'C', 'G', 'Am', 'F', 'C', 'G', 'G'];

  V.WORLDS = [
    {
      id: 'kit', title: 'Meet the kit', color: '#FFD23F', gentle: true,
      blurb: 'Find every drum, play your first steady beats, then finish with a song.',
      lessons: [
        {
          id: 'hello-kit', title: 'Hello, kit', bpm: 60, startBpm: 45,
          skill: 'Finding each drum',
          steps: [
            'Each coloured lane on screen matches one part of your kit.',
            'When a note lands on the line at the bottom, hit that drum once.',
            'You have plenty of time between notes. Look for the next colour, then move.',
            'The wide green bar is the kick drum. Press the pedal with your right foot.'
          ],
          tip: 'Put a small coloured sticker on each pad so it matches its lane. It makes reading the screen much easier.',
          patterns: {
            A: { hihat: 'x---', snare: '--x-' },
            B: { tom1: 'x---', tom2: '--x-' },
            C: { tom3: 'x---', crash: '--x-' },
            D: { ride: 'x---', kick: '--x-' }
          },
          names: { A: 'Hi-hat and snare', B: 'Tom 1 and tom 2', C: 'Floor tom and crash', D: 'Ride and kick' },
          form: ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D']
        },
        {
          id: 'steady-snare', title: 'Steady snare', bpm: 70, startBpm: 50,
          skill: 'Counting 1, 2, 3, 4',
          steps: [
            'Hold each stick near the end, between your thumb and first finger, with the other fingers wrapped loosely around it.',
            'Count out loud with the click: 1, 2, 3, 4.',
            'Hit the snare on every count.',
            'Swap hands each time. The letters on the notes show which hand: R for right, L for left.'
          ],
          tip: 'Let the stick bounce back up off the pad, like dribbling a basketball.',
          patterns: { A: { snare: 'RLRL' } },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['C', 'C', 'F', 'G'], style: 'half'
        },
        {
          id: 'stop-and-go', title: 'Stop and go', bpm: 70, startBpm: 50,
          skill: 'Rests: counting through the gaps',
          steps: [
            'A gap with no note is called a rest. You still count it, but you don’t hit.',
            'First bar: hit on every count. Next bar: hit only on 1 and 3, and say 2 and 4 out loud.',
            'Later, hit on 1, 2 and 3, then rest on 4.',
            'Keep counting at the same speed the whole time, even in the gaps.'
          ],
          tip: 'Rests are part of the music. Drummers count them just as carefully as the notes.',
          patterns: {
            A: { snare: 'RLRL' },
            B: { snare: 'R-L-' },
            C: { snare: 'RLR-' }
          },
          names: { A: 'Every count', B: 'Rest on 2 and 4', C: 'Rest on 4' },
          form: ['A', 'B', 'A', 'B', 'A', 'C', 'A', 'C'],
          chords: ['Am', 'Am', 'F', 'G'], style: 'half'
        },
        {
          id: 'boom', title: 'Boom', bpm: 70, startBpm: 50,
          skill: 'The kick drum',
          steps: [
            'Rest your right foot on the kick pedal.',
            'Press down with the front of your foot on every count.',
            'Halfway through it changes: kick only on 1 and 3, and count 2 and 4 in the gaps.',
            'Keep your heel on the pedal for now. It gives you more control.'
          ],
          tip: 'Sit so your knees are about level with your hips and both feet reach the pedals easily.',
          patterns: { A: { kick: 'xxxx' }, B: { kick: 'x-x-' } },
          names: { A: 'Every count', B: 'Only 1 and 3' },
          form: ['A', 'A', 'B', 'B', 'A', 'A', 'B', 'B'],
          chords: ['Am', 'Am', 'F', 'G'], style: 'half'
        },
        {
          id: 'boom-chick', title: 'Boom chick', bpm: 80, startBpm: 55,
          skill: 'Foot and hand taking turns',
          steps: [
            'Kick on 1 and 3.',
            'Snare on 2 and 4.',
            'They take turns and never land together.',
            'Say it while you play: boom, chick, boom, chick.'
          ],
          tip: 'Beats 2 and 4 are called the backbeat. A great many pop and rock songs put the snare there.',
          patterns: { A: { snare: '-x-x', kick: 'x-x-' } },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['C', 'G', 'Am', 'F'], style: 'pulse'
        },
        {
          id: 'crash-in', title: 'Crash in', bpm: 80, startBpm: 55,
          skill: 'Two things at the same moment',
          steps: [
            'A crash marks the start of something new in a song.',
            'On the first count, hit the crash with your right hand and press the kick at exactly the same moment.',
            'Then carry straight on with boom, chick, boom, chick.',
            'The crash comes back every four bars. The bar at the top helps you see it coming.'
          ],
          tip: 'Hit the crash with a glancing, sweeping stroke across its edge, not straight down into it.',
          patterns: {
            C: { crash: 'x---', snare: '-x-x', kick: 'x-x-' },
            A: { snare: '-x-x', kick: 'x-x-' }
          },
          names: { C: 'Crash bar', A: 'Boom chick' },
          form: ['C', 'A', 'A', 'A', 'C', 'A', 'A', 'A'],
          chords: ['F', 'C', 'G', 'Am'], style: 'pulse'
        },
        {
          id: 'hat-highway', title: 'Hi-hat highway', bpm: 80, startBpm: 55,
          skill: 'Playing the "ands"',
          steps: [
            'Use your right hand only, on the hi-hat.',
            'First two bars: hit on every count. 1, 2, 3, 4.',
            'Next two bars: twice as many hits. Say 1 and 2 and 3 and 4 and, and hit on every word.',
            'Keep each hit the same volume, like a ticking clock.'
          ],
          tip: 'Keep your left foot pressing the hi-hat pedal so it sounds closed and tight.',
          patterns: { Q: { hihat: 'xxxx' }, A: { hihat: 'xxxxxxxx' } },
          names: { Q: 'On the counts', A: 'Counts and ands' },
          form: ['Q', 'Q', 'A', 'A', 'Q', 'Q', 'A', 'A'],
          chords: ['G', 'Em', 'C', 'D']
        },
        {
          id: 'kit-parade', title: 'Kit parade', sound: 'pop', bpm: 80, startBpm: 55,
          skill: 'Your first whole song',
          steps: [
            'This song uses everything from this level, and nothing new.',
            'Intro: hi-hat on every count for three bars, then four snare hits, right left right left.',
            'Verse: boom, chick, boom, chick. The last bar is a fill: kick on 1 with four snare hits.',
            'Chorus: crash in on the first count, then keep the boom chick going.',
            'Ending: one last crash with the kick, then stop.'
          ],
          tip: 'If you get lost, don’t stop. Listen for the click, wait for the next count of 1, and jump back in.',
          patterns: {
            hats: { hihat: 'xxxx' },
            count: { snare: 'RLRL' },
            beat: { snare: '-x-x', kick: 'x-x-' },
            fill: { snare: 'RLRL', kick: 'x---' },
            crash: { crash: 'x---', snare: '-x-x', kick: 'x-x-' },
            end: FINISH
          },
          names: { count: 'Snare count', beat: 'Boom chick' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['G', 'G', 'C', 'D'],
              bars: ['hats', 'hats', 'hats', 'count'] },
            { name: 'Verse', key: 'verse', feel: 'verse', chords: ['G', 'Em', 'C', 'D'],
              bars: ['beat', 'beat', 'beat', 'beat', 'beat', 'beat', 'beat', 'fill'] },
            { name: 'Chorus', key: 'chorus', feel: 'chorus', chords: ['C', 'G', 'D', 'Em', 'C', 'G', 'D', 'D'], melody: PARADE_TUNE,
              bars: ['crash', 'beat', 'beat', 'beat', 'crash', 'beat', 'beat', 'beat'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['G', 'D', 'C', 'G'],
              bars: ['crash', 'beat', 'beat', 'end'] }
          ],
          learn: ['hats', 'count', 'beat', 'beat', 'fill', 'crash', 'beat', 'end'],
          practice: 1,
          roles: { fill: 'fill', end: 'end' }
        }
      ]
    },
    {
      id: 'grooves', title: 'First grooves', color: '#FF4F79', gentle: true,
      blurb: 'Hands and feet together. Build the rock beat one piece at a time, then play it in a song.',
      lessons: [
        {
          id: 'slow-rock', title: 'Three at once', bpm: 75, startBpm: 50,
          skill: 'Hi-hat, kick and snare in one beat',
          steps: [
            'Right hand plays the hi-hat on every count: 1, 2, 3, 4.',
            'Add the kick on 1 and 3. Foot and right hand land together.',
            'Add the snare with your left hand on 2 and 4. Both hands land together.',
            'Every count has two things happening. Say: boom, chick, boom, chick.'
          ],
          tip: 'If it falls apart, use Learn slowly. The notes wait for you, so you can work out each count.',
          patterns: { A: { hihat: 'xxxx', snare: '-x-x', kick: 'x-x-' } },
          names: { A: 'Slow rock beat' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['C', 'G', 'Am', 'F'], style: 'pulse'
        },
        {
          id: 'hat-and-kick', title: 'Hand and foot', bpm: 75, startBpm: 50,
          skill: 'Hi-hat "ands" over a steady kick',
          steps: [
            'Right hand plays the hi-hat on every count and every "and": 1 & 2 & 3 & 4 &.',
            'The kick joins in on 1 and 3 only.',
            'Your hand keeps going while your foot waits. Don’t let the foot copy the hand.'
          ],
          tip: 'Say the count out loud and stamp on 1 and 3. Your voice keeps the two parts apart.',
          patterns: { A: { hihat: 'xxxxxxxx', kick: 'x---x---' } },
          names: { A: 'Hi-hat and kick' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Am', 'F', 'C', 'G']
        },
        {
          id: 'two-hands', title: 'Two hands', bpm: 75, startBpm: 55,
          skill: 'Hi-hat "ands" with the snare backbeat',
          steps: [
            'Right hand plays the hi-hat on every count and "and".',
            'Left hand plays the snare on 2 and 4.',
            'On 2 and 4, both hands hit at the same moment.'
          ],
          tip: 'Cross your right hand over your left so it can reach the hi-hat.',
          patterns: { A: { hihat: 'xxxxxxxx', snare: '--x---x-' } },
          names: { A: 'Hi-hat and snare' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['C', 'G', 'Am', 'F']
        },
        {
          id: 'the-rock-beat', title: 'The rock beat', bpm: 80, startBpm: 55,
          skill: 'The full rock beat',
          steps: [
            'Put the last two lessons together.',
            'Hi-hat on every count and "and". Kick on 1 and 3. Snare on 2 and 4.',
            'The first two bars leave the snare out to get you started. Then it joins in.',
            'This one beat sits behind a huge number of rock and pop songs.'
          ],
          tip: 'Aim for steady before fast. A slow beat that never wobbles sounds better than a quick one that does.',
          patterns: { K: { hihat: 'xxxxxxxx', kick: 'x---x---' }, A: ROCK },
          names: { K: 'Hi-hat and kick', A: 'Rock beat' },
          form: ['K', 'K', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['G', 'Em', 'C', 'D']
        },
        {
          id: 'crash-landing', title: 'Crash landing', bpm: 80, startBpm: 55,
          skill: 'A crash on the first beat',
          steps: [
            'Start every group of four bars with a crash instead of the hi-hat.',
            'Hit the crash and the kick together on beat 1.',
            'Then go straight back to the hi-hat for the next "and".'
          ],
          tip: 'A crash tells everyone a new part of the song is starting.',
          patterns: { crash: ROCK_CRASH, groove: ROCK },
          names: { groove: 'Rock beat' },
          form: ['crash', 'groove', 'groove', 'groove', 'crash', 'groove', 'groove', 'groove'],
          chords: ['C', 'G', 'Am', 'F']
        },
        {
          id: 'first-fill', title: 'First fill', bpm: 80, startBpm: 55,
          skill: 'Leaving the beat for a fill and coming back',
          steps: [
            'A fill is a short break from the beat that leads into the next part.',
            'Play three bars of the rock beat.',
            'In the fourth bar, play the beat for counts 1 and 2, then four snare hits: right, left, right, left.',
            'Land on the crash and kick on the very next count of 1.'
          ],
          tip: 'Keep counting through the fill. The four snare hits are 3 and 4 and.',
          patterns: { crash: ROCK_CRASH, groove: ROCK, fill: SNARE_FILL, end: FINISH },
          names: { groove: 'Rock beat' },
          form: ['groove', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill', 'end'],
          chords: ['Am', 'F', 'C', 'G']
        },
        {
          id: 'rock-beat', title: 'Your first rock beat', sound: 'rock', bpm: 85, startBpm: 60,
          skill: 'A whole song with the rock beat',
          steps: [
            'A whole song with a full rock beat. It starts with the hi-hat, then your left hand joins in on the snare.',
            'In the verse, add the kick on 1 and 3. That is the rock beat.',
            'Just before the chorus there is a fill: four snare hits, right left right left.',
            'Start each chorus with a crash and the kick together, then carry on with the beat.'
          ],
          tip: 'The bar along the top shows where you are in the song. If one part trips you up, practise just that part on its own.',
          patterns: {
            hats: { hihat: 'xxxxxxxx' },
            hands: { hihat: 'xxxxxxxx', snare: '--x---x-' },
            groove: ROCK,
            fill: SNARE_FILL,
            crash: ROCK_CRASH,
            end: FINISH
          },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['C', 'C', 'F', 'G'],
              bars: ['hats', 'hats', 'hands', 'hands'] },
            { name: 'Verse 1', key: 'verse', feel: 'verse', chords: VERSE_CHORDS,
              bars: ['groove', 'groove', 'groove', 'groove', 'groove', 'groove', 'groove', 'fill'] },
            { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: CHORUS_CHORDS, melody: CHORUS_TUNE,
              bars: ['crash', 'groove', 'groove', 'groove', 'groove', 'groove', 'groove', 'groove'] },
            { name: 'Verse 2', key: 'verse', feel: 'verse', chords: VERSE_CHORDS,
              bars: ['groove', 'groove', 'groove', 'groove', 'groove', 'groove', 'groove', 'fill'] },
            { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: CHORUS_CHORDS, melody: CHORUS_TUNE,
              bars: ['crash', 'groove', 'groove', 'groove', 'groove', 'groove', 'groove', 'groove'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['C', 'G', 'F', 'C'],
              bars: ['crash', 'groove', 'groove', 'end'] }
          ],
          learn: ['hats', 'hands', 'groove', 'groove', 'fill', 'crash', 'groove', 'end'],
          practice: 1,
          roles: { fill: 'fill', end: 'end' }
        }
      ]
    },
    {
      id: 'build', title: 'Build the beat', color: '#9B6BFF',
      blurb: 'New kick patterns and a new cymbal. Small changes that make a beat sound like a different song.',
      lessons: [
        {
          id: 'extra-kick', title: 'Extra kick', bpm: 85, startBpm: 60,
          skill: 'A kick on the "and" after 3',
          steps: [
            'Same rock beat, with one more kick.',
            'Count 1 & 2 & 3 & 4 &.',
            'The new kick lands on the "and" straight after 3.'
          ],
          tip: 'The new kick and the hi-hat land together. Listen for them as one sound.',
          patterns: { A: XK },
          names: { A: 'Rock beat with an extra kick' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Am', 'F', 'C', 'G']
        },
        {
          id: 'pop-groove', title: 'Pop groove', bpm: 85, startBpm: 60,
          skill: 'A kick on the "and" after 2',
          steps: [
            'Hi-hat on every count and every "and". Snare on 2 and 4.',
            'Kick on 1, then on the "and" after 2, then on 3.',
            'The two kicks in the middle come quickly, one after the other.'
          ],
          tip: 'Use Learn slowly to find where the middle kick fits before playing at speed.',
          patterns: { A: POP },
          names: { A: 'Pop groove' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['C', 'G', 'Am', 'F'], style: 'pulse'
        },
        {
          id: 'swap-beats', title: 'Swap the beat', bpm: 85, startBpm: 60,
          skill: 'Changing from one beat to another',
          steps: [
            'Two bars of the rock beat, then two bars with the extra kick.',
            'Only your foot changes. Your hands play exactly the same thing all the way through.',
            'Look ahead on the screen so the change doesn’t surprise you.'
          ],
          tip: 'Songs often change the kick pattern between the verse and the chorus. This is practice for that.',
          patterns: { A: ROCK, B: XK },
          names: { A: 'Rock beat', B: 'Rock beat with an extra kick' },
          form: ['A', 'A', 'B', 'B', 'A', 'A', 'B', 'B'],
          chords: ['G', 'D', 'Em', 'C']
        },
        {
          id: 'ride-along', title: 'Ride along', bpm: 85, startBpm: 60,
          skill: 'Moving your right hand to the ride cymbal',
          steps: [
            'Move your right hand from the hi-hat to the ride cymbal.',
            'Everything else stays the same as the extra-kick beat.',
            'The ride makes the music feel bigger and more open.'
          ],
          tip: 'Hit the ride about halfway between the edge and the centre.',
          patterns: { A: RIDE },
          names: { A: 'Ride groove' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['F', 'C', 'G', 'Am']
        },
        {
          id: 'hat-to-ride', title: 'Hat to ride', bpm: 85, startBpm: 60,
          skill: 'Switching cymbals without stopping',
          steps: [
            'Four bars on the hi-hat, then four bars on the ride.',
            'Start each group of four with a crash, then move your hand to the hi-hat or the ride.',
            'Your left hand and your foot never change.'
          ],
          tip: 'Move your arm during the gap after the crash. Looking at the cymbal you are heading for helps.',
          patterns: { crash: CRASH_XK, groove: XK, rideCrash: RIDE_CRASH, ride: RIDE },
          names: { crash: 'Crash, then hi-hat', groove: 'Hi-hat groove', rideCrash: 'Crash, then ride' },
          form: ['crash', 'groove', 'groove', 'groove', 'rideCrash', 'ride', 'ride', 'ride'],
          chords: ['Am', 'F', 'C', 'G']
        },
        {
          id: 'stop-start', title: 'Stop and start', bpm: 85, startBpm: 60,
          skill: 'Stopping together and coming back in',
          steps: [
            'Three bars of the beat, then a bar where everything stops after one hit.',
            'In the stop bar, hit the crash and kick on 1, then count 2, 3, 4 in silence.',
            'Come back in exactly on the next 1.'
          ],
          tip: 'Silence is the hard part. Count the empty beats at exactly the same speed as the rest.',
          patterns: { groove: XK, stop: FINISH },
          names: { groove: 'Groove', stop: 'Stop bar' },
          form: ['groove', 'groove', 'groove', 'stop', 'groove', 'groove', 'groove', 'stop'],
          chords: ['Em', 'C', 'G', 'D']
        },
        {
          id: 'backbeat-boulevard', title: 'Backbeat boulevard', sound: 'pop', bpm: 90, startBpm: 65,
          skill: 'A song with two beats and two cymbals',
          steps: [
            'The intro builds up: hi-hat alone, then the rock beat, then a fill.',
            'Verse: the rock beat with the extra kick, on the hi-hat.',
            'Chorus: crash in, then move to the ride.',
            'Each verse and chorus ends with the snare fill. Land on the crash straight after it.'
          ],
          tip: 'If the chorus feels rushed, loop just the chorus slowly from the pause menu.',
          patterns: {
            hats: { hihat: 'xxxxxxxx' }, groove: ROCK, xk: XK, crash: CRASH_XK,
            fill: SNARE_FILL, rideCrash: RIDE_CRASH, ride: RIDE, end: FINISH
          },
          names: { xk: 'Groove with an extra kick', groove: 'Rock beat' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Am', 'Am', 'F', 'G'],
              bars: ['hats', 'hats', 'groove', 'fill'] },
            { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['Am', 'F', 'C', 'G'],
              bars: ['crash', 'xk', 'xk', 'xk', 'xk', 'xk', 'xk', 'fill'] },
            { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: BOULEVARD_CHORDS, melody: BOULEVARD_TUNE,
              bars: ['rideCrash', 'ride', 'ride', 'ride', 'ride', 'ride', 'ride', 'fill'] },
            { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['Am', 'F', 'C', 'G'],
              bars: ['crash', 'xk', 'xk', 'xk', 'xk', 'xk', 'xk', 'fill'] },
            { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: BOULEVARD_CHORDS, melody: BOULEVARD_TUNE,
              bars: ['rideCrash', 'ride', 'ride', 'ride', 'ride', 'ride', 'ride', 'fill'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['F', 'G', 'Am', 'Am'],
              bars: ['crash', 'xk', 'xk', 'end'] }
          ],
          learn: ['hats', 'groove', 'fill', 'crash', 'xk', 'rideCrash', 'ride', 'end'],
          practice: 1,
          roles: { fill: 'fill', end: 'end' }
        }
      ]
    },
    {
      id: 'dynamics', title: 'Loud and soft', color: '#F97316', gentle: true,
      blurb: 'How hard you hit matters as much as when. Learn to whisper, shout, and lean on one note.',
      lessons: [
        {
          id: 'loud-soft', title: 'Whisper and shout', bpm: 75, startBpm: 60,
          skill: 'Two loud, two soft',
          steps: [
            'Big notes marked LOUD are strong hits. Small see-through ones are soft.',
            'For a loud hit, start with the tip of the stick up by your shoulder.',
            'For a soft hit, start with it just above the drum, and let it drop.',
            'Play two loud, then two soft. Keep the count exactly the same.'
          ],
          tip: 'The height of the stick does the work. Squeezing harder only makes your arm tired.',
          patterns: { A: { snare: 'XXss' }, B: { snare: 'ssXX' } },
          names: { A: 'Loud, loud, soft, soft', B: 'Soft, soft, loud, loud' },
          form: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'],
          chords: ['G', 'G', 'C', 'D'], style: 'half'
        },
        {
          id: 'lean-on-one', title: 'Lean on the one', bpm: 70, startBpm: 50,
          skill: 'One loud note, then three soft',
          steps: [
            'Count “1 and 2 and”. The first of every four hits is loud.',
            'Swap hands every time: right, left, right, left. The loud one is always your right.',
            'After a loud hit, stop the stick low, so it’s ready for the soft ones.',
            'A loud note among soft ones is called an accent.'
          ],
          tip: 'Say “PINE-ap-ple-pie”, with a big PINE.',
          patterns: { A: { snare: 'XsssXsss' } },
          names: { A: 'Accent on 1 and 3' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Em', 'C', 'G', 'D'], style: 'half'
        },
        {
          id: 'moving-accent', title: 'Catch the accent', bpm: 68, startBpm: 48,
          skill: 'Accents that move around',
          steps: [
            'It’s the same steady hits as before, but the loud ones move.',
            'Bar one: loud on 1 and 3.',
            'Bar two: loud on 2 and 4.',
            'Your hands never stop or speed up. Only the size of the hit changes.'
          ],
          tip: 'Look one bar ahead for the big notes, so your stick is already high when they arrive.',
          patterns: { A: { snare: 'XsssXsss' }, B: { snare: 'ssXsssXs' } },
          names: { A: 'Loud on 1 and 3', B: 'Loud on 2 and 4' },
          form: ['A', 'B', 'A', 'B', 'A', 'B', 'A', 'B'],
          chords: ['Am', 'F', 'C', 'G'], style: 'half'
        },
        {
          id: 'light-hats', title: 'Light on the hats', bpm: 75, startBpm: 55,
          skill: 'Soft hi-hat, loud snare',
          steps: [
            'This is the rock beat you know, but now the hi-hat is quiet and the snare is strong.',
            'Tap the hi-hat with just your fingers and wrist.',
            'On 2 and 4, let the left hand drop from higher up.',
            'The two hands are doing different jobs at the same moment. That’s the tricky bit.'
          ],
          tip: 'This one change makes a beginner sound like a drummer. Most people play the hi-hat far too loud.',
          patterns: { hands: { hihat: 'ssssssss', snare: '--X---X-' }, A: { hihat: 'ssssssss', snare: '--X---X-', kick: 'x---x---' } },
          names: { hands: 'Hands only', A: 'With the kick' },
          form: ['hands', 'hands', 'hands', 'hands', 'A', 'A', 'A', 'A'],
          chords: ['G', 'D', 'Em', 'C']
        },
        {
          id: 'ticking-hats', title: 'Tick, tock', bpm: 72, startBpm: 52,
          skill: 'A hi-hat that goes loud, soft, loud, soft',
          steps: [
            'The hi-hat is loud on each count and soft on each “and”.',
            'Use the edge of the cymbal for the loud ones, and the top for the soft ones.',
            'Get that going by itself for four bars.',
            'Then add the snare on 2 and 4, and the kick on 1 and 3.'
          ],
          tip: 'Your wrist makes one down-and-up movement for each pair: loud on the way down, soft on the way up.',
          patterns: { hats: { hihat: 'XsXsXsXs' }, A: { hihat: 'XsXsXsXs', snare: '--x---x-', kick: 'x---x---' } },
          names: { hats: 'Hi-hat on its own', A: 'The whole beat' },
          form: ['hats', 'hats', 'hats', 'hats', 'A', 'A', 'A', 'A'],
          chords: ['C', 'Am', 'F', 'G'], style: 'pulse'
        },
        {
          id: 'storm-coming', title: 'Storm coming', bpm: 80, startBpm: 55,
          skill: 'A song that grows', sound: 'rock',
          steps: [
            'Intro: soft taps on the floor tom, like distant thunder.',
            'Verse: a quiet hi-hat with a strong snare.',
            'Chorus: everything gets bigger. Loud crash, loud snare.',
            'Ending: back to the soft floor tom, then one last crash.'
          ],
          tip: 'Quiet parts make loud parts sound louder. Hold back in the verse, so the chorus can hit.',
          patterns: {
            rain: { tom3: 'ssssssss', kick: 'x---x---' }, roll: { tom3: 'ssssXXXX', kick: 'x---x---' },
            verse: { hihat: 'ssssssss', snare: '--X---X-', kick: 'x---x---' }, build: { snare: 'ssssXXXX', kick: 'x---x---' },
            crash: { crash: 'X-------', hihat: '-xxxxxxx', snare: '--X---X-', kick: 'x---x---' },
            chorus: { hihat: 'xxxxxxxx', snare: '--X---X-', kick: 'x---x---' }, end: { crash: 'X---', kick: 'x---' }
          },
          names: { rain: 'Soft floor tom', roll: 'Thunder grows', verse: 'Quiet hi-hat, strong snare', build: 'Build up', crash: 'Big crash', chorus: 'Chorus beat', end: 'Last hit' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Em', 'Em', 'C', 'D'], bars: ['rain', 'rain', 'rain', 'roll'] },
            { name: 'Verse', key: 'verse', feel: 'verse', chords: ['Em', 'G', 'C', 'D'], bars: ['verse', 'verse', 'verse', 'verse', 'verse', 'verse', 'verse', 'build'] },
            { name: 'Chorus', key: 'chorus', feel: 'chorus', chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'C'], melody: STORM_TUNE,
              bars: ['crash', 'chorus', 'chorus', 'chorus', 'crash', 'chorus', 'chorus', 'chorus'] },
            { name: 'Ending', key: 'ending', feel: 'intro', chords: ['Em', 'Em', 'C', 'Em'], bars: ['rain', 'rain', 'roll', 'end'] }
          ],
          learn: ['rain', 'roll', 'verse', 'build', 'crash', 'chorus', 'end'],
          practice: 1,
          roles: { end: 'end' }
        }
      ]
    },
    {
      id: 'toms', title: 'Around the toms', color: '#3EC6FF',
      blurb: 'Fills are the drummer’s moment to shine. Learn to travel around the kit and land back on the beat.',
      lessons: [
        {
          id: 'tom-tour', title: 'Tom tour', bpm: 70, startBpm: 50,
          skill: 'Moving around the drums',
          steps: [
            'Travel from the snare to the floor tom, one drum per count.',
            'Move your arms, not just your wrists.',
            'Look at the next drum just before you hit it.'
          ],
          tip: 'Toms go from high to low. The further right you go, the deeper the sound.',
          patterns: { A: { snare: 'R---', tom1: '-L--', tom2: '--R-', tom3: '---L' } },
          names: { A: 'Around the drums' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A']
        },
        {
          id: 'tom-slide', title: 'Tom slide', bpm: 70, startBpm: 50,
          skill: 'Two hits on each drum',
          steps: [
            'Two hits on each drum: right, then left.',
            'Go snare, tom 1, tom 2, floor tom.',
            'Keep every note evenly spaced.'
          ],
          tip: 'If your arms get tangled, start the whole fill with your right hand every time.',
          patterns: { A: { snare: 'RL------', tom1: '--RL----', tom2: '----RL--', tom3: '------RL' } },
          names: { A: 'Tom slide' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Em', 'C', 'G', 'D']
        },
        {
          id: 'floor-tom-beat', title: 'Floor tom beat', bpm: 80, startBpm: 55,
          skill: 'A beat on the floor tom',
          steps: [
            'Play the rock beat, but put your right hand on the floor tom in place of the hi-hat.',
            'Kick on 1 and 3, snare on 2 and 4, exactly as before.',
            'It sounds deep and rumbling. Drummers use it to make a section feel bigger.'
          ],
          tip: 'Your right hand has further to travel, so sit up and let your arm hang relaxed over the floor tom.',
          patterns: { A: TOM_BEAT },
          names: { A: 'Floor tom beat' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Em', 'Em', 'C', 'D'], style: 'half'
        },
        {
          id: 'short-fill', title: 'Short fill', bpm: 80, startBpm: 55,
          skill: 'A two-count fill',
          steps: [
            'Three bars of rock beat.',
            'In the fourth bar, keep the beat for counts 1 and 2.',
            'On 3 and 4, play two hits on the snare, then two on the floor tom.',
            'Crash and kick on the next 1.'
          ],
          tip: 'Short fills are used far more often than long ones. A small one in the right place is plenty.',
          patterns: { crash: ROCK_CRASH, groove: ROCK, fill: SHORT_FILL, end: FINISH },
          names: { groove: 'Rock beat', fill: 'Short fill' },
          form: ['groove', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill', 'end'],
          chords: ['C', 'Am', 'F', 'G']
        },
        {
          id: 'groove-fill', title: 'Groove and fill', bpm: 80, startBpm: 60,
          skill: 'A whole-bar fill around the toms',
          steps: [
            'Play three bars of rock beat.',
            'On the fourth bar, play the tom slide.',
            'Land on a crash and kick to start again.'
          ],
          tip: 'The hardest part is coming out of the fill. Keep counting so you land right on 1.',
          patterns: { crash: ROCK_CRASH, groove: ROCK, fill: TOM_FILL_8, end: FINISH },
          names: { groove: 'Rock beat', fill: 'Tom fill' },
          form: ['crash', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill', 'end'],
          chords: ['C', 'Am', 'F', 'G']
        },
        {
          id: 'sixteen', title: 'Sixteen steps', bpm: 60, startBpm: 45,
          skill: 'Sixteenth notes: four hits on every count',
          steps: [
            'The first bars are eighth notes: 1 & 2 & 3 & 4 &.',
            'Then twice as many: sixteenth notes are four even hits on every count.',
            'Count: 1 e & a, 2 e & a, 3 e & a, 4 e & a.',
            'Swap hands the whole way through.'
          ],
          tip: 'Even and steady beats fast and messy. Start slow and let the speed come to you.',
          patterns: { E: { snare: 'RLRLRLRL' }, A: { snare: 'RLRLRLRLRLRLRLRL' } },
          names: { E: 'Eighth notes', A: 'Sixteenth notes' },
          form: ['E', 'E', 'A', 'A', 'E', 'E', 'A', 'A'],
          chords: ['Am', 'G', 'F', 'E'], style: 'half'
        },
        {
          id: 'big-finish', title: 'Big finish', bpm: 75, startBpm: 50,
          skill: 'A sixteenth-note fill around the toms',
          steps: [
            'Three bars of rock beat, then a sixteenth-note fill.',
            'Four hits on each drum: snare, tom 1, tom 2, floor tom.',
            'Finish on the crash and kick.'
          ],
          tip: 'Practise the fill on its own in Sixteen steps first if it feels too quick.',
          patterns: { crash: ROCK_CRASH, groove: ROCK, fill: TOM_FILL_16, end: FINISH },
          names: { groove: 'Rock beat', fill: 'Big fill' },
          form: ['crash', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill', 'end'],
          chords: ['G', 'D', 'Em', 'C']
        },
        {
          id: 'tom-thunder', title: 'Tom thunder', sound: 'rock', bpm: 80, startBpm: 55,
          skill: 'A song full of fills',
          steps: [
            'Intro: the floor tom beat, then a tom fill into the verse.',
            'Verse: rock beat with a short fill halfway and a tom fill at the end.',
            'Chorus: crash in, and finish it with the big sixteenth-note fill.',
            'Every fill ends the same way: crash and kick on the next 1.'
          ],
          tip: 'Missed a fill? Leave it and catch the crash. Landing on 1 matters more than the fill itself.',
          patterns: {
            tomBeat: TOM_BEAT, groove: ROCK, crash: ROCK_CRASH, shortFill: SHORT_FILL,
            fill: TOM_FILL_8, fill16: TOM_FILL_16, end: FINISH
          },
          names: { tomBeat: 'Floor tom beat', groove: 'Rock beat', shortFill: 'Short fill', fill: 'Tom fill' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Em', 'Em', 'C', 'D'],
              bars: ['tomBeat', 'tomBeat', 'tomBeat', 'fill'] },
            { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['Em', 'C', 'G', 'D'],
              bars: ['crash', 'groove', 'groove', 'shortFill', 'crash', 'groove', 'groove', 'fill'] },
            { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: THUNDER_CHORDS, melody: THUNDER_TUNE,
              bars: ['crash', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill16'] },
            { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['Em', 'C', 'G', 'D'],
              bars: ['crash', 'groove', 'groove', 'shortFill', 'crash', 'groove', 'groove', 'fill'] },
            { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: THUNDER_CHORDS, melody: THUNDER_TUNE,
              bars: ['crash', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill16'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['C', 'D', 'Em', 'Em'],
              bars: ['crash', 'groove', 'fill16', 'end'] }
          ],
          learn: ['tomBeat', 'fill', 'crash', 'groove', 'shortFill', 'fill16', 'end'],
          practice: 1,
          roles: { fill: 'fill', fill16: 'fill', end: 'end' }
        }
      ]
    },
    {
      id: 'dance', title: 'New feels', color: '#2ED3B7',
      blurb: 'The same drums, played in new ways: dance, half-time and a faster hi-hat.',
      lessons: [
        {
          id: 'kick-every-count', title: 'Kick on every count', bpm: 100, startBpm: 75,
          skill: 'Four kicks in a bar under the beat',
          steps: [
            'Kick on every count: 1, 2, 3, 4.',
            'Hi-hat on every count and "and", as usual.',
            'Snare on 2 and 4, landing together with the kick.'
          ],
          tip: 'Keep your foot relaxed and close to the pedal. Small, even presses are easier to keep steady.',
          patterns: { A: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x-x-x-x-' } },
          names: { A: 'Four kicks' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Am', 'F', 'C', 'G'], style: 'dance'
        },
        {
          id: 'four-floor', title: 'Four on the floor', bpm: 105, startBpm: 80,
          skill: 'Hi-hat on the "ands" only',
          steps: [
            'Kick on every count: 1, 2, 3, 4.',
            'Hi-hat only on every "and", in between the kicks.',
            'Snare on 2 and 4, together with the kick.',
            'Foot, hand, foot, hand. It should bounce.'
          ],
          tip: 'Notes with a ring above them are open hi-hats. If your kit has a hi-hat pedal, lift your foot a little for those. If not, just play them as normal.',
          patterns: { A: { hihat: '-o-o-o-o', snare: '--x---x-', kick: 'x-x-x-x-' } },
          names: { A: 'Dance beat' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Am', 'F', 'C', 'G'], style: 'dance'
        },
        {
          id: 'half-time', title: 'Half-time', bpm: 90, startBpm: 65,
          skill: 'The snare on 3 only',
          steps: [
            'The snare moves to beat 3 only.',
            'Kick on 1 and on the "and" after 2.',
            'It feels slower and heavier, even at the same speed.'
          ],
          tip: 'Lean into the snare on 3. That big gap before it is what makes half-time feel huge.',
          patterns: { A: HALF },
          names: { A: 'Half-time beat' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Em', 'C', 'G', 'D'], style: 'half'
        },
        {
          id: 'gear-change', title: 'Gear change', bpm: 90, startBpm: 65,
          skill: 'Switching between normal and half-time',
          steps: [
            'Four bars of the rock beat with the extra kick.',
            'Then four bars of half-time. The speed of the count never changes.',
            'Your right hand keeps the same steady hi-hat all the way through.'
          ],
          tip: 'Keep counting 1 2 3 4 at the same speed in both halves. Only where the snare lands is different.',
          patterns: { crash: CRASH_XK, groove: XK, halfCrash: { crash: 'x-------', hihat: '-xxxxxxx', snare: '----x---', kick: 'x--x----' }, half: HALF },
          names: { crash: 'Crash bar', groove: 'Groove', halfCrash: 'Crash, then half-time', half: 'Half-time beat' },
          form: ['crash', 'groove', 'groove', 'groove', 'halfCrash', 'half', 'half', 'half'],
          chords: ['Em', 'C', 'G', 'D']
        },
        {
          id: 'fast-hats', title: 'Fast hats', bpm: 65, startBpm: 45,
          skill: 'Sixteenth notes on the hi-hat with both hands',
          steps: [
            'Both hands play the hi-hat, swapping each time: right, left, right, left. That is 1 e & a.',
            'On 2 and 4, your right hand moves down to the snare for one hit, then goes back.',
            'Kick on 1 and 3.',
            'It is slow on purpose. This beat sounds quick even at a low speed.'
          ],
          tip: 'Learn it with the hands first. Add the kick once the snare move feels easy.',
          patterns: { A: { hihat: 'RLRL-LRLRLRL-LRL', snare: '----R-------R---', kick: 'x-------x-------' } },
          names: { A: 'Sixteenth-note groove' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['C', 'G', 'Am', 'F'], style: 'pulse'
        },
        {
          id: 'two-bar-beat', title: 'Two-bar beat', bpm: 90, startBpm: 65,
          skill: 'A beat that takes two bars to repeat',
          steps: [
            'Bar one is the rock beat with the extra kick.',
            'Bar two is the pop groove, with its kick on the "and" after 2.',
            'Together they make one longer pattern. Keep swapping between them.'
          ],
          tip: 'Lots of songs use a two-bar pattern. It stops a beat from sounding like a loop.',
          patterns: { A: XK, B: POP },
          names: { A: 'Bar one', B: 'Bar two' },
          form: ['A', 'B', 'A', 'B', 'A', 'B', 'A', 'B'],
          chords: ['F', 'C', 'G', 'Am']
        },
        {
          id: 'encore', title: 'Encore', sound: 'synth', bpm: 90, startBpm: 65,
          skill: 'Everything in one song',
          steps: [
            'Intro: the dance beat with a kick on every count, then a tom fill.',
            'Verse: the groove with the extra kick, with tom fills.',
            'Chorus: over to the ride, ending with the big sixteenth-note fill.',
            'Break: four bars of half-time, then the chorus comes back.'
          ],
          tip: 'You have played every part of this before. Take a breath, count yourself in, and enjoy it.',
          patterns: {
            four: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x-x-x-x-' },
            crash: CRASH_XK, groove: XK, fill: TOM_FILL_8,
            rideCrash: RIDE_CRASH, ride: RIDE, half: HALF, fill16: TOM_FILL_16, end: FINISH
          },
          names: { four: 'Four kicks', groove: 'Groove', fill: 'Tom fill', half: 'Half-time beat' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Am', 'Am', 'F', 'G'],
              bars: ['four', 'four', 'four', 'fill'] },
            { name: 'Verse', key: 'verse', feel: 'verse', chords: ['C', 'G', 'Am', 'F'],
              bars: ['crash', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill'] },
            { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ENCORE_CHORDS, melody: ENCORE_TUNE,
              bars: ['rideCrash', 'ride', 'ride', 'ride', 'rideCrash', 'ride', 'ride', 'fill16'] },
            { name: 'Break', key: 'break', feel: 'verse', chords: ['Am', 'F', 'C', 'G'],
              bars: ['half', 'half', 'half', 'fill'] },
            { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ENCORE_CHORDS, melody: ENCORE_TUNE,
              bars: ['rideCrash', 'ride', 'ride', 'ride', 'rideCrash', 'ride', 'ride', 'fill16'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['F', 'G', 'C', 'C'],
              bars: ['rideCrash', 'ride', 'fill16', 'end'] }
          ],
          learn: ['four', 'fill', 'crash', 'groove', 'rideCrash', 'ride', 'fill16', 'half', 'end'],
          practice: 1,
          roles: { fill: 'fill', fill16: 'fill', end: 'end' }
        }
      ]
    },
    {
      id: 'open-hats', title: 'Open the hi-hat', color: '#EAB308', needs: 'hat',
      blurb: 'Your left foot joins in. Lift it for a long, splashy sound, and press it to cut the sound off.',
      lessons: [
        {
          id: 'foot-up-down', title: 'Foot up, foot down', bpm: 70, startBpm: 55, gentle: true,
          skill: 'Open and closed hi-hat',
          steps: [
            'Rest your left foot on the hi-hat pedal and press it down. That’s closed.',
            'Lift the front of your foot, and keep your heel on the floor. That’s open.',
            'Notes marked OPEN want your foot up. All the others want it down.',
            'Play four closed, then four open. Move your foot before the bar starts, not on it.'
          ],
          tip: 'Closed says “tick”. Open says “tssss”. Listen for the difference.',
          patterns: { A: { hihat: 'xxxx' }, B: { hihat: 'oooo' } },
          names: { A: 'Closed', B: 'Open' },
          form: ['A', 'B', 'A', 'B', 'A', 'B', 'A', 'B'],
          chords: ['C', 'F', 'C', 'G'], style: 'half'
        },
        {
          id: 'open-on-four', title: 'Open on four', bpm: 72, startBpm: 55, gentle: true,
          skill: 'One open hit in each bar',
          steps: [
            'Three closed hits, then one open one on count 4.',
            'Your foot lifts just before 4.',
            'It comes back down with the next count 1, and that stops the ringing.',
            'The kick on 1 helps: both feet go down together.'
          ],
          tip: 'Say “tick, tick, tick, tssss”, and let the 1 snap it shut.',
          patterns: { A: { hihat: 'xxxo' }, B: { hihat: 'xxxo', kick: 'x---' } },
          names: { A: 'Hi-hat on its own', B: 'With the kick' },
          form: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'],
          chords: ['Am', 'F', 'C', 'G'], style: 'half'
        },
        {
          id: 'rock-with-lift', title: 'Rock with a lift', bpm: 75, startBpm: 52,
          skill: 'Open on the last “and” of the rock beat',
          steps: [
            'Play your rock beat. Only the very last hi-hat of the bar is open.',
            'That’s the “and” after 4.',
            'Close it with the kick on count 1.',
            'Your foot makes one quick up-and-down in each bar.'
          ],
          tip: 'Loop it slowly. Your foot will want to lift late, so think about it on count 4.',
          patterns: { A: { hihat: 'xxxxxxxo', snare: '--x---x-', kick: 'x---x---' } },
          names: { A: 'Rock beat with a lift' },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Em', 'G', 'D', 'C']
        },
        {
          id: 'disco-hats', title: 'Disco hats', bpm: 80, startBpm: 55,
          skill: 'Open on every “and”',
          steps: [
            'The hi-hat is closed on each count and open on each “and”.',
            'Your left foot taps on every count, along with the kick.',
            'So both feet go down together: 1, 2, 3, 4.',
            'Once that rocks along by itself, the snare joins on 2 and 4.'
          ],
          tip: 'Think of both feet marching on the spot. The hi-hat opens by itself in between.',
          patterns: { A: { hihat: 'xoxoxoxo', kick: 'x-x-x-x-' }, B: { hihat: 'xoxoxoxo', snare: '--x---x-', kick: 'x-x-x-x-' } },
          names: { A: 'Hi-hat and kick', B: 'Add the snare' },
          form: ['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'],
          chords: ['Dm', 'G', 'C', 'Am'], style: 'dance'
        },
        {
          id: 'open-season', title: 'Splash city', bpm: 84, startBpm: 58,
          skill: 'A song that uses the pedal', sound: 'disco',
          steps: [
            'Intro: one open hit at the end of each bar.',
            'Verse: the rock beat with a lift.',
            'Chorus: disco hats, open on every “and”.',
            'Ending: the lift again, then a crash.'
          ],
          tip: 'Practise the change from verse to chorus. Your left foot goes from resting to marching.',
          patterns: {
            four: { hihat: 'xxxo', kick: 'x---' }, lift: { hihat: 'xxxxxxxo', snare: '--x---x-', kick: 'x---x---' }, fill: { hihat: 'xxxx----', snare: '--x-RLRL', kick: 'x---x---' },
            disco: { hihat: 'xoxoxoxo', snare: '--x---x-', kick: 'x-x-x-x-' }, end: FINISH
          },
          names: { four: 'Open on four', lift: 'Rock with a lift', fill: 'Snare fill', disco: 'Disco hats', end: 'Last hit' },
          song: [
            { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Am', 'Am', 'F', 'G'], bars: ['four', 'four', 'four', 'four'] },
            { name: 'Verse', key: 'verse', feel: 'verse', chords: ['Am', 'Dm', 'G', 'C'], bars: ['lift', 'lift', 'lift', 'lift', 'lift', 'lift', 'lift', 'fill'] },
            { name: 'Chorus', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'Am', 'Am', 'F', 'G', 'C', 'C'], melody: SPLASH_TUNE,
              bars: ['disco', 'disco', 'disco', 'disco', 'disco', 'disco', 'disco', 'fill'] },
            { name: 'Ending', key: 'ending', feel: 'ending', chords: ['F', 'G', 'G', 'C'], bars: ['lift', 'lift', 'fill', 'end'] }
          ],
          learn: ['four', 'lift', 'fill', 'disco', 'end'],
          practice: 1,
          roles: { fill: 'fill', end: 'end' }
        }
      ]
    }
  ];

  // One course per instrument. Each has a flat list with world info, used for unlocking and "next lesson".
  V.COURSES = {};
  V.addCourse = function (instrument, worlds) {
    var lessons = [];
    worlds.forEach(function (w) {
      w.lessons.forEach(function (l) {
        l.instrument = instrument;
        l.world = w;
        l.index = lessons.length;
        lessons.push(l);
      });
    });
    V.COURSES[instrument] = { worlds: worlds, lessons: lessons };
  };
  V.addCourse('drums', V.WORLDS);
  V.LESSONS = V.COURSES.drums.lessons;
  function courseOf(lesson) { return V.COURSES[lesson.instrument] || V.COURSES.drums; }

  V.lessonById = function (id) {
    var found = null;
    Object.keys(V.COURSES).forEach(function (k) {
      found = found || V.COURSES[k].lessons.find(function (l) { return l.id === id; }) || null;
    });
    return found;
  };
  V.isUnlocked = function (lesson) {
    if (V.store.settings.unlockAll || lesson.index === 0) return true;
    if (lesson.instrument === 'piano' && V.store.knowsBasics()) return true;
    var prev = courseOf(lesson).lessons[lesson.index - 1];
    if (!prev) return true;        // songs aren't part of the course
    var p = V.store.lessonProgress(prev.id);
    if (p && p.stars > 0) return true;
    // A lesson someone has already played stays open, even if new lessons are added before it.
    var own = V.store.lessonProgress(lesson.id);
    return !!(own && own.plays > 0);
  };
  // Some lessons need a kit that can do what they teach.
  V.worldOpen = function (w) { return w.needs !== 'hat' || V.touch.hatReady() || !!V.store.settings.unlockAll; };
  V.courseLessons = function (instrument) { return V.COURSES[instrument].lessons.filter(function (l) { return V.worldOpen(l.world); }); };
  V.nextLesson = function (lesson) {
    return courseOf(lesson).lessons.find(function (l) { return l.index > lesson.index && V.worldOpen(l.world); }) || null;
  };

  // Every bar of a lesson in playing order, whether it is a short exercise or a song.
  V.lessonBars = function (lesson) {
    if (!lesson.song) return lesson.form.slice();
    return lesson.song.reduce(function (all, s) { return all.concat(s.bars); }, []);
  };
  // How long one play-through lasts at full speed, in seconds (without the count-in).
  V.lessonSeconds = function (lesson) {
    return V.lessonBars(lesson).length * (lesson.beatsPerBar || 4) * 60 / lesson.bpm;
  };

  // Special exercise for "Check my timing".
  V.CALIBRATION = {
    id: '_calibrate', title: 'Timing check', bpm: 90, startBpm: 90,
    patterns: { A: { snare: 'xxxx' } },
    form: ['A', 'A', 'A', 'A']
  };
})(window.V);
