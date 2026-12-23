'use strict';
/*
 * Jam songs: six whole songs that come with Veytra, for drums or piano, each playable at several
 * levels. The words "jam song" keep them apart from the songs people add for themselves.
 *
 * Every tune and arrangement here was written for Veytra and is played live by band.js, so there
 * are no recordings and nothing to license. To the rest of the app a jam looks like a lesson:
 * V.lessonById('jam-<song>-<level>') returns one.
 *
 * How to write one
 *   sound:  the band's style (see STYLES in band.js).
 *   parts:  { name, key, feel, chords (one per bar), bars (if the chords repeat), tune }.
 *           feel is intro | verse | chorus | middle | ending. A tune is one list per bar of eight
 *           notes (MIDI numbers, 0 = keep holding or rest).
 *   beat:   the drum patterns that suit this song best, for its hardest level.
 */
(function (V) {
  var S = V.songs;
  var WORLD = { id: 'jams', title: 'Jam songs', color: '#F472B6', gentle: true };

  var FILL_SNARE = { hihat: 'xxxx----', snare: '--x-RLRL', kick: 'x---x---' };
  var FILL_TOMS = { hihat: 'xxxx----', snare: '--x-RL--', tom1: '------R-', tom3: '-------L', kick: 'x---x---' };
  var FILL_DOWN = { snare: 'RL------', tom1: '--RL----', tom2: '----RL--', tom3: '------RL', kick: 'x-------' };

  var JAMS = [
    {
      id: 'garage', title: 'Garage door', style: 'Rock', sound: 'rock', bpm: 96, color: '#FF4F79',
      blurb: 'Loud guitars and a straight-ahead beat.',
      parts: [
        { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Em', 'C', 'G', 'D'] },
        { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['Em', 'Em', 'C', 'D'], bars: 8 },
        { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C'], tune: 'main' },
        { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['Em', 'Em', 'C', 'D'], bars: 8 },
        { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C'], tune: 'main' },
        { name: 'Middle', key: 'middle', feel: 'middle', chords: ['Am', 'C', 'D', 'D'] },
        { name: 'Chorus 3', key: 'chorus', feel: 'chorus', chords: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'G'], tune: 'main', end: true }
      ],
      tunes: { main: [
        [79, 0, 0, 79, 0, 78, 79, 0], [81, 0, 0, 78, 0, 0, 74, 0], [79, 0, 0, 79, 0, 78, 76, 0], [76, 0, 74, 0, 72, 0, 0, 0],
        [79, 0, 0, 79, 0, 78, 79, 0], [81, 0, 0, 83, 0, 81, 78, 0], [83, 0, 0, 79, 0, 0, 76, 0], [79, 0, 0, 0, 0, 0, 0, 0]
      ] },
      beat: {
        intro: { hihat: 'x-x-x-x-', kick: 'x---x---' }, verse: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x-x-' },
        chorus: { ride: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x-x-' }, middle: { tom3: 'xxxxxxxx', snare: '------x-', kick: 'x---x---' }, fill: FILL_DOWN
      },
      tip: 'Hit the snare in the middle of the pad, right on 2 and 4. That’s what makes a rock song feel big.'
    },
    {
      id: 'skatepark', title: 'Skatepark sunset', style: 'Pop', sound: 'pop', bpm: 100, color: '#3EC6FF',
      blurb: 'Bright and bouncy, with a tune that sticks.',
      parts: [
        { name: 'Intro', key: 'intro', feel: 'intro', chords: ['C', 'Am', 'F', 'G'] },
        { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['C', 'Am', 'F', 'G'], bars: 8 },
        { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C'], tune: 'main' },
        { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['C', 'Am', 'F', 'G'], bars: 8 },
        { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C'], tune: 'main' },
        { name: 'Middle', key: 'middle', feel: 'middle', chords: ['Dm', 'Em', 'F', 'G'] },
        { name: 'Chorus 3', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C'], tune: 'main', end: true }
      ],
      tunes: { main: [
        [81, 0, 79, 0, 77, 0, 76, 0], [74, 0, 0, 79, 0, 0, 0, 0], [76, 0, 79, 0, 84, 0, 79, 0], [76, 0, 0, 0, 72, 0, 0, 0],
        [81, 0, 79, 0, 77, 0, 76, 0], [79, 0, 0, 83, 0, 0, 81, 0], [84, 0, 0, 79, 0, 0, 76, 0], [79, 0, 0, 0, 0, 0, 0, 0]
      ] },
      beat: {
        intro: { hihat: 'x-x-x-x-', kick: 'x---x---' }, verse: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x--xx---' },
        chorus: { ride: 'xxxxxxxx', snare: '--x---x-', kick: 'x--xx---' }, middle: { hihat: 'x-x-x-x-', snare: '----x---', kick: 'x-------' }, fill: FILL_TOMS
      },
      tip: 'The second kick comes just before count 3. Say “boom, ba-boom” and it will fall into place.'
    },
    {
      id: 'mango', title: 'Mango ice', style: 'Reggae', sound: 'reggae', bpm: 76, color: '#2ED3B7',
      blurb: 'Slow, sunny and full of space.',
      parts: [
        { name: 'Intro', key: 'intro', feel: 'intro', chords: ['G', 'C', 'G', 'D'] },
        { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['G', 'C', 'G', 'D'], bars: 8 },
        { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ['C', 'D', 'G', 'Em', 'C', 'D', 'G', 'G'], tune: 'main' },
        { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['G', 'C', 'G', 'D'], bars: 8 },
        { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ['C', 'D', 'G', 'Em', 'C', 'D', 'G', 'G'], tune: 'main', end: true }
      ],
      tunes: { main: [
        [76, 0, 0, 76, 79, 0, 76, 0], [78, 0, 0, 74, 0, 0, 0, 0], [79, 0, 0, 79, 78, 0, 74, 0], [76, 0, 0, 71, 0, 0, 0, 0],
        [76, 0, 0, 76, 79, 0, 76, 0], [78, 0, 0, 81, 0, 0, 78, 0], [79, 0, 0, 0, 74, 0, 0, 0], [79, 0, 0, 0, 0, 0, 0, 0]
      ] },
      beat: {
        intro: { hihat: 'x-x-x-x-' }, verse: { hihat: 'xxxxxxxx', snare: '----x---', kick: '----x---' },
        chorus: { hihat: 'xxxxxxxx', snare: '----x---', kick: 'x---x---' }, middle: { hihat: 'x-x-x-x-', snare: '----x---', kick: '----x---' }, fill: FILL_SNARE
      },
      tip: 'In the verse, the kick and snare land together on 3 and count 1 is left empty. That gap is the whole secret of this beat.'
    },
    {
      id: 'tram', title: 'Neon tram', style: 'Synth', sound: 'synth', bpm: 108, color: '#A06BFF',
      blurb: 'Night lights, running synths and a big chorus.',
      parts: [
        { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Am', 'F', 'C', 'G'] },
        { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['Am', 'Am', 'F', 'G'], bars: 8 },
        { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'Am', 'C', 'F', 'G', 'Am', 'Am'], tune: 'main' },
        { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['Am', 'Am', 'F', 'G'], bars: 8 },
        { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'Am', 'C', 'F', 'G', 'Am', 'Am'], tune: 'main' },
        { name: 'Middle', key: 'middle', feel: 'middle', chords: ['Dm', 'F', 'Am', 'G'] },
        { name: 'Chorus 3', key: 'chorus', feel: 'chorus', chords: ['F', 'G', 'Am', 'C', 'F', 'G', 'Am', 'Am'], tune: 'main', end: true }
      ],
      tunes: { main: [
        [72, 0, 0, 77, 0, 0, 76, 0], [74, 0, 0, 79, 0, 0, 77, 0], [76, 0, 0, 81, 0, 0, 79, 0], [79, 0, 0, 76, 0, 0, 72, 0],
        [77, 0, 0, 81, 0, 0, 79, 0], [79, 0, 0, 83, 0, 0, 79, 0], [81, 0, 0, 0, 76, 0, 0, 0], [81, 0, 0, 0, 0, 0, 0, 0]
      ] },
      beat: {
        intro: { kick: 'x-x-x-x-' }, verse: { hihat: '-x-x-x-x', snare: '--x---x-', kick: 'x---x---' },
        chorus: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x-x-x-x-' }, middle: { tom3: 'x-x-x-x-', kick: 'x---x---' }, fill: FILL_DOWN
      },
      tip: 'Lock on to the running synth in the left and right of the sound. It never stops, so it will always tell you where you are.'
    },
    {
      id: 'river', title: 'Slow river home', style: 'Ballad', sound: 'ballad', bpm: 66, color: '#4E7BFF',
      blurb: 'Gentle piano. Plenty of time to think.',
      parts: [
        { name: 'Intro', key: 'intro', feel: 'intro', chords: ['F', 'Dm', 'Bb', 'C'] },
        { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['F', 'Dm', 'Bb', 'C'], bars: 8 },
        { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ['Bb', 'C', 'F', 'Dm', 'Bb', 'C', 'F', 'F'], tune: 'main' },
        { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['F', 'Dm', 'Bb', 'C'] },
        { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ['Bb', 'C', 'F', 'Dm', 'Bb', 'C', 'F', 'F'], tune: 'main', end: true }
      ],
      tunes: { main: [
        [74, 0, 0, 0, 77, 0, 74, 0], [76, 0, 0, 0, 72, 0, 0, 0], [77, 0, 0, 0, 81, 0, 77, 0], [74, 0, 0, 0, 69, 0, 0, 0],
        [74, 0, 0, 0, 77, 0, 82, 0], [79, 0, 0, 0, 76, 0, 0, 0], [77, 0, 0, 0, 72, 0, 0, 0], [77, 0, 0, 0, 0, 0, 0, 0]
      ] },
      beat: {
        intro: { ride: 'x---x---' }, verse: { hihat: 'xxxxxxxx', snare: '----x---', kick: 'x-------' },
        chorus: { ride: 'xxxxxxxx', snare: '--x---x-', kick: 'x--xx---' }, middle: { hihat: 'x-x-x-x-', snare: '----x---', kick: 'x-------' }, fill: FILL_TOMS
      },
      tip: 'Slow songs are harder than they look. Count the “ands” in your head to fill the gaps, and don’t rush.'
    },
    {
      id: 'sparkle', title: 'Sparkle floor', style: 'Disco', sound: 'disco', bpm: 112, color: '#FF9F1C',
      blurb: 'A kick on every count. Try to keep still.',
      parts: [
        { name: 'Intro', key: 'intro', feel: 'intro', chords: ['Dm', 'Dm', 'Bb', 'C'] },
        { name: 'Verse 1', key: 'verse', feel: 'verse', chords: ['Dm', 'Gm', 'C', 'F'], bars: 8 },
        { name: 'Chorus 1', key: 'chorus', feel: 'chorus', chords: ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'F', 'F'], tune: 'main' },
        { name: 'Verse 2', key: 'verse', feel: 'verse', chords: ['Dm', 'Gm', 'C', 'F'], bars: 8 },
        { name: 'Chorus 2', key: 'chorus', feel: 'chorus', chords: ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'F', 'F'], tune: 'main' },
        { name: 'Middle', key: 'middle', feel: 'middle', chords: ['Gm', 'Gm', 'Bb', 'C'] },
        { name: 'Chorus 3', key: 'chorus', feel: 'chorus', chords: ['Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'F', 'F'], tune: 'main', end: true }
      ],
      tunes: { main: [
        [77, 0, 0, 74, 0, 0, 77, 0], [79, 0, 0, 76, 0, 0, 79, 0], [81, 0, 0, 77, 0, 0, 74, 0], [77, 0, 74, 0, 0, 0, 0, 0],
        [77, 0, 0, 74, 0, 0, 77, 0], [79, 0, 0, 84, 0, 0, 79, 0], [81, 0, 0, 0, 77, 0, 0, 0], [77, 0, 0, 0, 0, 0, 0, 0]
      ] },
      beat: {
        intro: { kick: 'x-x-x-x-' }, verse: { hihat: '-x-x-x-x', snare: '--x---x-', kick: 'x-x-x-x-' },
        chorus: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x-x-x-x-' }, middle: { hihat: 'x-x-x-x-', kick: 'x-x-x-x-' }, fill: FILL_SNARE
      },
      tip: 'Your foot is a clock in this one. Get the kick going first, then drop everything else on top.'
    }
  ];

  var FULL = {
    id: 'full', name: 'The whole groove', blurb: 'This song’s own beat, with fills between the parts.', instrument: 'drums',
    steps: ['Each part of the song has a beat of its own.', 'The chorus is the busiest part, so learn that first with Practice.', 'The last bar of most parts is a fill. The band makes room for you.', 'Come back in with the crash, right on count 1.']
  };
  var FREE = {
    id: 'free', name: 'Free play', blurb: 'No notes and no score. The band plays, and you do what you like.', free: true,
    steps: { drums: ['There’s nothing to follow and nothing to get wrong.', 'Start with your feet or one drum, and find the beat.', 'Copy something you’ve learnt, then change one thing about it.', 'Listen for the chorus, and play bigger when it arrives.'],
      piano: ['The name of each chord is shown as the band gets to it.', 'Play its letter, low down, and hold it.', 'Then try the whole chord, or make up a tune on the white keys.', 'If something clashes, slide to the key next door.'] }
  };

  function levels(instrument) {
    return (instrument === 'piano' ? S.PIANO_LEVELS : S.LEVELS.concat(FULL)).concat(FREE);
  }
  function each(list, n) { var out = []; for (var i = 0; i < n; i++) out.push(list[i % list.length]); return out; }

  var made = {};
  function lesson(song, level, instrument) {
    var piano = instrument === 'piano', full = level.id === 'full';
    var patterns = {}, names = {}, order = [], roles = {};
    function use(id, make, name) {
      if (!patterns[id]) { patterns[id] = make(); if (name) names[id] = name; order.push(id); }
      return id;
    }
    var parts = song.parts.map(function (p, pi) {
      var n = p.bars || p.chords.length, chords = each(p.chords, n), last = pi === song.parts.length - 1;
      var bars = chords.map(function (chord, i) {
        var finish = last && p.end && i === n - 1;
        if (level.free) {
          var id = finish ? 'end' : 'free';
          if (finish) roles.end = 'end';
          return use(id, function () { return piano ? { notes: [] } : { kick: '----' }; });
        }
        if (piano) {
          // The very last chord is held, whatever the level.
          if (finish) { roles.end = 'end'; return use('end', function () { return { notes: S.barNotes(chord, level.id === 'root' ? 'root' : level.id === 'chords' ? 'chords' : 'hands', {}) }; }, 'Last chord'); }
          return use(chord, function () { return { notes: S.barNotes(chord, level.id, {}) }; }, V.chordText(chord));
        }
        if (finish) { roles.end = 'end'; return use('end', function () { return level.id === 'easy' ? { snare: 'x---', kick: 'x---' } : { crash: 'x---', kick: 'x---' }; }, 'Last hit'); }
        if (!full) {
          var crash = level.patterns.crash && i === 0 && pi > 0;
          return use(crash ? 'crash' : 'main', function () { return level.patterns[crash ? 'crash' : 'main']; }, crash ? 'First bar of a part' : 'The beat');
        }
        if (i === n - 1 && !last && p.feel !== 'middle') { roles.fill = 'fill'; return use('fill', function () { return song.beat.fill; }, 'Fill'); }
        var beat = song.beat[p.feel] || song.beat.verse;
        // The first bar of a chorus or verse lands on the crash.
        if (i === 0 && pi > 0 && p.feel !== 'middle') return use(p.feel + 'Crash', function () { return withCrash(beat); }, PART[p.feel] + ', with a crash');
        return use(p.feel, function () { return beat; }, PART[p.feel]);
      });
      return { name: p.name, key: p.key, feel: p.feel, chords: chords, melody: p.tune ? song.tunes[p.tune] : null, bars: bars };
    });
    return {
      id: 'jam-' + song.id + '-' + level.id, title: song.title, instrument: piano ? 'piano' : 'drums', levelId: level.id, levelName: level.name,
      jam: song.id, free: !!level.free, sound: song.sound, world: { id: WORLD.id, title: WORLD.title, color: song.color, gentle: true, instrument: instrument }, index: NaN,
      bpm: song.bpm, startBpm: Math.round(song.bpm * 0.7 / 5) * 5,
      patterns: patterns, names: names, song: parts, roles: roles, learn: order.slice(0, 14),
      practice: 1, steps: level.free ? level.steps[piano ? 'piano' : 'drums'] : level.steps, tip: full ? song.tip : level.tip || song.tip,
      hands: piano && level.id !== 'root' && level.id !== 'chords'
    };
  }
  var PART = { intro: 'Intro', verse: 'Verse', chorus: 'Chorus', middle: 'Middle' };
  function withCrash(beat) {
    var out = { crash: 'x-------' };
    Object.keys(beat).forEach(function (lane) { out[lane] = V.LANE[lane].cymbal ? '-' + beat[lane].slice(1) : beat[lane]; });
    if (!out.kick || out.kick.charAt(0) === '-') out.kick = 'x' + (out.kick || '--------').slice(1);
    return out;
  }

  V.jams = {
    list: JAMS,
    song: function (id) { return JAMS.find(function (j) { return j.id === id; }) || null; },
    levels: levels,
    lesson: function (id, levelId, instrument) {
      var song = this.song(id), all = levels(instrument), level = all.find(function (l) { return l.id === levelId; });
      if (!song || !level) return null;
      var key = instrument + id + levelId;
      return made[key] || (made[key] = lesson(song, level, instrument));
    },
    // Stars earned on one song with the instrument being played.
    stars: function (id) {
      return levels(V.instrument()).reduce(function (t, l) {
        var p = V.store.lessonProgress('jam-' + id + '-' + l.id);
        return t + (p && !l.free ? p.stars : 0);
      }, 0);
    },
    maxStars: function () { return (levels(V.instrument()).length - 1) * 3; },
    // The easiest level this player hasn't earned two stars on yet.
    suggest: function (id) {
      var all = levels(V.instrument()).filter(function (l) { return !l.free; });
      if (V.instrument() === 'piano' && V.store.knowsBasics()) all = all.slice(1);
      return (all.find(function (l) { var p = V.store.lessonProgress('jam-' + id + '-' + l.id); return !p || p.stars < 2; }) || all[all.length - 1]).id;
    },
    harder: function (l) {
      var all = levels(l.instrument), i = all.findIndex(function (x) { return x.id === l.levelId; }), up = all[i + 1];
      return up && !up.free ? this.lesson(l.jam, up.id, l.instrument) : null;
    }
  };

  // The shelf on the home screen.
  V.jamShelf = function () {
    var max = V.jams.maxStars();
    return '<section class="world jams" style="--wc:#A06BFF"><div class="world-head"><div class="world-title"><span class="world-ico" aria-hidden="true">' + V.rewards.icon('note') + '</span><div><h2>Jam songs</h2>' +
      '<p>Whole songs with a band. Pick an easy part or a hard one, or just play what you like.</p></div></div></div><ol class="pads">' +
      JAMS.map(function (j) {
        var got = V.jams.stars(j.id);
        return '<li><button class="pad" data-jam="' + j.id + '" style="--wc:' + j.color + '"><span class="head">' + V.rewards.icon('note') + '</span><span class="pad-body"><span class="pad-title">' + V.esc(j.title) + '</span>' +
          '<span class="pad-skill">' + V.esc(j.style) + ', ' + j.bpm + ' BPM</span><span class="pad-meta"><span class="muted small">' + got + ' of ' + max + ' stars</span></span></span></button></li>';
      }).join('') + '</ol></section>';
  };

  // Drums and piano have different levels, so a level's name says which instrument it is for.
  // Free play is on both, so it goes with whichever the player has chosen.
  var before = V.lessonById;
  V.lessonById = function (id) {
    var m = /^jam-([a-z]+)-([a-z]+)$/.exec(id || '');
    if (!m) return before(id);
    var piano = m[2] === 'free' ? V.instrument() === 'piano' : S.PIANO_LEVELS.some(function (l) { return l.id === m[2]; });
    return V.jams.lesson(m[1], m[2], piano ? 'piano' : 'drums');
  };

  // With no drummer on the piano, the band brings its own: the song's full beat, played quietly.
  V.jams.drummer = function (chart, beat, when) {
    var bar = chart.bars[Math.floor(beat / chart.beatsPerBar + 1e-6)], song = V.jams.song(chart.jam), i = Math.round((beat - bar.start) * 2);
    if (!song || !bar) return;
    if (bar.role === 'end') { if (i === 0) { V.audio.drum('crash', when, 55); V.audio.drum('kick', when, 70); } return; }
    var pat = song.beat[bar.n === bar.of - 1 && bar.feel !== 'middle' ? 'fill' : bar.feel] || song.beat.verse;
    if (bar.n === 0 && bar.start > 0 && i === 0) V.audio.drum('crash', when, 52);
    Object.keys(pat).forEach(function (lane) {
      if (pat[lane].charAt(i) !== '-') V.audio.drum(lane, when, V.LANE[lane].cymbal ? (i % 2 ? 34 : 46) : lane === 'kick' ? 66 : 58);
    });
  };
})(window.V);
