'use strict';
/* Screens and navigation. */
(function (V) {
  var root = document.getElementById('app');
  var esc = V.esc;
  var App = V.app = { screen: null, params: {}, cleanup: null };
  // play.js and results.js add their screens to this list before this file runs.
  var Screens = V.screens = V.screens || {};

  App.go = function (screen, params) {
    V.$$('.confetti').forEach(function (c) { c.remove(); });
    if (App.cleanup) { try { App.cleanup(); } catch (e) { console.error(e); } App.cleanup = null; }
    App.screen = screen;
    App.params = params || {};
    document.body.dataset.screen = screen;
    V.input.setMode(listeningTo(screen, App.params));
    window.scrollTo(0, 0);
    var mine = App.params, cleanup = Screens[screen](mine);
    if (App.params !== mine) return;       // that screen sent us straight on to another one
    App.cleanup = typeof cleanup === 'function' ? cleanup : null;
  };

  // Which instrument a screen listens to. Most follow the player's choice.
  function listeningTo(screen, params) {
    if (screen === 'kit' || screen === 'setup' || screen === 'hatcheck') return 'drums';
    if (screen === 'piano' || screen === 'pianosetup' || screen === 'chords') return 'piano';
    if (screen === 'pads' || screen === 'padsetup' || screen === 'studio') return 'pads';
    if (screen === 'touch' && params.instrument) return params.instrument;
    if (screen !== 'play') return V.instrument();
    var l = params.lessonId ? V.lessonById(params.lessonId) : null;
    return (l ? l.instrument : params.instrument) || 'drums';
  }

  // The words and screens that go with each instrument.
  var FOR = {
    drums: { word: 'Drum', learn: 'Learn the drums', screen: 'kit', place: 'Kit', done: 'setupDone', label: 'Drums' },
    piano: { word: 'Piano', learn: 'Learn the piano', screen: 'piano', place: 'Piano', done: 'pianoSetupDone', label: 'Piano' },
    pads: { word: 'Pad', learn: 'Learn the pads', screen: 'pads', place: 'Pads', done: 'padSetupDone', label: 'Pads' }
  };
  // What's plugged in that can play the current instrument.
  function plugged() {
    var I = V.input;
    if (I.state !== 'ready') return [];
    return { drums: I.devices, piano: I.pianos, pads: I.padDevices }[V.instrument()];
  }

  /* ---------- shared bits ---------- */
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.85 6.05 6.6.78-4.88 4.5 1.3 6.52L12 17.2l-5.87 3.25 1.3-6.52-4.88-4.5 6.6-.78z"/></svg>';
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5v-8A1.5 1.5 0 0 1 5.5 10zm2.5 0h5V7a2.5 2.5 0 0 0-5 0z"/></svg>';

  function stars(n, cls) {
    var out = '<span class="stars ' + (cls || '') + '" role="img" aria-label="' + n + ' of 3 stars">';
    for (var i = 0; i < 3; i++) out += '<span class="star' + (i < n ? ' on' : '') + '">' + STAR + '</span>';
    return out + '</span>';
  }

  function initial(name) { return esc((name || '?').trim().charAt(0).toUpperCase() || '?'); }

  var LOGO_SVG = '<span class="logo" aria-hidden="true"><svg viewBox="0 0 32 32"><ellipse cx="16" cy="13" rx="11" ry="5" fill="#fbbf24" stroke="#0b1d52" stroke-width="2"/><path d="M5 13v8c0 2.8 4.9 5 11 5s11-2.2 11-5v-8" fill="#2563eb" stroke="#0b1d52" stroke-width="2" stroke-linejoin="round"/><path d="M4 3l11 8M28 3L17 11" stroke="#0b1d52" stroke-width="2.4" stroke-linecap="round"/></svg></span>';
  var MODE_ICONS = {
    listen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/></svg>',
    learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    practice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>',
    perform: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/></svg>'
  };
  function header() {
    var p = V.store.active(), mine = FOR[V.instrument()];
    return '<header class="topbar">' +
      '<button class="wordmark" data-go="home" aria-label="Veytra home">' + LOGO_SVG + '<span>Veytra<small>' + mine.learn + '</small></span></button>' +
      (p ? '<nav class="nav" aria-label="Main">' + [['home', 'Lessons'], ['progress', 'My progress']].map(function (x) {
        return '<button data-go="' + x[0] + '"' + (App.screen === x[0] ? ' aria-current="page"' : '') + '>' + x[1] + '</button>';
      }).join('') + '</nav>' : '') +
      '<div class="topbar-right">' +
      (V.store.settings.unlockAll ? '<span class="open-chip" title="Every lesson is unlocked">Open mode</span>' : '') +
      '<button class="kit-pill" data-go="' + mine.screen + '" title="' + mine.place + ' and settings"><span class="dot" data-state="' + pillState() + '"></span><span class="kit-label">' + esc(V.input.statusLabel(V.instrument())) + '</span></button>' +
      (p ? '<button class="player-chip" data-go="profiles" aria-label="Switch player"><span class="avatar" style="--c:' + p.color + '">' + initial(p.name) + '</span><span class="player-chip-name">' + esc(p.name) + '</span></button>' : '') +
      '</div></header>';
  }

  function bindGo(scope) {
    V.$$('[data-go]', scope).forEach(function (b) {
      b.addEventListener('click', function () { App.go(b.dataset.go); });
    });
  }

  function pillState() { return plugged().length ? 'ready' : V.input.state === 'ready' ? 'nokit' : V.input.state; }
  function updateKitPills() {
    V.$$('.kit-pill .dot').forEach(function (d) { d.dataset.state = pillState(); });
    V.$$('.kit-label').forEach(function (l) { l.textContent = V.input.statusLabel(V.instrument()); });
  }

  var toastTimer = null;
  function toast(msg) {
    var t = V.$('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  App.toast = toast;

  // Shared with the screens that live in their own files.
  V.ui = {
    header: header, stars: stars, bindGo: bindGo, toast: toast,
    kitSvg: function (used) { return kitSvg(used); },
    modeCards: function (l, heard) { return modeCards(l, heard); },
    gridHtml: function (name, pat, l) { return gridHtml(name, pat, l); },
    MODE_ICONS: MODE_ICONS,
    connectionHtml: function (brief) { return connectionHtml(brief); },
    applyCalibration: function (cal, instrument) { return applyCalibration(cal, instrument); },
    settingsTabs: settingsTabs, bindSettingsTabs: bindSettingsTabs
  };

  // Turns a finished "Check my timing" run into a saved correction and a sentence about it.
  function applyCalibration(cal, instrument) {
    if (!cal) return '';
    var piano = instrument === 'piano', pads = instrument === 'pads';
    if (cal.hitsTimed < 8) return pads ? 'Not enough taps to measure. Try again and tap pad 14 with every click.' : piano ? 'Not enough notes to measure. Try again and play middle C with every click.' : 'Not enough hits to measure. Try again and hit the snare with every click.';
    var ms = V.clamp(Math.round(cal.medianOffset), -80, 150);
    V.store.settings[pads ? 'padLatencyMs' : piano ? 'pianoLatencyMs' : 'latencyMs'] = ms;
    V.store.saveSettings();
    return Math.abs(ms) < 10 ? 'Your timing setup is spot on, so no correction is needed.'
      : ms > 0 ? 'Your ' + (piano ? 'notes' : pads ? 'taps' : 'hits') + ' arrive about ' + ms + ' ms after the click. Veytra now corrects for that.'
      : 'Your ' + (piano ? 'notes' : pads ? 'taps' : 'hits') + ' land about ' + (-ms) + ' ms before the click. Veytra now corrects for that.';
  }

  // The tabs across the top of the settings pages. The piano and the pads have pages of their own.
  function settingsTabs(current) {
    return '<div class="tabs" role="tablist">' +
      [['kit', 'Your kit'], ['piano', 'Your piano'], ['pads', 'Your pads'], ['sound', 'Sound'], ['settings', 'Settings and backup']].map(function (t) {
        return '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (current === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>';
  }
  function bindSettingsTabs(scope) {
    V.$$('.tabs [data-tab]', scope).forEach(function (b) {
      b.addEventListener('click', function () { if (FOR[b.dataset.tab]) App.go(b.dataset.tab); else App.go('kit', { tab: b.dataset.tab }); });
    });
  }

  /* ---------- Players ---------- */
  var SWATCHES = ['#FFD23F', '#FF9F1C', '#FF4F79', '#3EC6FF', '#4E7BFF', '#A06BFF', '#2ED3B7', '#B8F35A'];

  Screens.profiles = function () {
    var ps = V.store.profiles;
    root.innerHTML =
      '<main class="wrap profiles board">' +
      '<p class="brand-big" aria-hidden="true">' + 'Veytra'.split('').map(function (ch, i) { return '<span style="--c:' + V.LANE[V.HIGHWAY_LANES[i]].color + '">' + ch + '</span>'; }).join('') + '</p>' +
      '<h1>Who’s playing?</h1>' +
      (ps.length ? '' : '<p class="lede">Add a name for each person who’ll play. Stars and progress are saved on this device.</p>') +
      '<ul class="player-grid"' + (ps.length ? '' : ' hidden') + '>' +
      ps.map(function (p) {
        return '<li><button class="player" data-id="' + p.id + '" style="--c:' + p.color + '">' +
          '<span class="avatar big">' + initial(p.name) + '</span>' +
          '<span class="player-name">' + esc(p.name) + '</span>' +
          '<span class="player-stars">' + (FOR[p.instrument] || FOR.drums).label + ', ' + V.store.totalStars(p.id) + ' star' + (V.store.totalStars(p.id) === 1 ? '' : 's') + '</span></button>' +
          '<button class="link remove" data-remove="' + p.id + '">Remove</button></li>';
      }).join('') +
      '<li><button class="player add" data-add aria-expanded="false"><span class="avatar big plus">+</span><span class="player-name">Add a player</span></button></li>' +
      '</ul>' +
      '<form class="add-form panel" ' + (ps.length ? 'hidden' : '') + '>' +
      '<label class="field"><span>Name</span><input name="name" maxlength="16" autocomplete="off" required placeholder="e.g. Mia"></label>' +
      '<fieldset class="swatches"><legend>Colour</legend>' +
      SWATCHES.map(function (c, i) {
        return '<label class="swatch" style="--c:' + c + '"><input type="radio" name="color" value="' + c + '"' + (i === (ps.length % SWATCHES.length) ? ' checked' : '') + '><span></span></label>';
      }).join('') + '</fieldset>' +
      '<div class="row"><button type="submit" class="btn primary">Add player</button>' +
      (ps.length ? '<button type="button" class="btn ghost" data-cancel>Cancel</button>' : '') + '</div>' +
      '</form></main>';

    var form = V.$('.add-form', root);
    V.$$('.player[data-id]', root).forEach(function (b) {
      b.addEventListener('click', function () { V.store.setActive(b.dataset.id); App.go('home'); });
    });
    V.$$('[data-remove]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.armed) { V.store.removeProfile(b.dataset.remove); App.go('profiles'); return; }
        b.dataset.armed = '1';
        b.textContent = 'Tap again to remove';
        setTimeout(function () { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Remove'; } }, 3000);
      });
    });
    V.$('[data-add]', root).addEventListener('click', function () {
      form.hidden = false;
      V.$('[data-add]', root).setAttribute('aria-expanded', 'true');
      V.$('input[name=name]', form).focus();
    });
    var cancel = V.$('[data-cancel]', root);
    if (cancel) cancel.addEventListener('click', function () { form.hidden = true; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = V.$('input[name=name]', form).value.trim();
      if (!name) return;
      var color = (V.$('input[name=color]:checked', form) || {}).value || SWATCHES[0];
      V.store.addProfile(name, color);
      App.go('instrument');
    });
    if (!ps.length) setTimeout(function () { var i = V.$('input[name=name]', form); if (i) i.focus(); }, 50);
  };

  /* ---------- Home: the lesson map ---------- */
  function nextUp() {
    var all = V.courseLessons(V.instrument());
    if (V.instrument() === 'piano' && V.store.knowsBasics()) {
      // Start further in. The earlier lessons are still there, after everything else.
      var from = V.pianoBasicsFrom().index;
      all = all.slice(from).concat(all.slice(0, from));
    }
    for (var i = 0; i < all.length; i++) {
      var l = all[i];
      var p = V.store.lessonProgress(l.id);
      if (V.isUnlocked(l) && (!p || p.stars < 1)) return l;
    }
    for (var j = 0; j < all.length; j++) {
      var q = V.store.lessonProgress(all[j].id);
      if (!q || q.stars < 3) return all[j];
    }
    return all[all.length - 1];
  }

  function kitHint() {
    if (V.instrument() === 'piano') return V.pianoUi.hint();
    if (V.instrument() === 'pads') return V.padUi.hint();
    if (V.input.hasKit()) return '';
    if (V.input.state === 'unsupported') {
      return '<aside class="hint panel"><p><strong>This browser can’t hear USB drum kits.</strong> You can still play every lesson with the on-screen pads. To use your kit, open Veytra in Chrome or Edge on a computer, Chromebook or Android tablet.</p></aside>';
    }
    if (!V.store.settings.setupDone) {
      return '<aside class="hint panel setup-card"><div><p><strong>Set up your drum kit</strong></p><p class="muted">Three quick steps: connect the kit, check every pad, and check the timing. A grown-up might like to help.</p></div>' +
        '<div class="row"><button class="btn primary" data-go="setup">Set up my kit</button><button class="link" data-skip-setup>Not now</button></div></aside>';
    }
    return '<aside class="hint panel"><p>Plug your drum module into this device with a USB cable, turn it on, then connect.</p><button class="btn" data-connect>Connect kit</button></aside>';
  }

  function lessonMeta(l) {
    var secs = V.lessonSeconds(l);
    return (l.song ? 'Song, ' : '') + (secs >= 90 ? 'about ' + (Math.round(secs / 30) / 2) + ' minutes' : Math.round(secs / 5) * 5 + ' seconds');
  }

  // An easy lesson to start the day with: one that already has a star, and hasn't been played for longest.
  function warmUp(next) {
    if (V.rewards.today().secs > 0) return null;
    var old = V.courseLessons(V.instrument()).filter(function (l) { var p = V.store.lessonProgress(l.id); return l !== next && p && p.stars > 0; });
    if (old.length < 2) return null;
    return old.sort(function (x, y) { return (V.store.lessonProgress(x.id).last || 0) - (V.store.lessonProgress(y.id).last || 0); })[0];
  }

  var opened = {};      // groups of lessons opened or closed by hand, until the page is reloaded

  Screens.home = function () {
    var p = V.store.active();
    if (!p) return App.go('profiles');
    if (V.instrument() === 'piano' && !V.store.pianoStart()) return App.go('pianostart');
    // Badges for what was already done before badges existed arrive quietly.
    V.rewards.check();
    var nx = nextUp();
    var nxProg = V.store.lessonProgress(nx.id);
    var piano = V.instrument() === 'piano', pads = V.instrument() === 'pads', mine = FOR[V.instrument()], worlds = V.COURSES[V.instrument()].worlds.filter(V.worldOpen), warm = warmUp(nx);
    var max = V.courseLessons(V.instrument()).length * 3;
    root.innerHTML = header() +
      '<main class="wrap home">' +
      '<div class="home-bar"><div class="switch" role="group" aria-label="Instrument">' + V.INSTRUMENTS.map(function (id) { return [id, FOR[id].label]; }).map(function (x) {
        return '<button data-instrument="' + x[0] + '" aria-pressed="' + (V.instrument() === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
      (piano ? '<label class="basics"><input type="checkbox" role="switch" data-basics' + (V.store.knowsBasics() ? ' checked' : '') + '><i aria-hidden="true"></i><span><strong>I know the basics</strong><small>' +
        (V.store.knowsBasics() ? 'Every lesson is open' : 'Turn on to open every lesson') + '</small></span></label>' : '') + '</div>' +
      '<div class="home-top">' +
      '<section class="hero panel board" style="--wc:' + nx.world.color + '">' +
      '<p class="eyebrow">' + (nxProg && nxProg.plays ? 'Keep going' : 'Up next') + ', ' + esc(p.name) + '</p>' +
      '<h1>' + esc(nx.title) + '</h1>' +
      '<p class="muted">' + esc(nx.world.title) + ', lesson ' + (nx.index + 1) + '. ' + lessonMeta(nx) + '.</p>' +
      '<div class="row hero-row"><button class="btn primary big" data-lesson="' + nx.id + '">Play</button>' +
      stars(nxProg ? nxProg.stars : 0, 'medium') + '</div>' +
      (warm ? '<p class="warm">Warm up first? <button class="link" data-lesson="' + warm.id + '">' + esc(warm.title) + '</button></p>' : '') +
      '</section>' +
      V.rewards.todayHtml() +
      '</div>' +
      kitHint() +
      V.rewards.challengesHtml() +
      (pads ? V.padUi.shelf() : V.songShelf() + V.jamShelf()) +
      '<h2 class="path-title">' + mine.word + ' lessons</h2>' +
      worlds.map(function (w, wi) {
        var got = w.lessons.reduce(function (t, l) { var lp = V.store.lessonProgress(l.id); return t + (lp ? lp.stars : 0); }, 0);
        var of = w.lessons.length * 3, finished = w.lessons.every(function (l) { var lp = V.store.lessonProgress(l.id); return lp && lp.stars; });
        // Only the group being worked on starts open, so there's one clear place to go.
        var open = opened[w.id] != null ? opened[w.id] : w === nx.world;
        return '<details class="world path' + (finished ? ' finished' : '') + '" data-world="' + w.id + '" style="--wc:' + w.color + '"' + (open ? ' open' : '') + '>' +
          '<summary class="world-head"><div class="world-title"><span class="world-ico" aria-hidden="true">' + (wi + 1) + '</span><div><h2>' + esc(w.title) + '</h2><p>' + esc(w.blurb) + '</p></div></div>' +
          '<div class="world-stars"><span>' + got + ' of ' + of + ' stars</span><span class="world-bar"><span style="width:' + Math.round(100 * got / of) + '%"></span></span></div></summary>' +
          '<ol class="pads">' + w.lessons.map(function (l) {
            var lp = V.store.lessonProgress(l.id);
            var open = V.isUnlocked(l);
            return '<li><button class="pad' + (open ? '' : ' locked') + (l.id === nx.id ? ' next' : '') + '" data-lesson="' + l.id + '"' + (open ? '' : ' aria-disabled="true"') + '>' +
              '<span class="head"><span class="num">' + (l.index + 1) + '</span>' + (open ? '' : '<span class="lock">' + LOCK + '</span>') + '</span>' +
              '<span class="pad-body"><span class="pad-title">' + esc(l.title) + '</span>' +
              (l.skill ? '<span class="pad-skill">' + esc(l.skill) + '</span>' : '') +
              '<span class="pad-meta">' + stars(lp ? lp.stars : 0, 'small') + (l.song ? '<span class="tag">Song</span>' : '') + '</span></span></button></li>';
          }).join('') + '</ol></details>';
      }).join('') +
      (!piano && !pads && V.input.hasKit() && !V.store.settings.hat ? '<aside class="hint panel"><p><strong>Does your hi-hat pedal work?</strong> A ten-second check finds out. If it does, five more lessons appear here.</p><button class="btn" data-hatcheck>Check my hi-hat</button></aside>' : '') +
      '<section class="foot-links row"><span class="muted">' + V.store.totalStars(null, V.instrument()) + ' of ' + max + ' stars earned.</span>' +
      '<label class="open-toggle" title="For development: unlocks every lesson"><input type="checkbox" data-open' + (V.store.settings.unlockAll ? ' checked' : '') + '> Open mode</label>' +
      '<button class="btn ghost" data-go="progress">My progress</button>' +
      '<button class="btn ghost" data-go="' + mine.screen + '">' + mine.place + ' and settings</button></section>' +
      '</main>';

    V.$('[data-open]', root).addEventListener('change', function (e) {
      V.store.settings.unlockAll = e.target.checked; V.store.saveSettings();
      toast(e.target.checked ? 'Open mode on. Every lesson is unlocked.' : 'Open mode off.');
      App.go('home');
    });
    var basics = V.$('[data-basics]', root);
    if (basics) basics.addEventListener('change', function () {
      V.store.setPianoStart(basics.checked ? 'basics' : 'new');
      App.go('home');
      toast(V.store.knowsBasics() ? 'Every lesson is open. You’ll start from ' + V.pianoBasicsFrom().world.title + '.' : 'Lessons now open one at a time. Your stars are safe.');
      V.$('[data-basics]', root).focus();
    });
    bindGo(root);
    V.$$('[data-instrument]', root).forEach(function (b) {
      b.addEventListener('click', function () { V.store.setInstrument(b.dataset.instrument); App.go('home'); });
    });
    if (pads) V.padUi.bindShelf(root); else V.bindSongShelf(root);
    V.$$('[data-jam]', root).forEach(function (b) {
      b.addEventListener('click', function () { App.go('lesson', { id: 'jam-' + b.dataset.jam + '-' + V.jams.suggest(b.dataset.jam) }); });
    });
    V.$$('details[data-world]', root).forEach(function (d) {
      d.addEventListener('toggle', function () { opened[d.dataset.world] = d.open; });
    });
    var hatBtn = V.$('[data-hatcheck]', root);
    if (hatBtn) hatBtn.addEventListener('click', function () { App.go('hatcheck', { back: { screen: 'home' } }); });
    V.$$('[data-lesson]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var l = V.lessonById(b.dataset.lesson);
        if (!V.isUnlocked(l)) { toast('Earn a star on the lesson before this one to unlock it.' + (piano ? ' Already know it? Turn on “I know the basics”.' : '')); return; }
        App.go('lesson', { id: l.id });
      });
    });
    var skip = V.$('[data-skip-setup]', root);
    if (skip) skip.addEventListener('click', function () { V.store.settings[mine.done] = true; V.store.saveSettings(); App.go('home'); });
    var c = V.$('[data-connect]', root);
    if (c) c.addEventListener('click', function () {
      V.input.connectMidi().then(function () {
        if (plugged().length) { toast('Connected to ' + plugged()[0]); App.go('home'); }
        else if ((piano || pads) && V.input.state === 'ready') App.go(mine.screen);
        else if (V.input.state === 'ready') toast('No kit found. Check the USB cable and that the module is switched on.');
        else if (V.input.state === 'denied') toast('MIDI access was blocked. Allow it in the browser’s site settings.');
      });
    });
  };

  /* ---------- Lesson intro ---------- */
  var PATTERN_NAMES = { A: 'Main beat', B: 'Part two', groove: 'Groove', crash: 'Crash bar', fill: 'Fill', fill16: 'Big fill', end: 'Last hit', ride: 'Ride groove', rideCrash: 'Ride with crash', hats: 'Hi-hat on its own', hands: 'Two hands' };
  function countLabels(steps) {
    var per = steps / 4;
    var sub = { 1: [''], 2: ['', '&'], 3: ['', 'trip', 'let'], 4: ['', 'e', '&', 'a'] }[per] || null;
    var out = [];
    for (var i = 0; i < steps; i++) {
      if (!sub) { out.push(String(i + 1)); continue; }
      var k = i % per;
      out.push(k === 0 ? String(i / per + 1) : sub[k]);
    }
    return out;
  }

  function patName(l, n) { return (l.names && l.names[n]) || PATTERN_NAMES[n] || n; }
  // A long song's patterns start with the first few, so the page isn't a wall of squares.
  function patternsHtml(names, l) {
    var one = function (n) { return l.instrument === 'piano' ? V.pianoUi.barHtml(n, l) : gridHtml(n, l.patterns[n], l); };
    var grid = function (list) { return '<div class="pattern-grid">' + list.map(one).join('') + '</div>'; };
    if (names.length <= 5) return grid(names);
    return grid(names.slice(0, 4)) + '<details class="more"><summary>See the other ' + (names.length - 4) + ' patterns</summary>' + grid(names.slice(4)) + '</details>';
  }

  function gridHtml(name, pat, l) {
    var kit = l && l.kit ? V.pads.kitById(l.kit) : null;
    function laneName(lane) { return kit ? V.pads.label(lane, kit) : V.LANE[lane].name; }
    var lanes = V.LANES.concat(V.PAD_LANES).filter(function (l) { return pat[l]; });
    var steps = String(pat[lanes[0]]).replace(/[\s|]/g, '').length;
    var per = steps / 4;
    var html = '<figure class="grid-fig"><figcaption>' + esc(l ? patName(l, name) : PATTERN_NAMES[name] || name) + '</figcaption>' +
      '<div class="grid" style="--steps:' + steps + '">';
    lanes.forEach(function (l) {
      var s = String(pat[l]).replace(/[\s|]/g, '');
      html += '<span class="grid-label" style="--c:' + V.LANE[l].color + '">' + laneName(l) + '</span>';
      for (var i = 0; i < steps; i++) {
        var ch = s[i];
        var on = ch && ch !== '-' && ch !== '.';
        html += '<span class="cell' + (on ? ' on' : '') + (i % per === 0 ? ' beat' : '') + (V.LANE[l].cymbal ? ' cym' : '') + (ch === 'X' ? ' loud' : ch === 's' ? ' soft' : ch === 'o' ? ' open' : '') + '" style="--c:' + V.LANE[l].color + '">' +
          (on && (ch === 'R' || ch === 'L') ? ch : on && ch === 'o' ? '○' : '') + '</span>';
      }
    });
    html += '<span class="grid-label count">Count</span>' + countLabels(steps).map(function (c, i) {
      return '<span class="count-cell' + (i % per === 0 ? ' beat' : '') + '">' + c + '</span>';
    }).join('');
    return html + '</div></figure>';
  }

  // The four ways to play, with one marked as the place to go next. Returns a function that draws one card.
  function modeCards(l, heard) {
    var prog = V.store.lessonProgress(l.id), past = V.store.historyFor().filter(function (e) { return e.lesson === l.id; });
    var step = heard && !(prog && prog.plays) ? 'learn' : !prog || !prog.plays ? 'listen'
      : !prog.stars && !past.some(function (e) { return e.mode === 'practice' || e.mode === 'perform'; }) ? 'practice' : 'perform';
    var tag = '<em class="mode-tag">' + (step === 'listen' ? 'Start here' : prog && prog.stars === 3 ? 'Play it again' : 'Next step') + '</em>';
    return function (id, title, text) {
      return '<button class="mode' + (id === step ? ' primary' : '') + '" data-mode="' + id + '"><span class="m-ico">' + MODE_ICONS[id] + '</span><strong>' + title + '</strong><span>' + text + '</span>' + (id === step ? tag : '') + '</button>';
    };
  }

  Screens.lesson = function (params) {
    var l = V.lessonById(params.id);
    if (!l) return App.go('home');
    if (l.audio) return Screens.song(params);
    var piano = l.instrument === 'piano', pads = l.instrument === 'pads', offPads = null;
    if (pads) V.pads.use(l.kit);
    if (piano) V.piano.warm(l.free ? V.PIANO_FREE : V.pianoKeys(l));
    var prog = V.store.lessonProgress(l.id);
    var minBpm = Math.max(30, l.startBpm - 15);
    var maxBpm = l.bpm + 30;
    var bpm = V.clamp(params.bpm || (prog && prog.practiceBpm) || l.startBpm, minBpm, maxBpm);
    var uniq = [];
    var allBars = V.lessonBars(l);
    allBars.forEach(function (n) { if (uniq.indexOf(n) < 0) uniq.push(n); });
    var formText = uniq.length === 1
      ? 'Played ' + allBars.length + ' times through.'
      : null;
    var secs = Math.round(V.lessonSeconds(l) / 5) * 5;
    var lengthText = secs >= 90 ? 'about ' + (Math.round(secs / 30) / 2) + ' minutes' : secs + ' seconds';
    // For a song, Practice loops one part at a time. Parts that repeat (Verse 1, Verse 2) are listed once.
    var parts = [];
    if (l.song) {
      l.song.forEach(function (sec, i) {
        var key = sec.key || sec.name;
        if (!parts.some(function (x) { return x.key === key; })) parts.push({ key: key, index: i, name: sec.name.replace(/\s+\d+$/, '') });
      });
    }
    var part = params.section != null ? String(params.section) : l.song ? String(l.practice != null ? l.practice : 0) : 'all';

    // Point out one place to start, from what this player has done with the lesson so far.
    var modeBtn = modeCards(l, params.heard);

    var touch = V.touch.uses(l), isPlugged = pads ? V.input.hasPads() : piano ? V.input.hasPiano() : V.input.hasKit();
    var touchHint = !touch.dyn ? '' : isPlugged && !V.touch.known(l.instrument)
      ? '<aside class="hint panel setup-card"><div><p><strong>First, show Veytra your soft and loud</strong></p><p class="muted">Everyone plays differently, so it listens to five soft notes and five loud ones. It takes ten seconds.</p></div><button class="btn primary" data-touch>Show my soft and loud</button></aside>'
      : !isPlugged ? '<aside class="hint panel"><p><strong>This one listens to how hard you play.</strong> It needs a ' + (piano ? 'piano' : pads ? 'keyboard with pads' : 'drum kit') + ' plugged in. On a computer keyboard, hold Shift for the loud notes. On-screen ' + (piano ? 'keys' : 'pads') + ' are only scored for timing.</p></aside>' : '';
    if (touch.hat && !V.input.hasKit()) touchHint = '<aside class="hint panel"><p><strong>This one uses the hi-hat pedal.</strong> On a computer keyboard, hold Shift and press A for an open hi-hat.</p></aside>';

    var levels = l.jam ? '<section class="panel"><h2>' + (piano ? 'Pick your part' : 'Pick your beat') + '</h2><div class="levels" role="radiogroup" aria-label="' + (piano ? 'Pick your part' : 'Pick your beat') + '">' +
      V.jams.levels(l.instrument).map(function (x, i) {
        var lp = V.store.lessonProgress('jam-' + l.jam + '-' + x.id);
        return '<button class="level" role="radio" aria-checked="' + (x.id === l.levelId) + '" data-level="' + x.id + '"><span class="level-n">' + (x.free ? '♪' : i + 1) + '</span>' +
          '<strong>' + x.name + '</strong><span class="muted small">' + x.blurb + '</span>' + (x.free ? '' : stars(lp ? lp.stars : 0, 'small')) + '</button>';
      }).join('') + '</div></section>' : '';

    var playPanel = l.free ? '<section class="play-panel panel"><div class="modes one"><button class="mode primary" data-mode="free"><span class="m-ico">' + MODE_ICONS.perform + '</span><strong>Start the band</strong><span>Join in whenever you like</span></button></div></section>' :
      '<section class="play-panel panel">' +
      '<div class="modes">' +
      modeBtn('listen', 'Listen', 'Hear how it goes') +
      modeBtn('learn', 'Learn slowly', 'Notes wait until you ' + (piano ? 'play' : 'hit') + ' them') +
      modeBtn('practice', 'Practice', l.song ? 'Loops one part, and speeds up as you improve' : 'Loops, and speeds up as you improve') +
      modeBtn('perform', 'Play for stars', l.song ? 'The whole song, scored' : 'One go, scored') +
      '</div>' +
      '<div class="play-options">' +
      '<div class="tempo"><label for="bpm">Speed</label>' +
      '<button class="btn ghost sq" data-bpm="-5" aria-label="Slower">−</button>' +
      '<input type="range" id="bpm" min="' + minBpm + '" max="' + maxBpm + '" value="' + bpm + '">' +
      '<button class="btn ghost sq" data-bpm="5" aria-label="Faster">+</button>' +
      '<output id="bpm-out">' + bpm + ' BPM</output>' +
      '<span class="muted small">Full speed is ' + l.bpm + ' BPM</span></div>' +
      (l.song ? '<fieldset class="seg parts"><legend>Practise which part?</legend><div class="seg-opts">' +
        parts.map(function (x) {
          return '<label><input type="radio" name="part" value="' + x.index + '"' + (part === String(x.index) ? ' checked' : '') + '><span>' + esc(x.name) + '</span></label>';
        }).join('') +
        '<label><input type="radio" name="part" value="all"' + (part === 'all' ? ' checked' : '') + '><span>Whole song</span></label>' +
        '</div></fieldset>' : '') +
      (piano ? V.pianoUi.handPicker(l, params.hand) : '') +
      '</div></section>';

    var used = {};
    V.lessonBars(l).forEach(function (b) { Object.keys(l.patterns[b]).forEach(function (lane) { used[lane] = true; }); });
    var usedList = V.LANES.concat(V.PAD_LANES).filter(function (lane) { return used[lane]; }).map(function (lane) { return V.LANE[lane].name.toLowerCase(); });
    var usedNames = usedList.length > 1 ? usedList.slice(0, -1).join(', ') + ' and ' + usedList[usedList.length - 1] : usedList[0];
    var songMap = l.song ? '<div class="song-map-fig"><p class="muted small">The song, ' + lengthText + ' at full speed:</p>' +
      '<div class="songbar map">' + l.song.map(function (sec) {
        return '<div class="part" style="flex:' + sec.bars.length + ' 1 0"><span class="part-name">' + esc(sec.name) + '</span></div>';
      }).join('') + '</div></div>' : '';

    root.innerHTML = header() +
      '<main class="wrap lesson" style="--wc:' + l.world.color + '">' +
      '<button class="back" data-go="home">All lessons</button>' +
      '<div class="lesson-head">' +
      '<p class="eyebrow">' + esc(l.world.title) + (l.jam ? ', ' + esc(V.jams.song(l.jam).style.toLowerCase()) + ', ' + lengthText : ', lesson ' + (l.index + 1) + ' of ' + V.courseLessons(l.instrument).length) + '</p>' +
      '<h1>' + esc(l.title) + '</h1>' +
      '<div class="row">' + stars(prog ? prog.stars : 0, 'medium') +
      '<span class="muted">' + (prog && prog.best ? 'Best score ' + Math.round(prog.best * 100) + '%. ' : '') +
      (prog && prog.plays ? 'Played ' + prog.plays + ' time' + (prog.plays === 1 ? '' : 's') + '.' : 'Not played yet.') + '</span></div>' +
      '</div>' +
      touchHint + levels + playPanel +
      '<div class="lesson-grid' + (l.free ? ' free' : '') + '">' +
      '<section class="how panel"><h2>How to play it</h2>' +
      (l.free ? '' : piano ? V.pianoUi.handsFig(l) : pads ? V.padUi.fig(l, used) : '<div class="uses-fig">' + kitSvg(used) + '<p class="muted small">You’ll play: <strong>' + esc(usedNames) + '</strong></p></div>') +
      (l.skill ? '<p class="skill"><span>New skill</span> ' + esc(l.skill) + '</p>' : '') + '<ol class="steps">' +
      l.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      (l.tip ? '<p class="tip"><strong>Coach tip.</strong> ' + esc(l.tip) + '</p>' : '') +
      songMap +
      '</section>' +
      (l.free ? '' : '<section class="pattern panel"><h2>' + (uniq.length > 1 ? 'The patterns' : 'The pattern') + '</h2>' +
      patternsHtml(uniq, l) +
      (l.song ? '' : formText ? '<p class="muted small">' + formText + '</p>' :
        '<p class="muted small">Bar order:</p><ol class="form-chips">' + l.form.map(function (n) { return '<li>' + esc(patName(l, n)) + '</li>'; }).join('') + '</ol>') +
      '</section>') + '</div>' +
      '</main>';

    bindGo(root);
    if (pads) offPads = V.pads.bindGrid(V.$('.pad-fig', root));
    var touchBtn = V.$('[data-touch]', root);
    if (touchBtn) touchBtn.addEventListener('click', function () { App.go('touch', { instrument: l.instrument, back: { screen: 'lesson', params: { id: l.id } } }); });
    V.$$('[data-level]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var y = window.scrollY;
        App.go('lesson', { id: 'jam-' + l.jam + '-' + b.dataset.level });
        window.scrollTo(0, y);
        V.$('[data-level="' + b.dataset.level + '"]', root).focus({ preventScroll: true });
      });
    });
    var range = V.$('#bpm', root), out = V.$('#bpm-out', root);
    function setBpm(v) { range.value = V.clamp(v, minBpm, maxBpm); out.textContent = range.value + ' BPM'; }
    if (range) range.addEventListener('input', function () { setBpm(+range.value); });
    V.$$('[data-bpm]', root).forEach(function (b) {
      b.addEventListener('click', function () { setBpm(+range.value + (+b.dataset.bpm)); });
    });
    V.$$('[data-mode]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        V.audio.ensure(); // unlock audio inside the tap (needed on iPad)
        var mode = b.dataset.mode;
        var chosen = range ? +range.value : l.bpm;
        var picked = V.$('input[name=part]:checked', root);
        var section = mode === 'practice' && picked && picked.value !== 'all' ? +picked.value : null;
        App.go('play', { lessonId: l.id, mode: mode, bpm: mode === 'learn' ? Math.min(chosen, l.startBpm) : chosen, section: section, hand: piano ? V.pianoUi.pickedHand(root, mode) : null });
      });
    });
    return offPads;
  };

  /* ---------- Your kit: connection, test, mapping, timing, settings ---------- */
  var KIT_SHAPES = {
    crash: { cx: 92, cy: 52, r: 40 },
    hihat: { cx: 52, cy: 132, r: 36 },
    snare: { cx: 140, cy: 182, r: 38 },
    tom1: { cx: 168, cy: 98, r: 30 },
    tom2: { cx: 238, cy: 98, r: 30 },
    ride: { cx: 330, cy: 64, r: 44 },
    tom3: { cx: 296, cy: 186, r: 40 },
    kick: { cx: 218, cy: 238, r: 0 }
  };
  // used: optional {lane: true}. Given, only those drums are coloured in and the rest are faded.
  function kitSvg(used) {
    var s = '<svg class="kit-svg' + (used ? ' uses' : '') + '" viewBox="0 0 400 290" role="img" aria-label="' + (used ? 'Drum kit diagram showing the drums this lesson uses.' : 'Drum kit diagram. Pads light up when you hit them.') + '">';
    var cls = function (l) { return used ? (used[l] ? ' in' : ' off') : ''; };
    s += '<g data-lane="kick" class="kickpad' + cls('kick') + '" style="--c:' + V.LANE.kick.color + '"><rect x="158" y="212" width="120" height="58" rx="18"/><text x="218" y="246">Kick</text></g>';
    Object.keys(KIT_SHAPES).forEach(function (l) {
      if (l === 'kick') return;
      var k = KIT_SHAPES[l], info = V.LANE[l];
      s += '<g data-lane="' + l + '" style="--c:' + info.color + '" class="' + (info.cymbal ? 'cym' : 'drum') + cls(l) + '">' +
        '<circle cx="' + k.cx + '" cy="' + k.cy + '" r="' + k.r + '"/>' +
        (info.cymbal ? '<circle class="bell" cx="' + k.cx + '" cy="' + k.cy + '" r="' + Math.round(k.r * 0.22) + '"/>' : '') +
        '<text x="' + k.cx + '" y="' + (k.cy + (info.cymbal ? k.r * 0.55 : 5)) + '">' + info.name + '</text></g>';
    });
    return s + '</svg>';
  }

  function segmented(name, label, options, current) {
    var cur = current !== undefined ? current : V.store.settings[name];
    return '<fieldset class="seg"><legend>' + label + '</legend><div class="seg-opts">' +
      options.map(function (o) {
        return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
      }).join('') + '</div></fieldset>';
  }
  function check(name, label) {
    return '<label class="check"><input type="checkbox" name="' + name + '"' + (V.store.settings[name] ? ' checked' : '') + '><span>' + label + '</span></label>';
  }

  // brief: for the setup steps, which already say how to plug it in.
  function connectionHtml(brief) {
    var st = V.input.state;
    if (st === 'unsupported') {
      return '<p><strong>This browser can’t read USB drum kits.</strong></p>' +
        '<p class="muted">Safari on iPad and iPhone doesn’t support Web MIDI. Open Veytra in Chrome or Edge on a Mac, Windows PC, Chromebook or Android tablet to use your kit. On-screen pads and the computer keyboard still work here.</p>';
    }
    if (st === 'denied') return '<p><strong>MIDI access was blocked.</strong></p><p class="muted">Allow MIDI devices for this site in the browser’s site settings, then tap Connect kit again.</p>';
    if (V.input.hasKit()) {
      return '<p><strong>Connected.</strong> Veytra can hear:</p><ul class="devices">' +
        V.input.devices.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>';
    }
    if (st === 'ready') return '<p><strong>No kit found.</strong></p><p class="muted">Check the USB cable runs from the module’s USB port to this device and that the module is switched on. It should appear here straight away.</p>';
    return brief ? '' : '<p>Plug your drum module into this device with a USB cable and switch it on.</p>';
  }

  // [what to set, what to ask, wording for the skip button]. 'pedal' is the hi-hat pedal, which is never a hit.
  var WIZARD_STEPS = [
    ['kick', 'Press the kick drum pedal. That’s the one that makes the deep “boom”, usually under your right foot.', 'Nothing happens when I press it'],
    ['pedal', 'Press the other pedal on its own. That’s the hi-hat pedal, usually under your left foot.', 'Nothing happens when I press it'],
    ['snare', 'Hit the snare'],
    ['hihat', 'Take your foot off the hi-hat pedal, then hit the hi-hat'],
    ['hihat', 'Now hold the hi-hat pedal down and hit the hi-hat again'],
    ['tom1', 'Hit tom 1 (the small one on the left)'],
    ['tom2', 'Hit tom 2'],
    ['tom3', 'Hit the floor tom'],
    ['crash', 'Hit the crash'],
    ['ride', 'Hit the ride']
  ];

  Screens.kit = function (params) {
    var s = V.store.settings;
    var calMsg = applyCalibration(params && params.calibration);
    var tab = (params && params.tab) || 'kit';
    var returnTo = params && params.returnTo;

    root.innerHTML = header() +
      '<main class="wrap kit">' +
      '<button class="back" data-go="home">All lessons</button>' +
      '<h1>Kit and settings</h1>' +
      settingsTabs(tab) +
      '<div class="kit-grid" data-show="' + tab + '">' +
      '<section class="panel connect" data-in="kit"><h2>Connection</h2><div class="conn">' + connectionHtml() + '</div>' +
      (V.input.midiSupported ? '<div class="row"><button class="btn primary" data-connect>' + (V.input.hasKit() ? 'Check again' : 'Connect kit') + '</button>' +
        '<button class="btn ghost" data-go="setup">Run the setup steps again</button></div>' : '') +
      '</section>' +
      '<section class="panel live" data-in="kit"><h2>Test your pads</h2><p class="muted">Hit each pad. The matching drum lights up here.</p>' + kitSvg() +
      '<p class="readout" aria-live="polite">Waiting for a hit</p>' +
      '<p class="pedal-readout muted small" aria-live="polite"></p></section>' +
      '<section class="panel timing" data-in="kit"><h2>Check my timing</h2>' +
      '<p class="muted">Play the snare along with 16 clicks. Veytra measures any delay from your kit and cables, then corrects for it.</p>' +
      (calMsg ? '<p class="cal-msg">' + calMsg + '</p>' : '') +
      '<button class="btn" data-calibrate>Check my timing</button>' +
      '<label class="slider"><span>Timing correction</span><input type="range" name="latencyMs" min="-80" max="150" value="' + s.latencyMs + '"><output>' + s.latencyMs + ' ms</output></label>' +
      '</section>' +
      '<section class="panel" data-in="kit"><h2>Soft and loud</h2><p class="muted">' + (V.touch.known('drums') ? 'Veytra knows how softly and how loudly ' + esc((V.store.active() || { name: 'this player' }).name) + ' plays.' : 'For lessons that score how hard you hit. Each player does this once.') + '</p><button class="btn" data-touch>' + (V.touch.known('drums') ? 'Do it again' : 'Show my soft and loud') + '</button></section>' +
      '<section class="panel" data-in="kit"><h2>Hi-hat pedal</h2><p class="muted">' + (!s.hat ? 'Find out whether this kit can tell an open hi-hat from a closed one. If it can, extra lessons appear.' : V.touch.hatReady() ? 'This kit can tell open from closed, so the open hi-hat lessons are switched on.' : 'This kit sounds the same open or closed, so the open hi-hat lessons are hidden.') + '</p><button class="btn" data-hat>' + (s.hat ? 'Check it again' : 'Check my hi-hat') + '</button></section>' +
      '<section class="panel map" data-in="kit"><h2>Map my kit</h2>' +
      '<p class="muted">If the wrong drum lights up, Veytra can learn your kit. It asks you to hit each pad in turn. To put just one pad right, press Change beside its drum below.</p>' +
      '<div class="row"><button class="btn" data-map' + (V.input.hasKit() ? '' : ' disabled') + '>Map my kit</button>' +
      (s.noteMap ? '<button class="btn ghost" data-map-reset>Use the standard map</button>' : '') + '</div>' +
      '<div class="wizard" hidden></div>' +
      '<h3 class="sub">What each pad is set to</h3>' +
      '<p class="muted small">' + (s.noteMap ? 'Using the map made for your kit.' : 'Using the standard map.') + ' The numbers are the signals your kit sends.</p>' +
      '<ul class="map-list"></ul>' +
      '<h3 class="sub">What your kit is sending</h3>' +
      '<p class="muted small">Every signal heard since this page opened. If a pad or pedal never shows up here, the drum module isn’t sending anything for it, so check its cable.</p>' +
      '<div class="heard" aria-live="off"></div>' +
      '<button class="btn ghost" data-copy-report>Copy this for Claude</button></section>' +
      '<section class="panel sound" data-in="sound"><h2>Sound</h2>' +
      (V.audio.canChooseOutput()
        ? '<label class="picker"><span>Play Veytra’s sound through</span><select name="audioOutput"><option value="">The computer’s sound setting</option></select></label>' +
          '<div class="speakers-hidden" hidden><p class="muted small">Chrome only lists your speakers after you allow the microphone. Veytra doesn’t record anything; it switches the microphone straight off again.</p>' +
          '<button class="btn" data-show-speakers>Show my speakers</button></div>'
        : '<p class="muted">This browser always uses the computer’s sound setting. On a Mac, choose the speakers in System Settings, Sound, Output.</p>') +
      '<div class="row"><button class="btn ghost" data-test-sound>Play a test sound</button></div>' +
      segmented('appSounds', 'Hear your kit through these speakers', [['always', 'On'], ['auto', 'Off']],
        s.appSounds === 'always' ? 'always' : 'auto') +
      '<p class="muted small">On plays every pad you hit through the speakers above. Off leaves the drum sounds to the drum module and its headphones. The on-screen pads always make sound.</p>' +
      '</section>' +
      '<section class="panel settings" data-in="settings"><h2>Settings</h2>' +
      segmented('strictness', 'Timing', [['relaxed', 'Relaxed'], ['normal', 'Normal'], ['strict', 'Strict']]) +
      segmented('noteSpeed', 'Note speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']]) +
      segmented('showPads', 'On-screen pads', [['auto', 'When no kit'], ['always', 'Always'], ['never', 'Never']]) +
      segmented('effects', 'Visual effects', [['auto', 'Auto'], ['full', 'Full'], ['simple', 'Simple']]) +
      '<p class="muted small">Auto switches to simpler effects by itself if this computer can’t keep the notes smooth.</p>' +
      '<label class="slider"><span>Volume</span><input type="range" name="volume" min="0" max="1" step="0.05" value="' + s.volume + '"></label>' +
      check('metronome', 'Click track') +
      check('backing', 'Backing music') +
      check('unlockAll', 'Open mode: every lesson unlocked') +
      '</section>' +
      '<section class="panel keys" data-in="settings"><h2>No kit handy?</h2><p class="muted">On a computer keyboard, A S D F G H J play hi-hat, crash, snare, tom 1, tom 2, floor tom and ride. Space is the kick. On a tablet, use the on-screen pads.</p></section>' +
      '<section class="panel backup" data-in="settings"><h2>Backup</h2>' +
      '<p class="muted">Players, stars and practice history are saved only in this browser on this computer. Save a backup now and then, and use it to move everything to another computer.</p>' +
      '<div class="row"><button class="btn" data-backup>Save a backup</button>' +
      '<label class="btn ghost file-btn">Restore from a backup<input type="file" accept=".json,application/json" data-restore></label></div>' +
      '<div class="restore-ask" hidden></div></section>' +
      '</div></main>';

    bindGo(root);
    V.$$('.tabs [data-tab]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        if (FOR[b.dataset.tab]) { App.go(b.dataset.tab); return; }
        V.$$('.tabs [data-tab]', root).forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
        V.$('.kit-grid', root).dataset.show = b.dataset.tab;
      });
    });

    // Backup: one file holding everything saved in this browser.
    V.$('[data-backup]', root).addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(V.store.exportData(), null, 1)], { type: 'application/json' });
      var a = document.createElement('a');
      var d = new Date();
      a.href = URL.createObjectURL(blob);
      a.download = 'veytra-backup-' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      toast('Backup saved to your Downloads folder.');
    });
    var restoreAsk = V.$('.restore-ask', root);
    V.$('[data-restore]', root).addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var data = null, info = null;
        try { data = JSON.parse(reader.result); info = V.store.describeBackup(data); } catch (err) { /* not a backup */ }
        restoreAsk.hidden = false;
        if (!info) { restoreAsk.innerHTML = '<p class="cal-msg">That file isn’t a Veytra backup, so nothing was changed.</p>'; return; }
        var when = info.exported ? new Date(info.exported) : null;
        restoreAsk.innerHTML = '<p class="cal-msg">This backup has ' + info.players.length + ' player' + (info.players.length === 1 ? '' : 's') +
          (info.players.length ? ': ' + esc(info.players.join(', ')) : '') +
          (when && !isNaN(when) ? '. It was saved on ' + when.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '') +
          '. Restoring it replaces everything saved on this computer now.</p>' +
          '<div class="row"><button class="btn primary" data-do-restore>Replace and restore</button><button class="btn ghost" data-no-restore>Cancel</button></div>';
        V.$('[data-do-restore]', restoreAsk).addEventListener('click', function () {
          if (V.store.importData(data)) { V.audio.setVolume(V.store.settings.volume); toast('Backup restored.'); App.go(V.store.active() ? 'home' : 'profiles'); }
        });
        V.$('[data-no-restore]', restoreAsk).addEventListener('click', function () { restoreAsk.hidden = true; });
      };
      reader.readAsText(file);
    });

    var readout = V.$('.readout', root);
    var svg = V.$('.kit-svg', root);

    function light(lane) {
      var g = V.$('[data-lane="' + lane + '"]', svg);
      if (!g) return;
      g.classList.remove('lit');
      void g.getBoundingClientRect();
      g.classList.add('lit');
      setTimeout(function () { g.classList.remove('lit'); }, 180);
    }
    var offHit = V.input.onHit(function (h) {
      light(h.lane);
      if (h.source !== 'midi') readout.textContent = V.LANE[h.lane].name + ' (' + (h.source === 'keys' ? 'keyboard' : 'on-screen') + ')';
    });
    var offRaw = V.input.onRaw(function (e) {
      readout.textContent = 'Note ' + e.note + ', strength ' + e.vel + (e.lane ? ': ' + V.LANE[e.lane].name :
        V.input.isPedalNote(e.note) ? ': hi-hat pedal (not counted as a hit)' : ': not mapped yet');
    });
    // Some kits report how far down the hi-hat pedal is. Showing it tells us whether this one does.
    var pedalOut = V.$('.pedal-readout', root);
    var offPedal = V.input.onPedal(function (v) {
      pedalOut.textContent = 'Hi-hat pedal position: ' + v + ' (0 is one end, 127 the other)';
    });
    var offStatus = V.input.onStatus(function () {
      V.$('.conn', root).innerHTML = connectionHtml();
      var m = V.$('[data-map]', root);
      if (m) m.disabled = !V.input.hasKit();
    });

    var cb = V.$('[data-connect]', root);
    if (cb) cb.addEventListener('click', function () { V.input.connectMidi(); });

    V.$('[data-touch]', root).addEventListener('click', function () { App.go('touch', { instrument: 'drums', back: { screen: 'kit' } }); });
    V.$('[data-hat]', root).addEventListener('click', function () { App.go('hatcheck', { back: { screen: 'kit' } }); });
    V.$('[data-calibrate]', root).addEventListener('click', function () {
      V.audio.ensure();
      App.go('play', { mode: 'calibrate', bpm: 90 });
    });

    // Settings
    // Speakers
    var outSel = V.$('select[name=audioOutput]', root);
    function fillOutputs() {
      if (!outSel) return Promise.resolve();
      return V.audio.listOutputs().then(function (outs) {
        var cur = s.audioOutput;
        var have = outs.some(function (o) { return o.id === cur; });
        outSel.innerHTML = '<option value="">The computer’s sound setting</option>' +
          outs.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>'; }).join('') +
          (cur && !have ? '<option value="' + esc(cur) + '">' + esc(s.audioOutputLabel || 'Saved speakers') + (outs.length ? ' (not connected)' : '') + '</option>' : '');
        outSel.value = cur || '';
        var note = V.$('.speakers-hidden', root);
        if (note) note.hidden = outs.length > 0;      // null when another page has opened meanwhile
      });
    }
    if (outSel) {
      fillOutputs();
      outSel.addEventListener('change', function () {
        var opt = outSel.options[outSel.selectedIndex];
        V.audio.setOutput(outSel.value, outSel.value ? opt.textContent : '').then(function (ok) {
          if (ok) { toast(outSel.value ? 'Sound now plays through ' + opt.textContent : 'Sound follows the computer’s setting'); V.audio.testSound(); }
          else toast('Couldn’t switch to that output. Check it’s connected.');
        });
      });
      V.$('[data-show-speakers]', root).addEventListener('click', function () {
        V.audio.revealOutputs().then(function (ok) {
          if (!ok) { toast('Microphone access was blocked, so Chrome won’t list the speakers.'); return; }
          fillOutputs();
        });
      });
      if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
        navigator.mediaDevices.addEventListener('devicechange', fillOutputs);
      }
    }
    V.$('[data-test-sound]', root).addEventListener('click', function () { V.audio.testSound(); });

    V.$$('.settings input, .sound input, .timing input[type=range]', root).forEach(function (inp) {
      inp.addEventListener(inp.type === 'range' ? 'input' : 'change', function () {
        var k = inp.name;
        if (inp.type === 'checkbox') s[k] = inp.checked;
        else if (inp.type === 'range') s[k] = +inp.value;
        else s[k] = inp.value;
        if (k === 'volume') V.audio.setVolume(+inp.value);
        if (k === 'latencyMs') inp.nextElementSibling.textContent = inp.value + ' ms';
        V.store.saveSettings();
      });
    });

    /* ----- Mapping: the step-by-step wizard, the list of pads, and the signals heard ----- */
    var wiz = V.$('.wizard', root);
    var listEl = V.$('.map-list', root);
    var heardEl = V.$('.heard', root);
    var MAP_ROWS = V.LANES.concat(['pedal']);
    function drumName(lane) { return lane === 'pedal' ? 'Hi-hat pedal' : V.LANE[lane].name; }
    function drumColor(lane) { return lane === 'pedal' ? '#A9A3CF' : V.LANE[lane].color; }

    // Listens for the next pad. Hitting one pad can shake its neighbours, so this waits
    // a moment and takes the hardest hit, not just the first signal to arrive.
    var capture = null;
    function listenForPad(done) {
      stopListening();
      var best = null, timer = 0;
      var off = V.input.onRaw(function (e) {
        if (e.vel < 8 && !best) return;
        if (!best || e.vel > best.vel) best = e;
        if (!timer) timer = setTimeout(function () { var hit = best; best = null; timer = 0; done(hit); }, 140);
      });
      capture = function () { off(); clearTimeout(timer); };
    }
    function stopListening() { if (capture) { capture(); capture = null; } }

    function notesFor(lane) {
      var map = V.input.map(), out = [];
      Object.keys(map).forEach(function (n) {
        var is = lane === 'pedal' ? V.input.isPedalNote(+n) : (map[n] === lane && !V.input.isPedalNote(+n));
        if (is) out.push(+n);
      });
      if (lane === 'pedal' && !out.length && V.input.isPedalNote(44)) out.push(44);
      return out.sort(function (a, b) { return a - b; });
    }

    var fixing = null;
    function renderList() {
      listEl.innerHTML = MAP_ROWS.map(function (lane) {
        var heard = notesFor(lane).filter(function (n) { return V.input.seen[n]; });
        var all = notesFor(lane);
        return '<li style="--c:' + drumColor(lane) + '"><span class="map-name"><i></i>' + drumName(lane) + '</span>' +
          '<span class="map-notes muted small">' + (fixing === lane ? '<strong>Hit that ' + (lane === 'kick' || lane === 'pedal' ? 'pedal' : 'pad') + ' now</strong>'
            : heard.length ? 'heard on ' + heard.join(', ') : all.length ? 'expects ' + all.slice(0, 4).join(', ') : 'not set') +
          (lane === 'pedal' && fixing !== lane ? ' (not counted as a hit)' : '') + '</span>' +
          '<button class="btn ghost small-btn" data-fix="' + lane + '"' + (V.input.hasKit() ? '' : ' disabled') + '>' + (fixing === lane ? 'Cancel' : 'Change') + '</button></li>';
      }).join('');
      V.$$('[data-fix]', listEl).forEach(function (b) {
        b.addEventListener('click', function () {
          var lane = b.dataset.fix;
          stopWizard();
          if (fixing === lane) { fixing = null; stopListening(); renderList(); return; }
          fixing = lane;
          renderList();
          listenForPad(function (hit) {
            stopListening();
            fixing = null;
            V.input.assign(hit.note, lane);
            toast(drumName(lane) + ' is now the pad that sends ' + hit.note + '.');
            App.go('kit');
          });
        });
      });
    }

    function reportLines() {
      var seen = V.input.seen;
      return Object.keys(seen).sort(function (a, b) { return a - b; }).map(function (n) {
        var lane = V.input.laneForNote(+n);
        return 'Note ' + n + ': ' + (lane ? V.LANE[lane].name : V.input.isPedalNote(+n) ? 'hi-hat pedal, not counted' : 'not set to any drum') +
          ' (heard ' + seen[n].count + ' time' + (seen[n].count === 1 ? '' : 's') + ', last strength ' + seen[n].vel + ')';
      });
    }
    function renderHeard() {
      var lines = reportLines();
      heardEl.innerHTML = lines.length ? '<ul class="heard-list">' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>'
        : '<p class="muted small">Nothing heard yet. Hit a pad or press a pedal.</p>';
    }
    var offHeard = V.input.onRaw(function () { renderHeard(); if (!fixing) renderList(); });
    var offHeardPedal = V.input.onPedal(renderHeard);
    renderList();
    renderHeard();

    V.$('[data-copy-report]', root).addEventListener('click', function () {
      var text = ['Veytra kit report', 'Kit: ' + (V.input.devices.join(', ') || 'none connected'),
        'Map: ' + (s.noteMap ? 'made for this kit (version ' + (s.noteMapV || 1) + ')' : 'standard'), 'Hi-hat check: ' + (s.hat ? JSON.stringify(s.hat) : 'not done')]
        .concat(reportLines())
        .concat(V.input.pedalPos != null ? ['Hi-hat pedal position last sent: ' + V.input.pedalPos] : [])
        .concat(['Saved map: ' + JSON.stringify(s.noteMap || {})]).join('\n');
      var ok = function () { toast('Copied. Paste it into your message to Claude.'); };
      var manual = function () { window.prompt('Copy this text:', text); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, manual);
      else manual();
    });

    function stopWizard() {
      stopListening();
      wiz.hidden = true;
      V.$$('[data-lane]', svg).forEach(function (g) { g.classList.remove('target'); });
    }
    var reset = V.$('[data-map-reset]', root);
    if (reset) reset.addEventListener('click', function () { s.noteMap = null; s.noteMapV = 1; V.store.saveSettings(); toast('Using the standard drum map'); App.go('kit'); });
    var mapBtn = V.$('[data-map]', root);
    mapBtn.addEventListener('click', function () {
      var picks = [];   // one entry per finished step: the note heard, or null if skipped
      var note = '';
      fixing = null;
      renderList();
      wiz.hidden = false;
      function mapSoFar() {
        var map = {};
        picks.forEach(function (n, k) { if (n != null) map[n] = WIZARD_STEPS[k][0]; });
        return map;
      }
      function finish() {
        var map = mapSoFar();
        // Anything the wizard didn't hear keeps its standard drum, unless a pad already claimed that drum.
        var merged = Object.assign({}, V.input.defaultMap);
        var done = {};
        Object.keys(map).forEach(function (n) { done[map[n]] = true; });
        Object.keys(merged).forEach(function (n) { if (done[merged[n]]) delete merged[n]; });
        if (!done.pedal) merged[44] = 'pedal';
        Object.keys(map).forEach(function (n) { merged[n] = map[n]; });
        // The two hi-hat steps, pedal up then pedal down, also show whether an open hi-hat has a signal of its own.
        if (picks[3] != null && picks[4] != null && picks[3] !== picks[4]) s.hat = { way: 'note', open: [picks[3]], closed: [picks[4]] };
        s.noteMap = merged;
        s.noteMapV = 2;
        V.store.saveSettings();
        stopWizard();
        toast('Kit mapped. Hit each pad to check it.');
        App.go(returnTo || 'kit', { step: 2 });
      }
      function render() {
        var i = picks.length;
        if (i >= WIZARD_STEPS.length) return finish();
        var st = WIZARD_STEPS[i], lane = st[0];
        wiz.innerHTML = '<p class="wiz-step">Step ' + (i + 1) + ' of ' + WIZARD_STEPS.length + '</p>' +
          '<p class="wiz-ask" style="--c:' + drumColor(lane) + '"><span class="swatch-dot"></span>' + st[1] + '</p>' +
          '<p class="wiz-note muted small" role="status">' + esc(note) + '</p>' +
          '<div class="row">' + (i ? '<button class="btn ghost" data-back-step>Back a step</button>' : '') +
          '<button class="btn ghost" data-skip>' + (st[2] || 'I don’t have this one') + '</button><button class="btn ghost" data-cancel-map>Cancel</button></div>';
        V.$$('[data-lane]', svg).forEach(function (g) { g.classList.toggle('target', g.dataset.lane === (lane === 'pedal' ? 'hihat' : lane)); });
        V.$('[data-skip]', wiz).addEventListener('click', function () { picks.push(null); note = ''; render(); });
        var backBtn = V.$('[data-back-step]', wiz);
        if (backBtn) backBtn.addEventListener('click', function () { picks.pop(); note = ''; render(); });
        V.$('[data-cancel-map]', wiz).addEventListener('click', stopWizard);
        listenForPad(function (hit) {
          var map = mapSoFar(), had = map[hit.note];
          // The hi-hat pedal makes its own signal when pressed; that isn't the pad being asked for.
          if (had === 'pedal' && lane !== 'pedal') return;
          if (hit.note === 44 && !had && lane !== 'pedal' && lane !== 'kick') return;
          // A pad that already has a drum keeps it, so one stray hit can't shift every later step.
          if (had && had !== lane) {
            V.$('.wiz-note', wiz).textContent = 'That one is already set as the ' + drumName(had).toLowerCase() +
              '. Try again, or press Back a step if the last one went wrong.';
            return;
          }
          picks.push(hit.note);
          note = 'Got it: ' + drumName(lane).toLowerCase() + ' (signal ' + hit.note + ').';
          render();
        });
      }
      render();
    });
    if (params && params.startMap && V.input.hasKit()) mapBtn.click();

    return function () {
      offHit(); offRaw(); offStatus(); offPedal(); offHeard(); offHeardPedal(); stopWizard();
      if (outSel && navigator.mediaDevices && navigator.mediaDevices.removeEventListener) {
        navigator.mediaDevices.removeEventListener('devicechange', fillOutputs);
      }
    };
  };

  /* ---------- boot ---------- */
  // App drum sounds for on-screen pads and keys (and kit hits if the player wants them).
  V.input.onHit(function (h) {
    if (V.PAD_LANES.indexOf(h.lane) >= 0) { V.pads.play(h.lane, null, h.vel); return; }      // pads have no sound of their own
    var mode = V.store.settings.appSounds;
    if (mode === 'never') return;
    if (mode === 'auto' && h.source === 'midi') return;
    V.audio.drum(h.lane, null, h.vel, h.open);
  });
  V.input.onKey(function (k) {
    if (!k.down) { V.piano.up(k.note); return; }
    var s = V.store.settings, silent = V.input.isController(V.input.lastDevice);
    if (k.source !== 'midi' || (silent ? s.controllerSound : s.pianoSounds === 'always')) V.piano.down(k.note, k.vel);
  });
  V.input.onStatus(updateKitPills);

  function unlockAudio() {
    var c = V.audio.ensure();
    if (c && c.state === 'running') {
      document.removeEventListener('pointerdown', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
    }
  }
  document.addEventListener('pointerdown', unlockAudio);
  document.addEventListener('keydown', unlockAudio);

  V.input.autoConnect();
  V.songs.refresh().then(function () { if (App.screen === 'home') App.go('home'); });
  App.go(V.store.active() ? 'home' : 'profiles');

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && location.hostname !== 'localhost') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})(window.V);
