'use strict';
/*
 * The piano's play screen: blocks fall on to a keyboard drawn across the bottom.
 * A block's height is how long to hold the key. Blue is the right hand and orange the left,
 * and each block also carries its letter and finger number, so colour is never the only clue.
 */
(function (V) {
  var SPEED_MS = { slow: 4600, normal: 3600, fast: 2700 };
  var FONT = '"Inter", ui-sans-serif, system-ui, sans-serif';
  var NAVY = '#0A1B45', MISSED = '#4A5FA8', GOLD = '#FBBF24';
  var round = V.draw.roundRect, mix = V.draw.mix, hexA = V.hexA, black = V.isBlackKey;

  // Every key a lesson uses, whichever hands or part are being played.
  V.pianoKeys = function (lesson) {
    var used = {};
    V.lessonBars(lesson).forEach(function (b) {
      V.readBar(lesson.patterns[b], lesson.beatsPerBar || 4).forEach(function (n) { used[n.lane] = n; });
    });
    return Object.keys(used).map(Number).sort(function (a, b) { return a - b; });
  };
  // The stretch of keyboard to show: at least an octave, starting on a C or an F so its black keys look familiar.
  V.pianoRange = function (keys) {
    var lo = keys.length ? keys[0] : 60, hi = keys.length ? keys[keys.length - 1] : 72;
    while (lo % 12 !== 0 && lo % 12 !== 5) lo--;
    hi = Math.max(lo + 12, hi);
    if (black(hi)) hi++;
    return { lo: lo, hi: hi };
  };
  // Where each key sits, for a keyboard `w` wide starting at `x0`.
  V.keyLayout = function (range, x0, w) {
    var whites = [], out = {};
    for (var n = range.lo; n <= range.hi; n++) if (!black(n)) whites.push(n);
    var ww = w / whites.length, bw = ww * 0.62;
    whites.forEach(function (k, i) { out[k] = { x: x0 + i * ww, w: ww, black: false }; });
    for (n = range.lo; n <= range.hi; n++) if (black(n) && out[n - 1]) out[n] = { x: out[n - 1].x + ww - bw / 2, w: bw, black: true };
    return out;
  };

  // Free play: two octaves around middle C.
  V.PIANO_FREE = [];
  for (var f = 48; f <= 72; f++) V.PIANO_FREE.push(f);

  function PianoRoll(canvas, session) {
    this.range = V.pianoRange(session.mode === 'calibrate' ? [60] : session.mode === 'free' ? V.PIANO_FREE : V.pianoKeys(session.lesson));
    this.pressed = {};       // keys the player is holding now
    this.holding = {};       // {pointer: key} for fingers on the on-screen keyboard
    V.Highway.call(this, canvas, session);
  }

  PianoRoll.prototype = Object.assign(Object.create(V.Highway.prototype), {
    constructor: PianoRoll,

    resize: function () {
      var r = this.canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.simple ? 1 : 2);
      this.dpr = dpr;
      this.w = Math.max(1, r.width);
      this.h = Math.max(1, r.height);
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var whites = 0;
      for (var n = this.range.lo; n <= this.range.hi; n++) if (!black(n)) whites++;
      this.hwW = Math.min(this.w - 24, whites * 92);
      this.x0 = (this.w - this.hwW) / 2;
      this.keyH = V.clamp(this.h * 0.27, 96, 190);
      this.meter = this.session.mode !== 'learn' && this.session.mode !== 'listen';
      this.hitY = this.h - this.keyH - 8;
      this.keys = V.keyLayout(this.range, this.x0, this.hwW);
      this.build();
    },

    // The lanes and the resting keyboard never change, so they're drawn once.
    build: function () {
      var self = this, keys = this.keys, hitY = this.hitY, H = this.keyH;
      this.stagePic = this.picture(this.w, this.h, function (c) {
        Object.keys(keys).forEach(function (k) {
          var q = keys[k];
          if (q.black) { c.fillStyle = 'rgba(4,10,34,0.42)'; c.fillRect(q.x, 0, q.w, hitY); }
          else if (+k % 12 === 0 || +k % 12 === 5) { c.fillStyle = 'rgba(226,234,255,' + (+k % 12 ? 0.08 : 0.2) + ')'; c.fillRect(q.x - 0.5, 0, 1, hitY); }
        });
        Object.keys(keys).forEach(function (k) { if (!keys[k].black) self.drawKey(c, +k, null); });
        Object.keys(keys).forEach(function (k) { if (keys[k].black) self.drawKey(c, +k, null); });
        c.fillStyle = 'rgba(226,234,255,0.65)';
        round(c, self.x0, hitY - 3, self.hwW, 4, 2);
        c.fill();
      });
      this.keyFont = V.clamp(Math.round(this.hwW / 26), 12, 20);
    },

    drawKey: function (c, k, color) {
      var q = this.keys[k], y = this.hitY + 2, h = q.black ? this.keyH * 0.6 : this.keyH;
      c.fillStyle = color || (q.black ? '#0B1230' : '#F8FAFF');
      round(c, q.x + 1, y, q.w - 2, h, q.black ? 4 : 7);
      c.fill();
      if (q.black) { c.strokeStyle = 'rgba(226,234,255,0.35)'; c.lineWidth = 1; c.stroke(); return; }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = color ? NAVY : '#51628F';
      c.font = '800 ' + V.clamp(Math.round(q.w * 0.3), 11, 19) + 'px ' + FONT;
      c.fillText(V.noteName(k), q.x + q.w / 2, y + h - 20);
      if (k === V.MIDDLE_C) {
        c.fillStyle = color ? NAVY : '#F59E0B';
        c.beginPath(); c.arc(q.x + q.w / 2, y + h - 40, 4, 0, Math.PI * 2); c.fill();
      }
    },
    // Lights a key. The black keys beside a white one are drawn again, because they sit on top of it.
    lightKey: function (c, k, color) {
      var self = this;
      this.drawKey(c, k, color);
      if (this.keys[k].black) return;
      [k - 1, k + 1].forEach(function (b) { if (self.keys[b] && self.keys[b].black) self.drawKey(c, b, self.lit[b] || null); });
    },

    /* ---------- the on-screen keyboard ---------- */
    keyAt: function (x, y) {
      if (y < this.hitY) return null;
      var hit = null, keys = this.keys, blackEnd = this.hitY + this.keyH * 0.6;
      Object.keys(keys).forEach(function (k) {
        var q = keys[k];
        if (x < q.x || x > q.x + q.w) return;
        if (q.black ? y <= blackEnd : hit == null) hit = +k;
      });
      return hit;
    },

    key: function (k) {
      if (k.down) this.pressed[k.note] = true; else delete this.pressed[k.note];
      // A key off the edge of the picture: say which way to move.
      if (k.down && !this.keys[k.note]) {
        this.away = { left: k.note > this.range.hi, name: V.noteName(k.note), t0: performance.now() };
      }
    },

    feedback: function (ev) {
      var G = V.GRADE, now = performance.now();
      var m = {
        perfect: [G.perfect.text, G.perfect.color], good: [G.good.text, G.good.color],
        ok: ev.offset < 0 ? [G.early.text, G.early.color] : [G.late.text, G.late.color],
        miss: [G.miss.text, G.miss.color], learn: ['Yes', '#B8F35A'],
        held: ['Held', '#B8F35A'], short: ['Hold for longer', G.early.color],
        wrong: ['That’s ' + V.noteName(ev.lane), G.miss.color]
      }[ev.grade];
      if (!m || !this.keys[ev.lane]) return;
      if (ev.fix) m = V.FIX[ev.fix];
      // The timing check only measures. A new player is still finding the beat, so nothing is called a miss.
      if (this.session.mode === 'calibrate' && ev.grade === 'miss') return;
      this.popups = this.popups.filter(function (p) { return p.lane !== ev.lane; });
      this.popups.push({ lane: ev.lane, text: m[0], color: m[1], t0: now });
      if (this.popups.length > 14) this.popups.shift();
      if (ev.offset != null) {
        this.ticks.push({ off: ev.offset, color: m[1], t0: now });
        if (this.ticks.length > 10) this.ticks.shift();
      }
      if (ev.grade === 'perfect' || ev.grade === 'good' || ev.grade === 'ok' || ev.grade === 'learn') this.bursts.push({ lane: ev.lane, color: m[1], t0: now });
    },

    /* ---------- one frame ---------- */
    draw: function (now) {
      this.watchSpeed(now);
      var c = this.ctx, s = this.session, self = this, keys = this.keys, hitY = this.hitY, w = this.w;
      var beat = s.beatAt(now), mspb = s.msPerBeat();
      var px = hitY / (SPEED_MS[V.store.settings.noteSpeed] || SPEED_MS.normal) * mspb;
      function yOf(t) { return hitY - (t - beat) * px; }
      c.clearRect(0, 0, w, this.h);
      c.drawImage(this.stagePic.cv, 0, 0, w, this.h);

      // Beat lines with counting
      c.textBaseline = 'middle';
      for (var b = Math.ceil(beat); b <= beat + hitY / px; b++) {
        var y = yOf(b), inBar = ((b % s.bpb) + s.bpb) % s.bpb;
        c.fillStyle = inBar ? 'rgba(226,234,255,0.1)' : 'rgba(226,234,255,0.32)';
        c.fillRect(this.x0, y - 1, this.hwW, inBar ? 1 : 2);
        if (b >= 0 && this.x0 > 24) {
          c.font = '700 15px ' + FONT;
          c.fillStyle = 'rgba(226,234,255,0.6)';
          c.textAlign = 'right';
          c.fillText(String(inBar + 1), this.x0 - 10, y);
        }
      }

      // The other hand, played by the app, then the player's own notes on top.
      this.lit = {};
      if (s.mode !== 'learn') s.autos.forEach(function (n) { self.drawNote(c, n, yOf, beat, true); });
      s.notes.forEach(function (n) { self.drawNote(c, n, yOf, beat, false); });

      // Where each part begins
      if (s.sections.length > 1) this.drawParts(c, yOf, beat);

      // Keys: held by the player, played by the app, or waited for in Learn slowly.
      var group = s.mode === 'learn' ? s.pendingGroup() : null, waiting = group && s.paused;
      Object.keys(this.pressed).forEach(function (k) { if (keys[k] && !self.lit[k]) self.lit[k] = '#9DB2E8'; });
      if (waiting) group.notes.forEach(function (n) {
        var pulse = 0.35 + 0.35 * Math.sin(now / 170);
        self.lit[n.lane] = n.ready ? '#B8F35A' : mix(V.HAND[n.hand].color, '#FFFFFF', pulse);
      });
      var lit = Object.keys(this.lit).map(Number).sort(function (a, b2) { return black(a) - black(b2); });
      lit.forEach(function (k) { if (keys[k]) self.lightKey(c, k, self.lit[k]); });
      this.drawFingers(c, group || (s.mode === 'listen' ? null : s.pendingGroup()), beat);

      // Rings and words
      this.bursts = this.bursts.filter(function (bu) { return now - bu.t0 < 300; });
      this.bursts.forEach(function (bu) {
        var a = (now - bu.t0) / 300, q = keys[bu.lane];
        c.globalAlpha = (1 - a) * (1 - a);
        c.strokeStyle = bu.color;
        c.lineWidth = 3;
        round(c, q.x - a * 10, hitY - 12 - a * 12, q.w + a * 20, 18 + a * 18, 9);
        c.stroke();
      });
      this.popups = this.popups.filter(function (p) { return now - p.t0 < 700; });
      this.popups.forEach(function (p) {
        var a = (now - p.t0) / 700, q = keys[p.lane];
        c.globalAlpha = 1 - a * a;
        self.word(c, p.text, q.x + q.w / 2, hitY - 34 - a * 22, 17, p.color);
      });
      c.globalAlpha = 1;
      if (this.away) {
        if (now - this.away.t0 > 1800) this.away = null;
        else this.word(c, (this.away.left ? '← ' : '') + 'That ' + this.away.name + ' is too far to the ' + (this.away.left ? 'right' : 'left') + (this.away.left ? '' : ' →'), w / 2, this.h * 0.3, 21, '#FFA347');
      }
      if (this.meter && this.ticks.length) this.drawMeter(c, now);

      if (s.combo >= 4 && s.mode !== 'learn' && s.mode !== 'listen') {   // notes can pass right behind the streak
        c.fillStyle = 'rgba(6,15,44,0.88)';
        round(c, this.x0 + this.hwW - 84, 6, 82, 64, 14);
        c.fill();
      }
      this.drawStreak(c, this.x0 + this.hwW - 8);
      this.drawCountIn(c, beat);
      if (waiting) this.drawPrompt(c, group.notes);
      if (s.mode === 'free' && beat >= 0) this.drawChordName(c, beat);
      this.drawBanner(c, now);
    },

    drawNote: function (c, n, yOf, beat, auto) {
      var q = this.keys[n.lane], bottom = yOf(n.t), top = yOf(n.t + n.dur) + 4, hitY = this.hitY;
      if (!q || bottom < 0 || top > hitY) return;
      var col = V.HAND[n.hand].color, demo = auto || this.session.mode === 'listen', sounding = beat >= n.t;
      var good = n.judged && n.judged !== 'miss';
      if (demo && sounding) this.lit[n.lane] = col;
      if (good && !demo) {
        // Once played, a long block stays while it is held. A short one, or one let go, is finished.
        if (this.session.mode !== 'learn' && !n.holding) return;
        this.lit[n.lane] = col;
      }
      var fill = n.judged === 'miss' ? MISSED : q.black ? mix(col, NAVY, 0.28) : col;
      var pad = Math.min(5, q.w * 0.07), h = Math.min(bottom, hitY) - Math.max(top, -20);
      if (h < 2) return;
      c.globalAlpha = n.judged === 'miss' ? 0.45 : auto ? 0.35 : 1;
      c.fillStyle = fill;
      round(c, q.x + pad, Math.max(top, -20), q.w - pad * 2, h, 9);
      if (n.dyn === 'soft' && n.judged !== 'miss') {
        // Soft notes are see-through with an outline, and loud ones have a thick bright edge.
        c.globalAlpha *= 0.42; c.fill(); c.globalAlpha /= 0.42;
        c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
      } else c.fill();
      if (n.dyn === 'loud' && n.judged !== 'miss') { c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.stroke(); }
      if (n.dyn && !sounding && !n.judged && top > 4 && h > 52) {
        c.font = '800 12px ' + FONT;
        c.textAlign = 'center';
        c.fillStyle = n.dyn === 'loud' ? NAVY : '#FFFFFF';
        c.fillText(n.dyn === 'loud' ? 'LOUD' : 'soft', q.x + q.w / 2, top + 13);
      }
      if (good && n.holding) { c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.stroke(); }
      var help = V.store.settings.noteHelp;
      if (!sounding && !n.judged && h > 16 && help !== 'none') {
        // Letter and finger sit at the bottom of the block, where it meets the key.
        var cx = q.x + q.w / 2, size = Math.min(V.clamp(Math.round(q.w * 0.3), 12, 21), h * 0.6);
        var showFinger = help !== 'letters' && n.finger, room = (bottom - top) / 2.95;   // letter and finger, one above the other
        if (showFinger && room >= 11) size = Math.min(size, room);
        var cy = bottom - size * 0.9;
        var faint = n.dyn === 'soft';      // light letters on a see-through note
        c.fillStyle = faint ? '#FFFFFF' : NAVY;
        c.textAlign = 'center';
        c.font = '900 ' + size + 'px ' + FONT;
        var both = showFinger && h > size * 2.6;
        c.fillText(V.noteName(n.lane), cx, cy);
        if (both) {
          var fy = cy - size * 1.35, r = size * 0.62;
          c.beginPath(); c.arc(cx, fy, r, 0, Math.PI * 2); c.fill();
          c.fillStyle = faint ? NAVY : '#FFFFFF';
          c.font = '800 ' + Math.round(size * 0.78) + 'px ' + FONT;
          c.fillText(String(n.finger), cx, fy + 1);
        }
      }
      c.globalAlpha = 1;
    },

    // The fingers to use next, shown on their keys.
    drawFingers: function (c, group, beat) {
      if (!group || group.t - beat > 4 || V.store.settings.noteHelp !== 'full') return;
      var self = this;
      group.notes.forEach(function (n) {
        var q = self.keys[n.lane];
        if (!q || !n.finger) return;
        var r = Math.min(15, q.w * 0.34), y = self.hitY + self.keyH * (q.black ? 0.42 : 0.68) - r;
        c.fillStyle = NAVY;
        c.beginPath(); c.arc(q.x + q.w / 2, y, r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = V.HAND[n.hand].color;
        c.lineWidth = 2.5;
        c.stroke();
        c.fillStyle = '#FFFFFF';
        c.textAlign = 'center';
        c.font = '800 ' + Math.round(r * 1.15) + 'px ' + FONT;
        c.fillText(String(n.finger), q.x + q.w / 2, y + 1);
      });
    },

    drawParts: function (c, yOf, beat) {
      var s = this.session, loop = s.loops ? Math.max(0, Math.floor(beat / s.loopBeats)) : 0;
      for (var k = loop; k <= loop + (s.loops ? 1 : 0); k++) for (var i = 0; i < s.sections.length; i++) {
        var y = yOf(s.sections[i].start + k * s.loopBeats);
        if (y < 8 || y > this.hitY - 6) continue;
        c.fillStyle = hexA(GOLD, 0.85);
        c.fillRect(this.x0, y - 1.5, this.hwW, 3);
        c.font = '700 12px ' + FONT;
        c.textAlign = 'left';
        c.fillStyle = GOLD;
        c.fillText(s.sections[i].name.toUpperCase(), this.x0 + 8, y - 12);
      }
    },

    drawMeter: function (c, now) {
      var self = this, mw = Math.min(240, this.w * 0.3), cx = this.w / 2, y = 22, ok = this.session.win.ok;
      this.ticks = this.ticks.filter(function (t) { return now - t.t0 < 4000; });
      c.fillStyle = 'rgba(6,15,44,0.7)';
      round(c, cx - mw / 2 - 58, y - 14, mw + 116, 28, 14);
      c.fill();
      c.font = '700 12px ' + FONT;
      c.textAlign = 'right'; c.fillStyle = V.GRADE.early.color; c.fillText('Early', cx - mw / 2 - 8, y);
      c.textAlign = 'left'; c.fillStyle = V.GRADE.late.color; c.fillText('Late', cx + mw / 2 + 8, y);
      c.fillStyle = 'rgba(226,234,255,0.6)';
      c.fillRect(cx - 1, y - 8, 2, 16);
      this.ticks.forEach(function (t, i) {
        c.globalAlpha = (1 - (now - t.t0) / 4000) * (i === self.ticks.length - 1 ? 1 : 0.55);
        c.fillStyle = t.color;
        c.beginPath(); c.arc(cx + V.clamp(t.off / ok, -1, 1) * mw / 2, y, 5, 0, Math.PI * 2); c.fill();
      });
      c.globalAlpha = 1;
    },

    // Free play: the chord the band is on, the one coming next, and a dot on the keys that belong to it.
    drawChordName: function (c, beat) {
      var bars = this.session.chart.bars, i = Math.min(bars.length - 1, Math.floor(beat / this.session.bpb)), now = bars[i].chord, next = bars[i + 1] && bars[i + 1].chord, self = this;
      if (!now) return;
      var y = this.hitY * 0.42;
      c.textAlign = 'center';
      c.fillStyle = '#C3CFF5';
      c.font = '700 16px ' + FONT;
      c.fillText('The band is playing', this.w / 2, y - 62);
      c.fillStyle = '#FFFFFF';
      c.font = '900 72px ' + FONT;
      c.fillText(V.chordText(now, false), this.w / 2, y);
      c.fillStyle = GOLD;
      c.font = '700 18px ' + FONT;
      if (next && next !== now) c.fillText('Next: ' + V.chordText(next, true), this.w / 2, y + 60);
      var tones = V.chordShape(now).keys.map(function (k) { return k % 12; });
      Object.keys(this.keys).forEach(function (k) {
        var q = self.keys[k];
        if (tones.indexOf(+k % 12) < 0) return;
        c.fillStyle = V.HAND.R.color;
        c.beginPath(); c.arc(q.x + q.w / 2, self.hitY + self.keyH * (q.black ? 0.42 : 0.62), Math.min(9, q.w * 0.25), 0, Math.PI * 2); c.fill();
      });
    },

    // Learn slowly: "Play E with your right middle finger", or "Play C, E and G together".
    drawPrompt: function (c, notes) {
      var names = notes.map(function (n) { return V.noteName(n.lane); }), n = notes[0];
      var msg = notes.length > 1 ? 'Play ' + names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] + ' together'
        : 'Play ' + names[0] + (n.finger ? ' with your ' + V.fingerName(n.hand, n.finger) : ' with your ' + V.HAND[n.hand].word + ' hand');
      if (n.dyn) msg += n.dyn === 'loud' ? ', loudly' : ', softly';
      c.font = '700 ' + (this.w > 600 ? 22 : 17) + 'px ' + FONT;
      c.textAlign = 'center';
      var pw = c.measureText(msg).width + 44, y = this.h * 0.2;
      c.fillStyle = 'rgba(6,15,44,0.94)';
      round(c, this.w / 2 - pw / 2, y - 26, pw, 52, 26);
      c.fill();
      c.strokeStyle = V.HAND[n.hand].color;
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#FFFFFF';
      c.fillText(msg, this.w / 2, y + 1);
    },

    word: function (c, text, x, y, size, color) {
      c.font = '800 ' + size + 'px ' + FONT;
      c.textAlign = 'center';
      var half = c.measureText(text).width / 2 + 6;
      x = V.clamp(x, half, this.w - half);
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(6,15,44,0.9)';
      c.strokeText(text, x, y);
      c.fillStyle = color;
      c.fillText(text, x, y);
    },

    // Mouse and touch on the drawn keyboard. Several fingers can play at once.
    bindTouch: function () {
      var self = this, cv = this.canvas;
      function where(e) { var r = cv.getBoundingClientRect(); return self.keyAt(e.clientX - r.left, e.clientY - r.top); }
      function up(e) {
        var k = self.holding[e.pointerId];
        if (k == null) return;
        delete self.holding[e.pointerId];
        V.input.emitKey(false, k, 0, e.timeStamp || performance.now(), 'touch');
      }
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', function (e) {
        var k = where(e);
        if (k == null) return;
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not a real pointer */ }
        self.holding[e.pointerId] = k;
        V.input.emitKey(true, k, 84, e.timeStamp || performance.now(), 'touch');
      });
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
    }
  });
  V.PianoRoll = PianoRoll;
})(window.V);
