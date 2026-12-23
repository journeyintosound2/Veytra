'use strict';
/*
 * Play-along songs: the family's own recordings, with a simple scored beat on top.
 *
 * The recording never leaves this computer. It is kept in this browser's own storage (IndexedDB),
 * and nothing here uploads it. Only the title and the timing (tempo, where beat one falls, which
 * parts to drum) go into a Veytra backup; the recording itself does not.
 *
 * To the rest of the app a song looks like a lesson: V.lessonById('song-<key>-<beat>') returns one,
 * with an extra `audio` field. The key comes from the file's contents, so adding the same file on
 * another computer finds the same timing and the same stars.
 */
(function (V) {
  var PART_BARS = 8;
  // Slower copies are made ahead of time, so speeds are a short list and not a slider.
  var RATES = [0.7, 0.85, 1];

  /* ---------- the beats a player can choose from, easiest first ---------- */
  var LEVELS = [
    {
      id: 'easy', name: 'Slow and steady', blurb: 'Kick, then snare, with plenty of time between.',
      patterns: { main: { snare: '--x-', kick: 'x---' } },
      steps: ['Count 1, 2, 3, 4 with the song.', 'Press the kick on 1.', 'Hit the snare on 3.', 'Keep counting in the gaps. The song will carry you along.'],
      tip: 'Listen to a bit of the song first and nod your head to it. Your nod is the beat.'
    },
    {
      id: 'boom', name: 'Boom chick', blurb: 'Kick and snare take turns on every count.',
      patterns: { main: { snare: '-x-x', kick: 'x-x-' }, crash: { crash: 'x---', snare: '-x-x', kick: 'x-x-' } },
      steps: ['Kick on 1 and 3.', 'Snare on 2 and 4.', 'Each new part of the song starts with a crash and a kick together.', 'If you get lost, stop, listen for the 1, and jump back in.'],
      tip: 'Say “boom, chick, boom, chick” along with the song until your foot and hand follow.'
    },
    {
      id: 'hats', name: 'Add the hi-hat', blurb: 'The hi-hat ticks on every count, over boom chick.',
      patterns: { main: { hihat: 'xxxx', snare: '-x-x', kick: 'x-x-' }, crash: { crash: 'x---', hihat: '-xxx', snare: '-x-x', kick: 'x-x-' } },
      steps: ['Tap the hi-hat on every count: 1, 2, 3, 4.', 'Add the kick on 1 and 3.', 'Add the snare on 2 and 4.', 'Something lands with the hi-hat every time, so your hands and foot move together.'],
      tip: 'Keep the hi-hat small and light. It should feel like a clock ticking under the song.'
    },
    {
      id: 'rock', name: 'Rock beat', blurb: 'The full rock beat, with the hi-hat twice as fast.',
      patterns: { main: { hihat: 'xxxxxxxx', snare: '--x---x-', kick: 'x---x---' }, crash: { crash: 'x-------', hihat: '-xxxxxxx', snare: '--x---x-', kick: 'x---x---' } },
      steps: ['Count “1 and 2 and 3 and 4 and” with the song.', 'Tap the hi-hat on every word.', 'Kick on 1 and 3, snare on 2 and 4.', 'Start at a slower speed. The hi-hat moves quickly in a fast song.'],
      tip: 'If your arm gets tired, loosen your grip. The stick should bounce by itself.'
    }
  ];
  LEVELS.forEach(function (l) { l.instrument = 'drums'; });
  var WORLD = { id: 'songs', title: 'Play along', color: '#F472B6', gentle: true };

  /* ---------- the recordings, in this browser's storage ---------- */
  var dbP = null;
  function db() {
    if (!dbP) {
      dbP = new Promise(function (resolve, reject) {
        var r = indexedDB.open('veytra-songs', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('files'); };
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
      });
      dbP.catch(function () { dbP = null; });
    }
    return dbP;
  }
  function files(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        var tx = d.transaction('files', mode), req = fn(tx.objectStore('files'));
        tx.oncomplete = function () { resolve(req.result); };
        tx.onerror = tx.onabort = function () { reject(tx.error || new Error('storage')); };
      });
    });
  }

  function keyFor(data) {
    return crypto.subtle.digest('SHA-256', data).then(function (h) {
      return Array.prototype.map.call(new Uint8Array(h).subarray(0, 6), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  function decode(data) {
    var c = V.audio.ensure();
    if (!c) return Promise.reject(new Error('no audio'));
    return c.decodeAudioData(data);
  }
  function channelsOf(buf) {
    var out = [];
    for (var i = 0; i < Math.min(2, buf.numberOfChannels); i++) out.push(buf.getChannelData(i).slice());
    return out;
  }

  // Runs a job from beat.js, or another worker script, in the background.
  function inBackground(msg, script) {
    return new Promise(function (resolve, reject) {
      var w = new Worker(script || 'js/beat.js');
      w.onmessage = function (e) { w.terminate(); if (e.data.error) reject(new Error(e.data.error)); else resolve(e.data.ok); };
      w.onerror = function (e) { w.terminate(); reject(new Error(e.message || 'worker')); };
      w.postMessage(msg, msg.channels.map(function (c) { return c.buffer; }));
    });
  }

  /* ---------- songs as lessons ---------- */
  // Splits the song into parts of eight bars. A short bit left at the end of a stretch joins the
  // part before it. Where the beat stops and picks up again off the old count (meta.breaks), that
  // stretch becomes one part for listening only, squeezed or stretched to a whole number of bars.
  // Returns [{from, to (seconds), bars, gap}].
  function layout(meta) {
    var bar = 240 / meta.bpm, out = [], start = meta.offset;
    function fill(bars) {
      var n = Math.max(1, Math.floor(bars / PART_BARS));
      if (bars > PART_BARS && bars - n * PART_BARS >= PART_BARS / 2) n++;
      for (var i = 0; i < n; i++) {
        var size = i === n - 1 ? bars - i * PART_BARS : PART_BARS;
        out.push({ from: start, to: start + size * bar, bars: size, gap: false });
        start += size * bar;
      }
    }
    (meta.breaks || []).forEach(function (b) {
      var before = Math.round((b.from - start) / bar);
      if (before > 0) fill(before);
      out.push({ from: start, to: b.to, bars: Math.max(1, Math.round((b.to - start) / bar)), gap: true });
      start = b.to;
    });
    fill(Math.max(1, Math.floor((meta.last - start + 0.05) / bar)));
    return out;
  }
  // found (optional): fresh results from beat.js. Quiet parts, such as a hushed start, begin switched off.
  function defaultParts(meta, found) {
    return layout(meta).map(function (p, i, all) {
      var quiet = false;
      if (found && !p.gap) {
        var n = found.peaks.length, a = Math.floor(p.from / found.duration * n), b = Math.max(a + 1, Math.floor(p.to / found.duration * n));
        var s = found.peaks.slice(a, b);
        quiet = s.reduce(function (t, v) { return t + v; }, 0) / s.length < 0.4 * found.level;
      }
      return { name: p.gap ? 'Break' : quiet && i === 0 ? 'Intro' : quiet && i === all.length - 1 ? 'Ending' : 'Part ' + (i + 1), play: !p.gap && !quiet };
    });
  }
  // Where each tempo change falls: [{beat (of the chart), time (seconds), spb (seconds per beat)}].
  function tempoMap(meta) {
    var out = [], beat = 0;
    layout(meta).forEach(function (p) {
      var spb = (p.to - p.from) / (p.bars * 4), last = out[out.length - 1];
      if (!last || Math.abs(last.spb - spb) > 1e-6) out.push({ beat: beat, time: p.from, spb: spb });
      beat += p.bars * 4;
    });
    return out;
  }

  function lessonFor(meta, level) {
    var hasCrash = !!level.patterns.crash;
    var patterns = { rest: { kick: '----' } };
    Object.keys(level.patterns).forEach(function (k) { patterns[k] = level.patterns[k]; });
    var song = layout(meta).map(function (at, i) {
      var p = meta.parts[i] || { name: 'Part ' + (i + 1), play: true }, bars = [], play = p.play && !at.gap;
      for (var b = 0; b < at.bars; b++) bars.push(!play ? 'rest' : b === 0 && hasCrash ? 'crash' : 'main');
      return { name: p.name, key: 'part' + i, bars: bars, rest: !play };
    });
    var first = Math.max(0, song.findIndex(function (p) { return !p.rest; }));
    return {
      id: 'song-' + meta.key + '-' + level.id, title: meta.title, levelId: level.id, levelName: level.name,
      audio: { key: meta.key, map: tempoMap(meta), volume: meta.volume, loud: meta.loud, click: !!meta.click },
      world: WORLD, index: NaN, bpm: meta.bpm, startBpm: meta.bpm * RATES[0],
      patterns: patterns, names: { main: 'The beat', crash: 'First bar of a part' },
      song: song, practice: first,
      learn: hasCrash ? ['main', 'main', 'crash', 'main'] : ['main', 'main', 'main', 'main'],
      steps: level.steps, tip: level.tip
    };
  }

  var S = V.songs = {
    LEVELS: LEVELS, RATES: RATES, PART_BARS: PART_BARS,
    have: {},              // {key: true} for each song whose recording is in this browser
    checked: false,        // have we looked yet?
    _loaded: null,         // the song in memory: {key, buf, slow: {rate: AudioBuffer}}

    list: function () {
      var all = V.store.songs;
      return Object.keys(all).map(function (k) { return all[k]; }).sort(function (a, b) { return (a.added || 0) - (b.added || 0); });
    },
    meta: function (key) { return V.store.songs[key] || null; },
    // The ways to play a song on one instrument, easiest first. pianosongs.js adds the piano's.
    levels: function (instrument) { return instrument === 'piano' ? this.PIANO_LEVELS : LEVELS; },
    level: function (id) { return LEVELS.concat(this.PIANO_LEVELS).find(function (l) { return l.id === id; }) || LEVELS[0]; },
    lesson: function (key, levelId) {
      var m = this.meta(key), level = this.level(levelId);
      if (!m) return null;
      return level.instrument === 'piano' ? this.pianoLesson(m, level) : lessonFor(m, level);
    },
    harder: function (lesson) {
      var all = this.levels(lesson.instrument), i = all.findIndex(function (l) { return l.id === lesson.levelId; });
      return all[i + 1] ? this.lesson(lesson.audio.key, all[i + 1].id) : null;
    },
    defaultParts: defaultParts, layout: layout, tempoMap: tempoMap,
    PIANO_LEVELS: [],

    // The nearest speed we can play a recording at.
    rate: function (lesson, bpm) {
      var r = bpm / lesson.bpm;
      return RATES.reduce(function (a, b) { return Math.abs(b - r) < Math.abs(a - r) ? b : a; });
    },
    snap: function (lesson, bpm) { return lesson.bpm * this.rate(lesson, bpm); },
    step: function (lesson, bpm, dir) {
      var i = V.clamp(RATES.indexOf(this.rate(lesson, bpm)) + (dir < 0 ? -1 : 1), 0, RATES.length - 1);
      return lesson.bpm * RATES[i];
    },

    /* ---------- adding and loading ---------- */
    refresh: function () {
      var self = this;
      return files('readonly', function (st) { return st.getAllKeys(); }).then(function (keys) {
        self.have = {};
        keys.forEach(function (k) { self.have[k] = true; });
        self.checked = true;
      }).catch(function () { self.checked = true; });
    },

    // Reads a file the player picked. Resolves with {key, title, known}. Nothing is sent anywhere.
    add: function (file) {
      var self = this;
      if (/\.m4p$/i.test(file.name)) return Promise.reject(new Error('locked'));
      var data, key, buf;
      return file.arrayBuffer().then(function (d) {
        data = d;
        return keyFor(d);
      }).then(function (k) {
        key = k;
        return decode(data.slice(0)).catch(function () { throw new Error('unreadable'); });
      }).then(function (b) {
        buf = b;
        if (buf.duration < 15) throw new Error('short');
        if (buf.duration > 900) throw new Error('long');
        return files('readwrite', function (st) { return st.put(data, key); }).catch(function () { throw new Error('storage'); });
      }).then(function () {
        // Ask the browser not to clear the song out if the disk gets full.
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
        self.have[key] = true;
        self._loaded = { key: key, buf: buf, slow: {} };
        return { key: key, title: titleFrom(file.name), known: !!self.meta(key) };
      });
    },

    load: function (key) {
      var self = this;
      if (this._loaded && this._loaded.key === key) return Promise.resolve(this._loaded);
      return files('readonly', function (st) { return st.get(key); }).then(function (data) {
        if (!data) { delete self.have[key]; throw new Error('missing'); }
        return decode(data);
      }).then(function (buf) { return (self._loaded = { key: key, buf: buf, slow: {} }); });
    },

    analyse: function (key) {
      return this.load(key).then(function (l) {
        return inBackground({ job: 'analyse', channels: channelsOf(l.buf), sr: l.buf.sampleRate });
      });
    },

    // units: the stretches of the song to name a chord for (see chords.js).
    findChords: function (key, units) {
      return this.load(key).then(function (l) {
        return inBackground({ channels: channelsOf(l.buf), sr: l.buf.sampleRate, units: units }, 'js/chords.js');
      });
    },

    buffer: function (lesson, bpm) {
      var l = this._loaded, rate = this.rate(lesson, bpm);
      if (!l || l.key !== lesson.audio.key) return null;
      return rate === 1 ? l.buf : l.slow[rate] || null;
    },
    ready: function (lesson, bpm) { return !!this.buffer(lesson, bpm); },
    // Loads the song and, for a slower speed, makes the slow copy.
    prepare: function (lesson, bpm) {
      var self = this, rate = this.rate(lesson, bpm);
      return this.load(lesson.audio.key).then(function (l) {
        if (rate === 1 || l.slow[rate]) return;
        return inBackground({ job: 'stretch', channels: channelsOf(l.buf), sr: l.buf.sampleRate, rate: rate }).then(function (chans) {
          var b = V.audio.ctx.createBuffer(chans.length, chans[0].length, l.buf.sampleRate);
          chans.forEach(function (c, i) { b.copyToChannel(c, i); });
          l.slow = {};          // one slow copy at a time; each takes as much memory as the song
          l.slow[rate] = b;
        });
      }).then(function () { return self.buffer(lesson, bpm); });
    },

    save: function (meta) { V.store.songs[meta.key] = meta; V.store.saveSongs(); },
    remove: function (key) {
      delete V.store.songs[key];
      V.store.saveSongs();
      delete this.have[key];
      if (this._loaded && this._loaded.key === key) this._loaded = null;
      return files('readwrite', function (st) { return st.delete(key); }).catch(function () {});
    },
    // Forgets a recording that was read but never set up.
    discard: function (key) { if (!this.meta(key)) this.remove(key); }
  };

  // "03 My Song.mp3" becomes "My Song".
  function titleFrom(name) {
    var t = name.replace(/\.[^.]+$/, '').replace(/^\d{1,3}[\s._-]+(?=\S)/, '').replace(/_/g, ' ').trim();
    return (t || 'My song').slice(0, 40);
  }

  // Recordings vary a lot in loudness. This brings them to a level the drums can be heard over.
  S.gainFor = function (loud, volume) { return V.clamp(0.1 / Math.max(loud || 0.2, 0.01), 0.1, 2) * (volume == null ? 1 : volume); };

  // Plays a stretch of a recording: from `pos` seconds, at audio-clock time `when`.
  // Returns a handle with stop(fade).
  S.play = function (buf, when, pos, gain, length) {
    var c = V.audio.ctx;
    // If the moment has already gone, start now and skip what was missed.
    var late = c.currentTime + 0.005 - when;
    if (late > 0) { when += late; pos += late; if (length != null) length -= late; }
    if (pos >= buf.duration || (length != null && length <= 0.02)) return { stop: function () {}, setGain: function () {} };
    var src = c.createBufferSource(), env = c.createGain();
    src.buffer = buf;
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(gain, when + 0.008);
    if (length != null) {
      env.gain.setValueAtTime(gain, when + Math.max(0.01, length - 0.012));
      env.gain.linearRampToValueAtTime(0, when + length);
    }
    src.connect(env);
    env.connect(V.audio.buses.song);
    src.start(when, Math.max(0, pos));
    if (length != null) src.stop(when + length + 0.02);
    return {
      setGain: function (g) { env.gain.setTargetAtTime(g, c.currentTime, 0.03); },
      stop: function (fade) {
        var t = c.currentTime;
        fade = fade || 0.02;
        try {
          env.gain.cancelScheduledValues(t);
          env.gain.setTargetAtTime(0, t, fade / 3);
          src.stop(t + fade + 0.02);
        } catch (e) { /* already stopped */ }
      }
    };
  };

  /* ---------- keeping the recording and the falling notes together ---------- */
  // startBeat: where this chart begins in the song, in beats from its first beat one.
  function Track(session, startBeat) {
    var l = session.lesson;
    this.s = session;
    this.buf = S.buffer(l, session.bpm);
    this.rate = S.rate(l, session.bpm);
    this.startBeat = startBeat;
    this.gain = S.gainFor(l.audio.loud, l.audio.volume);
    this.playing = [];       // {src, until (beat), time and pos (where it starts), shift (beats of earlier loops)}: usually one, two around a loop point
    var self = this;
    session.on('hold', function () { self.stop(0.04); });
    session.on('end', function () { self.stop(0.5); });
  }
  Track.prototype = {
    // The stretch of steady tempo a beat of the chart falls in.
    mapAt: function (beat) {
      var map = this.s.lesson.audio.map, b = this.startBeat + beat + 1e-6;
      for (var i = map.length - 1; i > 0; i--) if (map[i].beat <= b) return map[i];
      return map[0];
    },
    // Position in the (possibly slowed) recording for a beat of the chart.
    posAt: function (beat) {
      var m = this.mapAt(beat);
      return (m.time + (this.startBeat + beat - m.beat) * m.spb) / this.rate;
    },
    beatAtPos: function (pos) {
      var map = this.s.lesson.audio.map, t = pos * this.rate, i = map.length - 1;
      while (i > 0 && map[i].time > t) i--;
      return map[i].beat + (t - map[i].time) / map[i].spb - this.startBeat;
    },
    sync: function (now) {
      var s = this.s;
      if (!this.buf || !s.running || s.held || s.done) return;
      var beat = s.beatAt(now);
      s.setPace(this.mapAt(beat).spb * 1000 / this.rate, now);
      this.playing = this.playing.filter(function (p) { return p.until > beat - 1; });
      this.follow();
      var last = this.playing[this.playing.length - 1];
      var from = last ? last.until : Math.max(beat, this.beatAtPos(0));
      if (from > s.beatAt(now + 250)) return;
      if (from >= s.loopBeats && !s.loops) return;
      // When looping, each time round is its own piece, cut exactly at the loop point.
      var until = s.loops ? (Math.floor(Math.max(0, from) / s.loopBeats + 1e-6) + 1) * s.loopBeats : s.loopBeats + 8;
      var inLoop = s.loops && from >= 0 ? from - Math.floor(from / s.loopBeats + 1e-6) * s.loopBeats : from;
      var when = V.audio.perfToCtx(s.perfAtBeat(from));
      var src = S.play(this.buf, when, this.posAt(inLoop), this.gain, s.loops ? this.posAt(until - from + inLoop - 1e-6) - this.posAt(inLoop) : null);
      this.playing.push({ src: src, until: until, time: when, pos: this.posAt(inLoop), shift: from - inLoop });
    },
    // The sound card and the computer keep slightly different time, and over a whole song that
    // would be enough to hear. The song is the boss: ease the notes toward it.
    follow: function () {
      var s = this.s, now = performance.now(), t = V.audio.perfToCtx(now), p = null;
      this.playing.forEach(function (x) { if (x.time <= t) p = x; });
      if (!p) return;
      var off = this.posAt(s.beatAt(now) - p.shift) - (p.pos + t - p.time);   // seconds the song is behind the notes
      if (Math.abs(off) > 0.12) { this.stop(0.02); return; }         // the sound stalled: start again in the right place
      if (Math.abs(off) > 0.001) s.basePerf += off * 1000 * 0.03;
    },
    stop: function (fade) {
      this.playing.forEach(function (p) { p.src.stop(fade); });
      this.playing = [];
    }
  };
  S.Track = Track;

  // "123 BPM" for a lesson; "85% speed" for a recording.
  V.speedText = function (lesson, bpm) {
    if (!lesson || !lesson.audio) return Math.round(bpm) + ' BPM';
    var r = S.rate(lesson, bpm);
    return r === 1 ? 'Full speed' : Math.round(r * 100) + '% speed';
  };

  /* ---------- fit in with the course ---------- */
  var courseLesson = V.lessonById;
  V.lessonById = function (id) {
    var m = /^song-([0-9a-f]+)-([a-z]+)$/.exec(id || '');
    return m ? S.lesson(m[1], m[2]) : courseLesson(id);
  };
})(window.V);
