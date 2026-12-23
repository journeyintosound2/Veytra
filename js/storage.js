'use strict';
/* Players, progress and settings, kept in this browser's localStorage. */
(function (V) {
  var PREFIX = 'veytra.';

  function read(key, def) {
    try {
      var raw = localStorage.getItem(PREFIX + key);
      return raw == null ? def : JSON.parse(raw);
    } catch (e) { return def; }
  }
  function write(key, val) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) { /* storage blocked */ }
  }

  var LOOPS_MAX = 30;      // saved loops for each player

  var DEFAULT_SETTINGS = {
    appSounds: 'auto',     // auto: only for on-screen pads and keys | always | never
    metronome: true,
    backing: true,
    volume: 0.8,
    latencyMs: 0,          // measured by "Check my timing"
    strictness: 'normal',  // relaxed | normal | strict
    showPads: 'auto',      // auto: when no kit is connected | always | never
    noteSpeed: 'normal',   // slow | normal | fast
    noteMap: null,         // {midiNote: lane} after "Map my kit"
    noteMapV: 1,           // 2 once the map names the hi-hat pedal itself (see input.js)
    audioOutput: '',       // speaker device id; '' = the computer's sound setting
    audioOutputLabel: '',  // its name, to find it again if the id changes
    effects: 'auto',       // auto: simpler visuals if this computer struggles | full | simple
    setupDone: false,      // the first-time kit setup has been finished or skipped
    pianoSetupDone: false, // the same for the piano
    pianoSounds: 'auto',   // auto: only for on-screen and computer keys | always
    pianoLatencyMs: 0,     // the piano has its own timing correction
    pianoShift: 0,         // added to every key, for a piano that is set an octave out
    controllerShift: 0,    // the same for a keyboard with pads, such as a KeyLab
    controllerSound: true, // play the piano sound for a keyboard that makes none of its own
    padSetupDone: false,   // the first-time setup for the pads
    padLatencyMs: 0,       // the pads' own timing correction
    padMap: null,          // {'channel:note': pad} after "Teach Veytra my pads"
    noteHelp: 'full',      // on the piano's falling notes: full (letters and fingers) | letters | none
    midiKinds: null,       // {device name: 'piano' or 'both'} once a setup has heard from it
    hat: null,             // how this kit says its hi-hat is open: {way: 'note' | 'pedal' | 'none', ...} (see input.js)
    unlockAll: false
  };

  var store = V.store = {
    settings: Object.assign({}, DEFAULT_SETTINGS, read('settings', {})),
    profiles: read('profiles', []),
    activeId: read('active', null),
    progress: read('progress', {}),
    history: read('history', {}),     // {playerId: [one entry per go, oldest first]}
    rewards: cleanRewards(read('rewards', {})),   // {playerId: practice log, daily goal, badges ...} (see rewards.js)
    songs: cleanSongs(read('songs', {})),   // play-along songs: titles and timing only, never the recordings (see songs.js)

    loops: cleanLoops(read('loops', {})),   // {playerId: loops saved in the Pad studio}

    saveSongs: function () { write('songs', this.songs); },
    saveRewards: function () { write('rewards', this.rewards); },
    saveSettings: function () { write('settings', this.settings); },
    resetSettings: function () { this.settings = Object.assign({}, DEFAULT_SETTINGS); this.saveSettings(); },

    saveProfiles: function () { write('profiles', this.profiles); write('active', this.activeId); },
    active: function () {
      var id = this.activeId;
      return this.profiles.find(function (p) { return p.id === id; }) || null;
    },
    setActive: function (id) { this.activeId = id; this.saveProfiles(); },
    setInstrument: function (name) {
      var p = this.active();
      if (!p) return;
      p.instrument = V.INSTRUMENTS.indexOf(name) > 0 ? name : 'drums';
      this.saveProfiles();
    },
    // Where this player started on the piano: 'new', 'basics', or nothing until they've been asked.
    pianoStart: function () { var p = this.active(); return (p && p.pianoStart) || null; },
    knowsBasics: function () { return this.pianoStart() === 'basics'; },
    setPianoStart: function (from) {
      var p = this.active();
      if (!p) return;
      p.pianoStart = from === 'basics' ? 'basics' : 'new';
      this.saveProfiles();
    },
    addProfile: function (name, color) {
      var p = {
        id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: name, color: color, created: Date.now()
      };
      this.profiles.push(p);
      this.activeId = p.id;
      this.saveProfiles();
      return p;
    },
    removeProfile: function (id) {
      this.profiles = this.profiles.filter(function (p) { return p.id !== id; });
      delete this.progress[id];
      delete this.history[id];
      delete this.rewards[id];
      delete this.loops[id];
      write('loops', this.loops);
      write('history', this.history);
      this.saveRewards();
      if (this.activeId === id) this.activeId = this.profiles.length ? this.profiles[0].id : null;
      this.saveProfiles();
      write('progress', this.progress);
    },

    lessonProgress: function (lessonId, profileId) {
      var all = this.progress[profileId || this.activeId] || {};
      return all[lessonId] || null;
    },
    totalStars: function (profileId, instrument) {
      var all = this.progress[profileId || this.activeId] || {};
      // Course stars only. Songs have their own, shown on each song.
      return Object.keys(all).reduce(function (s, k) {
        if (k.indexOf('song-') === 0 || k.indexOf('jam-') === 0) return s;
        if (instrument && instrument !== (/^(piano|pads)-/.exec(k) || [0, 'drums'])[1]) return s;
        return s + (all[k].stars || 0);
      }, 0);
    },
    recordResult: function (lessonId, r) {
      if (!this.activeId) return null;
      var all = this.progress[this.activeId] || (this.progress[this.activeId] = {});
      var cur = all[lessonId] || { stars: 0, best: 0, bestBpm: 0, plays: 0, learned: false, practiceBpm: null };
      var prevStars = cur.stars;
      cur.plays += 1;
      cur.last = Date.now();
      if (r.mode === 'learn') cur.learned = true;
      if (r.mode === 'practice') cur.practiceBpm = r.bpm;
      if (r.mode === 'perform') {
        cur.stars = Math.max(cur.stars, r.stars);
        if (r.acc > cur.best) cur.best = r.acc;
        if (r.stars > 0) cur.bestBpm = Math.max(cur.bestBpm, r.bpm);
      }
      all[lessonId] = cur;
      write('progress', this.progress);
      var entry = {
        t: Date.now(), lesson: lessonId, mode: r.mode, section: r.section == null ? null : r.section,
        bpm: r.bpm, acc: r.mode === 'learn' || r.mode === 'free' ? null : Math.round(r.acc * 1000) / 1000,
        stars: r.mode === 'perform' ? r.stars : 0, secs: Math.round(r.seconds || 0)
      };
      // Only written when there is something to say, to keep the history small.
      if (cur.stars > prevStars) entry.gain = cur.stars - prevStars;
      if (r.maxCombo >= 10) entry.run = r.maxCombo;
      if (r.loops && r.loops.length) entry.loops = r.loops.length;
      this.addHistory(entry);
      return { progress: cur, newStars: cur.stars - prevStars };
    },

    /* ---------- practice history ---------- */
    addHistory: function (entry) {
      if (!this.activeId) return;
      this.rewardsFor();      // a first practice log is built from the history, so make it before adding to that
      var list = this.history[this.activeId] || (this.history[this.activeId] = []);
      list.push(entry);
      if (list.length > HISTORY_MAX) list.splice(0, list.length - HISTORY_MAX);
      write('history', this.history);
      this.addPractice(entry.secs);
    },
    // Time spent playing, added up for each day. It is kept apart from the history, which only holds
    // the latest goes, so the count of days practised never shrinks.
    rewardsFor: function (profileId) {
      var id = profileId || this.activeId;
      if (!id) return newRewards();
      if (!this.rewards[id]) {
        // A player from before the daily goal: work the log out from the history they have.
        var fresh = this.rewards[id] = newRewards();
        (this.history[id] || []).forEach(function (e) { var k = isoDay(new Date(e.t)); fresh.log[k] = (fresh.log[k] || 0) + (e.secs || 0); });
        fresh.isNew = true;
      }
      return this.rewards[id];
    },
    addPractice: function (secs) {
      if (!this.activeId || !(secs > 0)) return;
      var log = this.rewardsFor().log, k = isoDay(new Date());
      log[k] = Math.round((log[k] || 0) + secs);
      this.saveRewards();
    },
    historyFor: function (profileId) { return this.history[profileId || this.activeId] || []; },
    // Minutes practised on each of the last n days, oldest first. Each item: {date, mins, goes}.
    days: function (n, profileId) {
      var out = [], byDay = {}, log = this.rewardsFor(profileId).log;
      this.historyFor(profileId).forEach(function (e) {
        var k = dayKey(new Date(e.t));
        var d = byDay[k] || (byDay[k] = { secs: 0, goes: 0 });
        d.secs += e.secs || 0;
        d.goes++;
      });
      var today = new Date();
      for (var i = n - 1; i >= 0; i--) {
        var d2 = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
        var got = byDay[dayKey(d2)], secs = Math.max(got ? got.secs : 0, log[isoDay(d2)] || 0);
        out.push({ date: d2, mins: got || secs ? Math.max(1, Math.round(secs / 60)) : 0, goes: got ? got.goes : secs ? 1 : 0 });
      }
      return out;
    },

    /* ---------- loops from the Pad studio ---------- */
    loopsFor: function (profileId) { return this.loops[profileId || this.activeId] || []; },
    // Saves a loop, over the one with the same id if there is one. Returns its id, or null if there's no room.
    saveLoop: function (loop) {
      var list = this.loops[this.activeId] || (this.loops[this.activeId] = []), i = list.findIndex(function (x) { return x.id === loop.id; });
      if (i < 0 && list.length >= LOOPS_MAX) return null;
      loop.id = i < 0 ? 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) : loop.id;
      if (i < 0) list.push(loop); else list[i] = loop;
      write('loops', this.loops);
      return loop.id;
    },
    removeLoop: function (id) {
      this.loops[this.activeId] = this.loopsFor().filter(function (x) { return x.id !== id; });
      write('loops', this.loops);
    },

    /* ---------- backup ---------- */
    exportData: function () {
      return {
        app: 'veytra', format: 1, exported: new Date().toISOString(),
        profiles: this.profiles, active: this.activeId, progress: this.progress,
        history: this.history, rewards: this.rewards, songs: this.songs, loops: this.loops, settings: this.settings
      };
    },
    // Checks a backup file's contents. Returns a short description, or null if it isn't a Veytra backup.
    describeBackup: function (data) {
      if (!data || data.app !== 'veytra' || !Array.isArray(data.profiles) || typeof data.progress !== 'object') return null;
      var ok = data.profiles.every(function (p) { return p && typeof p.id === 'string' && typeof p.name === 'string'; });
      if (!ok) return null;
      return { players: data.profiles.map(function (p) { return p.name; }), exported: data.exported || '' };
    },
    // Replaces everything saved in this browser with the backup.
    importData: function (data) {
      if (!this.describeBackup(data)) return false;
      this.profiles = data.profiles.map(function (p) {
        var out = { id: p.id, name: String(p.name).slice(0, 16), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#FFD23F', created: +p.created || Date.now() };
        if (V.INSTRUMENTS.indexOf(p.instrument) > 0) out.instrument = p.instrument;
        if (p.pianoStart === 'new' || p.pianoStart === 'basics') out.pianoStart = p.pianoStart;
        return out;
      });
      this.progress = data.progress || {};
      this.history = (data.history && typeof data.history === 'object') ? data.history : {};
      this.rewards = cleanRewards(data.rewards);
      this.loops = cleanLoops(data.loops);
      write('loops', this.loops);
      // Songs set up on this computer are kept; the backup's timing wins where both have the same song.
      this.songs = Object.assign({}, this.songs, cleanSongs(data.songs));
      this.settings = Object.assign({}, DEFAULT_SETTINGS, (data.settings && typeof data.settings === 'object') ? data.settings : {});
      this.activeId = this.profiles.some(function (p) { return p.id === data.active; }) ? data.active : (this.profiles[0] ? this.profiles[0].id : null);
      this.saveProfiles();
      this.saveSettings();
      this.saveSongs();
      this.saveRewards();
      write('progress', this.progress);
      write('history', this.history);
      return true;
    }
  };

  function cleanBreaks(m) {
    var at = +m.offset || 0;
    return (Array.isArray(m.breaks) ? m.breaks : []).slice(0, 10).map(function (b) { return { from: +(b && b.from), to: +(b && b.to) }; })
      .filter(function (b) { var ok = b.from > at && b.to > b.from && b.to < +m.last; if (ok) at = b.to; return ok; });
  }
  // The chords for the piano: one entry per bar, 'C', 'C|F' for a change halfway, or '-' for none.
  function cleanChords(m, out) {
    var g = m.chordGrid, one = '(?:-|[A-G][#b]?m?)', ok = new RegExp('^' + one + '(?:\\|' + one + ')?$');
    if (!Array.isArray(m.chords) || !g || m.chords.length > 2000 || !m.chords.every(function (c) { return typeof c === 'string' && ok.test(c); })) return;
    out.chords = m.chords.slice();
    out.chordGrid = { bpm: +g.bpm || 0, offset: +g.offset || 0 };
    out.chordCheck = (Array.isArray(m.chordCheck) ? m.chordCheck : []).map(Number).filter(function (n) { return n >= 0 && n < m.chords.length; });
    out.songKey = /^[A-G][#b]?m?$/.test(m.songKey) ? m.songKey : 'C';
    out.cents = V.clamp(Math.round(+m.cents) || 0, -50, 50);
  }
  // Song details can come from a backup file, so check everything before using it.
  function cleanSongs(all) {
    var out = {};
    Object.keys(all && typeof all === 'object' ? all : {}).forEach(function (k) {
      var m = all[k];
      if (!/^[0-9a-f]{12}$/.test(k) || !m || !(+m.bpm >= 40 && +m.bpm <= 240) || !(+m.last > 0) || !Array.isArray(m.parts) || !m.parts.length) return;
      out[k] = {
        key: k, title: String(m.title || 'My song').slice(0, 40), added: +m.added || 0,
        bpm: +m.bpm, offset: +m.offset || 0, last: +m.last, loud: +m.loud || 0.2,
        volume: m.volume == null ? 1 : V.clamp(+m.volume || 0, 0, 2), click: !!m.click,
        v: +m.v || 1, breaks: cleanBreaks(m),
        parts: m.parts.slice(0, 100).map(function (p, i) {
          var out = { name: String(p && p.name || 'Part ' + (i + 1)).slice(0, 14), play: !p || p.play !== false };
          if (p && p.piano === false) out.piano = false;      // drums and piano can rest in different parts
          return out;
        })
      };
      cleanChords(m, out[k]);
    });
    return out;
  }

  // Loops can come from a backup file too. A layer is a list of taps: [pad, beat, strength].
  function cleanLoops(all) {
    var out = {};
    Object.keys(all && typeof all === 'object' ? all : {}).forEach(function (id) {
      if (!Array.isArray(all[id])) return;
      out[id] = all[id].filter(function (x) { return x && /^l[a-z0-9]{4,20}$/.test(x.id) && Array.isArray(x.layers); }).slice(0, LOOPS_MAX).map(function (x) {
        var bars = [1, 2, 4].indexOf(x.bars) >= 0 ? x.bars : 2;
        return {
          id: x.id, name: String(x.name || 'My loop').slice(0, 24), kit: /^[a-z]{1,12}$/.test(x.kit) ? x.kit : 'studio', bpm: V.clamp(Math.round(+x.bpm) || 92, 60, 150), bars: bars,
          layers: x.layers.slice(0, 60).map(function (l) {
            return (Array.isArray(l) ? l : []).slice(0, 400).filter(function (e) { return Array.isArray(e) && V.PAD_LANES.indexOf(e[0]) >= 0 && e[1] >= 0 && e[1] < bars * 4; })
              .map(function (e) { return [e[0], +e[1], V.clamp(Math.round(+e[2]) || 90, 1, 127)]; });
          })
        };
      });
    });
    return out;
  }

  // log: {'2026-12-23': seconds played}. badges and weekly: {id: when it was earned}.
  // touch: how hard this player hits when playing softly and loudly, {drums: {soft, loud}, piano: ...}.
  function newRewards() { return { goal: 5, log: {}, badges: {}, weekly: {}, goalDay: '', touch: {} }; }
  function cleanRewards(all) {
    var out = {};
    function times(from, ok) {
      var got = {};
      Object.keys(from && typeof from === 'object' ? from : {}).slice(-1000).forEach(function (k) { if (ok.test(k) && +from[k] > 0) got[k] = +from[k]; });
      return got;
    }
    Object.keys(all && typeof all === 'object' ? all : {}).forEach(function (id) {
      var r = all[id], c = newRewards();
      if (!r || typeof r !== 'object') return;
      c.goal = [3, 5, 10, 15, 20].indexOf(+r.goal) >= 0 ? +r.goal : 5;
      c.log = times(r.log, /^\d{4}-\d\d-\d\d$/);
      c.badges = times(r.badges, /^[a-z0-9-]{1,40}$/);
      c.weekly = times(r.weekly, /^\d{4}-\d\d-\d\d [a-z]{1,20}$/);
      c.goalDay = /^\d{4}-\d\d-\d\d$/.test(r.goalDay) ? r.goalDay : '';
      if (r.isNew === true) c.isNew = true;
      V.INSTRUMENTS.forEach(function (k) {
        var t = r.touch && r.touch[k];
        if (t && +t.soft >= 0 && +t.loud > 0) c.touch[k] = { soft: V.clamp(+t.soft, 0, 127), loud: V.clamp(+t.loud, 1, 127) };
      });
      out[id] = c;
    });
    return out;
  }

  var HISTORY_MAX = 600;
  function two(n) { return ('0' + n).slice(-2); }
  function isoDay(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  store.isoDay = isoDay;
  function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  // Keep at least one valid active player if profiles exist.
  if (!store.active() && store.profiles.length) store.setActive(store.profiles[0].id);
})(window.V);
