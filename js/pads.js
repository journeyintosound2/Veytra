'use strict';
/*
 * The pads: sixteen of them, four by four, as on an Arturia KeyLab and many other keyboards.
 * This file has their sounds, the picture of them, and the game engine for pad lessons.
 *
 * Pads are numbered as they are printed on the KeyLab: 1 is top left and 16 is bottom right.
 * Every sound kit is laid out the same way, so what a player learns on one works on them all:
 *
 *   chord 1  chord 2  chord 3  chord 4      pads 1 to 4
 *   bass 1   bass 2   bass 3   bass 4       pads 5 to 8, each one the root of the chord above it
 *   clap     tom      shaker   crash        pads 9 to 12
 *   kick     snare    hi-hat   open hat     pads 13 to 16, one under each of four fingers
 *
 * Pads make no sound of their own, so Veytra always plays them. The names, colours and computer
 * keys are in core.js, with the drums'.
 */
(function (V) {
  var A = V.audio;

  // chords: [name, notes]. The bass notes go with them, one for one.
  var KITS = [
    { id: 'studio', name: 'Studio', blurb: 'Real drums, round bass, electric piano',
      chords: [['C', [60, 64, 67]], ['G', [59, 62, 67]], ['Am', [57, 60, 64]], ['F', [57, 60, 65]]], bass: [36, 43, 45, 41] },
    { id: 'night', name: 'Night drive', blurb: 'Deep kick, crisp claps, wide synths',
      chords: [['Am', [57, 60, 64]], ['F', [57, 60, 65]], ['C', [55, 60, 64]], ['G', [55, 59, 62]]], bass: [45, 41, 36, 43],
      kick: [118, 42, 0.62, 0.12], snare: [1900, 0.2, 185, 0.4], hat: [9000, 0.045], tom: [170, 0.45], crash: 1.5 },
    { id: 'dusty', name: 'Dusty tape', blurb: 'Soft, warm and slow',
      chords: [['Dm7', [57, 60, 62, 65]], ['G7', [55, 59, 62, 65]], ['Cmaj7', [55, 59, 60, 64]], ['Am7', [55, 57, 60, 64]]], bass: [38, 43, 36, 45],
      kick: [105, 50, 0.24, 0.03], snare: [1100, 0.12, 240, 0.5], hat: [5600, 0.05], tom: [140, 0.3], crash: 0.9 },
    { id: 'arcade', name: 'Arcade', blurb: 'Bleeps, zaps and square waves',
      chords: [['Em', [64, 67, 71]], ['C', [60, 64, 67]], ['G', [62, 67, 71]], ['D', [62, 66, 69]]], bass: [40, 36, 43, 38],
      kick: [320, 40, 0.2, 0.05], snare: [3000, 0.1, 420, 0.25], hat: [7000, 0.03], tom: [420, 0.22], crash: 0.7 }
  ];
  var PART = {};       // lane -> what it is
  ['chord', 'chord', 'chord', 'chord', 'bass', 'bass', 'bass', 'bass', 'clap', 'tom', 'shaker', 'crash', 'kick', 'snare', 'hat', 'open'].forEach(function (what, i) {
    PART['p' + (i + 1)] = { what: what, n: i % 4 };
  });

  /* ---------- sounds ---------- */
  var ringing = {};    // {group: gain}: a new chord stops the last one, and so on
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // A volume for one hit. A group's next hit fades this one out.
  function voice(c, t, level, group) {
    var g = c.createGain();
    g.gain.setValueAtTime(level, t);
    g.connect(A.buses.drums);
    if (group) {
      var old = ringing[group];
      if (old) { old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(0, t, 0.012); }
      ringing[group] = g;
    }
    return g;
  }
  function sweep(c, out, t, type, from, to, peak, secs) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + secs * 0.5);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + secs + 0.03);
  }
  function clap(out, t, v) {
    // Three quick bursts and a tail: a few people clapping not quite together.
    [0, 0.011, 0.023].forEach(function (late) { A.noiseHit(out, t + late, 0.5 * v, 0.018, 'bandpass', 1500, 1.1); });
    A.noiseHit(out, t + 0.032, 0.55 * v, 0.16, 'bandpass', 1300, 0.9);
  }
  // The band's instruments (band.js), played through this hit's own volume.
  function player(g) {
    var b = Object.create(V.band);
    b.out = g;
    return b;
  }

  function sound(kit, lane, t, v) {
    var c = A.ctx, p = PART[lane], crisp = 0.35 + 0.65 * v;
    switch (p.what) {
      case 'chord':
        V.band.ensure();
        var notes = kit.chords[p.n][1], b = player(voice(c, t, 1.25 * crisp, 'chord'));
        if (kit.id === 'night') { b.pad(t, notes, 1.5, 0.05); b.organ(t, notes, 0.18, 0.035); }
        else if (kit.id === 'arcade') [0, 1, 2, 3, 4, 5].forEach(function (i) { b.lead(t + i * 0.085, notes[i % 3] + (i > 2 ? 12 : 0), 0.13, 0.11); });
        else b.keys(t, notes, kit.id === 'dusty' ? 2.6 : 2, kit.id === 'dusty' ? 0.085 : 0.1);
        return;
      case 'bass':
        V.band.ensure();
        player(voice(c, t, 0.62 * crisp, 'bass')).bass(t, kit.bass[p.n], kit.id === 'arcade' ? 0.35 : 0.85, 0.5);
        return;
      case 'clap': clap(voice(c, t, 2 * crisp), t, 1); return;
      case 'shaker': A.noiseHit(voice(c, t, crisp), t, 0.3, 0.07, 'highpass', 6200); return;
    }
    if (kit.id === 'studio') {
      A.drum({ kick: 'kick', snare: 'snare', hat: 'hihat', open: 'hihat', tom: 'tom2', crash: 'crash' }[p.what], t, v * 127, p.what === 'open');
      return;
    }
    var out = voice(c, t, crisp, p.what === 'hat' || p.what === 'open' ? 'hat' : null), square = kit.id === 'arcade' ? 'square' : 'sine';
    if (p.what === 'kick') { sweep(c, out, t, square === 'square' ? 'triangle' : 'sine', kit.kick[0], kit.kick[1], 0.95, kit.kick[2]); A.noiseHit(out, t, kit.kick[3], 0.012, 'highpass', 2500); }
    if (p.what === 'snare') { A.noiseHit(out, t, 0.55, kit.snare[1], 'highpass', kit.snare[0]); sweep(c, out, t, 'triangle', kit.snare[2], kit.snare[2] * 0.7, kit.snare[3], 0.12); }
    if (p.what === 'hat') A.noiseHit(out, t, 0.3, kit.hat[1], 'highpass', kit.hat[0]);
    if (p.what === 'open') A.noiseHit(out, t, 0.28, 0.34, 'highpass', kit.hat[0] * 0.9);
    if (p.what === 'tom') sweep(c, out, t, square, kit.tom[0], kit.tom[0] * 0.5, square === 'square' ? 0.3 : 0.8, kit.tom[1]);
    if (p.what === 'crash') { A.noiseHit(out, t, 0.26, kit.crash, 'highpass', 4600); A.noiseHit(out, t, 0.14, kit.crash * 0.5, 'bandpass', 3100, 0.8); }
  }

  var P = V.pads = {
    KITS: KITS,
    kit: KITS[0],                  // the one being played now
    kitById: function (id) { return KITS.find(function (k) { return k.id === id; }) || KITS[0]; },
    use: function (id) { this.kit = this.kitById(id); return this.kit; },
    // when: audio-clock time, or null for now. vel: 1 to 127.
    play: function (lane, when, vel, kit) {
      var c = A.ensure();
      if (!c || !PART[lane]) return;
      sound(kit || this.kit, lane, Math.max(when == null ? c.currentTime : when, c.currentTime), V.clamp((vel || 100) / 127, 0.12, 1));
    },
    hush: function () {
      if (!A.ctx) return;
      Object.keys(ringing).forEach(function (k) { ringing[k].gain.setTargetAtTime(0, A.ctx.currentTime, 0.03); });
      ringing = {};
    },

    /* ---------- the picture of the pads ---------- */
    // A chord pad is called by its chord, which depends on the kit.
    label: function (lane, kit) { var p = PART[lane]; return p.what === 'chord' ? (kit || this.kit).chords[p.n][0] : V.LANE[lane].name; },
    // opts: { used: {lane: true} to fade the rest, kit, keys: show computer keys }
    gridHtml: function (opts) {
      opts = opts || {};
      var self = this, typing = opts.keys !== false && !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) && !V.input.hasPads();
      var html = '';
      for (var n = 1; n <= 16; n++) {
        var lane = 'p' + n, info = V.LANE[lane], name = self.label(lane, opts.kit);
        html += '<button type="button" class="pg' + (opts.used && !opts.used[lane] ? ' off' : '') + '" data-pad="' + lane + '" style="--c:' + info.color + '" aria-label="Pad ' + n + ', ' + V.esc(name) + '">' +
          '<i></i><b>' + V.esc(name) + '</b><small>' + n + (typing ? '<kbd>' + info.key + '</kbd>' : '') + '</small></button>';
      }
      return '<div class="padgrid" role="group" aria-label="The sixteen pads">' + html + '</div>';
    },
    // Makes a picture playable, and lights it up when the real pads are hit. Returns a function that undoes it.
    bindGrid: function (root) {
      var els = {};
      V.$$('[data-pad]', root).forEach(function (b) {
        els[b.dataset.pad] = b;
        function press(e) { V.input.emitHit(b.dataset.pad, 100, e.timeStamp || performance.now(), 'touch', null); }
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); press(e); });
        // Enter or Space on a focused pad. A tap has already been played by pointerdown.
        b.addEventListener('click', function (e) { if (e.detail === 0) press(e); });
      });
      return V.input.onHit(function (h) { if (els[h.lane]) P.flash(els[h.lane]); });
    },
    flash: function (el) {
      el.classList.add('down');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.classList.remove('down'); }, 120);
    },

    /* On the play screen, each pad fills up as its next note gets close, so a player can
       watch the pads instead of the falling notes. */
    LEAD_MS: 900,
    showNext: function (els, session, now) {
      var beat = session.beatAt(now), ms = session.msPerBeat(), near = {}, group = session.mode === 'learn' ? session.pendingGroup() : null;
      for (var i = 0; i < session.notes.length; i++) {
        var n = session.notes[i], away = (n.t - beat) * ms;
        if (away > this.LEAD_MS) break;
        if (n.judged || near[n.lane] != null) continue;
        near[n.lane] = V.clamp(1 - away / this.LEAD_MS, 0, 1);
      }
      Object.keys(els).forEach(function (lane) {
        var el = els[lane], v = Math.round((near[lane] || 0) * 40) / 40;
        if (el._near !== v) { el._near = v; el.style.setProperty('--near', v); }
        var want = !!(group && session.paused && group.notes.some(function (x) { return !x.judged && x.lane === lane; }));
        if (el._want !== want) { el._want = want; el.classList.toggle('want', want); }
      });
    }
  };

  /* ---------- the engine for pad lessons ---------- */
  // The drum engine (engine.js) with pads for drums. While the player looks after some of the
  // music, a lesson's band (chords) or groove (quiet drums) fills in the rest.
  function PadSession(opts) {
    V.Session.call(this, opts);
    var used = this.usedLanes;
    this.kit = V.pads.use(opts.lesson.kit);
    this.lanes = V.PAD_LANES.filter(function (l) { return used[l]; });
  }
  PadSession.prototype = Object.assign(Object.create(V.Session.prototype), {
    constructor: PadSession,
    latencySetting: 'padLatencyMs',
    laneOrder: function () { return V.PAD_LANES; },
    backing: function (beat, when, spb) {
      V.band.step(this.chart, beat, when, spb);          // only plays bars that have a chord
      var groove = this.lesson.groove, bar = this.chart.bars[Math.floor(beat / this.bpb + 1e-6)], kit = this.kit;
      if (!groove || !bar) return;
      var i = Math.round((beat - bar.start) * 2);
      if (bar.role === 'end') { if (i === 0) P.play('p13', when, 62, kit); return; }
      if (bar.role === 'fill' && i >= 4) return;
      Object.keys(groove).forEach(function (lane) { if (groove[lane].charAt(i) === 'x') P.play(lane, when, 58, kit); });
    },
    playDemo: function (horizon) {
      if (this.mode !== 'listen') return;
      for (var i = 0; i < this.notes.length; i++) {
        var n = this.notes[i];
        if (n.scheduled || n.t >= horizon) continue;
        n.scheduled = true;
        P.play(n.lane, A.perfToCtx(this.perfAtBeat(n.t)), n.dyn ? (n.dyn === 'loud' ? 124 : 44) : n.t % 1 ? 84 : 102, this.kit);
      }
    }
  });
  V.PadSession = PadSession;
})(window.V);
