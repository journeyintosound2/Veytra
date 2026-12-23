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
 */
(function (V) {
  var A = V.audio;
  var NOTE_IDX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

  // The bass has a sine underneath the saw for weight, so it is turned down to sit under the drums.
  var BASS_TRIM = 0.5;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function parseChord(name) {
    var m = /^([A-G](?:#|b)?)(m?)/.exec(name || 'C');
    var root = NOTE_IDX[m ? m[1] : 'C'];
    var minor = !!(m && m[2] === 'm');
    var bass = 40 + ((root - 4 + 12) % 12);        // E2..D#3
    var voices = [root, root + (minor ? 3 : 4), root + 7].map(function (n) {
      var midi = 60 + n;
      while (midi > 70) midi -= 12;
      return midi;
    }).sort(function (a, b) { return a - b; });
    return { bass: bass, voices: voices };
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
