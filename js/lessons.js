'use strict';
/*
 * The drum course. All grooves and exercises here are original or are basic
 * drumming patterns (rock beat, four-on-the-floor) that belong to everyone.
 *
 * How to write a lesson
 *   patterns: named one-bar grids. Each lane string is one bar long:
 *             4 characters = quarter notes, 8 = eighths, 16 = sixteenths.
 *             x = hit, R/L = hit with that hand, o = open hi-hat, - = rest.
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
 *   roles:    what a bar is for. fill = the band drops out and leaves room; end = the last hit.
 *
 * names:    optional plain names for the patterns, shown on the lesson page.
 * skill:    a few words naming the one new thing the lesson teaches.
 * gentle: true on a world or a lesson means extra hits don't take points off.
 */
(function (V) {
  var ROCK = { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x---' };
  var ROCK_CRASH = { crash: 'x-------', hihat: '-xxxxxxx', snare: '--x---x-', kick: 'x---x---' };
  var TOM_FILL_8 = { snare: 'RL------', tom1: '--RL----', tom2: '----RL--', tom3: '------RL', kick: 'x-------' };
  var TOM_FILL_16 = { snare: 'RLRL------------', tom1: '----RLRL--------', tom2: '--------RLRL----', tom3: '------------RLRL', kick: 'x---------------' };
  var FINISH = { crash: 'x---', kick: 'x---' };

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
          id: 'kit-parade', title: 'Kit parade', bpm: 80, startBpm: 55,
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
      blurb: 'Hands and feet together. This is where it starts to sound like a band.',
      lessons: [
        {
          id: 'two-hands', title: 'Two hands', bpm: 75, startBpm: 55,
          steps: [
            'Right hand plays the hi-hat on every count and "and".',
            'Left hand plays the snare on 2 and 4.',
            'On 2 and 4, both hands hit at the same moment.'
          ],
          tip: 'Cross your right hand over your left so it can reach the hi-hat.',
          patterns: { A: { hihat: 'xxxxxxxx', snare: '--x---x-' } },
          form: ['A', 'A', 'A', 'A'],
          chords: ['C', 'G', 'Am', 'F']
        },
        {
          id: 'rock-beat', title: 'Your first rock beat', bpm: 85, startBpm: 60,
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
            fill: { hihat: 'xxxx----', snare: '--x-RLRL', kick: 'x---x---' },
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
        },
        {
          id: 'extra-kick', title: 'Extra kick', bpm: 85, startBpm: 60,
          steps: [
            'Same rock beat, with one more kick.',
            'Count 1 & 2 & 3 & 4 &.',
            'The new kick lands on the "and" straight after 3.'
          ],
          tip: 'The new kick and the hi-hat land together. Listen for them as one sound.',
          patterns: { A: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x-x-' } },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Am', 'F', 'C', 'G']
        },
        {
          id: 'crash-landing', title: 'Crash landing', bpm: 85, startBpm: 60,
          steps: [
            'Start every group of four bars with a crash instead of the hi-hat.',
            'Hit the crash and the kick together on beat 1.',
            'Then go straight back to the hi-hat.'
          ],
          tip: 'A crash tells everyone a new part of the song is starting.',
          patterns: { crash: ROCK_CRASH, groove: ROCK },
          form: ['crash', 'groove', 'groove', 'groove', 'crash', 'groove', 'groove', 'groove'],
          chords: ['C', 'G', 'Am', 'F']
        },
        {
          id: 'ride-along', title: 'Ride along', bpm: 90, startBpm: 65,
          steps: [
            'Move your right hand from the hi-hat to the ride cymbal.',
            'Everything else stays the same as the extra-kick beat.',
            'The ride makes the music feel bigger and more open.'
          ],
          tip: 'Hit the ride about halfway between the edge and the centre.',
          patterns: { A: { ride: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x-x-' } },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['F', 'C', 'G', 'Am']
        }
      ]
    },
    {
      id: 'toms', title: 'Around the toms', color: '#3EC6FF',
      blurb: 'Fills are the drummer’s moment to shine. Learn to travel around the kit.',
      lessons: [
        {
          id: 'tom-tour', title: 'Tom tour', bpm: 70, startBpm: 50,
          steps: [
            'Travel from the snare to the floor tom, one drum per count.',
            'Move your arms, not just your wrists.',
            'Look at the next drum just before you hit it.'
          ],
          tip: 'Toms go from high to low. The further right you go, the deeper the sound.',
          patterns: { A: { snare: 'R---', tom1: '-L--', tom2: '--R-', tom3: '---L' } },
          form: ['A', 'A', 'A', 'A']
        },
        {
          id: 'tom-slide', title: 'Tom slide', bpm: 70, startBpm: 50,
          steps: [
            'Two hits on each drum: right, then left.',
            'Go snare, tom 1, tom 2, floor tom.',
            'Keep every note evenly spaced.'
          ],
          tip: 'If your arms get tangled, start the whole fill with your right hand every time.',
          patterns: { A: { snare: 'RL------', tom1: '--RL----', tom2: '----RL--', tom3: '------RL' } },
          form: ['A', 'A', 'A', 'A'],
          chords: ['Em', 'C', 'G', 'D']
        },
        {
          id: 'groove-fill', title: 'Groove and fill', bpm: 80, startBpm: 60,
          steps: [
            'Play three bars of rock beat.',
            'On the fourth bar, play the tom slide.',
            'Land on a crash and kick to start again.'
          ],
          tip: 'The hardest part is coming out of the fill. Keep counting so you land right on 1.',
          patterns: { crash: ROCK_CRASH, groove: ROCK, fill: TOM_FILL_8, end: FINISH },
          form: ['crash', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill', 'end'],
          chords: ['C', 'Am', 'F', 'G']
        },
        {
          id: 'sixteen', title: 'Sixteen steps', bpm: 60, startBpm: 45,
          steps: [
            'Sixteenth notes are four even hits on every count.',
            'Count: 1 e & a, 2 e & a, 3 e & a, 4 e & a.',
            'Swap hands the whole way through.'
          ],
          tip: 'Even and steady beats fast and messy. Start slow and let the speed come to you.',
          patterns: { A: { snare: 'RLRLRLRLRLRLRLRL' } },
          form: ['A', 'A', 'A', 'A'],
          chords: ['Am', 'G', 'F', 'E'], style: 'half'
        },
        {
          id: 'big-finish', title: 'Big finish', bpm: 75, startBpm: 50,
          steps: [
            'Three bars of rock beat, then a sixteenth-note fill.',
            'Four hits on each drum: snare, tom 1, tom 2, floor tom.',
            'Finish on the crash and kick.'
          ],
          tip: 'Practise the fill on its own in Sixteen steps first if it feels too quick.',
          patterns: { crash: ROCK_CRASH, groove: ROCK, fill: TOM_FILL_16, end: FINISH },
          form: ['crash', 'groove', 'groove', 'fill', 'crash', 'groove', 'groove', 'fill', 'end'],
          chords: ['G', 'D', 'Em', 'C']
        }
      ]
    },
    {
      id: 'dance', title: 'Dance floor', color: '#2ED3B7',
      blurb: 'New feels for new styles: dance, half-time and pop.',
      lessons: [
        {
          id: 'four-floor', title: 'Four on the floor', bpm: 110, startBpm: 85,
          steps: [
            'Kick on every count: 1, 2, 3, 4.',
            'Hi-hat on every "and", in between the kicks.',
            'Snare on 2 and 4, together with the kick.'
          ],
          tip: 'Notes with a ring above them are open hi-hats. Lift your hi-hat foot a little for those.',
          patterns: { A: { hihat: '-o-o-o-o', snare: '--x---x-', kick: 'x-x-x-x-' } },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Am', 'F', 'C', 'G'], style: 'dance'
        },
        {
          id: 'half-time', title: 'Half-time', bpm: 90, startBpm: 65,
          steps: [
            'The snare moves to beat 3 only.',
            'Kick on 1 and on the "and" after 2.',
            'It feels slower and heavier, even at the same speed.'
          ],
          tip: 'Lean into the snare on 3. That big gap before it is what makes half-time feel huge.',
          patterns: { A: { hihat: 'xxxxxxxx', snare: '----x---', kick: 'x--x----' } },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['Em', 'C', 'G', 'D'], style: 'half'
        },
        {
          id: 'pop-groove', title: 'Pop groove', bpm: 90, startBpm: 65,
          steps: [
            'Hi-hat on every count and every "and".',
            'Kick on 1, the "and" after 2, and 3.',
            'Snare on 2 and 4.'
          ],
          tip: 'Use Learn slowly to find where the new kick fits before playing at speed.',
          patterns: { A: { hihat: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-----x-x-------' } },
          form: ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
          chords: ['C', 'G', 'Am', 'F'], style: 'pulse'
        },
        {
          id: 'encore', title: 'Encore', bpm: 90, startBpm: 65,
          steps: [
            'This one puts everything together.',
            'Hi-hat groove, a tom fill, then over to the ride for the second half.',
            'Finish with the big sixteenth-note fill and a crash.'
          ],
          tip: 'You have played every part of this before. Take a breath, count yourself in, and enjoy it.',
          patterns: {
            crash: ROCK_CRASH, groove: ROCK, fill: TOM_FILL_8,
            rideCrash: { crash: 'x-------', ride: '-xxxxxxx', snare: '--x---x-', kick: 'x---x-x-' },
            ride: { ride: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x-x-' },
            fill16: TOM_FILL_16, end: FINISH
          },
          form: ['crash', 'groove', 'groove', 'fill', 'rideCrash', 'ride', 'ride', 'fill16', 'end'],
          chords: ['C', 'G', 'Am', 'F']
        }
      ]
    }
  ];

  // Flat list with world info, used for unlocking and "next lesson".
  V.LESSONS = [];
  V.WORLDS.forEach(function (w) {
    w.lessons.forEach(function (l) {
      l.world = w;
      l.index = V.LESSONS.length;
      V.LESSONS.push(l);
    });
  });
  V.lessonById = function (id) { return V.LESSONS.find(function (l) { return l.id === id; }) || null; };
  V.isUnlocked = function (lesson) {
    if (V.store.settings.unlockAll || lesson.index === 0) return true;
    var prev = V.LESSONS[lesson.index - 1];
    var p = V.store.lessonProgress(prev.id);
    if (p && p.stars > 0) return true;
    // A lesson someone has already played stays open, even if new lessons are added before it.
    var own = V.store.lessonProgress(lesson.id);
    return !!(own && own.plays > 0);
  };
  V.nextLesson = function (lesson) { return V.LESSONS[lesson.index + 1] || null; };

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
