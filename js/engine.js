'use strict';
/*
 * Game engine: turns a lesson into timed notes, runs the song clock,
 * judges hits, and schedules clicks, backing and demo drums.
 *
 * Song position is measured in beats. Beat 0 is the first beat after the count-in.
 */
(function (V) {
  function clean(s) { return String(s).replace(/[\s|]/g, ''); }

  // Lesson patterns are drum-grid strings, one character per step:
  //   x = hit   R / L = hit with right / left hand   o = open hi-hat   - = rest
  //   X = a loud hit   s = a soft one (both are scored for how hard they are played)
  // The string length sets the grid: 4 = quarters, 8 = eighths, 16 = sixteenths, 12 = triplets.
  //
  // A lesson is laid out one of two ways:
  //   form: ['A', 'A', 'B']                      a short exercise, one unnamed section
  //   song: [{ name, bars: [...], chords, feel }] a song with named sections
  //
  // opts.section  build just one section of a song (for looping a tricky part)
  // opts.form     build a custom bar order instead (used by Learn slowly)
  V.buildChart = function (lesson, opts) {
    opts = opts || {};
    var bpb = lesson.beatsPerBar || 4;
    var roles = lesson.roles || {};
    var hats = !!(lesson.hats || (lesson.world && lesson.world.needs === 'hat'));    // does open or closed count?
    var layout;
    if (opts.form) {
      layout = [{ name: '', bars: opts.form, chords: null, feel: null, index: null }];
    } else if (lesson.song) {
      layout = lesson.song.map(function (s, i) {
        return { name: s.name, key: s.key || s.name, bars: s.bars, chords: s.chords, feel: s.feel, melody: s.melody, index: i };
      });
      if (opts.section != null && layout[opts.section]) layout = [layout[opts.section]];
    } else {
      layout = [{ name: '', bars: lesson.form, chords: lesson.chords, feel: lesson.style || 'eighths', index: null }];
    }

    var notes = [], bars = [], sections = [];
    var beat = 0;
    layout.forEach(function (sec, si) {
      var startBeat = beat, startBar = bars.length;
      sec.bars.forEach(function (name, bi) {
        var pat = lesson.patterns[name];
        if (!pat) { console.warn('Missing pattern', name, 'in', lesson.id); return; }
        var lanes = Object.keys(pat).filter(function (k) { return V.LANE[k]; });
        var steps = clean(pat[lanes[0]]).length;
        lanes.forEach(function (lane) {
          var s = clean(pat[lane]);
          if (s.length !== steps) console.warn('Uneven pattern lengths in', lesson.id, name, lane);
          for (var i = 0; i < s.length; i++) {
            var ch = s[i];
            if (ch === '-' || ch === '.') continue;
            notes.push({
              t: beat + i * (bpb / s.length),
              lane: lane,
              stick: (ch === 'R' || ch === 'L') ? ch : null,
              open: ch === 'o',
              dyn: ch === 'X' ? 'loud' : ch === 's' ? 'soft' : null,
              hat: hats && lane === 'hihat' ? (ch === 'o' ? 'open' : 'closed') : null,
              sec: si,
              bar: bars.length
            });
          }
        });
        bars.push({
          start: beat, name: name, steps: steps, sec: si, n: bi, of: sec.bars.length,
          chord: sec.chords && sec.chords.length ? sec.chords[bi % sec.chords.length] : null,
          feel: sec.feel || null,
          sound: lesson.sound || null,
          role: roles[name] || null,
          melody: sec.melody ? sec.melody[bi % sec.melody.length] : null
        });
        beat += bpb;
      });
      sections.push({
        index: sec.index, name: sec.name || '', key: sec.key || sec.name || '',
        feel: sec.feel || null, start: startBeat, end: beat, startBar: startBar, bars: bars.length - startBar
      });
    });
    notes.sort(function (a, b) {
      return (a.t - b.t) || (V.LANES.indexOf(a.lane) - V.LANES.indexOf(b.lane));
    });
    return { notes: notes, bars: bars, sections: sections, totalBeats: beat, beatsPerBar: bpb };
  };

  // How much of a note's points depend on playing it as loud, or as open, as it asks.
  var TOUCH_SHARE = 0.4;
  var WORTH = { perfect: 1, good: 0.75, ok: 0.4 };

  var STRICT = { relaxed: 1.4, normal: 1, strict: 0.75 };

  // dropped: points lost for something other than timing: too loud or too soft, the wrong kind of
  // hi-hat, or letting go of a long note early on the piano.
  function tally() { return { perfect: 0, good: 0, ok: 0, miss: 0, extra: 0, dropped: 0, offSum: 0, offN: 0 }; }

  function Session(opts) {
    var s = V.store.settings;
    this.lesson = opts.lesson;
    this.mode = opts.mode;               // listen | learn | practice | perform | calibrate
    this.bpm = opts.bpm;
    this.startBpm = opts.bpm;
    // A recording plays at a fixed speed for the whole go, so it never speeds up by itself.
    this.autoSpeed = opts.autoSpeed !== false && !this.lesson.audio;
    // Which part of a song is being played: a section number, or null for all of it.
    this.section = (this.lesson.song && opts.section != null && this.lesson.song[opts.section]) ? +opts.section : null;
    var chartOpts = {};
    if (this.mode === 'learn' && this.lesson.learn) chartOpts.form = this.lesson.learn;
    else if (this.section != null) chartOpts.section = this.section;
    this.chart = this.makeChart(chartOpts);
    this.sections = this.chart.sections;
    this.bpb = this.chart.beatsPerBar;
    this.loopBeats = this.chart.totalBeats;
    this.loops = this.mode === 'practice';
    // Beginner lessons don't take points off for extra hits.
    this.gentle = !!(this.lesson.gentle || (this.lesson.world && this.lesson.world.gentle));

    var events = V.events();
    this.on = events.on;
    this._emit = events.emit;

    this.notes = [];
    this.loopsBuilt = 0;
    this.loopAgg = [];
    this.loopDone = [];
    this.loopResults = [];
    this.offsets = [];
    this.combo = 0;
    this.maxCombo = 0;
    this.wrong = 0;
    this.touchAgg = { loud: [0, 0], soft: [0, 0], open: [0, 0], closed: [0, 0] };    // [right, out of]
    this.laneAgg = {};
    this.secAgg = this.sections.map(tally);
    this.addLoop();
    if (this.loops) this.addLoop();

    this.leadIn = this.bpb;               // one bar of count-in
    this.baseBeat = -this.leadIn;
    this.basePerf = 0;
    this.schedBeat = -this.leadIn;
    this.running = false;
    this.paused = false;    // Learn slowly: waiting for the player to find a note
    this.held = false;      // the player pressed Pause
    this.done = false;

    this.latency = this.mode === 'calibrate' ? 0 : (s[this.latencySetting] || 0);
    var k = STRICT[s.strictness] || 1;
    this.win = this.mode === 'calibrate'
      ? { perfect: 40, good: 85, ok: 280 }
      : { perfect: 40 * k, good: 85 * k, ok: 135 * k };

    var used = {};
    this.chart.notes.forEach(function (n) { used[n.lane] = true; });
    if (this.mode === 'free') V.LANES.forEach(function (l) { used[l] = true; });      // the whole kit, to do as you like
    this.usedLanes = used;

    // Play-along songs: the recording, lined up with the notes.
    this.track = null;
    if (this.lesson.audio && (this.mode === 'perform' || this.mode === 'practice' || this.mode === 'listen')) {
      var before = 0;
      if (this.section != null) this.lesson.song.slice(0, this.section).forEach(function (x) { before += x.bars.length; });
      this.track = new V.songs.Track(this, before * this.bpb);
    }
  }

  // The sessions for the piano (pianoengine.js) and pads (pads.js) are built on this one and replace the methods that differ.
  Session.prototype = {
    latencySetting: 'latencyMs',
    makeChart: function (opts) { return V.buildChart(this.lesson, opts); },
    score: function (counts) { return accuracy(counts, this.gentle); },
    laneOrder: function () { return V.LANES; },
    backing: function (beat, when, spb) { V.band.step(this.chart, beat, when, spb); },

    addLoop: function () {
      var k = this.loopsBuilt++;
      var off = k * this.loopBeats;
      var self = this;
      this.chart.notes.forEach(function (n) {
        self.notes.push({
          t: n.t + off, lane: n.lane, stick: n.stick, open: n.open, dyn: n.dyn, hat: n.hat, sec: n.sec,
          loop: k, judged: null, offset: null, judgedAt: 0, scheduled: false
        });
      });
      this.loopAgg[k] = tally();
    },

    // pace: set by a recording whose own tempo wanders from the lesson's (see Track in songs.js).
    msPerBeat: function () { return this.pace || 60000 / this.bpm; },
    setPace: function (ms, now) {
      if (Math.abs(ms - this.msPerBeat()) < 1e-6) return;
      this.baseBeat = this.beatAt(now);
      this.basePerf = now;
      this.pace = ms;
    },
    beatAt: function (perf) {
      if (!this.running || this.paused || this.held) return this.baseBeat;
      return this.baseBeat + (perf - this.basePerf) / this.msPerBeat();
    },
    perfAtBeat: function (b) { return this.basePerf + (b - this.baseBeat) * this.msPerBeat(); },

    // Position inside the song (or inside the loop when practising), 0 .. loopBeats.
    songBeat: function (beat) {
      if (this.loops) return ((beat % this.loopBeats) + this.loopBeats) % this.loopBeats;
      return V.clamp(beat, 0, this.loopBeats);
    },
    sectionAt: function (beat) {
      var b = this.songBeat(beat);
      for (var i = this.sections.length - 1; i >= 0; i--) if (b >= this.sections[i].start) return i;
      return 0;
    },

    start: function () {
      V.audio.ensure();
      V.band.prepare(this.chart);
      this.basePerf = performance.now() + 120;
      this.running = true;
      this._emit('start');
    },

    // Pause: the song clock stops where it is. release() carries on from the same beat.
    hold: function () {
      if (!this.running || this.done || this.held) return;
      this.baseBeat = this.beatAt(performance.now());
      this.held = true;
      this._emit('hold');
    },
    release: function () {
      if (!this.held) return;
      this.basePerf = performance.now();
      this.held = false;
      this.schedBeat = Math.max(this.schedBeat, Math.ceil(this.baseBeat * 2) / 2);
      this._emit('release');
    },

    setBpm: function (bpm) {
      if (this.track) return;             // a recording can't change speed halfway through
      var now = performance.now();
      this.baseBeat = this.beatAt(now);
      this.basePerf = now;
      this.bpm = V.clamp(Math.round(bpm), 30, 220);
      this.schedBeat = Math.max(this.schedBeat, Math.ceil(this.baseBeat * 2) / 2);
      this._emit('tempo', this.bpm);
    },

    pendingGroup: function () {
      var t = null, group = [];
      for (var i = 0; i < this.notes.length; i++) {
        var n = this.notes[i];
        if (n.judged) continue;
        if (t === null) t = n.t;
        if (Math.abs(n.t - t) < 1e-6) group.push(n);
        else if (n.t > t) break;
      }
      return t === null ? null : { t: t, notes: group };
    },

    progress: function (now) {
      return this.songBeat(this.beatAt(now)) / this.loopBeats;
    },

    // Every judged note is counted three ways: for its loop, its drum and its part of the song.
    count: function (n, grade, offset) {
      var lane = this.laneAgg[n.lane] || (this.laneAgg[n.lane] = tally());
      var sec = this.secAgg[n.sec];
      this.loopAgg[n.loop][grade]++;
      lane[grade]++;
      if (sec) sec[grade]++;
      if (offset != null) {
        lane.offSum += offset; lane.offN++;
        if (sec) { sec.offSum += offset; sec.offN++; }
      }
    },

    /* ---------- per-frame update ---------- */
    update: function (now) {
      if (!this.running || this.done || this.held) return;
      var beat = this.beatAt(now);
      var mspb = this.msPerBeat();
      var self = this;

      if (this.mode === 'learn') {
        var g = this.pendingGroup();
        if (g && !this.paused && beat >= g.t) {
          this.baseBeat = g.t;
          this.paused = true;
          this._emit('wait', g);
        }
      } else if (this.mode === 'listen') {
        this.notes.forEach(function (n) {
          if (!n.judged && beat >= n.t) { n.judged = 'demo'; n.judgedAt = now; self._emit('judge', { note: n, lane: n.lane, grade: 'demo' }); }
        });
      } else {
        var lateBeat = this.beatAt(now - this.latency);
        this.notes.forEach(function (n) {
          if (!n.judged && (lateBeat - n.t) * mspb > self.win.ok) {
            n.judged = 'miss';
            n.judgedAt = now;
            self.count(n, 'miss');
            self.combo = 0;
            self._emit('judge', { note: n, lane: n.lane, grade: 'miss' });
          }
        });
      }

      if (this.loops) this.manageLoops(beat);
      else if (beat >= this.loopBeats + 0.5 && this.notes.every(function (n) { return n.judged; })) this.finish();

      this.schedule(now);
    },

    manageLoops: function (beat) {
      var cur = Math.floor(Math.max(0, beat) / this.loopBeats);
      while (this.loopsBuilt < cur + 2) this.addLoop();
      for (var k = 0; k < cur; k++) {
        if (this.loopDone[k]) continue;
        var pending = this.notes.some(function (n) { return n.loop === k && !n.judged; });
        if (pending) continue;
        this.loopDone[k] = true;
        var a = this.loopAgg[k];
        var acc = this.score(a);
        this.loopResults.push({ loop: k, acc: acc, bpm: this.bpm });
        var info = { loop: k, acc: acc, bpm: this.bpm, sped: false, atTarget: this.bpm >= this.lesson.bpm };
        if (this.autoSpeed && acc >= 0.9 && this.bpm < this.lesson.bpm) {
          this.setBpm(Math.min(this.lesson.bpm, this.bpm + 5));
          info.sped = true;
          info.bpm = this.bpm;
        }
        this._emit('loop', info);
      }
      // Drop notes from loops that are well behind us.
      var keepFrom = cur - 1;
      if (this.notes.length && this.notes[0].loop < keepFrom) {
        this.notes = this.notes.filter(function (n) { return n.loop >= keepFrom; });
      }
    },

    /* ---------- audio scheduling ---------- */
    schedule: function (now) {
      var A = V.audio;
      if (!A.ctx) return;
      if (this.track) this.track.sync(now);
      var s = V.store.settings;
      var horizon = this.beatAt(now + 150);
      var mspb = this.msPerBeat();
      var musicMode = this.mode === 'perform' || this.mode === 'practice' || this.mode === 'listen' || this.mode === 'free';
      while (this.schedBeat < horizon) {
        var b = this.schedBeat;
        var when = A.perfToCtx(this.perfAtBeat(b));
        if (when >= A.ctx.currentTime - 0.03) {
          var isBeat = Math.abs(b - Math.round(b)) < 1e-6;
          if (isBeat) {
            var countIn = b < 0;
            var clickOn = countIn || this.mode === 'calibrate' || (s.metronome && this.mode !== 'learn' && (!this.track || this.lesson.audio.click));
            var inBar = ((Math.round(b) % this.bpb) + this.bpb) % this.bpb;
            if (clickOn) A.click(when, inBar === 0);
          }
          if (b >= 0 && musicMode && s.backing && (this.loops || b < this.loopBeats)) {
            this.backing(this.songBeat(b), when, mspb / 1000);
          }
        }
        this.schedBeat += 0.5;
      }
      this.playDemo(horizon);
    },

    // Listen: the app plays the part itself.
    playDemo: function (horizon) {
      if (this.mode !== 'listen') return;
      var A = V.audio;
      for (var i = 0; i < this.notes.length; i++) {
        var n = this.notes[i];
        if (n.scheduled || n.t >= horizon) continue;
        n.scheduled = true;
        // A little light and shade, so the demo sounds like a drummer and not a machine.
        var onBeat = Math.abs(n.t - Math.round(n.t)) < 1e-6;
        var vel = V.LANE[n.lane].cymbal ? (onBeat ? 100 : 74) : (n.lane === 'kick' ? 112 : 106);
        if (n.dyn) vel = n.dyn === 'loud' ? 124 : 48;
        A.drum(n.lane, A.perfToCtx(this.perfAtBeat(n.t)), vel, n.open);
      }
    },

    /* ---------- hits ---------- */
    // Returns the note that was hit, if any.
    hit: function (h) {
      if (!this.running || this.done || this.held) return;
      if (this.mode === 'listen' || this.mode === 'free') return;
      if (this.mode === 'learn') return this.learnHit(h);
      var t = h.t - this.latency;
      var beat = this.beatAt(t);
      if (beat < -0.6) return; // ignore count-in noodling
      var mspb = this.msPerBeat();
      var best = null, bestD = 0;
      for (var i = 0; i < this.notes.length; i++) {
        var n = this.notes[i];
        if (n.judged || n.lane !== h.lane) continue;
        var d = (beat - n.t) * mspb;
        if (Math.abs(d) <= this.win.ok && (!best || Math.abs(d) < Math.abs(bestD))) { best = n; bestD = d; }
      }
      if (best) {
        var a = Math.abs(bestD);
        var grade = a <= this.win.perfect ? 'perfect' : a <= this.win.good ? 'good' : 'ok';
        best.judged = grade;
        best.offset = bestD;
        best.judgedAt = performance.now();
        this.count(best, grade, bestD);
        this.offsets.push(bestD);
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this._emit('judge', { note: best, lane: h.lane, grade: grade, offset: bestD, fix: this.judgeTouch(best, h, grade) });
        return best;
      } else {
        var loop = this.loops ? Math.floor(Math.max(0, beat) / this.loopBeats) : 0;
        if (this.loopAgg[loop]) this.loopAgg[loop].extra++;
        (this.laneAgg[h.lane] || (this.laneAgg[h.lane] = tally())).extra++;
        var sec = this.secAgg[this.sectionAt(beat)];
        if (sec) sec.extra++;
        this._emit('judge', { lane: h.lane, grade: 'extra' });
      }
    },

    // Was the note as loud, or as open, as it asked for? Returns what to change, if anything:
    // 'softer', 'louder', 'open' or 'close'.
    judgeTouch: function (n, h, grade) {
      var fix = null;
      if (n.dyn) {
        var loud = V.touch.isLoud(h, this.lesson.instrument);
        if (loud !== null) {
          var right = loud === (n.dyn === 'loud');
          this.touchAgg[n.dyn][1]++;
          if (right) this.touchAgg[n.dyn][0]++; else fix = loud ? 'softer' : 'louder';
        }
      }
      if (n.hat && V.touch.hearsHat(h)) {
        this.touchAgg[n.hat][1]++;
        if (!!h.open === (n.hat === 'open')) this.touchAgg[n.hat][0]++; else fix = n.hat === 'open' ? 'open' : 'close';
      }
      if (fix && grade) {
        var lost = TOUCH_SHARE * WORTH[grade];
        [this.loopAgg[n.loop], this.laneAgg[n.lane], this.secAgg[n.sec]].forEach(function (a) { if (a) a.dropped += lost; });
      }
      return fix;
    },

    learnHit: function (h) {
      var g = this.pendingGroup();
      if (!g) return;
      var beat = this.beatAt(h.t);
      var near = this.paused || (g.t - beat) * this.msPerBeat() <= 300;
      if (!near) return;
      var n = g.notes.find(function (x) { return !x.judged && x.lane === h.lane; });
      if (n) {
        n.judged = 'perfect';
        n.judgedAt = performance.now();
        this.count(n, 'perfect');
        this._emit('judge', { note: n, lane: h.lane, grade: 'learn', fix: this.judgeTouch(n, h, null) });
        if (g.notes.every(function (x) { return x.judged; }) && this.paused) {
          this.basePerf = performance.now();
          this.paused = false;
          this._emit('resume');
        }
      } else {
        this.wrong++;
        this._emit('judge', {
          lane: h.lane, grade: 'wrong',
          want: g.notes.filter(function (x) { return !x.judged; }).map(function (x) { return x.lane; })
        });
      }
    },

    stop: function () { this.finish(); },

    finish: function () {
      if (this.done) return;
      this.done = true;
      this.running = false;
      this._emit('end', this.result());
    },

    result: function () {
      var gentle = this.gentle, self = this;
      var c = { perfect: 0, good: 0, ok: 0, miss: 0, extra: 0, dropped: 0 };
      this.loopAgg.forEach(function (a) { Object.keys(c).forEach(function (k) { c[k] += a[k]; }); });
      var total = c.perfect + c.good + c.ok + c.miss;
      var acc = this.score(c);
      var stars = acc >= 0.92 ? 3 : acc >= 0.8 ? 2 : acc >= 0.6 ? 1 : 0;
      var capped = false;
      if (this.mode === 'perform' && this.bpm < this.lesson.bpm && stars > 2) { stars = 2; capped = true; }
      // A run of one part of a song is practice for that part; stars come from the whole song.
      if (this.section != null) stars = 0;
      var sorted = this.offsets.slice().sort(function (a, b) { return a - b; });
      var median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
      var mean = sorted.length ? sorted.reduce(function (s, x) { return s + x; }, 0) / sorted.length : 0;

      var laneAgg = this.laneAgg;
      var lanes = this.laneOrder().filter(function (l) { return laneAgg[l]; }).map(function (l) {
        return part(laneAgg[l], self, { lane: l });
      });
      var secAgg = this.secAgg;
      var sections = this.sections.map(function (s, i) {
        return part(secAgg[i], self, { index: s.index, name: s.name, key: s.key });
      });

      return {
        mode: this.mode, lessonId: this.lesson.id, bpm: this.bpm, startBpm: this.startBpm,
        acc: acc, stars: stars, capped: capped, counts: c, total: total, gentle: gentle,
        maxCombo: this.maxCombo, meanOffset: mean, medianOffset: median, hitsTimed: sorted.length,
        touch: this.touchAgg, wrong: this.wrong, loops: this.loopResults.slice(),
        section: this.section, lanes: lanes, sections: sections
      };
    }
  };

  function part(a, session, extra) {
    var out = {
      acc: session.score(a),
      total: a.perfect + a.good + a.ok + a.miss,
      counts: { perfect: a.perfect, good: a.good, ok: a.ok, miss: a.miss, extra: a.extra },
      meanOffset: a.offN ? a.offSum / a.offN : 0,
      hitsTimed: a.offN
    };
    Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    return out;
  }

  // gentle: true = extra hits are free. A number = that share of extra hits is free, and the rest cost points.
  function accuracy(c, gentle) {
    var total = c.perfect + c.good + c.ok + c.miss;
    if (!total) return 0;
    var penalty = gentle === true ? 0 : 0.25 * Math.max(0, c.extra - total * (gentle || 0));
    return V.clamp((c.perfect + 0.75 * c.good + 0.4 * c.ok - c.dropped - penalty) / total, 0, 1);
  }

  V.Session = Session;
  V.tally = tally;
  V.scorePart = part;
})(window.V);
