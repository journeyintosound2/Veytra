'use strict';
/*
 * How a note is played, not just when: loud or soft, and an open or closed hi-hat.
 *
 * People hit very differently, and kits send very different numbers, so Veytra asks each player
 * for a few soft notes and a few loud ones and draws the line between them. The hi-hat check finds
 * out whether the kit says anything different when the pedal is up.
 */
(function (V) {
  var Screens = V.screens = V.screens || {};
  var ENOUGH = 14;          // soft and loud must be at least this far apart to be told apart
  // Used until the player has done the check. MIDI strength runs from 1 to 127.
  var USUAL = { drums: { soft: 45, loud: 110 }, piano: { soft: 40, loud: 95 }, pads: { soft: 45, loud: 105 } };

  function touchOf(instrument) { return V.store.rewardsFor().touch[instrument] || null; }
  function lineFor(instrument) {
    var t = touchOf(instrument) || USUAL[instrument];
    return t.loud - t.soft < ENOUGH ? null : t.soft + (t.loud - t.soft) * 0.55;
  }

  var T = V.touch = {
    // true, false, or null when there's no way to tell.
    isLoud: function (h, instrument) {
      if (h.source === 'keys') return !!h.shift;
      if (h.source !== 'midi') return null;
      var line = lineFor(USUAL[instrument] ? instrument : 'drums');
      return line == null ? null : h.vel >= line;
    },
    known: function (instrument) { return !!touchOf(instrument); },
    canTell: function (instrument) { return lineFor(instrument) != null; },
    // Has the hi-hat check found that this kit can tell open from closed?
    hatReady: function () { var h = V.store.settings.hat; return !!(h && (h.way === 'note' || h.way === 'pedal')); },
    hearsHat: function (h) { return h.source === 'keys' || (h.source === 'midi' && this.hatReady()); },
    uses: function (lesson) {
      var out = { dyn: false, hat: false };
      Object.keys(lesson.patterns).forEach(function (k) {
        var p = lesson.patterns[k];
        if (p.notes) { if (p.notes.some(function (n) { return n.dyn; })) out.dyn = true; return; }
        Object.keys(p).forEach(function (lane) { if (/[Xs]/.test(p[lane])) out.dyn = true; });
      });
      out.hat = !!(lesson.hats || (lesson.world && lesson.world.needs === 'hat'));
      return out;
    }
  };

  function mean(list) { return list.reduce(function (t, x) { return t + x; }, 0) / list.length; }
  // The middle of a few numbers, so one stray hit doesn't move it.
  function middle(list) { var s = list.slice().sort(function (a, b) { return a - b; }); return mean(s.slice(1, -1)); }

  /* ---------- soft and loud ---------- */
  // params: {instrument, back: {screen, params}}
  Screens.touch = function (params) {
    var App = V.app, ui = V.ui, root = document.getElementById('app');
    var who = params.instrument || V.instrument(), piano = who === 'piano', pads = who === 'pads';
    var NEED = 5, got = { soft: [], loud: [] }, step = 'soft', off;
    var thing = piano ? 'middle C, or any one key' : pads ? 'any one pad' : 'the snare';

    function leave() { var b = params.back || { screen: pads ? 'pads' : piano ? 'piano' : 'kit' }; App.go(b.screen, b.params); }
    root.innerHTML = ui.header() + '<main class="wrap setup"><button class="back" data-leave>Back</button><h1>Soft and loud</h1>' +
      '<section class="panel setup-panel touch-panel"></section></main>';
    var panel = V.$('.touch-panel', root);

    function ask() {
      var soft = step === 'soft';
      panel.innerHTML = '<h2>' + (soft ? '1. Play ' + thing + ' softly, ' + NEED + ' times' : '2. Now play it loudly, ' + NEED + ' times') + '</h2>' +
        '<p class="muted">' + (soft ? 'As quiet as you can while still making a clear sound. Leave a little gap between each one.'
          : piano ? 'Strong and full, from the weight of your arm. No need to thump.' : pads ? 'A good firm tap, straight down in the middle. No need to thump.' : 'A good strong hit, straight down in the middle. No need to go wild.') + '</p>' +
        '<div class="touch-meter" aria-hidden="true"><i></i></div>' +
        '<ol class="touch-dots" aria-label="Hits so far">' + got[step].concat(Array(NEED - got[step].length).fill(null)).map(function (v) { return '<li class="' + (v == null ? '' : 'on') + '"></li>'; }).join('') + '</ol>' +
        '<p class="readout" role="status">' + (got[step].length ? NEED - got[step].length + ' more' : 'Waiting for the first one') + '</p>';
    }
    function heard(vel) {
      if (step === 'done') return;
      got[step].push(vel);
      if (got[step].length >= NEED) {
        if (step === 'soft') step = 'loud';
        else { step = 'done'; finish(); return; }
      }
      ask();
      var bar = V.$('.touch-meter i', panel);
      bar.style.transition = 'none';
      bar.style.width = Math.round(100 * vel / 127) + '%';
      requestAnimationFrame(function () { bar.style.transition = ''; bar.style.width = '0'; });
    }
    function finish() {
      var soft = middle(got.soft), loud = middle(got.loud);
      var wrongWay = loud < soft - 5, flat = !wrongWay && loud - soft < ENOUGH;
      if (!wrongWay) { V.store.rewardsFor().touch[who] = { soft: Math.round(soft), loud: Math.round(Math.max(loud, 1)) }; V.store.saveRewards(); }
      panel.innerHTML = (wrongWay ? '<h2>Those came out the other way round</h2><p class="muted">The soft ones were louder than the loud ones. Have another go.</p>'
        : flat ? '<h2>Those sounded about the same</h2><p class="muted">Try again with a bigger difference. If it keeps happening, ' + (piano ? 'the piano’s touch may be set to Fixed. Turn touch response on in its settings.' : pads ? 'the pads may be set to one fixed strength. That’s fine: the lessons still work, and only your timing is scored.' : 'the drum module may not be sending how hard you hit. That’s fine: the lessons still work, and only your timing is scored.') + '</p>'
          : '<h2>Got it</h2><p class="muted">Veytra can tell your soft notes from your loud ones.</p>') +
        '<div class="touch-scale" aria-hidden="true"><span style="left:' + (100 * soft / 127).toFixed(1) + '%">Soft</span><span class="loud" style="left:' + (100 * loud / 127).toFixed(1) + '%">Loud</span></div>' +
        '<div class="row">' + (wrongWay || flat ? '<button class="btn primary" data-redo>Try again</button><button class="btn" data-leave2>Carry on</button>' : '<button class="btn primary" data-leave2>Done</button><button class="btn ghost" data-redo>Do it again</button>') + '</div>';
      V.$('[data-redo]', panel).addEventListener('click', function () { got = { soft: [], loud: [] }; step = 'soft'; ask(); });
      V.$('[data-leave2]', panel).addEventListener('click', leave);
    }
    ask();
    V.input.setMode(who);
    off = piano ? V.input.onKey(function (k) { if (k.down && k.source === 'midi') heard(k.vel); })
      : V.input.onHit(function (h) { if (h.source === 'midi' && (pads || h.lane === 'snare')) heard(h.vel); });
    ui.bindGo(root);
    V.$('[data-leave]', root).addEventListener('click', leave);
    return off;
  };

  /* ---------- the hi-hat pedal ---------- */
  // Works out a kit's way of saying "open" from hits with the pedal up and hits with it down.
  // up and down: [{note, pedal (0-127, or null if the kit doesn't say)}]
  T.readHat = function (up, down) {
    function notes(list) { return list.map(function (h) { return h.note; }).filter(function (n, i, a) { return a.indexOf(n) === i; }); }
    var a = notes(up), b = notes(down);
    if (!a.some(function (n) { return b.indexOf(n) >= 0; })) return { way: 'note', open: a, closed: b };
    function pos(list) { return list.map(function (h) { return h.pedal; }).filter(function (v) { return v != null; }); }
    var pa = pos(up), pb = pos(down);
    if (pa.length && pb.length) {
      var x = mean(pa), y = mean(pb);
      // Every hit has to fall on its own side of the line, or it isn't reliable enough to score.
      if (Math.abs(x - y) >= 30) {
        var at = (x + y) / 2, above = x > y;
        if (pa.every(function (v) { return (v > at) === above; }) && pb.every(function (v) { return (v > at) !== above; })) return { way: 'pedal', at: Math.round(at), openAbove: above };
      }
    }
    return { way: 'none' };
  };

  // params: {back: {screen, params}}
  Screens.hatcheck = function (params) {
    var App = V.app, ui = V.ui, root = document.getElementById('app');
    var NEED = 4, up = [], down = [], step = 'down';
    function leave() { var b = params.back || { screen: 'kit' }; App.go(b.screen, b.params); }
    root.innerHTML = ui.header() + '<main class="wrap setup"><button class="back" data-leave>Back</button><h1>Hi-hat check</h1>' +
      '<section class="panel setup-panel touch-panel"></section></main>';
    var panel = V.$('.touch-panel', root);

    function ask() {
      var list = step === 'down' ? down : up;
      panel.innerHTML = '<h2>' + (step === 'down' ? '1. Hold the hi-hat pedal down, and hit the hi-hat ' + NEED + ' times' : '2. Now take your foot right off the pedal, and hit it ' + NEED + ' times') + '</h2>' +
        '<p class="muted">' + (step === 'down' ? 'The hi-hat pedal is the one under your left foot. Keep it pressed the whole time.' : 'On a real kit, this is the longer, splashier sound.') + '</p>' + hatPic(step === 'up') +
        '<ol class="touch-dots" aria-label="Hits so far">' + list.concat(Array(NEED - list.length).fill(null)).map(function (v) { return '<li class="' + (v == null ? '' : 'on') + '"></li>'; }).join('') + '</ol>' +
        '<div class="row"><button class="btn ghost" data-none>My kit has no hi-hat pedal</button></div>';
      V.$('[data-none]', panel).addEventListener('click', function () { save({ way: 'none' }); });
    }
    function save(found) {
      step = 'done';
      V.store.settings.hat = found;
      V.store.saveSettings();
      var can = T.hatReady(), names = V.COURSES.drums.worlds.filter(function (w) { return w.needs === 'hat'; })[0];
      panel.innerHTML = (can ? '<h2>Your kit can tell them apart</h2><p class="muted">Veytra now hears open and closed hi-hats, so “' + V.esc(names.title) + '” has joined your lessons.</p>'
        : '<h2>Your kit sounds the same either way</h2><p class="muted">Veytra can’t hear whether the pedal is up or down, so it won’t show lessons that depend on it. Nothing else changes.</p>') +
        '<div class="row"><button class="btn primary" data-leave2>Done</button><button class="btn ghost" data-redo>Check again</button></div>';
      V.$('[data-redo]', panel).addEventListener('click', function () { up = []; down = []; step = 'down'; ask(); });
      V.$('[data-leave2]', panel).addEventListener('click', leave);
    }
    var off = V.input.onRaw(function (e) {
      if (step === 'done' || V.input.isPedalNote(e.note)) return;
      // Anything already known as another drum is a stray hit.
      if (e.lane && e.lane !== 'hihat') return;
      (step === 'down' ? down : up).push({ note: e.note, pedal: V.input.pedalPos });
      if (step === 'down') { if (down.length >= NEED) step = 'up'; ask(); return; }
      if (up.length < NEED) { ask(); return; }
      var found = T.readHat(up, down);
      // An open hi-hat on a note the map doesn't know yet still has to light the hi-hat.
      if (found.way === 'note') found.open.concat(found.closed).forEach(function (n) { if (V.input.laneForNote(n) !== 'hihat') V.input.assign(n, 'hihat'); });
      save(found);
    });
    ask();
    ui.bindGo(root);
    V.$('[data-leave]', root).addEventListener('click', leave);
    return off;
  };
  function hatPic(open) {
    var gap = open ? 16 : 2, foot = open ? -14 : 0;
    return '<svg class="hat-pic" viewBox="0 0 200 150" role="img" aria-label="' + (open ? 'Foot off the pedal, cymbals apart' : 'Foot on the pedal, cymbals together') + '">' +
      '<path d="M100 14v104" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M36 ' + (52 - gap) + 'q64-20 128 0z" fill="#FFD23F" stroke="#b45309" stroke-width="2"/>' +
      '<path d="M36 ' + (54 + gap / 3) + 'q64 20 128 0z" fill="#FFD23F" stroke="#b45309" stroke-width="2"/>' +
      '<path d="M70 132h60" stroke="#475569" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M78 122l48 ' + (open ? -14 : 0) + '" stroke="#475569" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M82 ' + (114 + foot) + 'q-2-18 6-22h12q0 12 24 16 8 2 6 8z" fill="#2563eb"/></svg>';
  }
})(window.V);
