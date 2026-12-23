'use strict';
/*
 * Works out a song's chords from the recording: for every half bar, which of the 24 major and
 * minor chords fits best. It is a good first draft, not a transcription, so each answer comes
 * with a "sure" score and the chord page lets a person correct it.
 *
 * Runs in a background worker, using the maths helpers in beat.js.
 */
(function (root) {
  if (!root.V && typeof importScripts === 'function') importScripts('beat.js');
  var tools = root.V ? root.V.beat.tools : (root.beatTools || (typeof require === 'function' && require('./beat.js').tools));
  var NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  var HOP = 1024, TREBLE = 4096, BASS = 8192;
  // How much better a new chord has to fit before we believe the harmony moved.
  var MOVE_ON_BAR = 0.16, MOVE_MID_BAR = 0.26;
  // The rest were set by checking against a real recording and generated songs with known chords.
  var BASS_SAYS = 0.55;              // how much the bass note counts, next to the notes above it
  var VOICE_FROM = 420;              // above this (Hz) tones count less and less, because that is mostly singing
  var IN_KEY = 0.13;                 // a head start for the six chords that belong to the song's key
  var LOW_NOTE = 26, LOW_NOTES = 32; // the bass range, as MIDI notes
  var ALWAYS_THERE = 0.3;            // a low note heard in all but this share of the song is a drum, not a bass line
  var LOOP_SAYS = 0.7;               // how much bars at the same place in a repeating loop back each other up

  function chordName(c) { return NAMES[c % 12] + (c >= 12 ? 'm' : ''); }

  // Finds the clear tones in one slice of sound: calls each(frequency, strength).
  function tones(fft, win, x, centre, sr, lo, hi, each) {
    var n = win.length, re = new Float32Array(n), im = new Float32Array(n), o = centre - n / 2, i;
    for (i = 0; i < n; i++) re[i] = (x[o + i] || 0) * win[i];
    fft(re, im);
    var a = Math.max(2, Math.floor(lo * n / sr)), b = Math.min(n / 2 - 2, Math.ceil(hi * n / sr)), mag = new Float32Array(b + 2), top = 0;
    for (i = a - 1; i <= b + 1; i++) { mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]); top = Math.max(top, mag[i]); }
    for (i = a; i <= b; i++) {
      if (mag[i] < top * 0.02 || mag[i] < mag[i - 1] || mag[i] <= mag[i + 1]) continue;
      var l = Math.log(mag[i - 1] + 1e-9), m = Math.log(mag[i] + 1e-9), r = Math.log(mag[i + 1] + 1e-9);
      var shift = 0.5 * (l - r) / (l - 2 * m + r || 1);
      each((i + shift) * sr / n, Math.sqrt(mag[i]));      // the square root stops one loud note drowning the rest
    }
  }
  function hann(n) { var w = new Float32Array(n); for (var i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n); return w; }
  function unit(v) { var s = 0; v.forEach(function (x) { s += x * x; }); s = Math.sqrt(s) || 1; return v.map(function (x) { return x / s; }); }

  function size(v) { return Math.sqrt(v.reduce(function (s, x) { return s + x * x; }, 0)); }
  function middle(list, share) { return list.slice().sort(function (p, q) { return p - q; })[Math.floor(list.length * share)] || 0; }

  // How well each of the 24 chords explains one stretch: the notes heard, and the bass underneath.
  // `trust` is 0 to 1: how clearly there is a bass at all.
  function fits(treble, bass, trust) {
    var t = unit(treble), b = unit(bass).map(function (v) { return v * trust; }), out = [];
    for (var c = 0; c < 24; c++) {
      var r = c % 12, third = (r + (c >= 12 ? 3 : 4)) % 12, fifth = (r + 7) % 12, other = (r + (c >= 12 ? 4 : 3)) % 12;
      out.push((t[r] + t[third] + 0.9 * t[fifth]) / 1.68 - 0.25 * t[other] + BASS_SAYS * b[r] + 0.1 * b[fifth] + (c < 12 ? 0.28 : 0.08) * b[third]);
    }
    return out;
  }

  // How alike two stretches are, from the way all 24 chords fit them. 1 is the same, 0 is unrelated.
  function alike(a, b) {
    var ma = 0, mb = 0, x = 0, y = 0, z = 0, i;
    for (i = 0; i < 24; i++) { ma += a[i] / 24; mb += b[i] / 24; }
    for (i = 0; i < 24; i++) { x += (a[i] - ma) * (b[i] - mb); y += (a[i] - ma) * (a[i] - ma); z += (b[i] - mb) * (b[i] - mb); }
    return x / (Math.sqrt(y * z) || 1);
  }
  // Most songs go round a loop of four or eight bars. Where the bars around two places match, a clear
  // bar helps a muddy one.
  function shareLoops(scores) {
    return scores.map(function (f, u) {
      if (!f) return f;
      var out = f.slice(), total = 1;
      [8, -8, 16, -16].forEach(function (d) {
        var g = scores[u + d], match = 0, n = 0;
        if (!g) return;
        for (var j = -3; j <= 3; j++) if (scores[u + j] && scores[u + d + j]) { match += alike(scores[u + j], scores[u + d + j]); n++; }
        var w = LOOP_SAYS * Math.pow(Math.max(0, match / n), 4);
        for (var c = 0; c < 24; c++) out[c] += w * g[c];
        total += w;
      });
      return out.map(function (v) { return v / total; });
    });
  }

  // Major keys, written as the seven chords that belong to each. A minor key shares its relative major's.
  function keyChords(k) {
    return [k, (k + 5) % 12, (k + 7) % 12, 12 + (k + 2) % 12, 12 + (k + 4) % 12, 12 + (k + 9) % 12];
  }
  function bestKey(scores) {
    var best = null;
    for (var k = 0; k < 12; k++) {
      var own = keyChords(k), s = 0;
      scores.forEach(function (f) { if (f) { var top = 0; own.forEach(function (c) { top = Math.max(top, f[c]); }); s += top; } });
      if (!best || s > best.s) best = { k: k, s: s };
    }
    return best.k;
  }

  // The likeliest run of chords, given that chords mostly change on beat one and seldom elsewhere.
  function bestPath(scores, units) {
    var cost = null, back = [];
    scores.forEach(function (f, u) {
      var now = new Float64Array(24), from = new Int8Array(24), top = 0;
      if (cost) for (var c = 1; c < 24; c++) if (cost[c] > cost[top]) top = c;
      var move = units[u].one ? MOVE_ON_BAR : MOVE_MID_BAR;
      for (c = 0; c < 24; c++) {
        var stay = cost ? cost[c] : 0, jump = cost ? cost[top] - move : 0;
        from[c] = stay >= jump ? c : top;
        now[c] = Math.max(stay, jump) + (f ? f[c] : 0);
      }
      back.push(from);
      cost = now;
    });
    var at = 0, path = [];
    for (var c = 1; c < 24; c++) if (cost[c] > cost[at]) at = c;
    for (var u = scores.length - 1; u >= 0; u--) { path[u] = at; at = back[u][at]; }
    return path;
  }

  // units: [{a, b (seconds), one (does it start a bar?)}]
  // Returns { chords: [name, or '-' for silence], sure: [0 to 1], key: name, cents: how far from standard tuning }
  function find(channels, sr, units) {
    var mono = tools.shrink(channels, sr), x = mono.data, rate = mono.sr;
    var fftT = tools.makeFft(TREBLE), fftB = tools.makeFft(BASS), winT = hann(TREBLE), winB = hann(BASS);
    var frames = units.map(function () { return []; }), sx = 0, sy = 0, all = 0;
    units.forEach(function (u, i) {
      var from = Math.round((u.a + 0.06) * rate), to = Math.round((u.b - 0.02) * rate);
      for (var o = from; o < to; o += HOP) {
        var e = 0, high = [], low = [];
        for (var j = o; j < o + HOP && j < x.length; j += 4) e += x[j] * x[j];
        tones(fftT, winT, x, o, rate, 125, 2100, function (f, m) {
          high.push([f, m]);
          var frac = 12 * Math.log2(f / 440), a = 2 * Math.PI * (frac - Math.round(frac));
          sx += m * Math.cos(a); sy += m * Math.sin(a);
        });
        tones(fftB, winB, x, o, rate, 38, 210, function (f, m) { low.push([f, m]); });
        frames[i].push({ e: Math.sqrt(4 * e / HOP), high: high, low: low });
        all += Math.sqrt(4 * e / HOP);
      }
    });
    var count = frames.reduce(function (t, f) { return t + f.length; }, 0), loud = all / Math.max(1, count);
    var cents = 100 * Math.atan2(sy, sx) / (2 * Math.PI), ref = 440 * Math.pow(2, cents / 1200);
    function add(v, f, m) {
      var p = 69 + 12 * Math.log2(f / ref), n = Math.round(p), d = p - n;
      v[((n % 12) + 12) % 12] += m * Math.exp(-d * d / 0.045);
    }
    // The bass line, note by note, without whatever hums or thumps on one note all through the song.
    var lows = frames.map(function (list) {
      var v = new Array(LOW_NOTES).fill(0);
      list.forEach(function (fr) {
        fr.low.forEach(function (q) {
          var p = 69 + 12 * Math.log2(q[0] / ref), n = Math.round(p), d = p - n;
          if (n >= LOW_NOTE && n < LOW_NOTE + LOW_NOTES) v[n - LOW_NOTE] += q[1] * Math.exp(-d * d / 0.045) / list.length;
        });
      });
      return v;
    });
    if (lows.length) {
      var floor = lows[0].map(function (_, i) { return middle(lows.map(function (v) { return v[i]; }), ALWAYS_THERE); });
      lows = lows.map(function (v) { return v.map(function (x, i) { return Math.max(0, x - floor[i]); }); });
    }
    var usual = middle(lows.map(size), 0.5) || 1;
    var scores = shareLoops(frames.map(function (list, u) {
      var t = new Array(12).fill(0), b = new Array(12).fill(0), e = 0;
      list.forEach(function (fr) {
        e += fr.e;
        // A tone may be the overtone of a lower note, so it votes a little for those too.
        fr.high.forEach(function (q) {
          var m = q[1] * Math.min(1, VOICE_FROM / q[0]);
          add(t, q[0], m); add(t, q[0] / 3, m * 0.3); add(t, q[0] / 5, m * 0.15);
        });
      });
      lows[u].forEach(function (x, i) { b[(LOW_NOTE + i) % 12] += x; });
      return !list.length || e / list.length < loud * 0.06 ? null : fits(t, b, Math.min(1, 1.4 * size(b) / usual));
    }));
    var key = bestKey(scores), own = keyChords(key);
    var nudged = scores.map(function (f) { return f && f.map(function (v, c) { return v + (own.indexOf(c) >= 0 ? IN_KEY : 0); }); });
    var path = scores.length ? bestPath(nudged, units) : [], sure = [];
    path.forEach(function (c, u) {
      var f = nudged[u], rival = 0;
      if (f) f.forEach(function (v, i) { if (i !== c) rival = Math.max(rival, v); });
      sure.push(f ? Math.max(0, Math.min(1, 0.5 + (f[c] - rival) * 2.5)) : 1);
    });
    // A minor key and its relative major use the same chords; name it by which home chord is heard more.
    var major = 0, minor = 0;
    path.forEach(function (c) { if (c === key) major++; if (c === 12 + (key + 9) % 12) minor++; });
    return {
      chords: path.map(function (c, u) { return scores[u] ? chordName(c) : '-'; }), sure: sure,
      key: minor > major * 1.3 ? chordName(12 + (key + 9) % 12) : chordName(key), cents: Math.round(cents)
    };
  }

  var api = { find: find };
  if (root.V) { root.V.chordFinder = api; return; }
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.onmessage = function (e) {
    try { root.postMessage({ ok: find(e.data.channels, e.data.sr, e.data.units) }); }
    catch (err) { root.postMessage({ error: String(err && err.message || err) }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
