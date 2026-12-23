'use strict';
/*
 * The app's own piano sound, for Listen, the on-screen keys and hearing a song's chords.
 * Each note is worked out once as a short recording and then replayed, so playing it costs
 * almost nothing on an older computer. When a real piano is connected its own sound is used.
 */
(function (V) {
  var A = V.audio, SECONDS = 3.2;
  var store = {};       // {midi note: AudioBuffer}
  var live = {};        // {midi note: gain} for keys being held on screen

  function render(midi) {
    if (store[midi]) return store[midi];
    var sr = 22050, n = Math.floor(sr * SECONDS), d = new Float32Array(n);
    var f0 = 440 * Math.pow(2, (midi - 69) / 12);
    var stiff = 0.00012 * Math.pow(2, (midi - 60) / 9);      // piano strings run a little sharp as they go up
    var last = 1.1 * Math.pow(2, (60 - midi) / 18);          // low notes ring for longer
    for (var h = 1; h <= 14; h++) {
      var f = f0 * h * Math.sqrt(1 + stiff * h * h);
      if (f > sr * 0.45) break;
      var amp = Math.pow(h, -1.25) * Math.exp(-h * (midi - 36) / 420) * (h % 7 === 0 ? 0.25 : 1);
      var fast = Math.exp(-1 / (sr * last * 0.32 / Math.pow(h, 0.7))), slow = Math.exp(-1 / (sr * last * 1.5 / Math.pow(h, 0.5)));
      var e1 = amp * 0.72, e2 = amp * 0.28;
      // A turning point on a circle gives a sine wave without calling Math.sin for every sample.
      var w = 2 * Math.PI * f / sr, cw = Math.cos(w), sw = Math.sin(w), x = 1, y = 0;
      for (var i = 0; i < n; i++) {
        d[i] += y * (e1 + e2);
        var nx = x * cw - y * sw;
        y = x * sw + y * cw; x = nx;
        e1 *= fast; e2 *= slow;
      }
    }
    // The soft knock of the hammer, and a quick fade at each end.
    var knock = Math.floor(sr * 0.02), peak = 0;
    for (i = 0; i < knock; i++) d[i] += (Math.random() * 2 - 1) * 0.1 * Math.pow(1 - i / knock, 3);
    for (i = 0; i < 40; i++) d[i] *= i / 40;
    for (i = 0; i < 2000; i++) d[n - 1 - i] *= i / 2000;
    for (i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (i = 0; i < n; i++) d[i] /= peak;
    var buf = new AudioBuffer({ length: n, sampleRate: sr, numberOfChannels: 1 });
    buf.copyToChannel(d, 0);
    return (store[midi] = buf);
  }

  // Low, middle and high vary little enough that a brighter filter does for playing harder.
  function start(c, midi, when, vel, bus) {
    var src = c.createBufferSource(), tone = c.createBiquadFilter(), g = c.createGain();
    var v = V.clamp((vel || 80) / 127, 0.1, 1);
    src.buffer = render(midi);
    tone.type = 'lowpass';
    tone.frequency.value = 900 + 5200 * v;
    g.gain.value = 0.34 * (0.25 + 0.75 * v * v);
    src.connect(tone); tone.connect(g); g.connect(bus || A.buses.drums);
    src.start(when);
    return { src: src, g: g };
  }
  function fade(n, t) {
    n.g.gain.setTargetAtTime(0, t, 0.06);
    try { n.src.stop(t + 0.5); } catch (e) { /* already stopped */ }
  }

  V.piano = {
    // Work the notes out ahead of time, so nothing has to be done while the song is moving.
    prepare: function (notes) {
      if (A.ensure()) notes.forEach(render);
    },
    // The same, a note at a time while the page is idle, so pressing Play on an older computer doesn't stall.
    warm: function (notes) {
      var left = notes.filter(function (m) { return !store[m]; }), later = window.requestIdleCallback || function (f) { setTimeout(f, 60); };
      (function one() { if (left.length) later(function () { render(left.shift()); one(); }); })();
    },
    // Plays one note for `secs` seconds, starting at audio-clock time `when`. Returns a handle with stop().
    // bus: which volume it follows. Left out, it's as loud as the player's own notes.
    play: function (midi, when, vel, secs, bus) {
      var c = A.ensure();
      if (!c) return { stop: function () {} };
      var t = Math.max(when == null ? c.currentTime : when, c.currentTime), n = start(c, midi, t, vel, bus);
      fade(n, t + Math.max(0.08, secs || 1));
      return { stop: function () { n.g.gain.cancelScheduledValues(0); fade(n, c.currentTime); } };
    },
    down: function (midi, vel) {
      var c = A.ensure();
      if (!c) return;
      this.up(midi);
      live[midi] = start(c, midi, c.currentTime, vel);
    },
    up: function (midi) {
      if (!live[midi]) return;
      fade(live[midi], A.ctx.currentTime);
      delete live[midi];
    }
  };
})(window.V);
