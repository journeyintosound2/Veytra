'use strict';
/* The pads' own screens: connecting them, settings, and the Pad studio, where players build loops. */
(function (V) {
  var Screens = V.screens = V.screens || {}, esc = V.esc, P = V.pads;

  /* ---------- connection ---------- */
  function connectionHtml() {
    var I = V.input;
    if (I.state === 'unsupported') return '<p><strong>This browser can’t hear USB pads.</strong></p><p class="muted">Safari and iPads don’t support it. Open Veytra in Chrome or Edge on a Mac or Windows computer. You can still tap the pads on the screen here.</p>';
    if (I.state === 'denied') return '<p><strong>MIDI access was blocked.</strong></p><p class="muted">The browser remembers that choice. Select the icon just left of the web address, open the site settings, set MIDI devices to Allow, then reload this page.</p>';
    if (I.hasPads()) return '<p><strong>Connected.</strong> Veytra can hear:</p><ul class="devices">' + I.padDevices.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>';
    if (I.state === 'ready') return '<p><strong>No pads found yet.</strong></p><p class="muted">Check the USB cable, and that the keyboard is switched on. Leave this page open: as soon as the computer sees it, it shows up here by itself.</p>';
    return '';
  }
  function helpHtml(open) {
    return '<details class="piano-help"' + (open ? ' open' : '') + '><summary>Something’s not right</summary><ul>' +
      '<li><strong>One pad plays several notes, or nothing lights up.</strong> On a KeyLab, press the small round <strong>Pad</strong> button just left of the pads. The two under it, Chord Memory and Chord Transpose, make the pads do other things.</li>' +
      '<li><strong>You hear every tap twice.</strong> Close Analog Lab or any other music app, so that only Veytra is playing.</li>' +
      '<li><strong>The wrong pad lights up.</strong> The pads may have been set up differently before. Use Teach Veytra my pads.</li>' +
      '<li><strong>The keyboard isn’t found.</strong> Plug it straight into the computer, not through a hub, and try another USB cable. A KeyLab doesn’t need a driver.</li></ul></details>';
  }
  function connect(then) { V.input.connectMidi().then(function () { if (then) then(); }); }

  // Watches everything the pads send. Says what it heard, and helps when it isn't a pad it knows.
  function listen(root, each) {
    var out = V.$('.readout', root), strange = [];
    var offRaw = V.input.onRaw(function (e) {
      if (e.lane) { out.textContent = 'Pad ' + e.lane.slice(1) + ', ' + P.label(e.lane) + ', strength ' + e.vel; if (each) each(e); return; }
      strange = strange.filter(function (x) { return e.t - x < 40; }).concat(e.t);
      out.textContent = strange.length >= 3 ? 'That sent several notes at once. Press the round Pad button just left of the pads, then try again.'
        : 'Veytra heard something it doesn’t know as a pad (channel ' + (e.ch + 1) + ', note ' + e.note + '). If that was one of the 16 pads, use Teach Veytra my pads.';
    });
    var offHit = V.input.onHit(function (h) { if (h.source !== 'midi') { out.textContent = 'Pad ' + h.lane.slice(1) + ', ' + P.label(h.lane) + (h.source === 'keys' ? ' (computer keyboard)' : ' (on screen)'); } });
    return function () { offRaw(); offHit(); };
  }

  /* ---------- teaching: hit all sixteen in turn ---------- */
  function teach(root, done) {
    var box = V.$('.wizard', root), n = 1, map = {}, note = '', last = 0, off;
    var cells = {};
    V.$$('[data-pad]', root).forEach(function (b) { cells[b.dataset.pad] = b; });
    function clear() { Object.keys(cells).forEach(function (k) { cells[k].classList.remove('want'); }); }
    function stop() { if (off) off(); off = null; clear(); box.hidden = true; }
    function finish() {
      stop();
      if (Object.keys(map).length) { V.store.settings.padMap = map; V.store.saveSettings(); }
      done();
    }
    function ask() {
      if (n > 16) { finish(); return; }
      clear();
      cells['p' + n].classList.add('want');
      box.innerHTML = '<p class="wiz-step">Pad ' + n + ' of 16</p><p class="wiz-ask">Hit pad ' + n + '. ' + (n === 1 ? 'It’s the top left one.' : n % 4 === 1 ? 'Start of the next row down.' : 'Next one to the right.') + '</p>' +
        '<p class="wiz-note muted small" role="status">' + esc(note) + '</p><div class="row">' + (n > 1 ? '<button class="btn ghost" data-back-step>Back a step</button>' : '') + '<button class="btn ghost" data-cancel>Cancel</button></div>';
      var back = V.$('[data-back-step]', box);
      if (back) back.addEventListener('click', function () { n--; Object.keys(map).forEach(function (k) { if (map[k] === 'p' + n) delete map[k]; }); note = ''; ask(); });
      V.$('[data-cancel]', box).addEventListener('click', stop);
    }
    off = V.input.onRaw(function (e) {
      if (e.vel < 8 || e.t - last < 180) return;       // a light brush, or a neighbour shaken by the same hit
      last = e.t;
      var key = e.ch + ':' + e.note;
      if (map[key]) { note = 'That’s already pad ' + map[key].slice(1) + '. Try pad ' + n + ' again.'; ask(); return; }
      map[key] = 'p' + n;
      note = 'Got pad ' + n + '.';
      n++;
      ask();
    });
    box.hidden = false;
    ask();
    return stop;
  }

  V.padUi = {
    connectionHtml: connectionHtml,
    // The picture on a lesson page. It can be played.
    fig: function (l, used) {
      return '<div class="uses-fig pad-fig">' + P.gridHtml({ used: used, kit: P.kitById(l.kit) }) + '<p class="muted small">Try them here first. The coloured pads are the ones this lesson uses.</p></div>';
    },
    hint: function () {
      var I = V.input;
      if (I.hasPads()) return '';
      if (I.state === 'unsupported') return '<aside class="hint panel"><p><strong>This browser can’t hear USB pads.</strong> You can still play everything by tapping the pads on screen. To use your keyboard’s pads, open Veytra in Chrome or Edge on a computer.</p></aside>';
      if (!V.store.settings.padSetupDone) {
        return '<aside class="hint panel setup-card"><div><p><strong>Set up your pads</strong></p><p class="muted">Three quick steps: connect the keyboard, check each pad, and check the timing.</p></div>' +
          '<div class="row"><button class="btn primary" data-go="padsetup">Set up my pads</button><button class="link" data-skip-setup>Not now</button></div></aside>';
      }
      return '<aside class="hint panel"><p>Connect the keyboard to this computer with a USB cable, then press connect.</p><button class="btn" data-connect>Connect pads</button></aside>';
    },
    // The way in to the Pad studio, on the home screen.
    shelf: function () {
      var saved = V.store.loopsFor();
      return '<section class="world studio-shelf" style="--wc:#A06BFF"><div class="world-head"><div class="world-title"><span class="world-ico" aria-hidden="true">' + V.rewards.icon('spark') + '</span><div><h2>Pad studio</h2>' +
        '<p>No notes and no score. Four sound kits, and a looper to build your own track, one layer at a time.</p></div></div><button class="btn primary" data-go="studio">Open the studio</button></div>' +
        (saved.length ? '<ol class="pads">' + saved.slice(-3).reverse().map(function (x) {
          return '<li><button class="pad" data-loop-open="' + x.id + '"><span class="head">' + V.rewards.icon('note') + '</span><span class="pad-body"><span class="pad-title">' + esc(x.name) + '</span><span class="pad-skill">' + esc(P.kitById(x.kit).name) + ', ' + x.bpm + ' BPM</span></span></button></li>';
        }).join('') + '</ol>' : '') + '</section>';
    },
    bindShelf: function (root) {
      V.$$('[data-loop-open]', root).forEach(function (b) { b.addEventListener('click', function () { V.app.go('studio', { open: b.dataset.loopOpen }); }); });
    }
  };

  /* ---------- your pads: settings ---------- */
  Screens.pads = function (params) {
    var App = V.app, ui = V.ui, s = V.store.settings, root = document.getElementById('app'), offs = [], stopTeach = null;
    var msg = ui.applyCalibration(params && params.calibration, 'pads'), known = V.touch.known('pads');
    root.innerHTML = ui.header() + '<main class="wrap kit"><button class="back" data-go="home">All lessons</button><h1>Pads and settings</h1>' + ui.settingsTabs('pads') +
      '<div class="kit-grid"><section class="panel"><h2>Test your pads</h2><p class="muted">Hit any pad. The matching one lights up here.</p>' + P.gridHtml() + '<p class="readout" aria-live="polite">Waiting for a pad</p>' +
      '<div class="wizard" hidden></div><div class="row"><button class="btn" data-teach' + (V.input.hasPads() ? '' : ' disabled') + '>Teach Veytra my pads</button>' + (s.padMap ? '<button class="btn ghost" data-unteach>Use the standard layout</button>' : '') + '</div></section>' +
      '<section class="panel"><h2>Connection</h2><div class="conn">' + connectionHtml() + '</div>' +
      (V.input.midiSupported ? '<div class="row"><button class="btn primary" data-connect>' + (V.input.hasPads() ? 'Check again' : 'Connect pads') + '</button><button class="btn ghost" data-go="padsetup">Run the setup steps</button></div>' : '') + helpHtml(false) + '</section>' +
      '<section class="panel timing"><h2>Check my timing</h2><p class="muted">Tap the snare, pad 14, along with 16 clicks. Veytra measures any delay, then corrects for it.</p>' + (msg ? '<p class="cal-msg">' + esc(msg) + '</p>' : '') +
      '<button class="btn" data-cal>Check my timing</button><label class="slider"><span>Timing correction</span><input type="range" name="padLatencyMs" min="-80" max="150" value="' + s.padLatencyMs + '"><output>' + s.padLatencyMs + ' ms</output></label></section>' +
      '<section class="panel"><h2>Soft and loud</h2><p class="muted">' + (known ? 'Veytra knows how softly and how loudly this player taps.' : 'For lessons that score how hard you tap. Each player does this once.') + '</p><button class="btn" data-touch>' + (known ? 'Do it again' : 'Show my soft and loud') + '</button></section>' +
      '<section class="panel"><h2>No pads handy?</h2><p class="muted">On a computer keyboard, the block from 1 to 4 down to Z to V is laid out just like the pads. Hold Shift for a loud tap. Or tap the pads on the screen.</p></section></div></main>';
    ui.bindGo(root);
    ui.bindSettingsTabs(root);
    offs.push(P.bindGrid(root), listen(root), V.input.onStatus(function () {
      V.$('.conn', root).innerHTML = connectionHtml();
      V.$('[data-teach]', root).disabled = !V.input.hasPads();
    }));
    var c = V.$('[data-connect]', root), un = V.$('[data-unteach]', root);
    if (c) c.addEventListener('click', function () { connect(); });
    if (un) un.addEventListener('click', function () { s.padMap = null; V.store.saveSettings(); App.go('pads'); });
    V.$('[data-teach]', root).addEventListener('click', function () {
      if (stopTeach) stopTeach();
      stopTeach = teach(root, function () { ui.toast('Pads learnt. Hit each one to check it.'); App.go('pads'); });
    });
    V.$('[data-cal]', root).addEventListener('click', function () { V.audio.ensure(); App.go('play', { mode: 'calibrate', instrument: 'pads', bpm: 90, returnTo: 'pads' }); });
    V.$('[data-touch]', root).addEventListener('click', function () { App.go('touch', { instrument: 'pads', back: { screen: 'pads' } }); });
    V.$('input[name=padLatencyMs]', root).addEventListener('input', function (e) { s.padLatencyMs = +e.target.value; e.target.nextElementSibling.textContent = e.target.value + ' ms'; V.store.saveSettings(); });
    return function () { if (stopTeach) stopTeach(); offs.forEach(function (f) { f(); }); };
  };

  /* ---------- first-time setup ---------- */
  Screens.padsetup = function (params) {
    var App = V.app, ui = V.ui, s = V.store.settings, root = document.getElementById('app'), offs = [], stopTeach = null;
    var step = V.clamp((params && params.step) || 1, 1, 3), msg = step === 3 ? ui.applyCalibration(params && params.calibration, 'pads') : '', body;
    function done() { s.padSetupDone = true; V.store.saveSettings(); App.go('home'); }
    if (step === 1) {
      body = '<h2>Connect your keyboard</h2>' + (V.input.midiSupported ? '<ol class="steps"><li>Run a USB cable from the keyboard to this computer. A KeyLab doesn’t need a driver.</li><li>Close Analog Lab, or any other music app that’s open.</li>' +
        '<li><span>On a KeyLab, press the small round <strong>Pad</strong> button just left of the pads.</span></li><li>Press Connect pads. If the browser asks to use MIDI devices, choose Allow.</li></ol>' : '') +
        '<div class="conn setup-status" aria-live="polite">' + connectionHtml() + '</div><div class="row">' + (V.input.midiSupported ? '<button class="btn" data-connect>Connect pads</button><button class="btn primary" data-next>Next: check the pads</button>'
          : '<button class="btn primary" data-done>Carry on with the on-screen pads</button>') + '</div>';
    } else if (step === 2) {
      body = '<h2>Hit all sixteen pads</h2><p class="muted">Start top left and go along each row. Each one lights up here and gets a tick. You should hear a sound for each.</p>' + P.gridHtml() + '<p class="readout" aria-live="polite">Waiting for a pad</p>' +
        '<div class="wizard" hidden></div><div class="row"><button class="btn primary" data-next>They all light up correctly</button><button class="btn" data-teach>A pad lights the wrong one, or none</button></div>' + helpHtml(false);
    } else {
      body = '<h2>Check the timing</h2><p class="muted">There’s always a tiny delay between tapping a pad and the computer hearing it. Tap the snare, pad 14, along with 16 clicks, and Veytra corrects for it.</p>' + (msg ? '<p class="cal-msg">' + esc(msg) + '</p>' : '') +
        '<div class="row"><button class="btn' + (msg ? '' : ' primary') + '" data-cal>' + (msg ? 'Check it again' : 'Check my timing') + '</button><button class="btn' + (msg ? ' primary' : ' ghost') + '" data-done>' + (msg ? 'All done' : 'Skip this for now') + '</button></div>';
    }
    root.innerHTML = ui.header() + '<main class="wrap setup"><button class="back" data-go="home">All lessons</button><h1>Set up your pads</h1><ol class="setup-steps">' + ['Connect', 'Check the pads', 'Check the timing'].map(function (n, i) {
      return '<li class="' + (i + 1 === step ? 'now' : i + 1 < step ? 'done' : '') + '"><span>' + (i + 1) + '</span>' + n + '</li>';
    }).join('') + '</ol><section class="panel setup-panel">' + body + '</section>' + (step > 1 ? '<button class="link" data-prev>Back a step</button>' : '') + '<button class="link" data-skip>Skip setup</button></main>';
    ui.bindGo(root);
    V.$('[data-skip]', root).addEventListener('click', done);
    V.$$('[data-done]', root).forEach(function (b) { b.addEventListener('click', done); });
    var prev = V.$('[data-prev]', root), next = V.$('[data-next]', root), con = V.$('[data-connect]', root);
    if (prev) prev.addEventListener('click', function () { App.go('padsetup', { step: step - 1 }); });
    if (next) next.addEventListener('click', function () { App.go('padsetup', { step: step + 1 }); });
    if (con) {
      var refresh = function () {
        var here = V.input.hasPads();
        V.$('.setup-status', root).innerHTML = connectionHtml();
        next.disabled = !here;
        con.textContent = V.input.state === 'ready' ? 'Check again' : 'Connect pads';
        con.classList.toggle('primary', !here);
        next.classList.toggle('primary', here);
      };
      refresh();
      offs.push(V.input.onStatus(refresh));
      con.addEventListener('click', function () { V.audio.ensure(); connect(refresh); });
    }
    if (step === 2) {
      offs.push(P.bindGrid(root), listen(root, function (e) { V.input.learnPads(V.input.lastDevice); V.$('[data-pad="' + e.lane + '"]', root).classList.add('ticked'); }));
      V.$('[data-teach]', root).addEventListener('click', function () { if (stopTeach) stopTeach(); stopTeach = teach(root, function () { ui.toast('Pads learnt. Hit each one to check it.'); App.go('padsetup', { step: 2 }); }); });
    }
    if (step === 3) V.$('[data-cal]', root).addEventListener('click', function () { V.audio.ensure(); App.go('play', { mode: 'calibrate', instrument: 'pads', bpm: 90, returnTo: 'padsetup' }); });
    return function () { if (stopTeach) stopTeach(); offs.forEach(function (f) { f(); }); };
  };

  /* ====================================================================
     The Pad studio
     ==================================================================== */
  /*
   * The looper. A loop is a stack of layers, and a layer is a list of taps: {lane, t (beats from the
   * start of the loop), vel}. Recording goes round and round, and each time round is a new layer, so
   * Undo takes off the last thing played.
   */
  function Looper(start) {
    this.kit = start.kit; this.bpm = start.bpm; this.bars = start.bars; this.layers = start.layers;
    this.tidy = true; this.click = true;
    this.state = 'stopped';            // stopped | count | playing | recording
    this.base = 0; this.basePerf = 0;  // the beat it was at a known moment; beat 0 starts the loop
    this.sched = 0;
    this.change = V.emitter();
  }
  Looper.prototype = {
    len: function () { return this.bars * 4; },
    ms: function () { return 60000 / this.bpm; },
    beatAt: function (perf) { return this.base + (perf - this.basePerf) / this.ms(); },
    empty: function () { return !this.layers.some(function (l) { return l.length; }); },
    count: function () { return this.layers.filter(function (l) { return l.length; }).length; },
    // From here on every tap plays in full, including ones just recorded.
    settle: function () { this.layers.forEach(function (l) { l.forEach(function (e) { delete e.heard; }); }); },
    set: function (state) { this.state = state; this.change.emit(state); },

    play: function () {
      if (this.state !== 'stopped') return;
      V.audio.ensure();
      this.settle();
      this.base = 0; this.basePerf = performance.now() + 80; this.sched = 0;
      this.set('playing');
    },
    record: function () {
      if (this.state === 'recording') { this.set('playing'); return; }
      if (this.state === 'count') { this.stop(); return; }
      this.layers.push([]);
      if (this.state === 'playing') { this.pass = Math.floor(this.beatAt(performance.now()) / this.len()); this.set('recording'); return; }
      V.audio.ensure();
      this.settle();
      this.base = -4; this.basePerf = performance.now() + 80; this.sched = -4; this.pass = 0;
      this.set('count');
    },
    stop: function () { if (this.state !== 'stopped') { V.pads.hush(); this.trim(); this.set('stopped'); } },
    trim: function () { this.layers = this.layers.filter(function (l) { return l.length; }); },
    undo: function () {
      this.trim();
      this.layers.pop();
      if (this.state === 'recording') this.layers.push([]);
      this.change.emit(this.state);
    },
    clear: function () { this.layers = this.state === 'recording' ? [[]] : []; this.change.emit(this.state); },
    setBpm: function (bpm) {
      var now = performance.now();
      if (this.state !== 'stopped') { this.base = this.beatAt(now); this.basePerf = now; }
      this.bpm = bpm;
    },
    // A longer loop repeats what's there to fill the space. Returns false if a shorter one would lose something.
    setBars: function (bars) {
      var old = this.len(), len = bars * 4;
      if (len < old && this.layers.some(function (l) { return l.some(function (e) { return e.t >= len; }); })) return false;
      if (len > old) this.layers.forEach(function (l) { var first = l.slice(); for (var at = old; at < len; at += old) first.forEach(function (e) { l.push({ lane: e.lane, t: e.t + at, vel: e.vel }); }); });
      this.settle();
      if (this.state !== 'stopped') { var now = performance.now(), b = this.beatAt(now); this.base = b < 0 ? b : b % len; this.basePerf = now; this.sched = Math.ceil(this.base * 4) / 4; this.pass = 0; }
      this.bars = bars;
      this.change.emit(this.state);
      return true;
    },

    // A tap while recording. The player has already heard it, so it isn't played again until next time round.
    tap: function (h) {
      if (this.state !== 'recording' && this.state !== 'count') return;
      var beat = this.beatAt(h.t - (h.source === 'midi' ? V.store.settings.padLatencyMs || 0 : 0)), len = this.len();
      if (beat < -0.3) return;                       // still counting in
      if (this.tidy) beat = Math.round(beat * 4) / 4;
      beat = Math.max(0, beat);
      var layer = this.layers[this.layers.length - 1], t = beat % len;
      if (layer.some(function (e) { return e.lane === h.lane && Math.abs(e.t - t) < 0.02; })) return;
      layer.push({ lane: h.lane, t: t, vel: Math.max(20, Math.min(127, Math.round(h.vel))), heard: beat });
      this.change.emit(this.state);
    },

    // Called many times a second: plays whatever is due in the next moment.
    tick: function () {
      if (this.state === 'stopped') return;
      var A = V.audio, now = performance.now(), beat = this.beatAt(now), upTo = this.beatAt(now + 130), len = this.len(), self = this;
      if (!A.ctx) return;
      if (this.state === 'count' && beat >= -0.02) this.set('recording');
      if (this.state === 'recording' && beat >= 0) {
        var pass = Math.floor(beat / len);
        if (pass !== this.pass) { this.pass = pass; if (this.layers[this.layers.length - 1].length) this.layers.push([]); }
      }
      if (upTo <= this.sched) return;
      if (beat - this.sched > 1) this.sched = beat;      // the page was asleep, so skip what was missed
      var from = this.sched;
      function at(b) { return A.perfToCtx(self.basePerf + (b - self.base) * self.ms()); }
      for (var b = Math.ceil(from - 1e-9); b < upTo; b++) if (b < 0 || this.click) A.click(at(b), ((b % 4) + 4) % 4 === 0);
      var due = [];
      this.layers.forEach(function (l) {
        l.forEach(function (e) {
          if (e.t >= len) return;
          for (var k = Math.max(0, Math.floor(from / len)); k * len + e.t < upTo; k++) {
            var when = k * len + e.t;
            if (when < from || (e.heard != null && when < e.heard + len / 2)) continue;
            due.push({ when: when, e: e });
          }
        });
      });
      due.sort(function (x, y) { return x.when - y.when; }).forEach(function (d) { V.pads.play(d.e.lane, at(d.when), d.e.vel * 0.92, self.kit); if (self.onPlay) self.onPlay(d.e.lane, (d.when - beat) * self.ms()); });
      this.sched = upTo;
    }
  };
  V.Looper = Looper;

  // Loops to start from, so nobody faces an empty grid. Sixteen steps a bar.
  var STARTERS = {
    studio: { bpm: 92, beat: { p13: 'x-----x-x-------', p14: '----x-------x---', p15: 'x-x-x-x-x-x-x-x-' } },
    night: { bpm: 112, beat: { p13: 'x---x---x---x---', p9: '----x-------x---', p16: '--x---x---x---x-' } },
    dusty: { bpm: 78, beat: { p13: 'x------x--x-----', p14: '----x-------x---', p15: 'x-x-x-x-x-xxx-x-' } },
    arcade: { bpm: 126, beat: { p13: 'x---x---x---x---', p14: '----x-------x---', p15: '--x---x---x---xx' } }
  };
  function starter(kitId, bars) {
    var out = [], beat = STARTERS[kitId].beat;
    Object.keys(beat).forEach(function (lane) {
      for (var i = 0; i < 16 * bars; i++) if (beat[lane].charAt(i % 16) === 'x') out.push({ lane: lane, t: i / 4, vel: lane === 'p15' || lane === 'p16' ? (i % 4 ? 62 : 82) : 100 });
    });
    return out;
  }
  var IDEAS = [
    'Record a kick on every count. Next time round, add a clap on 2 and 4.',
    'Make a beat, then record one bass note at the start of each bar.',
    'Play the four chords from left to right, one a bar. Then add the bass pad below each one.',
    'Build something with only the bottom row.',
    'Record very soft hi-hats, then very loud claps.',
    'Leave count 4 empty. See how it feels when it comes round.',
    'Make a loop, then swap the sound kit and listen again.',
    'Take one layer off with Undo. Is it better without it?',
    'Try one long gap and one busy bit in the same loop.',
    'Turn off the click and see if your beat still holds together.'
  ];

  var draft = {};      // {playerId: the loop being worked on}, so leaving the page doesn't lose it

  // params: { open: id of a saved loop }
  Screens.studio = function (params) {
    var App = V.app, ui = V.ui, root = document.getElementById('app'), who = V.store.activeId, offs = [], raf = 0, timer = 0;
    if (!V.store.active()) return App.go('profiles');
    var saved = params && params.open ? V.store.loopsFor().find(function (x) { return x.id === params.open; }) : null;
    var from = saved ? fromSaved(saved) : draft[who] || { kit: P.KITS[0], bpm: 92, bars: 2, layers: [], name: '', id: null };
    var L = new Looper(from), name = from.name || '', id = from.id || null, idea = Math.floor(Math.random() * IDEAS.length);
    var played = 0, lastTap = 0, lastTick = performance.now(), flashes = [];
    P.use(L.kit.id);

    function fromSaved(x) { return { kit: P.kitById(x.kit), bpm: x.bpm, bars: x.bars, name: x.name, id: x.id, layers: x.layers.map(function (l) { return l.map(function (e) { return { lane: e[0], t: e[1], vel: e[2] }; }); }) }; }

    root.innerHTML = ui.header() + '<main class="wrap studio"><button class="back" data-go="home">All lessons</button>' +
      '<div class="studio-head"><h1>Pad studio</h1><p class="muted">Play whatever you like. When you find something good, record it and build on top.</p></div>' +
      '<section class="studio-desk board"><div class="studio-pads"></div>' +
      '<div class="studio-side"><div class="transport">' +
      '<button class="btn rec" data-rec aria-pressed="false"><i aria-hidden="true"></i><span>Record</span></button><button class="btn" data-play>Play</button>' +
      '<button class="btn" data-undo>Undo layer</button><button class="btn" data-clear>Clear</button></div>' +
      '<div class="tape"><div class="tape-count" hidden></div><div class="tape-rows"></div><i class="tape-head" aria-hidden="true"></i></div>' +
      '<p class="tape-say" role="status"></p>' +
      '<div class="studio-opts"><div class="tempo"><label for="loop-bpm">Speed</label><input type="range" id="loop-bpm" min="60" max="150" value="' + L.bpm + '"><output>' + L.bpm + ' BPM</output></div>' +
      '<fieldset class="seg"><legend>Loop length</legend><div class="seg-opts">' + [1, 2, 4].map(function (n) { return '<label><input type="radio" name="bars" value="' + n + '"' + (n === L.bars ? ' checked' : '') + '><span>' + n + (n === 1 ? ' bar' : ' bars') + '</span></label>'; }).join('') + '</div></fieldset>' +
      '<label class="check"><input type="checkbox" name="tidy" checked><span>Tidy my timing</span></label><label class="check"><input type="checkbox" name="click" checked><span>Click</span></label></div></div></section>' +
      '<section class="panel"><h2>Sound kit</h2><div class="levels kits" role="radiogroup" aria-label="Sound kit">' + P.KITS.map(function (k) {
        return '<button class="level" role="radio" data-kit="' + k.id + '"><strong>' + k.name + '</strong><span class="muted small">' + k.blurb + '. Chords: ' + k.chords.map(function (c) { return c[0]; }).join(', ') + '</span></button>';
      }).join('') + '</div><div class="row"><button class="btn" data-starter>Give me a beat to play over</button></div></section>' +
      '<div class="studio-foot"><section class="panel"><h2>Try this</h2><p class="idea"></p><button class="btn ghost" data-idea>Another idea</button></section>' +
      '<section class="panel"><h2>Your loops</h2><form class="save-loop"><label class="field"><span>Name</span><input name="loop" maxlength="24" autocomplete="off" value="' + esc(name) + '" placeholder="My loop"></label><button class="btn primary" type="submit">Save</button></form><ul class="loop-list"></ul></section></div></main>';
    ui.bindGo(root);

    var gridEl = V.$('.studio-pads', root), els = {}, offGrid = null;
    function drawGrid() {
      if (offGrid) offGrid();
      gridEl.innerHTML = P.gridHtml({ kit: L.kit });
      els = {};
      V.$$('[data-pad]', gridEl).forEach(function (b) { els[b.dataset.pad] = b; });
      offGrid = P.bindGrid(gridEl);
      V.$$('[data-kit]', root).forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.kit === L.kit.id)); });
    }
    var rows = V.$('.tape-rows', root), say = V.$('.tape-say', root), recBtn = V.$('[data-rec]', root), playBtn = V.$('[data-play]', root), head = V.$('.tape-head', root), countEl = V.$('.tape-count', root);
    // One line for each pad in the loop, with a mark for every tap.
    function drawTape() {
      var len = L.len(), by = {}, last = L.layers.length - 1;
      L.layers.forEach(function (l, i) { l.forEach(function (e) { if (e.t < len) (by[e.lane] = by[e.lane] || []).push({ e: e, fresh: L.state === 'recording' && i === last }); }); });
      rows.style.setProperty('--beats', len);
      rows.innerHTML = V.PAD_LANES.filter(function (l) { return by[l]; }).map(function (lane) {
        return '<div class="tape-row" style="--c:' + V.LANE[lane].color + '"><b>' + esc(P.label(lane, L.kit)) + '</b><div>' + by[lane].map(function (x) {
          return '<i class="' + (x.fresh ? 'fresh' : '') + '" style="left:' + (100 * x.e.t / len).toFixed(2) + '%;opacity:' + (0.45 + 0.55 * x.e.vel / 127).toFixed(2) + '"></i>';
        }).join('') + '</div></div>';
      }).join('');
      var n = L.count();
      say.textContent = L.state === 'count' ? 'Get ready. Recording starts after four clicks.' : L.state === 'recording' ? 'Recording. Every time round is a new layer.'
        : n ? n + ' layer' + (n === 1 ? '' : 's') + '. Press Record to add another.' : 'Nothing recorded yet. Press Record, wait for four clicks, then play.';
    }
    function drawState() {
      var rec = L.state === 'recording' || L.state === 'count';
      recBtn.setAttribute('aria-pressed', String(rec));
      V.$('span', recBtn).textContent = rec ? 'Stop recording' : 'Record';
      playBtn.textContent = L.state === 'stopped' ? 'Play' : 'Stop';
      playBtn.disabled = L.state === 'stopped' && L.empty();
      V.$('[data-undo]', root).disabled = V.$('[data-clear]', root).disabled = L.empty();
      head.hidden = L.state === 'stopped';
      if (L.state !== 'count') countEl.hidden = true;
      drawTape();
    }
    function drawLoops() {
      var list = V.store.loopsFor();
      V.$('.loop-list', root).innerHTML = list.length ? list.slice().reverse().map(function (x) {
        return '<li><button class="lesson-row" data-open="' + x.id + '" style="--wc:#A06BFF"><span class="lr-title">' + esc(x.name) + '</span><span class="muted small">' + esc(P.kitById(x.kit).name) + ', ' + x.bpm + ' BPM</span></button><button class="link" data-del="' + x.id + '" aria-label="Delete ' + esc(x.name) + '">Delete</button></li>';
      }).join('') : '<li class="muted small">Saved loops appear here. They stay in this browser, and go into your backup.</li>';
      V.$$('[data-open]', root).forEach(function (b) { b.addEventListener('click', function () { draft[who] = null; dropDraft = true; App.go('studio', { open: b.dataset.open }); }); });
      V.$$('[data-del]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; setTimeout(function () { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Delete'; } }, 3000); return; }
          V.store.removeLoop(b.dataset.del);
          if (id === b.dataset.del) id = null;
          drawLoops();
        });
      });
    }
    var dropDraft = false;
    function showIdea() { V.$('.idea', root).textContent = IDEAS[idea % IDEAS.length]; }
    function setSpeed(v) { L.setBpm(v); V.$('#loop-bpm', root).value = v; V.$('.studio-opts output', root).textContent = v + ' BPM'; }

    recBtn.addEventListener('click', function () { L.record(); });
    playBtn.addEventListener('click', function () { if (L.state === 'stopped') L.play(); else L.stop(); });
    V.$('[data-undo]', root).addEventListener('click', function () { L.undo(); if (L.empty() && L.state === 'playing') L.stop(); });
    V.$('[data-clear]', root).addEventListener('click', function () { L.clear(); id = null; if (L.state === 'playing') L.stop(); });
    V.$('#loop-bpm', root).addEventListener('input', function (e) { setSpeed(+e.target.value); });
    V.$$('input[name=bars]', root).forEach(function (r) {
      r.addEventListener('change', function () {
        if (L.setBars(+r.value)) return;
        V.$('input[name=bars][value="' + L.bars + '"]', root).checked = true;
        ui.toast('There’s music past that point. Clear the loop to make it shorter.');
      });
    });
    V.$('input[name=tidy]', root).addEventListener('change', function (e) { L.tidy = e.target.checked; });
    V.$('input[name=click]', root).addEventListener('change', function (e) { L.click = e.target.checked; });
    V.$$('[data-kit]', root).forEach(function (b) { b.addEventListener('click', function () { P.hush(); L.kit = P.use(b.dataset.kit); drawGrid(); drawTape(); }); });
    V.$('[data-starter]', root).addEventListener('click', function () {
      if (L.state === 'count' || L.state === 'recording') L.stop();
      if (L.empty()) setSpeed(STARTERS[L.kit.id].bpm);
      L.trim();
      L.layers.push(starter(L.kit.id, L.bars));
      if (L.state === 'stopped') L.play(); else drawState();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    V.$('[data-idea]', root).addEventListener('click', function () { idea++; showIdea(); });
    V.$('.save-loop', root).addEventListener('submit', function (e) {
      e.preventDefault();
      if (L.empty()) { ui.toast('Record something first, then save it.'); return; }
      var typed = V.$('input[name=loop]', root).value.trim(), before = V.store.loopsFor();
      var old = before.find(function (x) { return x.id === id; });
      // The same loop under a new name is a new loop, so nothing gets written over by surprise.
      if (old && typed && typed !== old.name) id = null;
      name = typed || (old ? old.name : 'Loop ' + (before.length + 1));
      id = V.store.saveLoop({ id: id, name: name, kit: L.kit.id, bpm: L.bpm, bars: L.bars, layers: L.layers.filter(function (l) { return l.length; }).map(function (l) { return l.map(function (x) { return [x.lane, Math.floor(x.t * 1000) / 1000, x.vel]; }); }) });
      if (!id) { ui.toast('That’s 30 loops, which is as many as fit. Delete one first.'); return; }
      V.$('input[name=loop]', root).value = name;
      drawLoops();
      var news = V.rewards.check();
      ui.toast(news.badges.length ? 'Saved. New badge: ' + news.badges[0].name : 'Saved “' + name + '”.');
    });

    offs.push(L.change.on(drawState));
    offs.push(V.input.onHit(function (h) { lastTap = performance.now(); L.tap(h); }));
    L.onPlay = function (lane, inMs) { flashes.push({ lane: lane, at: performance.now() + inMs }); };
    timer = setInterval(function () { L.tick(); }, 25);
    function frame() {
      var now = performance.now();
      if (now - lastTap < 8000 && lastTap) played += Math.min(100, now - lastTick);
      lastTick = now;
      if (L.state !== 'stopped') {
        var beat = L.beatAt(now), len = L.len();
        head.style.setProperty('--at', beat < 0 ? 0 : ((beat % len) / len).toFixed(4));
        if (L.state === 'count') { countEl.hidden = false; countEl.textContent = V.clamp(Math.floor(beat) + 5, 1, 4); }
      }
      flashes = flashes.filter(function (f) { if (f.at > now) return true; if (els[f.lane]) P.flash(els[f.lane]); return false; });
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    function onVis() { if (document.hidden) L.stop(); }
    document.addEventListener('visibilitychange', onVis);
    drawGrid(); drawState(); drawLoops(); showIdea();
    App.looper = L;

    return function () {
      clearInterval(timer);
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      L.stop();
      offs.forEach(function (f) { f(); });
      if (offGrid) offGrid();
      App.looper = null;
      if (!dropDraft) draft[who] = { kit: L.kit, bpm: L.bpm, bars: L.bars, layers: L.layers, name: name, id: id };
      // Time spent playing here is practice, like anything else.
      if (played > 10000 && V.store.activeId === who) {
        V.store.recordResult('pads-studio', { mode: 'free', bpm: L.bpm, acc: 0, stars: 0, seconds: played / 1000, maxCombo: 0, loops: [] });
        if (V.rewards.check().goal) ui.toast('That’s today’s practice goal done.');
      }
    };
  };
})(window.V);
