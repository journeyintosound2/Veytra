'use strict';
/*
 * Finds the beat in a recording, and slows a recording down without changing its pitch.
 *
 * This is all arithmetic on sound samples, with no page or audio objects, so it runs in a
 * background worker (see songs.js) and the screen stays responsive. Loaded as an ordinary
 * script it just defines V.beat.
 */
(function (root) {
  var FFT = 512, HOP = 64, RATE = 11025;

  /* ---------- small maths helpers ---------- */
  function makeFft(n) {
    var cos = new Float32Array(n / 2), sin = new Float32Array(n / 2), rev = new Uint16Array(n);
    var bits = Math.log2(n);
    for (var i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
    for (i = 0; i < n; i++) { var r = 0; for (var b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
    return function (re, im) {
      for (var i = 0; i < n; i++) { var j = rev[i]; if (j > i) { var t = re[i]; re[i] = re[j]; re[j] = t; } }
      im.fill(0);
      for (var size = 2; size <= n; size *= 2) {
        var half = size / 2, step = n / size;
        for (var s = 0; s < n; s += size) {
          for (var k = 0; k < half; k++) {
            var c = cos[k * step], d = -sin[k * step], a = s + k, b = a + half;
            var xr = re[b] * c - im[b] * d, xi = re[b] * d + im[b] * c;
            re[b] = re[a] - xr; im[b] = im[a] - xi;
            re[a] += xr; im[a] += xi;
          }
        }
      }
    };
  }
  function meanOf(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
  function zscores(a) {
    var m = meanOf(a), v = 0;
    for (var i = 0; i < a.length; i++) v += (a[i] - m) * (a[i] - m);
    var sd = Math.sqrt(v / Math.max(1, a.length)) || 1;
    return a.map(function (x) { return (x - m) / sd; });
  }
  function at(env, x) {
    if (x < 0 || x >= env.length - 1) return 0;
    var i = Math.floor(x), f = x - i;
    return env[i] * (1 - f) + env[i + 1] * f;
  }

  /* ---------- when do notes start? ---------- */
  // Mixes to one channel at about 11 kHz, which is plenty for finding beats.
  function shrink(channels, sr) {
    var step = Math.max(1, Math.round(sr / RATE));
    var n = Math.floor(channels[0].length / step), out = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var s = 0;
      for (var c = 0; c < channels.length; c++) for (var k = 0; k < step; k++) s += channels[c][i * step + k];
      out[i] = s / (step * channels.length);
    }
    return { data: out, sr: sr / step };
  }

  // Follows how suddenly the low, middle and high sounds get louder.
  function onsets(mono) {
    var x = mono.data, sr = mono.sr, fft = makeFft(FFT);
    var frames = Math.max(0, Math.floor((x.length - FFT) / HOP) + 1);
    var win = new Float32Array(FFT), re = new Float32Array(FFT), im = new Float32Array(FFT);
    for (var i = 0; i < FFT; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FFT);
    var bin = sr / FFT, half = FFT / 2;
    var loEnd = Math.round(160 / bin), midEnd = Math.round(1800 / bin);
    var low = new Float32Array(frames), mid = new Float32Array(frames), high = new Float32Array(frames);
    var prev = new Float32Array(half), KEEP = 48;                 // 48 low bins (to about 1 kHz) describe the harmony
    var tone = new Float32Array(frames * KEEP);
    for (var f = 0; f < frames; f++) {
      var o = f * HOP;
      for (i = 0; i < FFT; i++) re[i] = x[o + i] * win[i];
      fft(re, im);
      for (var b = 1; b < half; b++) {
        var m = Math.log(1 + 20 * Math.sqrt(re[b] * re[b] + im[b] * im[b]));
        var d = m - prev[b];
        if (d > 0 && f) { if (b <= loEnd) low[f] += d; else if (b <= midEnd) mid[f] += d; else high[f] += d; }
        prev[b] = m;
        if (b <= KEEP) tone[f * KEEP + b - 1] = m;
      }
    }
    var parts = [low, mid, high].map(function (a) { var m = meanOf(a) || 1; return a.map(function (v) { return v / m; }); });
    var env = new Float32Array(frames), span = Math.round(0.4 * sr / HOP), sum = 0;
    var raw = new Float32Array(frames);
    for (f = 0; f < frames; f++) raw[f] = 1.4 * parts[0][f] + parts[1][f] + parts[2][f];
    // Take away the local average, so loud and quiet passages count about the same.
    for (f = 0; f < Math.min(span, frames); f++) sum += raw[f];
    for (f = 0; f < frames; f++) {
      if (f + span < frames) sum += raw[f + span];
      if (f - span - 1 >= 0) sum -= raw[f - span - 1];
      env[f] = Math.max(0, raw[f] - sum / (2 * span + 1));
    }
    return { env: env, low: parts[0], high: parts[2], tone: tone, keep: KEEP, fps: sr / HOP, lag: ONSET_LAG };
  }
  // Seconds from a note to the frame that notices it. Negative, because a frame is timed from the
  // start of its window and the rise shows once the note is well inside it. Measured with test songs.
  var ONSET_LAG = -0.034;

  /* ---------- how fast, and where do the beats fall? ---------- */
  // Lays every beat of the song on top of each other and measures how sharp the pile is.
  function fold(env, fps, bpm) {
    var BINS = 48, h = new Float32Array(BINS), period = fps * 60 / bpm;
    for (var i = 0; i < env.length; i++) {
      if (!env[i]) continue;
      var p = i / period;
      h[Math.floor((p - Math.floor(p)) * BINS) % BINS] += env[i];
    }
    var best = 0, total = 0, phase = 0;
    for (var b = 0; b < BINS; b++) {
      total += h[b];
      var s = h[b] + 0.7 * (h[(b + 1) % BINS] + h[(b + BINS - 1) % BINS]);
      if (s > best) { best = s; phase = b; }
    }
    return { score: total ? best / total : 0, phase: (phase + 0.5) / BINS };
  }

  function coarseTempo(env, fps) {
    var maxLag = Math.min(env.length - 1, Math.round(fps * 8.2)), acf = new Float32Array(maxLag + 1);
    var step = env.length > 60000 ? 2 : 1;
    for (var lag = Math.round(fps * 0.25); lag <= maxLag; lag++) {
      var s = 0;
      for (var i = 0; i + lag < env.length; i += step) s += env[i] * env[i + lag];
      acf[lag] = s / (env.length - lag);
    }
    var best = null;
    for (var bpm = 62; bpm <= 185; bpm += 0.1) {
      var beat = fps * 60 / bpm, score = 0;
      [1, 2, 4, 8].forEach(function (m) {
        var x = beat * m;
        if (x < maxLag - 1) score += Math.max(at(acf, x - 1), at(acf, x), at(acf, x + 1));
      });
      // Between "123" and "61.5" both are right; prefer the one people would tap their foot to.
      var oct = Math.log2(bpm / 112);
      score *= Math.exp(-0.5 * oct * oct / 0.16);
      if (!best || score > best.score) best = { bpm: bpm, score: score };
    }
    return best.bpm;
  }

  // A small tempo error adds up over a whole song, so home in to a hundredth of a beat per minute.
  function fineTempo(on, near, spread) {
    var best = null, step = 0.02;
    for (var b = near * (1 - spread); b <= near * (1 + spread); b += step) {
      var f = fold(on.env, on.fps, b);
      if (!best || f.score > best.score) best = { bpm: b, score: f.score };
    }
    var centre = best.bpm;
    for (b = centre - 0.03; b <= centre + 0.03; b += 0.004) {
      f = fold(on.env, on.fps, b);
      if (f.score > best.score) best = { bpm: b, score: f.score };
    }
    // Most modern songs are recorded to a whole-number tempo, or now and then to a half.
    var whole = Math.round(best.bpm), half = Math.round(best.bpm * 2) / 2;
    if (Math.abs(whole - best.bpm) >= 0.08) whole = half;
    if (Math.abs(whole - best.bpm) < (whole === half && whole % 1 ? 0.03 : 0.08)) {
      f = fold(on.env, on.fps, whole);
      if (f.score >= best.score * 0.93) best = { bpm: whole, score: f.score };
    }
    best.bpm = Math.round(best.bpm * 1000) / 1000;
    return best;
  }

  // The coarse guess can lock on to a relative of the real tempo, such as two thirds of it. The real
  // one lines up a whole bar later as well: kick with kick and snare with snare.
  function pickTempo(on) {
    var guess = coarseTempo(on.env, on.fps), best = null;
    function sameAfter(a, lag) {
      var s = 0, e = 0, k = Math.round(lag);
      for (var i = 0; i + k < a.length; i++) { s += a[i] * Math.max(a[i + k - 1] || 0, a[i + k], a[i + k + 1] || 0); e += a[i] * a[i]; }
      return e ? s / e : 0;
    }
    [1, 1.5, 2 / 3, 4 / 3, 0.75, 2, 0.5].forEach(function (m) {
      if (guess * m < 60 || guess * m > 190) return;
      var t = fineTempo(on, guess * m, 0.012), bar = on.fps * 240 / t.bpm, oct = Math.log2(t.bpm / 112);
      var fit = t.score * (sameAfter(on.low, bar) + sameAfter(on.high, bar)) * Math.exp(-0.5 * oct * oct / 0.2);
      if (!best || fit > best.fit) best = { fit: fit, bpm: t.bpm, score: t.score };
    });
    return best;
  }

  // Seconds from the start of the recording to the first beat. near (optional) is a time to stay close to.
  // stretch (optional) limits it to one steady stretch of the song.
  function beatPhase(on, bpm, near, stretch) {
    var period = 60 / bpm, best = null;
    var from = 0, to = period;
    if (near != null) { from = near - period * 0.22; to = near + period * 0.22; }
    var k0 = stretch ? Math.ceil(stretch.from / period) : 0;
    var beats = Math.floor((stretch ? stretch.to : on.env.length / on.fps) / period);
    for (var p = from; p < to; p += 0.002) {
      var s = 0;
      for (var k = k0; k < beats; k++) {
        var x = (p + k * period + on.lag) * on.fps;
        s += at(on.env, x) + 0.5 * (at(on.env, x - 1) + at(on.env, x + 1));
      }
      if (!best || s > best.s) best = { s: s, p: p };
    }
    return best ? best.p : 0;
  }

  // Which beat of the four is "one"? Drums and chords give it away: the kick and new chords
  // tend to land on one, and the snare on two and four.
  // from and to (seconds) limit it to one stretch of the song.
  function barPhase(on, bpm, phase, from, to) {
    var period = 60 / bpm, dur = Math.min(to || Infinity, on.env.length / on.fps);
    while (phase < (from || 0)) phase += period;
    var n = Math.floor((dur - phase) / period) - 1, L = [], S = [], H = [], prevTone = null;
    for (var k = 0; k < n; k++) {
      var c = Math.round((phase + k * period + on.lag) * on.fps), lo = 0, hi = 0;
      for (var j = c - 4; j <= c + 4; j++) if (j >= 0 && j < on.low.length) { lo = Math.max(lo, on.low[j]); hi = Math.max(hi, on.high[j]); }
      L.push(lo); S.push(hi);
      var t = new Float32Array(on.keep), a = Math.round(c + 0.15 * period * on.fps), b = Math.round(c + 0.9 * period * on.fps);
      for (j = Math.max(0, a); j < b && j < on.low.length; j++) for (var q = 0; q < on.keep; q++) t[q] += on.tone[j * on.keep + q];
      var change = 0;
      if (prevTone) {
        var dot = 0, x = 0, y = 0;
        for (q = 0; q < on.keep; q++) { dot += t[q] * prevTone[q]; x += t[q] * t[q]; y += prevTone[q] * prevTone[q]; }
        change = x && y ? 1 - dot / Math.sqrt(x * y) : 0;
      }
      H.push(change);
      prevTone = t;
    }
    if (n < 8) return { first: 0, sure: 0 };
    L = zscores(L); S = zscores(S); H = zscores(H);
    var scores = [0, 0, 0, 0];
    for (k = 0; k < n; k++) for (var p = 0; p < 4; p++) {
      var pos = ((k - p) % 4 + 4) % 4;
      if (pos === 0) scores[p] += 1.6 * H[k] + 0.8 * L[k] - 0.5 * S[k];
      else if (pos === 2) scores[p] += 0.4 * L[k] - 0.5 * S[k];
      else scores[p] += 0.5 * S[k] - 0.6 * L[k];
    }
    var order = [0, 1, 2, 3].sort(function (a, b) { return scores[b] - scores[a]; });
    return { first: order[0], sure: (scores[order[0]] - scores[order[1]]) / n };
  }

  /* ---------- songs that pause and pick up again ---------- */
  // Plenty of songs have a quiet middle where the pulse floats, and when the drums come back they
  // are no longer on the old count. This finds each stretch where the beat holds steady, by sliding
  // a 16-beat window along the song and seeing where the beats fall inside it.
  function steadyStretches(on, bpm) {
    var period = 60 / bpm, dur = on.env.length / on.fps, found = [];
    function gap(a, b) { var d = (((a - b) % period) + period) % period; return d > period / 2 ? d - period : d; }
    for (var w = 0; (w + 16) * period < dur; w += 4) {
      var start = w * period, scores = [], best = 0;
      for (var p = 0; p < period; p += 0.006) {
        var s = 0;
        for (var k = 0; k < 16; k++) s += at(on.env, (start + p + k * period + on.lag) * on.fps);
        scores.push(s);
        if (s > scores[best]) best = scores.length - 1;
      }
      var rival = 0;
      scores.forEach(function (v, i) { if (Math.abs(gap(i * 0.006, best * 0.006)) > 0.05) rival = Math.max(rival, v); });
      if (scores[best] < 1.5 * rival) continue;           // no clear beat here
      var phase = best * 0.006, last = found[found.length - 1];
      if (last && Math.abs(gap(phase, last.phase)) < 0.03) { last.to = start + 16 * period; last.n++; }
      else found.push({ phase: phase, from: start, to: start + 16 * period, n: 1 });
    }
    found = found.filter(function (f) { return f.n >= 4; });
    return found.filter(function (f, i) {
      if (!i || Math.abs(gap(f.phase, found[i - 1].phase)) >= 0.03) return true;
      found[i] = found[i - 1];                            // same count as before: not a restart
      return false;
    });
  }

  // How alike two moments sound, over n half-beats. 1 is identical.
  function alike(on, a, b, half, n) {
    var K = on.keep, sum = 0;
    for (var i = 0; i < n; i++) {
      var x = Math.round((a + (i + 0.4) * half) * on.fps) * K, y = Math.round((b + (i + 0.4) * half) * on.fps) * K;
      if (x < 0 || y < 0 || x + K > on.tone.length || y + K > on.tone.length) return 0;
      var mx = 0, my = 0, xy = 0, xx = 0, yy = 0, q;
      for (q = 0; q < K; q++) { mx += on.tone[x + q]; my += on.tone[y + q]; }
      mx /= K; my /= K;
      for (q = 0; q < K; q++) { var u = on.tone[x + q] - mx, v = on.tone[y + q] - my; xy += u * v; xx += u * u; yy += v * v; }
      sum += xx && yy ? xy / Math.sqrt(xx * yy) : 0;
    }
    return sum / n;
  }

  // Beat one after a restart. The best clue is a part heard earlier, usually the chorus: if it
  // matches, its bars are already known. Otherwise fall back on the kick, snare and chords.
  function barAfterRestart(on, bpm, phase, stretch, offset, before) {
    var period = 60 / bpm, bar = 4 * period, first = Math.ceil((stretch.from + 4 * period - phase) / period);
    var votes = [0, 0, 0, 0], n = 0;
    for (var k = first; phase + (k + 32) * period < stretch.to; k += 16) {
      var best = [0, 0, 0, 0];
      for (var j = 0; j < 4; j++) for (var t = offset; t + 32 * period < before; t += bar) {
        best[j] = Math.max(best[j], alike(on, t, phase + (k + j) * period, period / 2, 48));
      }
      for (j = 0; j < 4; j++) votes[(((k + j) % 4) + 4) % 4] += best[j];
      n++;
    }
    var order = [0, 1, 2, 3].sort(function (a, b) { return votes[b] - votes[a]; });
    if (n && (votes[order[0]] - votes[order[1]]) / n > 0.03) return { first: order[0], sure: true };
    var b = barPhase(on, bpm, phase, stretch.from, stretch.to);
    // barPhase counts from the first beat inside the stretch; turn that back into a count from zero.
    var skipped = Math.max(0, Math.ceil((stretch.from - phase) / period));
    return { first: (b.first + skipped) % 4, sure: b.sure > 0.1 };
  }

  // Of the bar lines near a moment, the one where the loudness changes most. way: 1 louder, -1 quieter.
  function bigChange(mono, start, bar, near, way) {
    function level(t) {
      var a = Math.max(0, Math.round(t * mono.sr)), b = Math.min(mono.data.length, Math.round((t + bar) * mono.sr)), s = 0;
      for (var i = a; i < b; i += 2) s += mono.data[i] * mono.data[i];
      return Math.sqrt(2 * s / Math.max(1, b - a));
    }
    var best = null, mid = Math.round((near - start) / bar);
    for (var k = Math.max(0, mid - 4); k <= mid + 4; k++) {
      var t = start + k * bar, jump = way * (level(t) - level(t - bar));
      if (way < 0 && k % 8 === 0) jump *= 1.5;            // parts of a song are mostly eight bars long
      if (!best || jump > best.jump) best = { t: t, jump: jump };
    }
    return best.t;
  }

  // Loudness in 400 slices, for the picture of the song and for finding where it starts and stops.
  function outline(mono) {
    var N = 400, x = mono.data, out = [], size = x.length / N, max = 0;
    for (var i = 0; i < N; i++) {
      var s = 0, a = Math.floor(i * size), b = Math.floor((i + 1) * size);
      for (var j = a; j < b; j++) s += x[j] * x[j];
      out.push(Math.sqrt(s / Math.max(1, b - a)));
      max = Math.max(max, out[i]);
    }
    var sorted = out.slice().sort(function (a, b) { return a - b; });
    var loud = sorted[Math.floor(N * 0.8)];
    return { peaks: out.map(function (v) { return max ? v / max : 0; }), loud: loud, level: max ? loud / max : 1 };
  }
  function soundEdges(mono, loud) {
    var x = mono.data, w = Math.round(mono.sr * 0.05), quiet = loud * 0.02, first = 0, last = x.length;
    function rms(o) { var s = 0; for (var i = o; i < o + w && i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / w); }
    for (var o = 0; o < x.length; o += w) if (rms(o) > quiet) { first = o; break; }
    for (o = x.length - w; o > 0; o -= w) if (rms(o) > quiet) { last = o + w; break; }
    return { first: first / mono.sr, last: last / mono.sr };
  }

  function analyse(channels, sr) {
    var mono = shrink(channels, sr), on = onsets(mono);
    var pic = outline(mono), edges = soundEdges(mono, pic.loud);
    var tempo = pickTempo(on);
    var beat = 60 / tempo.bpm, runs = steadyStretches(on, tempo.bpm), one = runs.length < 2;
    if (!one) runs.forEach(function (r) { r.phase = beatPhase(on, tempo.bpm, r.phase, r); });
    var phase = one ? beatPhase(on, tempo.bpm, null) : runs[0].phase;
    var bar = one ? barPhase(on, tempo.bpm, phase) : barPhase(on, tempo.bpm, phase, 0, runs[0].to);
    var offset = phase + bar.first * beat, sure = bar.sure > 0.1, breaks = [];
    for (var i = 1, start = offset; i < runs.length; i++) {
      var b = barAfterRestart(on, tempo.bpm, runs[i].phase, runs[i], offset, runs[0].to);
      var from = bigChange(mono, start, 4 * beat, runs[i - 1].to, -1);
      var to = bigChange(mono, runs[i].phase + b.first * beat, 4 * beat, runs[i].from + 8 * beat, 1);
      if (to - from < 2 * beat) continue;
      breaks.push({ from: from, to: to });
      sure = sure && b.sure;
      start = to;
    }
    return {
      bpm: tempo.bpm, offset: offset, breaks: breaks,
      // An even spread of notes would score about 0.05.
      sure: tempo.score > 0.11 && sure, score: tempo.score, barSure: bar.sure,
      duration: channels[0].length / sr, first: edges.first, last: edges.last, loud: pic.loud, level: pic.level, peaks: pic.peaks,
      env: on.env, fps: on.fps, lag: on.lag
    };
  }

  // Works out the tempo from someone tapping along, then tidies it up against the recording.
  // taps: times in the song, in seconds. Returns null if they were too few or too uneven.
  function fromTaps(found, taps) {
    if (taps.length < 8) return null;
    var gaps = [];
    for (var i = 1; i < taps.length; i++) gaps.push(taps[i] - taps[i - 1]);
    var typical = gaps.slice().sort(function (a, b) { return a - b; })[Math.floor(gaps.length / 2)];
    // Number the taps by beat, so a missed tap doesn't throw the count out; then fit a line.
    var n = [0];
    for (i = 0; i < gaps.length; i++) n.push(n[i] + Math.max(1, Math.round(gaps[i] / typical)));
    var mn = meanOf(n), mt = meanOf(taps), a = 0, b = 0;
    for (i = 0; i < n.length; i++) { a += (n[i] - mn) * (taps[i] - mt); b += (n[i] - mn) * (n[i] - mn); }
    var period = a / b;
    if (!(period > 0.27 && period < 1.6)) return null;
    var on = { env: found.env, fps: found.fps, lag: found.lag };
    var tempo = fineTempo(on, 60 / period, 0.03);
    period = 60 / tempo.bpm;
    // Tapping drifts a little early or late, so use the taps only to choose the nearest beat.
    var anchor = taps[Math.floor(taps.length / 2)];
    var near = anchor - Math.floor(anchor / period) * period;
    return { bpm: tempo.bpm, phase: beatPhase(on, tempo.bpm, near) };
  }

  /* ---------- slower, same pitch ---------- */
  // Cuts the song into short overlapping slices and spaces them further apart, sliding each one
  // slightly so its waves line up with the slice before (known as WSOLA).
  function stretch(channels, sr, rate) {
    var size = Math.round(sr * 0.046) & ~1, hop = size / 2, seek = Math.round(sr * 0.009), skip = 4;
    var len = channels[0].length, outLen = Math.floor(len / rate);
    var win = new Float32Array(size);
    for (var i = 0; i < size; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / size);
    var mono = new Float32Array(len);
    for (var c = 0; c < channels.length; c++) for (i = 0; i < len; i++) mono[i] += channels[c][i];
    var out = channels.map(function () { return new Float32Array(outLen); });
    var prev = -1;
    // Starting half a slice early gives the very first sample full loudness.
    for (var o = -hop; o < outLen; o += hop) {
      var want = Math.round((o + hop) * rate) - hop, pick = want;
      if (prev >= -hop && prev + hop + size < len) {
        var next = prev + hop, best = -Infinity;
        for (var d = -seek; d <= seek; d += skip) {
          var s = want + d;
          if (s < 0 || s + hop >= len) continue;
          var sum = 0, energy = 1e-6;
          for (i = 0; i < hop; i += skip) { var v = mono[s + i]; sum += v * mono[next + i]; energy += v * v; }
          var score = sum / Math.sqrt(energy);
          if (score > best) { best = score; pick = s; }
        }
      }
      for (c = 0; c < channels.length; c++) {
        var src = channels[c], dst = out[c];
        for (i = 0; i < size; i++) {
          var to = o + i, from = pick + i;
          if (to >= 0 && to < outLen && from >= 0 && from < len) dst[to] += src[from] * win[i];
        }
      }
      prev = pick;
    }
    return out;
  }

  var api = { analyse: analyse, fromTaps: fromTaps, stretch: stretch, tools: { makeFft: makeFft, shrink: shrink } };
  root.beatTools = api.tools;          // chords.js borrows these
  if (root.V) { root.V.beat = api; return; }
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.onmessage = function (e) {
    var m = e.data;
    try {
      if (m.job === 'analyse') root.postMessage({ ok: api.analyse(m.channels, m.sr) });
      else {
        var out = api.stretch(m.channels, m.sr, m.rate);
        root.postMessage({ ok: out }, out.map(function (a) { return a.buffer; }));
      }
    } catch (err) { root.postMessage({ error: String(err && err.message || err) }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
