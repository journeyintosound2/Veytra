'use strict';
/*
 * Playing along with your own songs on the piano. A recording doesn't come with its notes, so
 * Veytra drafts the chords from the sound (chords.js) and turns them into piano parts of six
 * difficulties. The chord page is where a person checks the draft and puts it right.
 *
 * The chords are kept in this browser beside the song's timing, and go into a backup with it.
 */
(function (V) {
  var Screens = V.screens = V.screens || {}, S = V.songs;
  var WORLD = { id: 'songs', title: 'Play along', color: '#F472B6', gentle: true, instrument: 'piano' };
  var ROOTS = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  var NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

  S.PIANO_LEVELS = [
    {
      id: 'root', name: 'One note', blurb: 'One key for each chord, held while the song plays.', instrument: 'piano',
      steps: ['Each block is the main note of the chord in the song at that moment.', 'Press it on count 1 and keep it down until the block runs out.', 'Move to the next key in time for the next block.', 'If you get lost, wait for the next block and join back in.'],
      tip: 'Play Listen first. Hearing how the notes fit the song makes them much easier to find.'
    },
    {
      id: 'chords', name: 'Chords', blurb: 'Three-note chords in the right hand, held.', instrument: 'piano',
      steps: ['Each chord is three keys pressed together with the right hand.', 'Learn the shapes below first. The same chord always uses the same three keys.', 'Hold each one until the blocks run out.', 'Lift and get ready early. The next chord is usually only a small move away.'],
      tip: 'Use Learn slowly to get the shapes into your hand, with no song and no rush.'
    },
    {
      id: 'hands', name: 'Two hands', blurb: 'A low note in the left hand under the right-hand chords.', instrument: 'piano',
      steps: ['The right hand plays the same chords as before.', 'The left hand adds the chord’s main note, lower down.', 'Both hands press together and hold together.', 'Practise one hand at a time first, using the choice above.'],
      tip: 'The left hand only ever plays the letter in the chord’s name: C for C, A for A minor.'
    },
    {
      id: 'pulse', name: 'Keep the pulse', blurb: 'Chords on every count, over a held low note.', instrument: 'piano',
      steps: ['The left hand holds one low note, as before.', 'The right hand plays the chord on every count: 1, 2, 3, 4.', 'Keep the chords light and even, like a steady strum.', 'Start at 70% speed. A steady pulse matters more than a fast one.'],
      tip: 'Bounce gently from the wrist, and let the keys do the lifting.'
    },
    {
      id: 'roll', name: 'Rolling chords', blurb: 'Each chord one key at a time, over a held low note.', instrument: 'piano',
      steps: ['The left hand holds one low note, as before.', 'The right hand plays each chord low, middle, high, middle, with two notes to every count.', 'Keep your hand in the chord’s shape, and let the fingers take turns.', 'Learn the changes with Two hands first, then come back to this.'],
      tip: 'Start at 70% speed. Smooth and even sounds better than fast.'
    },
    {
      id: 'groove', name: 'Full groove', blurb: 'Pushed chords over a left hand that rocks on every count.', instrument: 'piano',
      steps: ['The left hand rocks between two keys, one on every count.', 'The right hand plays on 1, on the “and” after 2, and on 4.', 'Get each hand running on its own first, using the choice above.', 'Put them together at 70% speed.'],
      tip: 'Let the left hand become automatic. Then you only have to think about the right.'
    }
  ];

  /* ---------- chords as keys on the piano ---------- */
  function split(name) { var m = /^([A-G][#b]?)(m?)$/.exec(name); return { root: ROOTS[m[1]], minor: !!m[2] }; }
  // "Ebm" as people read it: "E♭ minor" in full, "E♭m" for short.
  V.chordText = function (name, full) {
    if (name === '-') return full ? 'No chord' : '–';
    var short = name.replace('#', '♯').replace('b', '♭');
    return full ? (/m$/.test(short) ? short.slice(0, -1) + ' minor' : short + ' major') : short;
  };
  // One fixed shape per chord: whichever way of stacking its three notes sits closest to the
  // middle of the keyboard. That keeps the right hand in one place from chord to chord.
  V.chordShape = function (name) {
    var c = split(name), tones = [0, c.minor ? 3 : 4, 7], best = null;
    [0, 1, 2].forEach(function (turn) {
      var up = tones.map(function (t, i) { return t + (i < turn ? 12 : 0); }).sort(function (a, b) { return a - b; });
      [48, 60].forEach(function (octave) {
        var keys = up.map(function (t) { return octave + c.root + t; }), mid = (keys[0] + keys[2]) / 2;
        if (keys[0] < 59) return;
        var far = Math.abs(mid - 65) + (turn ? 0.6 : 0);      // when it's close, prefer the plain shape
        if (!best || far < best.far) best = { far: far, keys: keys, fingers: turn === 1 ? [1, 2, 5] : [1, 3, 5] };
      });
    });
    return best;
  };
  // The left hand's second key when it rocks: the chord's fifth, kept low so the hands never meet.
  function rockTo(bass) { return bass + (bass > 47 ? -5 : 7); }
  V.chordBass = function (name) { var r = split(name).root; return r <= 4 ? 48 + r : 36 + r; };

  function halves(bar) { var h = bar.split('|'); return [h[0], h.length > 1 ? h[1] : h[0]]; }
  // [{t, dur, name}] for one bar.
  function moves(bar) {
    var h = halves(bar), out = h[0] === h[1] ? [{ t: 0, dur: 4, name: h[0] }] : [{ t: 0, dur: 2, name: h[0] }, { t: 2, dur: 2, name: h[1] }];
    return out.filter(function (m) { return m.name !== '-'; });
  }

  function barNotes(bar, levelId, rootFinger) {
    var notes = [];
    function add(t, dur, lane, hand, finger) { notes.push({ t: t, dur: dur, lane: lane, hand: hand, finger: finger || null }); }
    moves(bar).forEach(function (m) {
      if (levelId === 'root') { var n = 60 + split(m.name).root; add(m.t, m.dur, n, 'R', rootFinger[n]); return; }
      var shape = V.chordShape(m.name);
      var bass = V.chordBass(m.name), b;
      if (levelId === 'groove') for (b = 0; b < m.dur; b++) add(m.t + b, 1, b % 2 ? rockTo(bass) : bass, 'L');
      else if (levelId !== 'chords') add(m.t, m.dur, bass, 'L');
      if (levelId === 'roll') {
        for (b = 0; b < m.dur * 2; b++) { var i = [0, 1, 2, 1][b % 4]; add(m.t + b / 2, 0.5, shape.keys[i], 'R', shape.fingers[i]); }
        return;
      }
      if (levelId === 'groove') {
        (m.dur === 4 ? [[0, 1.5], [1.5, 1.5], [3, 1]] : [[0, 1.5], [1.5, 0.5]]).forEach(function (x) {
          shape.keys.forEach(function (k, j) { add(m.t + x[0], x[1], k, 'R', shape.fingers[j]); });
        });
        return;
      }
      for (var t = 0; t < m.dur; t += levelId === 'pulse' ? 1 : m.dur) {
        shape.keys.forEach(function (k, i) { add(m.t + t, levelId === 'pulse' ? 1 : m.dur, k, 'R', shape.fingers[i]); });
      }
    });
    return notes.sort(function (a, b) { return (a.t - b.t) || (a.lane - b.lane); });
  }

  S.barNotes = barNotes;       // for the jam songs, which already know their chords (see jams.js)

  /* ---------- a song as a piano lesson ---------- */
  // Every bar of the song, in order: when it plays, which part it is in, and whether the beat has stopped.
  function bars(meta) {
    var out = [];
    S.layout(meta).forEach(function (p, i) {
      var len = (p.to - p.from) / p.bars;
      for (var b = 0; b < p.bars; b++) out.push({ from: p.from + b * len, to: p.from + (b + 1) * len, part: i, gap: p.gap });
    });
    return out;
  }
  // Chords belong to bars. If the beat has since been moved, they no longer line up.
  S.hasChords = function (meta) {
    var g = meta.chordGrid;
    return !!(meta.chords && g && meta.chords.length === bars(meta).length &&
      Math.abs(g.bpm - meta.bpm) < 0.05 && Math.abs(g.offset - meta.offset) < 15 / meta.bpm);
  };
  S.draftChords = function (meta) {
    var list = bars(meta), units = [];
    list.forEach(function (b) {
      var mid = (b.from + b.to) / 2;
      units.push({ a: b.from, b: mid, one: true }, { a: mid, b: b.to, one: false });
    });
    return S.findChords(meta.key, units).then(function (got) {
      meta.chordCheck = [];
      meta.chords = list.map(function (b, i) {
        if (b.gap) return '-';
        var x = got.chords[2 * i], y = got.chords[2 * i + 1];
        if (Math.min(got.sure[2 * i], got.sure[2 * i + 1]) < 0.4) meta.chordCheck.push(i);
        return x === y ? x : x + '|' + y;
      });
      meta.songKey = got.key;
      meta.cents = got.cents;
      meta.chordGrid = { bpm: meta.bpm, offset: meta.offset };
      S.save(meta);
      return meta;
    });
  };

  S.pianoLesson = function (meta, level) {
    var chords = S.hasChords(meta) ? meta.chords : bars(meta).map(function () { return '-'; });
    var patterns = { rest: { notes: [] } }, names = {}, order = [], fingers = {}, at = 0;
    // One-note level: if the song only uses a few notes that sit close together, give each its own finger.
    var roots = {};
    chords.forEach(function (c) { moves(c).forEach(function (m) { roots[60 + split(m.name).root] = true; }); });
    roots = Object.keys(roots).map(Number).sort(function (a, b) { return a - b; });
    if (roots.length <= 5 && roots[roots.length - 1] - roots[0] <= 9) roots.forEach(function (n, i) { fingers[n] = i + 1; });

    var song = S.layout(meta).map(function (p, i) {
      var part = meta.parts[i] || { name: 'Part ' + (i + 1) }, on = part.piano !== false && !p.gap, used = false;
      var list = chords.slice(at, at + p.bars).map(function (c) {
        if (!on || !moves(c).length) return 'rest';
        used = true;
        if (!patterns[c]) {
          patterns[c] = { notes: barNotes(c, level.id, fingers) };
          names[c] = halves(c).filter(function (x, j, a) { return !j || x !== a[0]; }).map(function (x) { return V.chordText(x); }).join(' then ');
          order.push(c);
        }
        return c;
      });
      at += p.bars;
      return { name: part.name, key: 'part' + i, bars: list, rest: !used };
    });
    var first = Math.max(0, song.findIndex(function (p) { return !p.rest; }));
    return {
      id: 'song-' + meta.key + '-' + level.id, title: meta.title, levelId: level.id, levelName: level.name, instrument: 'piano',
      audio: { key: meta.key, map: S.tempoMap(meta), volume: meta.volume, loud: meta.loud, click: !!meta.click },
      world: WORLD, index: NaN, bpm: meta.bpm, startBpm: meta.bpm * S.RATES[0],
      patterns: patterns, names: names, song: song, practice: first,
      learn: order.length ? order.slice(0, 12) : ['rest'],
      steps: level.steps, tip: level.tip, hands: level.id !== 'root' && level.id !== 'chords'
    };
  };
  // The different chords a song uses, most common first.
  S.chordList = function (meta) {
    var n = {};
    (meta.chords || []).forEach(function (c) { moves(c).forEach(function (m) { n[m.name] = (n[m.name] || 0) + m.dur; }); });
    return Object.keys(n).sort(function (a, b) { return n[b] - n[a]; });
  };

  /* ---------- checking the chords ---------- */
  function clock(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  Screens.chords = function (params) {
    var meta = S.meta(params.key), gone = false, inner = null;
    if (!meta) return V.app.go('home');
    var fresh = params.again || !S.hasChords(meta);
    V.songWaiting(meta.title, fresh ? 'Listening for the chords. This can take up to a minute on an older computer.' : 'Getting the song ready.');
    (fresh ? S.draftChords(meta) : S.load(meta.key)).then(function () {
      if (!gone) inner = chordPage(meta, fresh);
    }).catch(function (e) {
      if (gone) return;
      V.app.go('home');
      V.ui.toast(V.songProblem(e));
    });
    return function () { gone = true; if (inner) inner(); };
  };

  function chordPage(meta, fresh) {
    var App = V.app, A = V.audio, ui = V.ui, esc = V.esc, root = document.getElementById('app');
    var list = bars(meta), layout = S.layout(meta), buf = S._loaded.buf;
    var pick = -1, half = 0, swap = null;
    var src = null, startAt = 0, startPos = 0, stopAt = 0, next = 0, timer = 0, raf = 0, sounding = [];

    root.innerHTML = ui.header() +
      '<main class="wrap chord-page" style="--wc:#F472B6">' +
      '<button class="back" data-done>Back to the song</button>' +
      '<h1>Check the chords</h1>' +
      '<p class="lede muted">' + (fresh ? 'Veytra worked these out from the recording. Expect most to be right and a few to be wrong.' : 'Press any bar to hear it or change it.') + '</p>' +
      '<section class="panel chord-top"><div class="chord-facts"></div><div class="row"><button class="btn primary" data-play>Play the song with these chords</button>' +
      '<button class="btn" data-done>They sound right</button></div>' +
      '<p class="muted small">Listen for any bar where the piano clashes with the song. A dotted outline marks a bar Veytra was less sure of.</p></section>' +
      '<div class="chord-parts"></div>' +
      '<div class="chord-edit panel" hidden></div>' +
      '<p class="muted small chord-foot">These are the song’s plain major and minor chords. Richer ones, such as sevenths, are simplified. ' +
      '<button class="link" data-again>Start again from the recording</button></p></main>';
    var partsEl = V.$('.chord-parts', root), edit = V.$('.chord-edit', root), playBtn = V.$('[data-play]', root);

    function label(c) { var h = halves(c); return h[0] === h[1] ? esc(V.chordText(h[0])) : '<span>' + esc(V.chordText(h[0])) + '</span><span>' + esc(V.chordText(h[1])) + '</span>'; }
    function render() {
      var off = Math.abs(meta.cents || 0) >= 20;
      V.$('.chord-facts', root).innerHTML = '<p>The song seems to be in <strong>' + esc(V.chordText(meta.songKey || 'C', true)) + '</strong> and uses <strong>' + S.chordList(meta).length + ' chords</strong>.</p>' +
        (off ? '<p class="cal-msg">This recording is tuned a little ' + (meta.cents > 0 ? 'higher' : 'lower') + ' than a piano normally is, by about ' + Math.abs(meta.cents) + ' hundredths of a key. If the piano sounds sour against it, change the piano’s own tuning setting to match.</p>' : '');
      partsEl.innerHTML = layout.map(function (p, i) {
        var part = meta.parts[i];
        if (p.gap) return '<section class="panel chord-part"><div class="chord-part-head"><h2>' + esc(part.name) + '</h2><span class="muted small">' + clock(p.from) + ', no steady beat, so just listen here</span></div></section>';
        return '<section class="panel chord-part' + (part.piano === false ? ' off' : '') + '"><div class="chord-part-head"><h2>' + esc(part.name) + '</h2><span class="muted small">' + clock(p.from) + '</span>' +
          '<label class="check"><input type="checkbox" data-on="' + i + '"' + (part.piano === false ? '' : ' checked') + '><span>Play piano here</span></label></div>' +
          '<div class="chord-grid">' + list.map(function (b, n) {
            if (b.part !== i) return '';
            var c = meta.chords[n], unsure = meta.chordCheck.indexOf(n) >= 0;
            return '<button class="chord-bar' + (unsure ? ' unsure' : '') + (n === pick ? ' on' : '') + '" data-bar="' + n + '" aria-label="Bar ' + (n + 1) + ', ' + esc(halves(c).filter(function (x, j, a) { return !j || x !== a[0]; }).map(function (x) { return V.chordText(x, true); }).join(' then ')) + (unsure ? ', not sure' : '') + '">' + label(c) + '</button>';
          }).join('') + '</div></section>';
      }).join('');
      V.$$('[data-bar]', partsEl).forEach(function (b) { b.addEventListener('click', function () { choose(+b.dataset.bar); hear(pick, pick + 1); }); });
      V.$$('[data-on]', partsEl).forEach(function (b) {
        b.addEventListener('change', function () { meta.parts[+b.dataset.on].piano = b.checked; S.save(meta); render(); });
      });
    }

    function choose(n) {
      pick = n; half = 0; swap = null;
      render(); renderEdit();
      var el = V.$('.chord-bar.on', partsEl);
      if (el) el.scrollIntoView({ block: 'nearest' });      // clear of the editing panel, see .chord-bar
    }
    function renderEdit() {
      edit.hidden = pick < 0;
      if (pick < 0) return;
      var h = halves(meta.chords[pick]), two = /\|/.test(meta.chords[pick]), now = h[half];
      var k = split(meta.songKey || 'C'), tonic = k.minor ? k.root + 3 : k.root;
      var family = [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [9, 'm']].map(function (x) { return NAMES[(tonic + x[0]) % 12] + x[1]; });
      function key(c) { return '<button class="chord-key" data-set="' + c + '" aria-pressed="' + (c === now) + '">' + esc(V.chordText(c)) + '</button>'; }
      edit.innerHTML = '<div class="chord-edit-head"><h2>Bar ' + (pick + 1) + ': ' + esc(V.chordText(now, true)) + '</h2>' +
        '<div class="row"><button class="btn small-btn" data-hear>Hear it</button><button class="btn small-btn" data-step="-1">Back a bar</button><button class="btn small-btn" data-step="1">Next bar</button><button class="btn ghost small-btn" data-close>Close</button></div></div>' +
        '<div class="row"><span class="muted small">Does the chord change halfway through this bar?</span>' +
        '<button class="btn small-btn' + (two ? ' on' : '') + '" data-two aria-pressed="' + two + '">' + (two ? 'Yes, two chords' : 'No, one chord') + '</button>' +
        (two ? [0, 1].map(function (i) { return '<button class="btn small-btn' + (half === i ? ' on' : '') + '" data-half="' + i + '">' + (i ? 'Second half' : 'First half') + '</button>'; }).join('') : '') + '</div>' +
        '<div class="chord-keys">' + family.map(key).join('') + key('-') + '</div>' +
        '<details' + (family.indexOf(now) < 0 && now !== '-' ? ' open' : '') + '><summary>All chords</summary><div class="chord-keys">' + NAMES.map(key).join('') + '</div><div class="chord-keys">' + NAMES.map(function (n) { return key(n + 'm'); }).join('') + '</div></details>' +
        '<p class="muted small">' + (V.input.hasPiano() ? 'Or play the right chord on the piano and Veytra will fill it in.' : 'The first row is the chords that belong to this song’s key.') + '</p>' +
        (swap ? '<button class="btn" data-swap>Change the other ' + swap.n + ' bar' + (swap.n === 1 ? '' : 's') + ' of ' + esc(V.chordText(swap.from)) + ' to ' + esc(V.chordText(swap.to)) + ' too</button>' : '');
      V.$$('[data-set]', edit).forEach(function (b) { b.addEventListener('click', function () { set(b.dataset.set); }); });
      V.$$('[data-half]', edit).forEach(function (b) { b.addEventListener('click', function () { half = +b.dataset.half; swap = null; renderEdit(); }); });
      V.$$('[data-step]', edit).forEach(function (b) { b.addEventListener('click', function () { step(+b.dataset.step); }); });
      V.$('[data-hear]', edit).addEventListener('click', function () { hear(pick, pick + 1); });
      V.$('[data-close]', edit).addEventListener('click', function () { choose(-1); });
      V.$('[data-two]', edit).addEventListener('click', function () {
        var c = halves(meta.chords[pick]);
        meta.chords[pick] = two ? c[0] : c[0] + '|' + c[0];
        half = two ? 0 : 1;
        swap = null;
        S.save(meta); render(); renderEdit();
      });
      var sw = V.$('[data-swap]', edit);
      if (sw) sw.addEventListener('click', function () {
        meta.chords = meta.chords.map(function (c) { return c.split('|').map(function (x) { return x === swap.from ? swap.to : x; }).join('|'); });
        ui.toast('Changed every ' + V.chordText(swap.from) + ' to ' + V.chordText(swap.to) + '.');
        swap = null;
        S.save(meta); render(); renderEdit();
      });
    }
    function step(d) {
      var n = pick + d;
      while (list[n] && list[n].gap) n += d;
      if (!list[n]) return;
      choose(n);
      hear(n, n + 1);
    }
    function set(name) {
      if (pick < 0) return;
      var parts = meta.chords[pick].split('|'), from = parts[parts.length > 1 ? half : 0];
      parts[parts.length > 1 ? half : 0] = name;
      meta.chords[pick] = parts.join('|');
      meta.chordCheck = meta.chordCheck.filter(function (n) { return n !== pick; });
      var others = meta.chords.filter(function (c) { return c.split('|').indexOf(from) >= 0; }).length;
      swap = from !== name && from !== '-' && others ? { from: from, to: name, n: others } : null;
      S.save(meta); render(); renderEdit();
      hear(pick, pick + 1);
    }

    /* ----- the song, with the chords on top ----- */
    function time() { return startPos + A.ctx.currentTime - startAt; }
    function hear(from, to) {
      stop();
      A.ensure();
      V.piano.prepare(S.chordList(meta).reduce(function (all, c) { return all.concat(V.chordShape(c).keys, V.chordBass(c)); }, []));
      startPos = list[from].from;
      stopAt = list[to - 1].to;
      startAt = A.ctx.currentTime + 0.1;
      next = from;
      src = S.play(buf, startAt, startPos, S.gainFor(meta.loud, meta.volume), null);
      playBtn.textContent = 'Stop';
      timer = setInterval(tick, 25);
      tick();
      raf = requestAnimationFrame(show);
    }
    function tick() {
      if (time() >= stopAt) { stop(); return; }
      while (next < list.length && list[next].from < Math.min(stopAt, time() + 0.25) - 0.001) {
        var b = list[next], beat = (b.to - b.from) / 4;
        moves(meta.chords[next]).forEach(function (m) {
          V.chordShape(m.name).keys.concat(V.chordBass(m.name)).forEach(function (k) {
            sounding.push(V.piano.play(k, startAt + b.from + m.t * beat - startPos, 82, m.dur * beat * 0.96));
          });
        });
        next++;
      }
      if (sounding.length > 40) sounding = sounding.slice(-24);
    }
    function show() {
      var t = time();
      V.$$('.chord-bar', partsEl).forEach(function (el) { var b = list[+el.dataset.bar]; el.classList.toggle('now', t >= b.from && t < b.to); });
      raf = requestAnimationFrame(show);
    }
    function stop() {
      if (!src) return;
      src.stop(0.06);
      src = null;
      sounding.forEach(function (s) { s.stop(); });
      sounding = [];
      clearInterval(timer);
      cancelAnimationFrame(raf);
      playBtn.textContent = 'Play the song with these chords';
      V.$$('.chord-bar.now', partsEl).forEach(function (el) { el.classList.remove('now'); });
    }
    playBtn.addEventListener('click', function () {
      if (src) { stop(); return; }
      var from = pick >= 0 ? pick : 0;
      hear(from, list.length);
    });

    // Playing a chord on the piano fills it in.
    var offKey = V.input.onKey(function () {
      if (pick < 0) return;
      var on = {};
      Object.keys(V.input.held).forEach(function (n) { on[n % 12] = true; });
      var tones = Object.keys(on).map(Number);
      if (tones.length !== 3) return;
      tones.forEach(function (r) {
        if (!on[(r + 7) % 12]) return;
        var name = on[(r + 4) % 12] ? NAMES[r] : on[(r + 3) % 12] ? NAMES[r] + 'm' : null;
        if (name) set(name);
      });
    });

    V.$$('[data-done]', root).forEach(function (b) { b.addEventListener('click', function () { App.go('song', { key: meta.key }); }); });
    V.$('[data-again]', root).addEventListener('click', function (e) {
      var b = e.currentTarget;
      if (b.dataset.armed) { App.go('chords', { key: meta.key, again: true }); return; }
      b.dataset.armed = '1';
      b.textContent = 'This undoes your changes. Press again to start over';
    });
    ui.bindGo(root);
    render();
    return function () { stop(); offKey(); };
  }
})(window.V);
