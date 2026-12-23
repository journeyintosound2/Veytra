'use strict';
/*
 * The backing band: bass, electric piano, a soft pad, a lead line and a shaker,
 * all made in Web Audio so there is nothing to license. The engine calls
 * band.step() for every half-beat; the band looks up which bar of the song
 * that is and plays its part.
 *
 * A bar's "feel" picks the arrangement:
 *   intro, verse, chorus, ending       parts of a song (see lesson.song)
 *   eighths, pulse, dance, half        simple one-pattern backings for short exercises
 *
 * A lesson with a "sound" (rock, pop, reggae, disco, ballad or synth) gets a fuller arrangement
 * in that style instead: see STYLES at the end.
 */
(function (V) {
  var A = V.audio;
  var NOTE_IDX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

  // The bass has a sine underneath the saw for weight, so it is turned down to sit under the drums.
  var BASS_TRIM = 0.5;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function parseChord(name) {
    var m = /^([A-G](?:#|b)?)(m?)/.exec((name || 'C').split('|')[0]);
    var root = NOTE_IDX[m ? m[1] : 'C'];
    var minor = !!(m && m[2] === 'm');
    var bass = 40 + ((root - 4 + 12) % 12);        // E2..D#3
    var voices = [root, root + (minor ? 3 : 4), root + 7].map(function (n) {
      var midi = 60 + n;
      while (midi > 70) midi -= 12;
      return midi;
    }).sort(function (a, b) { return a - b; });
    return { bass: bass, voices: voices, third: minor ? 3 : 4 };
  }

  var band = V.band = {
    out: null, wet: null, echo: null,

    // Built on first use: a dry path, a little room reverb, and an echo for the lead line.
    ensure: function () {
      var c = A.ctx;
      if (!c) return false;
      if (this.out && this.out.context === c) return true;
      var music = A.buses.music;
      this.out = c.createGain();
      this.out.connect(music);
      this.wet = c.createGain();
      this.wet.gain.value = 0.9;
      var room = c.createConvolver();
      room.buffer = roomImpulse(c);
      var roomLevel = c.createGain();
      roomLevel.gain.value = 0.32;
      this.wet.connect(room); room.connect(roomLevel); roomLevel.connect(music);
      this.echo = c.createGain();
      var delay = c.createDelay(1);
      delay.delayTime.value = 0.33;
      var back = c.createGain();
      back.gain.value = 0.28;
      var tone = c.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 2200;
      var echoLevel = c.createGain();
      echoLevel.gain.value = 0.3;
      this.echo.connect(delay); delay.connect(tone); tone.connect(back); back.connect(delay);
      tone.connect(echoLevel); echoLevel.connect(music);
      return true;
    },

    /* ---------- instruments ---------- */
    bass: function (when, midi, dur, level) {
      var c = A.ctx, t = Math.max(when, c.currentTime);
      var f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(950, t);
      f.frequency.exponentialRampToValueAtTime(240, t + dur);
      f.Q.value = 1.6;
      var g = c.createGain();
      level *= BASS_TRIM;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.008);
      g.gain.exponentialRampToValueAtTime(level * 0.5, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      var saw = c.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.value = mtof(midi);
      var sub = c.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = mtof(midi);
      var subLevel = c.createGain();
      subLevel.gain.value = 0.6;
      saw.connect(f); f.connect(g);
      sub.connect(subLevel); subLevel.connect(g);
      g.connect(this.out);
      saw.start(t); sub.start(t);
      saw.stop(t + dur + 0.05); sub.stop(t + dur + 0.05);
    },

    // Electric piano: a soft body with a bright "tine" that fades quickly.
    keys: function (when, midis, dur, level) {
      var c = A.ctx, t = Math.max(when, c.currentTime), self = this;
      midis.forEach(function (m, i) {
        var f0 = mtof(m);
        var g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(level, t + 0.006);
        g.gain.exponentialRampToValueAtTime(level * 0.45, t + Math.min(0.25, dur * 0.5));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        var body = c.createOscillator();
        body.type = 'triangle';
        body.frequency.value = f0;
        body.detune.value = (i - 1) * 4;
        var tine = c.createOscillator();
        tine.type = 'sine';
        tine.frequency.value = f0 * 4;
        var tineLevel = c.createGain();
        tineLevel.gain.setValueAtTime(0.35, t);
        tineLevel.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        body.connect(g);
        tine.connect(tineLevel); tineLevel.connect(g);
        var dest = g;
        if (c.createStereoPanner) {
          var pan = c.createStereoPanner();
          pan.pan.value = (i - 1) * 0.35;
          g.connect(pan);
          dest = pan;
        }
        dest.connect(self.out);
        dest.connect(self.wet);
        body.start(t); tine.start(t);
        body.stop(t + dur + 0.05); tine.stop(t + 0.25);
      });
    },

    // A warm held chord that swells in underneath everything.
    pad: function (when, midis, dur, level) {
      var c = A.ctx, t = Math.max(when, c.currentTime);
      var f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(700, t);
      f.frequency.linearRampToValueAtTime(1500, t + dur * 0.5);
      f.frequency.linearRampToValueAtTime(800, t + dur);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level, t + Math.min(0.25, dur * 0.3));
      g.gain.setValueAtTime(level, t + dur * 0.8);
      g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.15);
      f.connect(g);
      g.connect(this.out);
      g.connect(this.wet);
      midis.forEach(function (m) {
        [-7, 7].forEach(function (det) {
          var o = c.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = mtof(m);
          o.detune.value = det;
          o.connect(f);
          o.start(t);
          o.stop(t + dur + 0.2);
        });
      });
    },

    lead: function (when, midi, dur, level) {
      var c = A.ctx, t = Math.max(when, c.currentTime);
      var f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(3200, t);
      f.frequency.exponentialRampToValueAtTime(1100, t + dur);
      f.Q.value = 1.2;
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.012);
      g.gain.exponentialRampToValueAtTime(level * 0.5, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      var a = c.createOscillator();
      a.type = 'square';
      a.frequency.value = mtof(midi);
      var b = c.createOscillator();
      b.type = 'sawtooth';
      b.frequency.value = mtof(midi);
      b.detune.value = 9;
      var mix = c.createGain();
      mix.gain.value = 0.5;
      a.connect(mix); b.connect(mix); mix.connect(f); f.connect(g);
      g.connect(this.out);
      g.connect(this.wet);
      g.connect(this.echo);
      a.start(t); b.start(t);
      a.stop(t + dur + 0.05); b.stop(t + dur + 0.05);
    },

    // A small bell: clear enough to carry a tune, and out of the way of the drums.
    bell: function (when, midi, dur, level) {
      var c = A.ctx, t = Math.max(when, c.currentTime), f0 = mtof(midi), g = c.createGain(), self = this;
      dur = Math.max(0.5, dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      [[1, 1, dur], [2, 0.35, dur * 0.6], [4.02, 0.16, 0.16]].forEach(function (p) {
        var o = c.createOscillator(), og = c.createGain();
        o.frequency.value = f0 * p[0];
        og.gain.setValueAtTime(p[1], t);
        og.gain.exponentialRampToValueAtTime(0.001, t + p[2]);
        o.connect(og); og.connect(g);
        o.start(t); o.stop(t + p[2] + 0.05);
      });
      g.connect(this.out); g.connect(this.wet); g.connect(self.echo);
    },

    // An organ chord: a short chop, or held.
    organ: function (when, midis, dur, level) {
      var c = A.ctx, t = Math.max(when, c.currentTime), g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level, t + 0.006);
      g.gain.setValueAtTime(level, t + Math.max(0.01, dur - 0.02));
      g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02);
      midis.forEach(function (m) {
        [[1, 1], [2, 0.6], [3, 0.3]].forEach(function (p) {
          var o = c.createOscillator(), og = c.createGain();
          o.frequency.value = mtof(m) * p[0];
          og.gain.value = p[1];
          o.connect(og); og.connect(g);
          o.start(t); o.stop(t + dur + 0.05);
        });
      });
      g.connect(this.out); g.connect(this.wet);
    },

    // Guitars. Each note is worked out once from a model of a plucked string, then replayed,
    // so a busy part costs an older computer very little. kind: clean | mute | crunch | chug
    strings: {},
    string: function (midi, kind) {
      var key = midi + kind;
      return this.strings[key] || (this.strings[key] = pluckedString(A.ctx, midi, kind));
    },
    guitar: function (when, midi, dur, level, kind, pan) {
      var c = A.ctx, t = Math.max(when, c.currentTime), src = c.createBufferSource(), g = c.createGain(), end = g;
      src.buffer = this.string(midi, kind || 'clean');
      g.gain.setValueAtTime(level, t);
      g.gain.setTargetAtTime(0, t + dur, 0.03);
      src.connect(g);
      if (pan && c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = pan; g.connect(end); }
      end.connect(this.out);
      if (kind !== 'mute' && kind !== 'chug') end.connect(this.wet);
      src.start(t);
      src.stop(t + dur + 0.25);
    },
    // Work out a song's guitar notes ahead of time, so nothing is left to do while the notes are falling.
    prepare: function (chart) {
      if (!this.ensure()) return;
      var self = this, done = {};
      chart.bars.forEach(function (bar) {
        if (!bar.sound || !bar.chord || done[bar.chord]) return;
        done[bar.chord] = true;
        var ch = parseChord(bar.chord);
        if (bar.sound === 'rock') { self.string(ch.bass, 'crunch'); self.string(ch.bass, 'chug'); }
        if (bar.sound === 'pop' || bar.sound === 'disco') ch.voices.forEach(function (v) { self.string(v, 'clean'); self.string(v + 12, 'clean'); self.string(v, 'mute'); });
      });
    },

    shaker: function (when, level) {
      A.noiseHit(this.out, Math.max(when, A.ctx.currentTime), level, 0.045, 'highpass', 6500);
    },

    /* ---------- the arrangement ---------- */
    // beat: position in the song, in half-beat steps from 0. spb: seconds per beat.
    step: function (chart, beat, when, spb) {
      if (!this.ensure()) return;
      var bpb = chart.beatsPerBar;
      var barIndex = Math.floor(beat / bpb + 1e-6);
      var bar = chart.bars[barIndex];
      if (!bar || !bar.chord) return;
      var bb = Math.round((beat - bar.start) * 2) / 2;   // beat within the bar: 0, 0.5, 1 ...
      var on = bb === Math.round(bb);
      var ch = parseChord(bar.chord);
      var barLen = spb * bpb;

      // The last bar of a song: everyone lands together and lets it ring.
      if (bar.role === 'end') {
        if (bb === 0) {
          this.bass(when, ch.bass, barLen * 1.4, 0.5);
          this.keys(when, ch.voices.concat(ch.voices[0] + 12), barLen * 1.6, 0.11);
          this.pad(when, ch.voices, barLen * 1.5, 0.03);
        }
        return;
      }
      // A drum fill: the band drops out halfway through the bar and leaves the space to the drummer.
      if (bar.role === 'fill' && bb >= 2) {
        if (bb === 2) this.bass(when, ch.bass, spb * 0.9, 0.42);
        return;
      }

      if (bar.sound && STYLES[bar.sound]) {
        var energy = { intro: 1, verse: 2, ending: 2, chorus: 3, middle: 1 }[bar.feel] || 2;
        STYLES[bar.sound](this, {
          when: when, bb: bb, i: Math.round(bb * 2), on: on, spb: spb, len: barLen, ch: ch, energy: energy, bar: bar,
          tune: bar.melody ? tuneAt(bar.melody, Math.round(bb * 2), spb) : null
        });
        return;
      }

      switch (bar.feel) {
        case 'intro':
          // Just keys to begin with; the bass arrives halfway through.
          if (bb === 0) this.pad(when, ch.voices, barLen, 0.022);
          this.keys(when, [ch.voices[[0, 1, 2, 1][Math.round(bb * 2) % 4]] + 12], spb * 0.9, on ? 0.085 : 0.06);
          if (bar.n >= bar.of / 2 && (bb === 0 || bb === 2)) this.bass(when, ch.bass, spb * 1.8, 0.36);
          break;

        case 'verse':
        case 'ending':
          this.bass(when, bb === 3.5 ? ch.bass + 7 : ch.bass, spb * 0.44, on ? 0.42 : 0.28);
          if (bb === 0) this.keys(when, ch.voices, spb * 1.8, 0.075);
          if (bb === 2.5) this.keys(when, ch.voices, spb * 1.2, 0.06);
          break;

        case 'chorus':
          this.bass(when, bb === 3.5 ? ch.bass + 12 : ch.bass, spb * 0.44, on ? 0.46 : 0.32);
          if (bb === 0) this.pad(when, ch.voices, barLen * 0.98, 0.03);
          if (on) this.keys(when, ch.voices, spb * 0.7, bb === 0 ? 0.075 : 0.055);
          if (!on) this.shaker(when, 0.07);
          if (bar.melody) {
            var note = bar.melody[Math.round(bb * 2)];
            if (note) {
              // Hold each note until the next one in the bar.
              var len = 1;
              for (var i = Math.round(bb * 2) + 1; i < bar.melody.length && !bar.melody[i]; i++) len++;
              this.lead(when, note, Math.min(len, 3) * spb * 0.5 * 0.95, 0.085);
            }
          }
          break;

        case 'dance':
          if (!on) { this.bass(when, ch.bass + 12, spb * 0.4, 0.42); this.keys(when, ch.voices, spb * 0.35, 0.06); }
          break;
        case 'pulse':
          if (bb === 0 || bb === 1.5 || bb === 2) this.bass(when, ch.bass, spb * 0.8, 0.42);
          if (bb === 1 || bb === 3) this.keys(when, ch.voices, spb * 0.5, 0.07);
          break;
        case 'half':
          if (bb === 0 || bb === 1.5) this.bass(when, ch.bass, spb * 1.2, 0.42);
          if (bb === 0) this.keys(when, ch.voices, barLen * 0.95, 0.06);
          break;
        default: // eighths
          this.bass(when, ch.bass, spb * 0.42, on ? 0.4 : 0.28);
          if (bb === 0) this.keys(when, ch.voices, barLen * 0.95, 0.06);
      }
    }
  };

  // The tune's note at step i of a bar: [midi, seconds], held until the next one.
  function tuneAt(tune, i, spb) {
    if (!tune[i]) return null;
    var n = 1;
    while (i + n < tune.length && !tune[i + n]) n++;
    return [tune[i], Math.min(n, 4) * spb * 0.5 * 0.95];
  }

  /*
   * Six arrangements. Each is called on every half-beat with s:
   *   when, spb (seconds a beat), len (seconds a bar), bb (beat in the bar), i (half-beat, 0 to 7), on (is it a count?),
   *   ch (the chord), energy (1 quiet, 2 verse, 3 chorus), tune ([midi, seconds] or null), bar.
   */
  var STYLES = {
    rock: function (b, s) {
      var root = s.ch.bass, w = s.when, q = s.spb;
      b.bass(w, s.i === 7 && s.energy === 3 ? root + 7 : root, q * 0.44, s.on ? 0.42 : 0.3);
      if (s.energy < 3) {
        if (s.energy === 1 ? s.on : true) b.guitar(w, root, q * 0.3, s.i === 0 || s.i === 5 ? 0.3 : 0.2, 'chug', -0.3);
        if (s.energy === 2 && s.i === 0) b.organ(w, s.ch.voices, s.len * 0.96, 0.016);
      } else {
        var held = { 0: 1.45, 3: 1.45, 6: 0.95 }[s.i];
        if (held) { b.guitar(w, root, q * held, 0.27, 'crunch', -0.35); b.guitar(w + 0.012, root, q * held, 0.22, 'crunch', 0.35); }
        if (s.i === 0) b.organ(w, s.ch.voices, s.len * 0.98, 0.024);
      }
      if (s.tune) b.lead(w, s.tune[0], s.tune[1], 0.085);
    },
    pop: function (b, s) {
      var v = s.ch.voices, root = s.ch.bass, w = s.when, q = s.spb;
      if (s.i === 0) b.pad(w, v, s.len * 0.98, s.energy === 3 ? 0.032 : 0.02);
      var run = [v[0], v[1], v[2], v[1], v[0] + 12, v[2], v[1], v[2]][s.i];
      b.guitar(w, run, q * 0.8, s.on ? 0.3 : 0.22, 'clean', s.on ? -0.4 : 0.4);
      if (s.energy === 3) b.guitar(w + q * 0.25, run, q * 0.4, 0.1, 'clean', s.on ? 0.4 : -0.4);
      if (s.energy === 1 ? s.i === 0 : s.i === 0 || s.i === 3 || s.i === 4 || (s.i === 7 && s.energy === 3)) {
        b.bass(w, s.i === 7 ? root + 7 : root, q * (s.energy === 1 ? 3.6 : s.i === 3 ? 0.45 : 1.2), 0.42);
      }
      if (s.energy === 3 && !s.on) b.shaker(w, 0.06);
      if (s.tune) b.bell(w, s.tune[0], s.tune[1] + 0.3, 0.12);
    },
    reggae: function (b, s) {
      var v = s.ch.voices, root = s.ch.bass, w = s.when, q = s.spb;
      // The chop lands on 2 and 4, with a quiet bubble on the ands around it.
      if (s.bb === 1 || s.bb === 3) { b.organ(w, v, q * 0.16, 0.06); b.keys(w, v, q * 0.22, 0.07); }
      if (!s.on && s.energy > 1) b.organ(w, [v[0], v[2]], q * 0.12, 0.022);
      var line = s.energy === 1 ? { 0: 0 } : { 0: 0, 3: 0, 4: s.ch.third, 5: 7, 6: s.energy === 3 ? 12 : 7 };
      if (line[s.i] != null) b.bass(w, root + line[s.i], q * (s.i === 0 ? 1.1 : 0.45), 0.55);
      if (s.energy === 3 && !s.on) b.shaker(w, 0.05);
      if (s.tune) b.bell(w, s.tune[0], s.tune[1] + 0.2, 0.12);
    },
    disco: function (b, s) {
      var v = s.ch.voices, root = s.ch.bass, w = s.when, q = s.spb;
      b.bass(w, s.on ? root : root + 12, q * 0.4, s.on ? 0.44 : 0.34);
      if (s.energy > 1) [0, 0.25].forEach(function (late, j) {
        var strong = (s.i === 1 && !j) || (s.i === 3 && j) || (s.i === 6 && !j);
        v.slice(1).forEach(function (n) { b.guitar(w + late * q, n, q * 0.12, strong ? 0.26 : 0.1, 'mute', 0.35); });
      });
      if (s.i === 0) b.pad(w, v.map(function (n) { return n + 12; }), s.len * 0.97, s.energy === 3 ? 0.024 : 0.013);
      if (s.energy === 3 && (s.i === 0 || s.i === 3)) b.keys(w, v, q * 0.5, 0.06);
      if (s.tune) b.lead(w, s.tune[0], s.tune[1], 0.07);
    },
    ballad: function (b, s) {
      var v = s.ch.voices, root = s.ch.bass, w = s.when, q = s.spb;
      var run = [v[0], v[1], v[2], v[0] + 12, v[2], v[1], v[2], v[1]][s.i];
      V.piano.play(run, w, s.on ? 62 : 48, q * 1.6, A.buses.music);
      if (s.i === 0) {
        V.piano.play(root, w, 66, s.len * 0.95, A.buses.music);
        if (s.energy > 1) b.pad(w, v, s.len * 0.98, s.energy === 3 ? 0.034 : 0.018);
      }
      if (s.energy > 1 && (s.i === 0 || (s.i === 4 && s.energy === 3))) b.bass(w, root, q * (s.energy === 3 ? 1.9 : 3.6), 0.34);
      if (s.tune) b.bell(w, s.tune[0], s.tune[1] + 0.5, 0.11);
    },
    synth: function (b, s) {
      var v = s.ch.voices, root = s.ch.bass, w = s.when, q = s.spb;
      var arp = [v[0], v[1], v[2], v[0] + 12];
      if (s.energy > 1) b.bass(w, root, q * 0.36, s.on ? 0.4 : 0.32);
      else if (s.i === 0) b.bass(w, root, s.len * 0.95, 0.36);
      [0, 0.25].forEach(function (late, j) { b.blip(w + late * q, arp[(s.i * 2 + j) % 4] + 12, q * 0.2, s.energy === 3 ? 0.045 : 0.055, j ? 0.4 : -0.4); });
      if (s.i === 0) b.pad(w, v, s.len * 0.99, s.energy === 3 ? 0.036 : 0.022);
      if (s.tune) b.lead(w, s.tune[0], s.tune[1] * 1.02, 0.085);
    }
  };

  // One very short synth note, for quick running patterns.
  band.blip = function (when, midi, dur, level, pan) {
    var c = A.ctx, t = Math.max(when, c.currentTime), o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), end = g;
    o.type = 'sawtooth';
    o.frequency.value = mtof(midi);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2600, t);
    f.frequency.exponentialRampToValueAtTime(500, t + dur);
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g);
    if (c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = pan; g.connect(end); }
    end.connect(this.out); end.connect(this.echo);
    o.start(t); o.stop(t + dur + 0.02);
  };

  // A plucked string: a burst of noise going round a loop that is one wave long, losing a little
  // brightness each time (the Karplus-Strong method). crunch and chug play root, fifth and octave
  // through a soft overdrive, as a rock guitar does.
  function pluckedString(c, midi, kind) {
    var sr = 22050, heavy = kind === 'crunch' || kind === 'chug', short = kind === 'mute' || kind === 'chug';
    var n = Math.floor(sr * (short ? 0.35 : 2)), d = new Float32Array(n), i;
    (heavy ? [0, 7, 12] : [0]).forEach(function (up, k) {
      var wave = sr / mtof(midi + up) - 0.5, len = Math.floor(wave), part = wave - len, loop = new Float32Array(len + 1);
      var seed = midi * 131 + up * 17 + 7, last = 0;
      for (var j = 0; j <= len; j++) {
        seed = (seed * 16807) % 2147483647;
        last = last * (heavy ? 0.35 : 0.5) + (seed / 2147483647 * 2 - 1) * (heavy ? 0.65 : 0.5);
        loop[j] = last;
      }
      var keep = short ? 0.965 : 0.9965, at = 0, prev = 0, wait = Math.floor(k * sr * 0.004);
      for (i = wait; i < n; i++) {
        var a = loop[at], next = loop[(at + 1) % (len + 1)];
        var v = a + (next - a) * (1 - part);
        d[i] += v * (heavy ? 0.6 : 1);
        loop[at] = keep * (0.5 * v + 0.5 * prev);
        prev = v;
        at = (at + 1) % (len + 1);
      }
    });
    if (heavy) {
      var l1 = 0, l2 = 0, hi = 0;
      for (i = 0; i < n; i++) {
        var x = Math.tanh(d[i] * (kind === 'chug' ? 5 : 9));
        l1 += 0.5 * (x - l1); l2 += 0.5 * (l1 - l2); hi += 0.012 * (l2 - hi);
        d[i] = l2 - hi;
      }
    }
    var peak = 0;
    for (i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (i = 0; i < n; i++) d[i] = d[i] / (peak || 1) * Math.min(1, i / 30) * Math.min(1, (n - i) / 1200);
    var buf = c.createBuffer(1, n, sr);
    buf.copyToChannel(d, 0);
    return buf;
  }

  // A short, soft room sound made from fading noise.
  function roomImpulse(c) {
    var len = Math.floor(c.sampleRate * 1.3);
    var buf = c.createBuffer(2, len, c.sampleRate);
    for (var chn = 0; chn < 2; chn++) {
      var d = buf.getChannelData(chn);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    return buf;
  }
})(window.V);
