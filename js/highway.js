'use strict';
/*
 * The note highway: notes fall toward the strike line; hit them as they land.
 *
 * Anything that doesn't change from frame to frame (lanes, pad outlines, labels,
 * the notes themselves) is drawn once into off-screen pictures and then stamped
 * on each frame, so it stays smooth on older computers.
 */
(function (V) {
  var SPEED_MS = { slow: 3000, normal: 2300, fast: 1700 };
  var DISPLAY = '"Inter", ui-sans-serif, system-ui, sans-serif';
  var BODY = '"Inter", ui-sans-serif, system-ui, sans-serif';
  var HEAD = '#FFFFFF', MUTED = '#C3CFF5', GOLD = '#FBBF24', MISSED = '#4A5FA8';

  // What to change about a note that landed in time but was played the wrong way.
  var FIX = { softer: ['Softer', '#7DD3FC'], louder: ['Louder', '#FFA347'], open: ['Open: foot up', '#FFD23F'], close: ['Closed: foot down', '#FFD23F'] };
  V.FIX = FIX;

  function Highway(canvas, session) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.session = session;
    this.flash = {};      // lane -> perf time of last hit
    this.popups = [];     // feedback words
    this.bursts = [];     // rings where notes were hit
    this.sparks = [];
    this.ticks = [];      // recent hits on the timing meter
    this.banner = null;   // {text, t0}
    this.simple = V.simpleFx();
    this.lastFrame = 0;
    this.frameMs = 16;
    this.frames = 0;
    this.resize();
  }

  Highway.prototype = {
    resize: function () {
      var r = this.canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, this.simple ? 1 : 2);
      this.dpr = dpr;
      this.w = Math.max(1, r.width);
      this.h = Math.max(1, r.height);
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Only the drums this lesson uses get a lane, so there is less to read.
      var used = this.session.usedLanes;
      this.lanes = this.session.lanes || V.HIGHWAY_LANES.filter(function (l) { return used[l]; });
      if (!this.lanes.length) this.lanes = ['snare'];
      // A chord pad is named after its chord, which is short enough to fit any lane.
      var kit = this.session.kit, names = this.names = {};
      if (kit) this.lanes.forEach(function (l) { if (V.PAD_LANES.indexOf(l) >= 12) names[l] = V.pads.label(l, kit); });
      var maxW = Math.min(this.w - (this.w > 480 ? 72 : 44), 820);
      this.laneW = Math.min(maxW / this.lanes.length, 150);
      this.hwW = Math.max(this.laneW * this.lanes.length, Math.min(maxW, 300));
      this.laneW = this.hwW / this.lanes.length;
      maxW = this.hwW;
      this.x0 = (this.w - maxW) / 2;
      var below = V.clamp(this.h * 0.17, 84, 124);
      this.hitY = this.h - below;
      this.topY = 0;
      this.noteH = V.clamp(Math.round(this.laneW * 0.24), 16, 26);
      this.meter = below >= 84 && ['learn', 'listen', 'free'].indexOf(this.session.mode) < 0;
      this.build();
    },

    laneX: function (lane) {
      var i = this.lanes.indexOf(lane);
      return i < 0 ? this.x0 + this.hwW / 2 - this.laneW / 2 : this.x0 + this.laneW * i;
    },

    /* ---------- pictures drawn once ---------- */
    picture: function (w, h, draw) {
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil(w * this.dpr));
      cv.height = Math.max(1, Math.ceil(h * this.dpr));
      var c = cv.getContext('2d');
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      draw(c);
      return { cv: cv, w: w, h: h };
    },

    build: function () {
      var self = this, s = this.session;
      var lw = this.laneW, nh = this.noteH, hwW = this.hwW;
      var glow = this.simple ? 0 : 12;
      var pad = glow + 4;
      this.pad = pad;

      function gem(lane, color, w, h, lit, dyn) {
        return self.picture(w + pad * 2, h + pad * 2, function (c) {
          var cx = pad + w / 2, cy = pad + h / 2;
          if (lit && glow) { c.shadowColor = color; c.shadowBlur = glow; }
          var g = c.createLinearGradient(0, pad, 0, pad + h);
          g.addColorStop(0, lit ? mix(color, '#FFFFFF', 0.4) : color);
          g.addColorStop(0.55, color);
          g.addColorStop(1, lit ? mix(color, '#081538', 0.3) : color);
          c.fillStyle = g;
          noteShape(c, lane, cx, cy, w, h);
          if (dyn === 'soft') {
            c.shadowBlur = 0;
            c.fillStyle = hexA(color, 0.35);
            c.fill();
            c.strokeStyle = color;
            c.lineWidth = 2;
            noteShape(c, lane, cx, cy, w - 2, h - 2);
            c.stroke();
            return;
          }
          c.fill();
          c.shadowBlur = 0;
          if (dyn === 'loud') {
            c.strokeStyle = '#FFFFFF';
            c.lineWidth = 3;
            noteShape(c, lane, cx, cy, w - 3, h - 3);
            c.stroke();
          } else if (lit) {
            c.fillStyle = 'rgba(255,255,255,0.38)';
            noteShape(c, lane, cx, cy - h * 0.2, w * 0.62, h * 0.26);
            c.fill();
            c.strokeStyle = mix(color, '#081538', 0.35);
            c.lineWidth = 1.5;
            noteShape(c, lane, cx, cy, w - 1.5, h - 1.5);
            c.stroke();
          }
        });
      }

      this.notePic = {};
      this.missPic = {};
      self.lanes.forEach(function (lane) {
        self.notePic[lane] = gem(lane, V.LANE[lane].color, lw * 0.76, nh, true);
        self.missPic[lane] = gem(lane, MISSED, lw * 0.76, nh, false);
        // Loud notes are bigger with a bright edge. Soft ones are small and see-through.
        self.notePic[lane + 'loud'] = gem(lane, V.LANE[lane].color, lw * 0.92, Math.round(nh * 1.4), true, 'loud');
        self.notePic[lane + 'soft'] = gem(lane, V.LANE[lane].color, lw * 0.5, Math.round(nh * 0.72), true, 'soft');
      });
      function bar(color, lit) {
        return self.picture(hwW + pad * 2, 14 + pad * 2, function (c) {
          if (lit && glow) { c.shadowColor = color; c.shadowBlur = glow; }
          var g = c.createLinearGradient(pad, 0, pad + hwW, 0);
          g.addColorStop(0, hexA(color, 0.55));
          g.addColorStop(0.12, color);
          g.addColorStop(0.88, color);
          g.addColorStop(1, hexA(color, 0.55));
          c.fillStyle = g;
          roundRect(c, pad + 4, pad, hwW - 8, 14, 7);
          c.fill();
          c.shadowBlur = 0;
          if (lit) {
            c.fillStyle = 'rgba(255,255,255,0.3)';
            roundRect(c, pad + 14, pad + 2.5, hwW - 28, 3.5, 2);
            c.fill();
          }
        });
      }
      this.kickPic = bar(V.LANE.kick.color, true);
      this.kickMissPic = bar(MISSED, false);

      // The stage: lanes, strike line, pad outlines, labels and the timing meter.
      this.stagePic = this.picture(this.w, this.h, function (c) {
        var x0 = self.x0, hitY = self.hitY;
        self.lanes.forEach(function (lane, i) {
          var x = x0 + lw * i, used = s.usedLanes[lane];
          var g = c.createLinearGradient(0, 0, 0, hitY);
          g.addColorStop(0, 'rgba(28,58,159,0)');
          g.addColorStop(0.35, used ? hexA(V.LANE[lane].color, 0.035) : 'rgba(28,58,159,0.12)');
          g.addColorStop(1, used ? hexA(V.LANE[lane].color, 0.15) : 'rgba(28,58,159,0.3)');
          c.fillStyle = g;
          c.fillRect(x + 1.5, 0, lw - 3, hitY);
        });
        // A soft floor under the strike line.
        var floor = c.createLinearGradient(0, hitY, 0, hitY + 46);
        floor.addColorStop(0, 'rgba(226,234,255,0.07)');
        floor.addColorStop(1, 'rgba(226,234,255,0)');
        c.fillStyle = floor;
        c.fillRect(x0, hitY, hwW, 46);
        c.fillStyle = 'rgba(226,234,255,0.5)';
        roundRect(c, x0, hitY - 2, hwW, 4, 2);
        c.fill();

        c.textBaseline = 'middle';
        self.lanes.forEach(function (lane, i) {
          var x = x0 + lw * i, col = V.LANE[lane].color, used = s.usedLanes[lane];
          c.globalAlpha = used ? 1 : 0.32;
          c.fillStyle = '#081538';
          noteShape(c, lane, x + lw / 2, hitY, lw * 0.8, nh + 4);
          c.fill();
          c.strokeStyle = col;
          c.lineWidth = 2.5;
          c.stroke();
          c.font = '700 ' + (lw > 70 ? 14 : 12) + 'px ' + BODY;
          c.textAlign = 'center';
          c.fillStyle = used ? col : MUTED;
          c.fillText(self.names[lane] || (lw > 84 ? V.LANE[lane].name : V.LANE[lane].short), x + lw / 2, hitY + nh / 2 + 20);
          c.globalAlpha = 1;
        });
        // The kick has no lane of its own, so it gets a tag on the end of the strike line.
        if (s.usedLanes.kick && x0 > 58) {
          c.font = '700 12px ' + BODY;
          c.textAlign = 'left';
          c.fillStyle = V.LANE.kick.color;
          c.fillText('Kick', x0 + hwW + 10, hitY);
        }

        if (self.meter) {
          var m = self.meterBox();
          c.fillStyle = 'rgba(226,234,255,0.07)';
          roundRect(c, m.x, m.y - 4, m.w, 8, 4);
          c.fill();
          var pw = m.w * (s.win.perfect / s.win.ok);
          c.fillStyle = hexA(V.GRADE.perfect.color, 0.3);
          roundRect(c, m.cx - pw / 2, m.y - 4, pw, 8, 4);
          c.fill();
          c.fillStyle = hexA(HEAD, 0.6);
          c.fillRect(m.cx - 1, m.y - 8, 2, 16);
          c.font = '700 12px ' + BODY;
          c.textAlign = 'right';
          c.fillStyle = V.GRADE.early.color;
          c.fillText('Early', m.x - 10, m.y);
          c.textAlign = 'left';
          c.fillStyle = V.GRADE.late.color;
          c.fillText('Late', m.x + m.w + 10, m.y);
        }
      });
    },

    meterBox: function () {
      var w = Math.min(this.hwW * 0.5, 300);
      return { x: this.w / 2 - w / 2, w: w, cx: this.w / 2, y: this.hitY + this.noteH / 2 + 48 };
    },

    /* ---------- things the game tells the highway ---------- */
    hitLane: function (lane) { this.flash[lane] = performance.now(); },

    feedback: function (ev) {
      var G = V.GRADE, now = performance.now();
      var early = ev.offset < 0;
      var m = {
        perfect: { text: G.perfect.text, color: G.perfect.color, size: 1 },
        good: { text: G.good.text, color: G.good.color, size: 0.85 },
        ok: early ? { text: G.early.text, color: G.early.color, size: 0.85 } : { text: G.late.text, color: G.late.color, size: 0.85 },
        miss: { text: G.miss.text, color: G.miss.color, size: 0.8 },
        learn: { text: 'Yes', color: '#B8F35A', size: 0.85 },
        wrong: { text: 'Not that one', color: G.miss.color, size: 0.7 }
      }[ev.grade];
      if (!m || (this.session.mode === 'calibrate' && ev.grade === 'miss')) return;      // the timing check only measures
      if (ev.fix) m = { text: FIX[ev.fix][0], color: FIX[ev.fix][1], size: 0.85 };
      // One word per lane at a time, so feedback never piles up.
      this.popups = this.popups.filter(function (p) { return p.lane !== ev.lane; });
      this.popups.push({ lane: ev.lane, text: m.text, color: m.color, size: m.size, t0: now });
      if (this.popups.length > 14) this.popups.shift();

      var hit = ev.grade === 'perfect' || ev.grade === 'good' || ev.grade === 'ok' || ev.grade === 'learn';
      if (!hit) return;
      var ringColor = ev.grade === 'perfect' || ev.grade === 'learn' ? G.perfect.color : V.LANE[ev.lane].color;
      this.bursts.push({ lane: ev.lane, color: ringColor, t0: now });
      if (this.bursts.length > 24) this.bursts.shift();
      if (ev.offset != null) {
        this.ticks.push({ off: ev.offset, color: ev.grade === 'perfect' ? G.perfect.color : ev.grade === 'good' ? G.good.color : m.color, t0: now });
        if (this.ticks.length > 10) this.ticks.shift();
      }
      if (!this.simple && (ev.grade === 'perfect' || ev.grade === 'learn')) {
        var cx = ev.lane === 'kick' ? this.x0 + this.hwW / 2 : this.laneX(ev.lane) + this.laneW / 2;
        var spread = ev.lane === 'kick' ? this.hwW * 0.4 : this.laneW * 0.3;
        for (var i = 0; i < 7; i++) {
          var ang = -Math.PI * (0.15 + 0.7 * Math.random());
          var sp = 90 + Math.random() * 170;
          this.sparks.push({
            x: cx + (Math.random() * 2 - 1) * spread, y: this.hitY,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            color: Math.random() < 0.5 ? G.perfect.color : V.LANE[ev.lane].color, t0: now
          });
        }
        if (this.sparks.length > 90) this.sparks.splice(0, this.sparks.length - 90);
      }
    },

    showBanner: function (text) { this.banner = { text: text, t0: performance.now() }; },

    // On "auto", drop to simpler visuals if this computer can't keep up.
    watchSpeed: function (now) {
      if (this.lastFrame) {
        var dt = now - this.lastFrame;
        if (dt < 250) { this.frameMs = this.frameMs * 0.95 + dt * 0.05; this.frames++; }
      }
      this.lastFrame = now;
      if (!this.simple && this.frames > 150 && this.frameMs > 27 && V.store.settings.effects === 'auto') {
        V.slow = true;
        this.simple = true;
        this.sparks = [];
        this.resize();
      }
    },

    /* ---------- one frame ---------- */
    draw: function (now) {
      this.watchSpeed(now);
      var c = this.ctx, s = this.session;
      var w = this.w, h = this.h;
      var beat = s.beatAt(now);
      var mspb = s.msPerBeat();
      var visMs = SPEED_MS[V.store.settings.noteSpeed] || SPEED_MS.normal;
      var hitY = this.hitY, x0 = this.x0, lw = this.laneW, hwW = this.hwW, nh = this.noteH, pad = this.pad;
      var pxPerBeat = (hitY - this.topY) / visMs * mspb;
      var self = this;
      var yOf = function (t) { return hitY - (t - beat) * pxPerBeat; };
      var fadeIn = function (y) { return V.clamp((y + 10) / 70, 0, 1); };
      var i, n, y2;

      c.clearRect(0, 0, w, h);
      c.drawImage(this.stagePic.cv, 0, 0, w, h);

      // Beat lines with counting
      var firstB = Math.floor(beat * 2) / 2;
      var lastB = beat + hitY / pxPerBeat;
      c.textBaseline = 'middle';
      for (var b = firstB; b <= lastB; b += 0.5) {
        var y = yOf(b);
        if (y < 0 || y > hitY - 3) continue;
        var whole = Math.abs(b - Math.round(b)) < 1e-6;
        var inBar = ((Math.round(b) % s.bpb) + s.bpb) % s.bpb;
        var barLine = whole && inBar === 0;
        c.globalAlpha = fadeIn(y);
        c.fillStyle = barLine ? 'rgba(226,234,255,0.3)' : whole ? 'rgba(226,234,255,0.13)' : 'rgba(226,234,255,0.05)';
        c.fillRect(x0, y - (barLine ? 1 : 0.5), hwW, barLine ? 2 : 1);
        if (b >= 0 && x0 > 22) {
          c.font = (whole ? '700 ' : '400 ') + (whole ? 15 : 12) + 'px ' + BODY;
          c.fillStyle = whole ? 'rgba(226,234,255,0.6)' : 'rgba(226,234,255,0.3)';
          c.textAlign = 'right';
          c.fillText(whole ? String(inBar + 1) : '&', x0 - 10, y);
        }
      }
      c.globalAlpha = 1;

      // Free play has no notes, so say where the song is instead.
      if (s.mode === 'free' && beat >= 0) {
        var part = s.sectionAt(beat), after = s.sections[part + 1];
        c.fillStyle = 'rgba(8,16,48,0.82)';
        roundRect(c, w / 2 - 150, hitY * 0.36 - 42, 300, 134, 22);
        c.fill();
        c.textAlign = 'center';
        c.fillStyle = '#FFFFFF';
        c.font = '900 44px ' + DISPLAY;
        c.fillText(s.sections[part].name, w / 2, hitY * 0.36);
        c.font = '700 17px ' + BODY;
        c.fillStyle = '#C3CFF5';
        c.fillText('Play whatever you like', w / 2, hitY * 0.36 + 42);
        if (after && after.start - beat <= s.bpb * 2) {
          c.fillStyle = GOLD;
          c.fillText(after.name + ' in ' + Math.ceil(after.start - beat), w / 2, hitY * 0.36 + 72);
        }
      }

      // Where each part of the song begins
      if (s.sections.length > 1) {
        var loop0 = s.loops ? Math.max(0, Math.floor(beat / s.loopBeats)) : 0;
        var loop1 = s.loops ? loop0 + 1 : 0;
        c.font = '700 12px ' + DISPLAY;
        for (var k = loop0; k <= loop1; k++) {
          for (i = 0; i < s.sections.length; i++) {
            var sy = yOf(s.sections[i].start + k * s.loopBeats);
            if (sy < 8 || sy > hitY - 6) continue;
            c.globalAlpha = fadeIn(sy);
            c.fillStyle = hexA(GOLD, 0.85);
            c.fillRect(x0, sy - 1.5, hwW, 3);
            var label = s.sections[i].name.toUpperCase();
            var tw = c.measureText(label).width + 18;
            c.fillStyle = GOLD;
            roundRect(c, x0 + hwW / 2 - tw / 2, sy - 24, tw, 20, 10);
            c.fill();
            c.fillStyle = '#0A1B45';
            c.textAlign = 'center';
            c.fillText(label, x0 + hwW / 2, sy - 13.5);
          }
        }
        c.globalAlpha = 1;
      }

      // The strike line breathes with the beat.
      if (s.running && !s.paused) {
        var frac = beat - Math.floor(beat);
        var pulse = (1 - frac) * (1 - frac);
        c.fillStyle = 'rgba(226,234,255,' + (0.45 * pulse).toFixed(3) + ')';
        roundRect(c, x0, hitY - 2, hwW, 4, 2);
        c.fill();
      }

      // Pads light up when hit
      var kickFlash = flashAmt(this.flash.kick, now);
      if (kickFlash > 0) {
        c.fillStyle = hexA(V.LANE.kick.color, 0.3 + 0.7 * kickFlash);
        roundRect(c, x0, hitY - 2 - kickFlash * 2, hwW, 4 + kickFlash * 5, 3);
        c.fill();
      }
      self.lanes.forEach(function (lane, li) {
        var f = flashAmt(self.flash[lane], now);
        if (f <= 0) return;
        c.fillStyle = hexA(V.LANE[lane].color, 0.25 + 0.65 * f);
        noteShape(c, lane, x0 + lw * li + lw / 2, hitY, lw * 0.8, nh + 4);
        c.fill();
      });

      var group = s.mode === 'learn' ? s.pendingGroup() : null;
      var glowPulse = 0.5 + 0.5 * Math.sin(now / 160);

      // Notes: kick bars first so the hand notes sit on top.
      var notes = s.notes;
      for (i = 0; i < notes.length; i++) {
        n = notes[i];
        if (n.lane !== 'kick') continue;
        if (n.judged && n.judged !== 'miss') continue;
        y2 = yOf(n.t);
        if (y2 < -20) break;
        if (y2 > h + 20) continue;
        c.globalAlpha = n.judged === 'miss' ? this.missAlpha(y2) : fadeIn(y2);
        var kp = n.judged === 'miss' ? this.kickMissPic : this.kickPic;
        c.drawImage(kp.cv, x0 - pad, y2 - 7 - pad, kp.w, kp.h);
        if (group && group.notes.indexOf(n) >= 0) {
          c.strokeStyle = 'rgba(226,234,255,' + (0.4 + 0.6 * glowPulse) + ')';
          c.lineWidth = 3;
          roundRect(c, x0 + 1, y2 - 10, hwW - 2, 20, 10);
          c.stroke();
        }
      }
      for (i = 0; i < notes.length; i++) {
        n = notes[i];
        if (n.lane === 'kick') continue;
        if (n.judged && n.judged !== 'miss') continue;
        y2 = yOf(n.t);
        if (y2 < -20) break;
        if (y2 > h + 20) continue;
        var nx = this.laneX(n.lane) + lw / 2;
        c.globalAlpha = n.judged === 'miss' ? this.missAlpha(y2) : fadeIn(y2) * this.pastAlpha(y2);
        var np = n.judged === 'miss' ? this.missPic[n.lane] : this.notePic[n.lane + (n.dyn || '')];
        c.drawImage(np.cv, nx - np.w / 2, y2 - np.h / 2, np.w, np.h);
        if (n.open) {
          // An open hi-hat is drawn as one: two halves with a gap, and the word.
          c.fillStyle = '#081538';
          c.fillRect(nx - lw * 0.39, y2 - 2.5, lw * 0.78, 5);
          c.font = '800 12px ' + BODY;
          c.textAlign = 'center';
          c.fillStyle = HEAD;
          c.fillText('OPEN', nx, y2 - nh / 2 - 9);
        } else if (n.dyn && !n.judged) {
          c.font = '800 ' + (n.dyn === 'loud' ? 13 : 11) + 'px ' + BODY;
          c.textAlign = 'center';
          c.fillStyle = n.dyn === 'loud' ? '#0A1B45' : HEAD;
          c.fillText(n.dyn === 'loud' ? 'LOUD' : 'soft', nx, n.dyn === 'loud' ? y2 + 1 : y2 - nh / 2 - 7);
        }
        if (n.stick) {
          c.fillStyle = '#0A1B45';
          c.font = '900 ' + (nh >= 22 ? 13 : 12) + 'px ' + DISPLAY;
          c.textAlign = 'center';
          c.fillText(n.stick, nx, y2 + 1);
        }
        if (group && group.notes.indexOf(n) >= 0) {
          c.strokeStyle = 'rgba(226,234,255,' + (0.4 + 0.6 * glowPulse) + ')';
          c.lineWidth = 3;
          noteShape(c, n.lane, nx, y2, lw * 0.76 + 10, nh + 10);
          c.stroke();
        }
      }
      c.globalAlpha = 1;

      // Rings where notes were hit
      this.bursts = this.bursts.filter(function (bu) { return now - bu.t0 < 300; });
      this.bursts.forEach(function (bu) {
        var a = (now - bu.t0) / 300;
        var kick = bu.lane === 'kick';
        c.globalAlpha = (1 - a) * (1 - a);
        c.strokeStyle = bu.color;
        c.lineWidth = 3;
        if (kick) roundRect(c, x0 - a * 8, hitY - 7 - a * 12, hwW + a * 16, 14 + a * 24, 12);
        else if (self.lanes.indexOf(bu.lane) >= 0) noteShape(c, bu.lane, self.laneX(bu.lane) + lw / 2, hitY, lw * 0.8 * (1 + a * 0.45), nh + 4 + a * 30);
        c.stroke();
      });
      c.globalAlpha = 1;

      // Sparks for perfect hits
      if (this.sparks.length) {
        this.sparks = this.sparks.filter(function (p) { return now - p.t0 < 420; });
        this.sparks.forEach(function (p) {
          var t = (now - p.t0) / 1000;
          c.globalAlpha = 1 - t / 0.42;
          c.fillStyle = p.color;
          c.fillRect(p.x + p.vx * t - 2, p.y + p.vy * t + 420 * t * t - 2, 4, 4);
        });
        c.globalAlpha = 1;
      }

      // Feedback words
      this.popups = this.popups.filter(function (p) { return now - p.t0 < 650; });
      this.popups.forEach(function (p) {
        var a = (now - p.t0) / 650;
        var px = p.lane === 'kick' || !p.lane ? x0 + hwW / 2 : self.laneX(p.lane) + lw / 2;
        c.globalAlpha = 1 - a * a;
        c.font = '700 ' + Math.round(16 * p.size + (lw > 80 ? 4 : 0)) + 'px ' + DISPLAY;
        c.textAlign = 'center';
        var py = hitY - 40 - a * 24 - (p.lane === 'kick' ? 28 : 0);
        // On a dark pill, so it can be read when it's on top of the next note.
        var half = c.measureText(p.text).width / 2 + 11;
        px = V.clamp(px, half + 2, w - half - 2);
        c.fillStyle = 'rgba(6,15,44,0.86)';
        roundRect(c, px - half, py - 15, half * 2, 30, 15);
        c.fill();
        c.fillStyle = p.color;
        c.fillText(p.text, px, py + 1);
      });
      c.globalAlpha = 1;

      // Timing meter: where your last few hits landed
      if (this.meter && this.ticks.length) {
        var mb = this.meterBox();
        this.ticks = this.ticks.filter(function (t) { return now - t.t0 < 4000; });
        this.ticks.forEach(function (t, ti) {
          var age = (now - t.t0) / 4000;
          var tx = mb.cx + V.clamp(t.off / s.win.ok, -1, 1) * mb.w / 2;
          var newest = ti === self.ticks.length - 1;
          c.globalAlpha = (1 - age) * (newest ? 1 : 0.55);
          c.fillStyle = t.color;
          c.beginPath();
          c.arc(tx, mb.y, newest ? 6 : 4, 0, Math.PI * 2);
          c.fill();
        });
        c.globalAlpha = 1;
      }

      this.drawStreak(c, x0 + hwW - 8);
      this.drawCountIn(c, beat);

      // Learn-mode prompt
      if (s.mode === 'learn' && s.paused && group) {
        var want = group.notes.filter(function (x) { return !x.judged; }).map(function (x) { return x.lane; });
        var first = group.notes.filter(function (x) { return !x.judged; })[0];
        var msg = 'Hit the ' + V.laneList(want) + (first.dyn === 'loud' ? ', nice and loud' : first.dyn === 'soft' ? ', softly' : '');
        if (first.hat) msg += first.hat === 'open' ? ', with your foot off the pedal' : ', with the pedal down';
        c.font = '700 ' + (w > 600 ? 22 : 18) + 'px ' + DISPLAY;
        c.textAlign = 'center';
        var pw = c.measureText(msg).width + 40, ph = w > 600 ? 52 : 44, ty = h * 0.3;
        c.fillStyle = 'rgba(6,15,44,0.92)';
        roundRect(c, w / 2 - pw / 2, ty - ph / 2, pw, ph, ph / 2);
        c.fill();
        c.strokeStyle = V.LANE[want[0]].color;
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = HEAD;
        c.fillText(msg, w / 2, ty + 1);
      }

      this.drawBanner(c, now);
    },

    /* ---------- shared with the piano's note display (pianoroll.js) ---------- */
    drawStreak: function (c, right) {
      var s = this.session, w = this.w;
      if (s.combo >= 4 && s.mode !== 'learn' && s.mode !== 'listen') {
        c.textAlign = 'right';
        c.font = '900 ' + (w > 600 ? 30 : 24) + 'px ' + DISPLAY;
        c.fillStyle = GOLD;
        c.fillText(String(s.combo), right, 34);
        c.font = '700 12px ' + BODY;
        c.fillStyle = MUTED;
        c.fillText('in a row', right, 58);
      }
    },

    drawCountIn: function (c, beat) {
      var s = this.session, w = this.w, h = this.h;
      if (beat < 0 && s.running) {
        var num = Math.floor(beat) + s.leadIn + 1;
        var cf = beat - Math.floor(beat);
        c.textAlign = 'center';
        c.font = '700 ' + (w > 600 ? 18 : 15) + 'px ' + BODY;
        c.fillStyle = MUTED;
        c.fillText('Get ready', w / 2, h * 0.42 - Math.min(w, h) * 0.15);
        c.globalAlpha = 1 - cf * 0.7;
        c.font = '900 ' + Math.round(Math.min(w, h) * 0.22) + 'px ' + DISPLAY;
        c.fillStyle = HEAD;
        c.fillText(String(Math.max(1, num)), w / 2, h * 0.42);
        c.globalAlpha = 1;
      }
    },

    // Tempo up, how the last loop went, and so on.
    drawBanner: function (c, now) {
      var w = this.w, h = this.h;
      if (this.banner) {
        var ba = (now - this.banner.t0) / 1800;
        if (ba >= 1) this.banner = null;
        else {
          c.globalAlpha = ba < 0.8 ? 1 : (1 - ba) / 0.2;
          c.font = '700 ' + (w > 600 ? 24 : 18) + 'px ' + DISPLAY;
          c.textAlign = 'center';
          c.lineWidth = 5;
          c.strokeStyle = 'rgba(6,15,44,0.85)';
          c.strokeText(this.banner.text, w / 2, h * 0.2);
          c.fillStyle = '#B8F35A';
          c.fillText(this.banner.text, w / 2, h * 0.2);
          c.globalAlpha = 1;
        }
      }
    },

    // A note nobody hit fades quickly below the line, so it never covers the drum's name.
    pastAlpha: function (y) { return y <= this.hitY ? 1 : Math.max(0, 1 - (y - this.hitY) / 30); },
    // Missed notes fade out as they slide past the line.
    missAlpha: function (y) {
      return Math.max(0, 0.5 * (1 - Math.max(0, y - this.hitY) / 26));
    }
  };

  function flashAmt(t, now) {
    if (!t) return 0;
    var a = (now - t) / 160;
    return a >= 1 ? 0 : 1 - a;
  }

  function rgb(hex) {
    var v = parseInt(hex.slice(1), 16);
    return [v >> 16 & 255, v >> 8 & 255, v & 255];
  }
  function hexA(hex, a) {
    var c = rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function mix(hex, other, amt) {
    var a = rgb(hex), b = rgb(other);
    return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * amt); }).join(',') + ')';
  }

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // Cymbals are lens-shaped, drums are rounded bars — shape carries meaning, not just colour.
  function noteShape(c, lane, cx, cy, w, h) {
    if (V.LANE[lane] && V.LANE[lane].cymbal) {
      c.beginPath();
      c.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else {
      roundRect(c, cx - w / 2, cy - h / 2, w, h, Math.min(9, h / 2));
    }
  }

  V.Highway = Highway;
  V.hexA = hexA;
  V.draw = { roundRect: roundRect, mix: mix, flashAmt: flashAmt };
})(window.V);
