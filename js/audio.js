'use strict';
/*
 * Audio: a recorded drum kit (with synthesised drums as the fallback while it
 * loads, or if it can't), and the metronome. The backing band is in band.js.
 * Everything is scheduled on the Web Audio clock.
 *
 * The drum recordings in sounds/kit come from Virtuosity Drums by Versilian
 * Studios, released under Creative Commons 0. See sounds/kit/CREDITS.md.
 */
(function (V) {
  var A = V.audio = {
    ctx: null,
    master: null,
    buses: {},
    noise: null,
    _offset: null,
    // Loudness: boost, then limit. Measured at about twice the original level
    // (+6.6 dB average) with peaks held under full scale.
    BOOST: 2.5,
    LIMIT_DB: -6,
    LIMIT_RELEASE: 0.02,

    ensure: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        var c = this.ctx = new AC({ latencyHint: 'interactive' });
        this.master = c.createGain();
        this.master.gain.value = V.store.settings.volume;
        var comp = c.createDynamicsCompressor();
        comp.threshold.value = -12;
        comp.ratio.value = 4;
        this.master.connect(comp);
        // Overall loudness boost. A limiter evens out the peaks, then a soft clipper
        // makes sure nothing ever goes over full scale, so louder never means crackly.
        var boost = c.createGain();
        boost.gain.value = this.BOOST;
        var limiter = c.createDynamicsCompressor();
        limiter.threshold.value = this.LIMIT_DB;
        limiter.knee.value = 0;
        limiter.ratio.value = 20;
        limiter.attack.value = 0.001;
        limiter.release.value = this.LIMIT_RELEASE;
        var safety = c.createWaveShaper();
        safety.curve = softClipCurve();
        safety.oversample = 'none';
        comp.connect(boost);
        boost.connect(limiter);
        limiter.connect(safety);
        safety.connect(c.destination);
        var self = this;
        ['drums', 'click', 'music', 'song'].forEach(function (n) {
          var g = c.createGain();
          g.connect(self.master);
          self.buses[n] = g;
        });
        this.buses.drums.gain.value = 0.9;
        this.buses.click.gain.value = 0.55;
        this.buses.music.gain.value = 0.34;
        this.buses.song.gain.value = 1;      // each song sets its own level (see songs.js)
        this.noise = makeNoise(c);
        if (V.store.settings.audioOutput) this.applyOutput();
        this.loadKit();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },

    /* ---------- Which speakers the sound comes out of ---------- */
    canChooseOutput: function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      return !!(AC && 'setSinkId' in AC.prototype && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices);
    },

    // Real output devices. Chrome hides them (empty ids) until the page has microphone permission.
    listOutputs: function () {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return Promise.resolve([]);
      return navigator.mediaDevices.enumerateDevices().then(function (devs) {
        return devs.filter(function (d) {
          return d.kind === 'audiooutput' && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications';
        }).map(function (d) { return { id: d.deviceId, label: d.label || 'Speaker' }; });
      }).catch(function () { return []; });
    },

    // Ask once so Chrome reveals speaker names. The microphone stream is stopped straight away; nothing is recorded.
    revealOutputs: function () {
      return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        stream.getTracks().forEach(function (t) { t.stop(); });
        return true;
      }).catch(function () { return false; });
    },

    applyOutput: function () {
      var c = this.ctx, s = V.store.settings;
      if (!c || !c.setSinkId) return Promise.resolve(false);
      if (!s.audioOutput) return c.setSinkId('').then(function () { return true; }).catch(function () { return false; });
      return this.listOutputs().then(function (outs) {
        var match = outs.find(function (o) { return o.id === s.audioOutput; }) ||
          (s.audioOutputLabel && outs.find(function (o) { return o.label === s.audioOutputLabel; }));
        if (!match) return false; // unplugged: stay on the computer's default
        if (match.id !== s.audioOutput) { s.audioOutput = match.id; V.store.saveSettings(); }
        return c.setSinkId(match.id).then(function () { return true; });
      }).catch(function (e) { console.warn('Could not switch speakers', e); return false; });
    },

    setOutput: function (id, label) {
      var s = V.store.settings;
      s.audioOutput = id || '';
      s.audioOutputLabel = id ? (label || '') : '';
      V.store.saveSettings();
      this.ensure();
      return this.applyOutput();
    },

    testSound: function () {
      var c = this.ensure();
      if (!c) return;
      var t = c.currentTime + 0.05;
      this.drum('kick', t, 110);
      this.drum('hihat', t, 90);
      this.drum('snare', t + 0.3, 110);
      this.drum('hihat', t + 0.3, 90);
      this.drum('crash', t + 0.6, 100);
      this.drum('kick', t + 0.6, 110);
    },

    setVolume: function (v) {
      V.store.settings.volume = v;
      if (this.master) this.master.gain.value = v;
    },

    // Convert a performance.now() time to the audio clock, so a sound
    // scheduled for "beat 3" leaves the speakers when beat 3 crosses the line.
    perfToCtx: function (perfMs) {
      var c = this.ctx;
      var sample = null;
      if (c.getOutputTimestamp) {
        var ts = c.getOutputTimestamp();
        if (ts && ts.performanceTime > 0) sample = ts.contextTime - ts.performanceTime / 1000;
      }
      if (sample === null) {
        var lat = c.outputLatency || c.baseLatency || 0;
        sample = c.currentTime - performance.now() / 1000 - lat;
      }
      // Smooth jitter between calls.
      if (this._offset === null || Math.abs(sample - this._offset) > 0.04) this._offset = sample;
      else this._offset = this._offset * 0.9 + sample * 0.1;
      return perfMs / 1000 + this._offset;
    },

    /* ---------- The recorded kit ---------- */
    kit: { bufs: {}, turn: {}, loaded: 0, total: 0, state: 'idle' },   // state: idle | loading | ready | failed

    loadKit: function () {
      var kit = this.kit, c = this.ctx, self = this;
      if (kit.state !== 'idle' || !c || !window.fetch) return;
      kit.state = 'loading';
      var names = [];
      Object.keys(KIT).forEach(function (k) {
        KIT[k].layers.forEach(function (layer) { layer.forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
      });
      kit.total = names.length;
      Promise.all(names.map(function (name) {
        return fetch('sounds/kit/' + name + '.mp3')
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
          .then(function (data) { return decode(c, data); })
          .then(function (buf) { kit.bufs[name] = { buf: buf, at: onset(buf) }; kit.loaded++; })
          .catch(function () { /* that sound stays synthesised */ });
      })).then(function () {
        kit.state = kit.loaded ? 'ready' : 'failed';
        self.kitEvents.emit(kit.state);
      });
    },
    kitEvents: V.emitter(),

    // Plays a recorded hit. Returns false if that drum isn't loaded, so the caller can synthesise it.
    sample: function (lane, t, v, open) {
      var def = KIT[lane === 'hihat' && open ? 'hihatOpen' : lane];
      if (!def) return false;
      var n = def.layers.length;
      var layer = def.layers[Math.min(n - 1, Math.floor(Math.pow(v, 0.9) * n))];
      var kit = this.kit;
      var turn = kit.turn[lane] = ((kit.turn[lane] || 0) + 1) % 64;   // take turns between takes of the same hit
      var s = kit.bufs[layer[turn % layer.length]] || kit.bufs[layer[0]];
      if (!s) return false;
      var c = this.ctx;
      var src = c.createBufferSource();
      src.buffer = s.buf;
      if (def.rate) src.playbackRate.value = def.rate;
      var g = c.createGain();
      g.gain.value = def.gain * (0.3 + 0.7 * v * v) * (0.96 + Math.random() * 0.08);
      src.connect(g);
      g.connect(this.buses.drums);
      src.start(t, s.at);
      if (lane === 'hihat') {
        // Closing the hi-hat stops an open one ringing, as it does on a real kit.
        var ringing = this._openHat;
        if (ringing) {
          ringing.gain.cancelScheduledValues(t);
          ringing.gain.setValueAtTime(ringing.gain.value, t);
          ringing.gain.linearRampToValueAtTime(0, t + 0.05);
          this._openHat = null;
        }
        if (open) this._openHat = g;
      }
      return true;
    },

    drum: function (lane, when, vel, open) {
      var c = this.ensure();
      if (!c) return;
      var t = Math.max(when == null ? c.currentTime : when, c.currentTime);
      var v = V.clamp((vel == null ? 100 : vel) / 127, 0.15, 1);
      if (this.sample(lane, t, v, open)) return;
      var out = this.buses.drums;
      switch (lane) {
        case 'kick': kick(c, out, t, v); break;
        case 'snare': snare(c, out, t, v); break;
        case 'hihat': noiseHit(c, out, t, 0.32 * v, open ? 0.32 : 0.05, 'highpass', 7500); break;
        case 'crash':
          noiseHit(c, out, t, 0.38 * v, 1.3, 'highpass', 4800);
          noiseHit(c, out, t, 0.16 * v, 0.6, 'bandpass', 3200, 0.8);
          break;
        case 'ride':
          noiseHit(c, out, t, 0.18 * v, 0.7, 'bandpass', 8200, 1.4);
          tone(c, out, t, 'triangle', 2450, 2450, 0.07 * v, 0.45);
          tone(c, out, t, 'sine', 3700, 3700, 0.04 * v, 0.3);
          break;
        case 'tom1': tom(c, out, t, v, 250); break;
        case 'tom2': tom(c, out, t, v, 190); break;
        case 'tom3': tom(c, out, t, v, 130); break;
      }
    },

    // A few rising notes for a job well done: one for each star, and a sparkle on top for three.
    chime: function (n) {
      var c = this.ensure(), self = this;
      if (!c) return;
      [523.25, 659.25, 783.99, 1046.5].slice(0, n === 3 ? 4 : n).forEach(function (f, i) {
        var t = c.currentTime + 0.12 + i * 0.18;
        tone(c, self.buses.click, t, 'sine', f, f, 0.4, 0.5);
        tone(c, self.buses.click, t, 'triangle', f * 2, f * 2, 0.12, 0.25);
      });
    },

    click: function (when, accent) {
      var c = this.ensure();
      if (!c) return;
      var t = Math.max(when, c.currentTime);
      tone(c, this.buses.click, t, 'triangle', accent ? 1760 : 1320, accent ? 1760 : 1320, accent ? 0.7 : 0.45, 0.045);
    }
  };

  // If the chosen speakers are unplugged and plugged back in, switch back to them.
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener('devicechange', function () {
      if (A.ctx && V.store.settings.audioOutput) A.applyOutput();
    });
  }

  // Which recordings play for each drum. Each inner list is one loudness layer, soft to loud,
  // and holds one or more takes of the same hit. The middle tom is the high tom tuned down.
  var KIT = {
    kick:      { gain: 0.6, layers: [['kick-1'], ['kick-2'], ['kick-3', 'kick-4']] },
    snare:     { gain: 0.5,  layers: [['snare-1'], ['snare-2'], ['snare-3'], ['snare-4', 'snare-5']] },
    hihat:     { gain: 0.32,  layers: [['hihat-1', 'hihat-2'], ['hihat-3', 'hihat-4'], ['hihat-5', 'hihat-6']] },
    hihatOpen: { gain: 0.32,  layers: [['hihat-open-1'], ['hihat-open-2']] },
    tom1:      { gain: 0.55, layers: [['tom-high-1'], ['tom-high-2'], ['tom-high-3']] },
    tom2:      { gain: 0.58,  layers: [['tom-high-1'], ['tom-high-2'], ['tom-high-3']], rate: 0.8 },
    tom3:      { gain: 0.58,  layers: [['tom-low-1'], ['tom-low-2'], ['tom-low-3']] },
    crash:     { gain: 0.36, layers: [['crash-1'], ['crash-2']] },
    ride:      { gain: 0.32,  layers: [['ride-1'], ['ride-2', 'ride-3']] }
  };

  function decode(c, data) {
    return new Promise(function (resolve, reject) {
      var p = c.decodeAudioData(data, resolve, reject);   // callback form for older browsers
      if (p && p.catch) p.catch(reject);
    });
  }

  // Where the hit really starts, in seconds. Skipping any silence an encoder
  // added keeps a recorded drum as immediate as a synthesised one.
  function onset(buf) {
    var d = buf.getChannelData(0);
    var limit = Math.min(d.length, Math.floor(buf.sampleRate * 0.08));
    for (var i = 0; i < limit; i++) {
      if (d[i] > 0.02 || d[i] < -0.02) return Math.max(0, i / buf.sampleRate - 0.001);
    }
    return 0;
  }

  // Untouched below 0.8, then eases toward full scale instead of clipping hard.
  function softClipCurve() {
    var n = 2048, curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
      var y = a <= 0.8 ? a : 0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2);
      curve[i] = x < 0 ? -y : y;
    }
    return curve;
  }

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function makeNoise(c) {
    var len = c.sampleRate * 2;
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function envGain(c, t, peak, decay, dest) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.002 + decay);
    g.connect(dest);
    return g;
  }

  function noiseHit(c, out, t, peak, decay, type, freq, q) {
    var s = c.createBufferSource();
    s.buffer = A.noise;
    var f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q || 0.7;
    var g = envGain(c, t, peak, decay, out);
    s.connect(f); f.connect(g);
    s.start(t, Math.random() * 1.5);
    s.stop(t + decay + 0.05);
  }

  function tone(c, out, t, type, f0, f1, peak, decay) {
    var o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + decay * 0.6);
    var g = envGain(c, t, peak, decay, out);
    o.connect(g);
    o.start(t);
    o.stop(t + decay + 0.05);
  }

  function kick(c, out, t, v) {
    tone(c, out, t, 'sine', 155, 46, 1.0 * v, 0.42);
    noiseHit(c, out, t, 0.18 * v, 0.012, 'highpass', 2500);
  }
  function snare(c, out, t, v) {
    noiseHit(c, out, t, 0.6 * v, 0.17, 'highpass', 1700);
    tone(c, out, t, 'triangle', 200, 150, 0.45 * v, 0.1);
  }
  function tom(c, out, t, v, f) {
    tone(c, out, t, 'sine', f, f * 0.68, 0.85 * v, 0.38);
    noiseHit(c, out, t, 0.06 * v, 0.05, 'bandpass', f * 4, 1);
  }

  // Shared with band.js.
  A.noiseHit = function (out, t, peak, decay, type, freq, q) { noiseHit(A.ctx, out, t, peak, decay, type, freq, q); };

})(window.V);
