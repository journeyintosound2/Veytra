'use strict';
/*
 * The piano's game engine. It is the drum engine (engine.js) with three things added:
 * notes have a length, so letting go counts as well as pressing; chords are several keys
 * at once; and one hand can be practised while the app plays the other.
 *
 * A note's lane is its MIDI key number, so middle C is lane 60.
 */
(function (V) {
  var Base = V.Session.prototype;
  var LONG = 1.5;              // notes of this many beats or more have to be held
  var ENOUGH = 0.75;           // holding this much of a long note counts as all of it
  var HOLD_SHARE = 0.4;        // how much of a long note's points are for the hold
  var FREE_SLIPS = 0.15;       // in beginner lessons, this share of extra notes costs nothing
  var WORTH = { perfect: 1, good: 0.75, ok: 0.4 };

  function PianoSession(opts) {
    // R or L to practise one hand; anything else is both. The app plays the other one.
    this.hand = opts.hand === 'R' || opts.hand === 'L' ? opts.hand : null;
    this.autos = [];
    this.handAgg = { R: V.tally(), L: V.tally() };
    this.holds = { full: 0, short: 0 };
    this.down = {};
    V.Session.call(this, opts);
    if (this.gentle) this.gentle = FREE_SLIPS;
  }

  PianoSession.prototype = Object.assign(Object.create(Base), {
    constructor: PianoSession,
    latencySetting: 'pianoLatencyMs',

    makeChart: function (opts) {
      var hand = this.hand, chart = V.buildPianoChart(this.lesson, opts);
      chart.all = chart.notes;
      chart.jam = this.lesson.jam;
      if (hand) chart.notes = chart.all.filter(function (n) { return n.hand === hand; });
      chart.autos = hand ? chart.all.filter(function (n) { return n.hand !== hand; }) : [];
      return chart;
    },
    laneOrder: function () { return Object.keys(this.laneAgg).map(Number).sort(function (a, b) { return a - b; }); },
    backing: function (beat, when, spb) {
      if (!this.lesson.sound) { V.pianoBand(this.chart, beat, when, spb); return; }
      V.band.step(this.chart, beat, when, spb);
      if (this.lesson.jam) V.jams.drummer(this.chart, beat, when);
    },

    addLoop: function () {
      var k = this.loopsBuilt++, off = k * this.loopBeats;
      function copy(n) {
        return {
          t: n.t + off, dur: n.dur, lane: n.lane, hand: n.hand, finger: n.finger, dyn: n.dyn, sec: n.sec,
          loop: k, judged: null, offset: null, judgedAt: 0, scheduled: false, holding: false, held: null
        };
      }
      this.notes = this.notes.concat(this.chart.notes.map(copy));
      this.autos = this.autos.filter(function (n) { return n.loop >= k - 2; }).concat(this.chart.autos.map(copy));
      this.loopAgg[k] = V.tally();
    },

    count: function (n, grade, offset) {
      Base.count.call(this, n, grade, offset);
      var h = this.handAgg[n.hand];
      h[grade]++;
      if (offset != null) { h.offSum += offset; h.offN++; }
    },

    // One key going down or coming up: {down, note, vel, t}
    key: function (k) {
      if (k.down) { this.down[k.note] = true; this.hit({ lane: k.note, vel: k.vel, t: k.t, source: k.source, shift: k.shift }); }
      else { delete this.down[k.note]; this.lift(k.note, k.t); }
    },
    hit: function (h) {
      var n = Base.hit.call(this, h);
      if (n && n.dur >= LONG && this.mode !== 'calibrate') n.holding = true;
      return n;
    },
    lift: function (note, t) {
      if (!this.running || this.done || this.held) return;
      if (this.mode === 'learn') { this.learnLift(note); return; }
      var beat = this.beatAt(t - this.latency), self = this;
      this.notes.forEach(function (n) { if (n.holding && n.lane === note) self.endHold(n, beat); });
    },
    endHold: function (n, beat) {
      var got = V.clamp((beat - n.t) / n.dur, 0, 1), share = Math.min(1, got / ENOUGH);
      n.holding = false;
      n.held = share;
      var lost = HOLD_SHARE * WORTH[n.judged] * (1 - share);
      [this.loopAgg[n.loop], this.laneAgg[n.lane], this.secAgg[n.sec], this.handAgg[n.hand]].forEach(function (a) { if (a) a.dropped += lost; });
      this.holds[share === 1 ? 'full' : 'short']++;
      this._emit('judge', { note: n, lane: n.lane, grade: share === 1 ? 'held' : 'short' });
    },

    update: function (now) {
      if (this.running && !this.done && !this.held && this.mode !== 'learn') {
        var beat = this.beatAt(now), self = this;
        this.notes.forEach(function (n) { if (n.holding && beat >= n.t + n.dur) self.endHold(n, n.t + n.dur); });
      }
      Base.update.call(this, now);
    },

    // Listen plays everything. Practising one hand plays the other, more quietly.
    playDemo: function (horizon) {
      if (this.mode === 'learn' || this.mode === 'calibrate') return;
      var self = this, A = V.audio, spb = this.msPerBeat() / 1000;
      function play(list, vel) {
        list.forEach(function (n) {
          if (n.scheduled || n.t >= horizon) return;
          n.scheduled = true;
          if (n.t + 0.2 < self.beatAt(performance.now())) return;
          V.piano.play(n.lane, A.perfToCtx(self.perfAtBeat(n.t)), n.dyn ? (n.dyn === 'loud' ? 118 : 42) : vel + (n.t % 1 ? 0 : 6), n.dur * spb * 0.96);
        });
      }
      if (this.mode === 'listen') play(this.notes, 84);
      play(this.autos, 62);
    },

    /* ---------- Learn slowly ---------- */
    // Every key of a chord has to be down at once before the notes move on.
    learnHit: function (h) {
      var g = this.pendingGroup();
      if (!g) return;
      if (!this.paused && (g.t - this.beatAt(h.t)) * this.msPerBeat() > 300) return;
      var n = g.notes.find(function (x) { return x.lane === h.lane; });
      if (!n) {
        this.wrong++;
        this._emit('judge', { lane: h.lane, grade: 'wrong', want: g.notes.map(function (x) { return x.lane; }) });
        return;
      }
      n.ready = true;
      this._emit('judge', { note: n, lane: h.lane, grade: 'learn', fix: this.judgeTouch(n, h, null) });
      if (!g.notes.every(function (x) { return x.ready; })) return;
      var self = this, now = performance.now();
      g.notes.forEach(function (x) { x.judged = 'perfect'; x.judgedAt = now; self.count(x, 'perfect'); });
      if (this.paused) { this.basePerf = now; this.paused = false; this._emit('resume'); }
    },
    learnLift: function (note) {
      var g = this.pendingGroup();
      if (g) g.notes.forEach(function (x) { if (x.lane === note) x.ready = false; });
    },

    result: function () {
      var r = Base.result.call(this), self = this;
      r.hand = this.hand;
      if (this.hand) r.stars = 0;      // stars are for playing the whole thing
      r.holds = this.holds;
      r.hands = ['R', 'L'].map(function (h) { return V.scorePart(self.handAgg[h], self, { hand: h }); }).filter(function (x) { return x.total; });
      return r;
    }
  });
  V.PianoSession = PianoSession;

  // Turns a piano lesson into notes, bars and parts. The bars and parts match V.buildChart's.
  V.buildPianoChart = function (lesson, opts) {
    var bpb = lesson.beatsPerBar || 4, blank = {};
    Object.keys(lesson.patterns).forEach(function (k) { blank[k] = { kick: '----' }; });
    var chart = V.buildChart(Object.assign({}, lesson, { patterns: blank }), opts);
    chart.notes = [];
    chart.bars.forEach(function (bar, i) {
      V.readBar(lesson.patterns[bar.name], bpb).forEach(function (n) {
        chart.notes.push({ t: bar.start + n.t, dur: n.dur, lane: n.lane, hand: n.hand, finger: n.finger, dyn: n.dyn || null, sec: bar.sec, bar: i });
      });
    });
    chart.notes.sort(function (a, b) { return (a.t - b.t) || (a.lane - b.lane); });
    return chart;
  };

  /* ---------- a light backing that leaves room for the piano ---------- */
  var ROOTS = { C: 48, 'C#': 49, Db: 49, D: 50, 'D#': 51, Eb: 51, E: 40, F: 41, 'F#': 42, Gb: 42, G: 43, 'G#': 44, Ab: 44, A: 45, 'A#': 46, Bb: 46, B: 47 };
  V.pianoBand = function (chart, beat, when, spb) {
    var band = V.band, A = V.audio, bar = chart.bars[Math.floor(beat / chart.beatsPerBar + 1e-6)];
    if (!bar || !bar.chord || !band.ensure()) return;
    // 'C|G' changes chord halfway through the bar.
    var both = bar.chord.split('|'), b = beat - bar.start, late = both.length > 1 && b >= 2;
    var m = /^([A-G][#b]?)(m?)/.exec(both[late ? 1 : 0]), root = ROOTS[m[1]], whole = chart.beatsPerBar * spb / both.length;
    if (b === 0 || (late && b === 2)) {
      var low = 60 + (root % 12) - (root % 12 > 7 ? 12 : 0);
      band.pad(when, [low, low + (m[2] ? 3 : 4), low + 7], whole * 0.98, 0.026);
      band.bass(when, root, (bar.role === 'end' ? 4 : 1.8) * spb, 0.34);
    }
    if (bar.role === 'end') { if (b === 0) { A.drum('kick', when, 60); A.drum('ride', when, 40); } return; }
    if (bar.feel === 'soft') { if (b % 1 === 0) A.drum('hihat', when, b === 0 ? 34 : 24); return; }
    if (b === 2 && !late) band.bass(when, root, 1.6 * spb, 0.28);
    if (b === 0 || b === 2) A.drum('kick', when, 58);
    if (b === 1 || b === 3) A.drum('snare', when, bar.feel === 'lift' ? 46 : 30);
    if (b % 1 === 0 || bar.feel === 'lift') A.drum('hihat', when, b % 1 ? 22 : 34);
  };
})(window.V);
