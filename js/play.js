'use strict';
/* The play screen, for drums, piano and pads: the falling notes, the song bar across the top, and the controls. */
(function (V) {
  var Screens = V.screens = V.screens || {};
  var MODE_LABEL = { listen: 'Listening', learn: 'Learn slowly', practice: 'Practice', perform: 'Play for stars', free: 'Free play', calibrate: 'Hit the snare with each click' };

  var PAUSE_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="1.5" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.5" fill="currentColor"/></svg>';

  function wantPads() {
    var s = V.store.settings.showPads;
    if (s === 'always') return true;
    if (s === 'never') return false;
    return !V.input.hasKit();
  }

  // The song bar: one block per part of the song, sized by how long it lasts.
  function songBarHtml(session) {
    var secs = session.sections;
    var named = secs.length > 1 || (secs[0] && secs[0].name);
    return '<div class="songbar' + (named ? '' : ' plain') + '"' + (named ? ' role="img" aria-label="Parts of the song"' : '') + '>' +
      secs.map(function (s, i) {
        return '<div class="part" data-part="' + i + '" style="flex:' + s.bars + ' 1 0">' +
          '<span class="part-fill"></span>' + (named ? '<span class="part-name">' + V.esc(s.name) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
  }

  Screens.play = function (params) {
    var App = V.app;
    var root = document.getElementById('app');
    var esc = V.esc;
    var calibrate = params.mode === 'calibrate';
    var lesson = !calibrate ? V.lessonById(params.lessonId) : params.instrument === 'piano' ? V.PIANO_CALIBRATION : params.instrument === 'pads' ? V.PAD_CALIBRATION : V.CALIBRATION;
    if (!lesson) return App.go('home');
    var mode = params.mode;
    var piano = lesson.instrument === 'piano', padded = lesson.instrument === 'pads';
    if (lesson.audio) {
      params.bpm = V.songs.snap(lesson, params.bpm || lesson.bpm);
      // The recording has to be in memory, at this speed, before the count-in can start.
      if (mode !== 'learn' && !V.songs.ready(lesson, params.bpm)) return V.loadSong(lesson, params);
    }
    var session = new (piano ? V.PianoSession : padded ? V.PadSession : V.Session)({ lesson: lesson, mode: mode, bpm: params.bpm || lesson.bpm, section: params.section, hand: params.hand });
    if (piano) V.piano.prepare(mode === 'calibrate' ? [60] : mode === 'free' ? V.PIANO_FREE : V.pianoKeys(lesson));
    var pads = !piano && !padded && wantPads();     // the piano's on-screen keys and the sixteen pads are always there
    var canLoop = !!lesson.song && mode !== 'learn' && mode !== 'free';
    var live = mode === 'practice' && !lesson.audio;    // can the speed change without starting again?
    var leaveTo = calibrate ? (params.returnTo || 'kit') : 'lesson';
    var scored = mode === 'perform' || mode === 'practice';
    var partName = session.section != null ? session.sections[0].name : '';
    var back = { id: lesson.id, bpm: session.startBpm, section: session.section, hand: session.hand };

    var padCount = V.HIGHWAY_LANES.filter(function (l) { return session.usedLanes[l]; }).length;
    // On a computer with no kit plugged in, each pad shows the key that plays it.
    var typing = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    function keyHint(l) { return typing ? '<small>' + (l === 'kick' ? 'Space' : V.LANE[l].key.toUpperCase()) + '</small>' : ''; }

    root.innerHTML =
      '<div class="play">' +
      '<div class="hud">' +
      '<button class="btn ghost hud-stop" data-pause aria-label="Pause">' + PAUSE_ICON + '<span>Pause</span></button>' +
      (mode === 'practice' || mode === 'free' ? '<button class="btn ghost" data-finish>Finish</button>' : '') +
      '<div class="hud-title"><strong>' + esc(lesson.title) + '</strong><span>' + ((lesson.audio || lesson.jam) && !lesson.free ? esc(lesson.levelName) + ', ' : '') + (piano && calibrate ? 'Play middle C with each click' : padded && calibrate ? 'Tap the snare, pad 14, with each click' : MODE_LABEL[mode]) +
      (partName ? ': ' + esc(partName) : '') + (session.hand ? ', ' + V.HAND[session.hand].word + ' hand' : '') + '</span></div>' +
      '<div class="hud-tempo">' +
      (live ? '<button class="btn ghost sq" data-tempo="-5" aria-label="Slower">−</button>' : '') +
      '<output class="bpm-out">' + V.speedText(lesson, session.bpm) + '</output>' +
      (live ? '<button class="btn ghost sq" data-tempo="5" aria-label="Faster">+</button>' +
        '<label class="toggle"><input type="checkbox" data-auto checked><span>Auto speed-up</span></label>' : '') +
      '</div>' +
      (scored ? '<div class="hud-score"><span class="acc">0%</span><span class="acc-label">Score</span></div>' : '') +
      (piano || padded ? '' : '<button class="btn ghost hud-pads" data-pads aria-pressed="' + pads + '">Pads</button>') +
      '</div>' +
      songBarHtml(session) +
      (padded ? '<div class="play-mid">' : '') + '<div class="stage"><canvas aria-label="' + (piano ? 'Falling notes and piano keys' : 'Note highway') + '"></canvas></div>' +
      (padded ? '<div class="play-pads">' + V.pads.gridHtml({ used: session.usedLanes, kit: session.kit }) + '</div></div>' : '') +
      (piano || padded ? '' : '<div class="touchpads"' + (pads ? '' : ' hidden') + ' style="--n:' + Math.max(1, V.HIGHWAY_LANES.filter(function (l) { return session.usedLanes[l]; }).length) + '">' +
      V.HIGHWAY_LANES.filter(function (l) { return session.usedLanes[l]; }).map(function (l) {
        return '<button class="tp' + (session.usedLanes[l] ? '' : ' unused') + '" data-lane="' + l + '" style="--c:' + V.LANE[l].color + '">' + (padCount <= 4 || window.innerWidth >= 900 ? V.LANE[l].name : V.LANE[l].short) + keyHint(l) + '</button>';
      }).join('') +
      '<button class="tp kick' + (session.usedLanes.kick ? '' : ' unused') + '" data-lane="kick" style="--c:' + V.LANE.kick.color + '">Kick' + keyHint('kick') + '</button>' +
      '</div>') +
      '<div class="pause" hidden><div class="pause-card panel" role="dialog" aria-label="Paused">' +
      '<h2>Paused</h2>' +
      '<div class="pause-main">' +
      '<button class="btn primary big" data-resume>Carry on</button>' +
      '<button class="btn big" data-restart>Start again</button>' +
      (mode === 'practice' ? '<button class="btn big" data-finish>Finish and see my score</button>' : '') +
      '</div>' +
      (canLoop ? '<div class="pause-loop"><h3 class="sub">Loop one part</h3><p class="muted small">Practise just the bit you want, as slowly as you like.</p><div class="row">' +
        lesson.song.map(function (sec, i) {
          if (sec.rest) return '';
          return '<button class="btn ghost small-btn' + (session.section === i ? ' on' : '') + '" data-loop="' + i + '">' + esc(sec.name) + '</button>';
        }).join('') +
        (session.section != null ? '<button class="btn ghost small-btn" data-loop="all">Whole song</button>' : '') +
        '</div></div>' : '') +
      (calibrate || mode === 'free' ? '' : '<div class="pause-speed"><h3 class="sub">Speed</h3><div class="row">' +
        '<button class="btn ghost sq" data-speed="-5" aria-label="Slower">−</button>' +
        '<output class="speed-out">' + V.speedText(lesson, session.bpm) + '</output>' +
        '<button class="btn ghost sq" data-speed="5" aria-label="Faster">+</button>' +
        '<span class="muted small">' + (live ? 'Changes straight away.' : 'A new speed starts the ' + (lesson.song ? 'song' : 'lesson') + ' again.') + '</span></div></div>') +
      '<button class="btn ghost" data-leave>' + (calibrate ? 'Stop' : 'Back to the lesson') + '</button>' +
      '<p class="muted small pause-keys">Press Esc to pause or carry on.</p>' +
      '</div></div>' +
      '<div class="countdown" hidden aria-live="assertive"></div>' +
      '</div>';

    var canvas = V.$('canvas', root);
    var hw = new (piano ? V.PianoRoll : V.Highway)(canvas, session);
    var accEl = V.$('.acc', root);
    var bpmOut = V.$('.bpm-out', root);
    var partEls = V.$$('.songbar .part', root);
    var fillEls = partEls.map(function (el) { return V.$('.part-fill', el); });
    var nowPart = -1;
    var raf = 0, timer = 0, lastHud = 0, ended = false, aborted = false;
    var playedMs = 0, lastTick = performance.now();   // time spent actually playing, for the practice history
    var pauseEl = V.$('.pause', root), countEl = V.$('.countdown', root);
    var countTimer = 0;
    var wake = null;

    var ro = new ResizeObserver(function () { hw.resize(); });
    ro.observe(canvas);

    var lastHit = 0;
    var offHit = piano ? V.input.onKey(function (k) { lastHit = performance.now(); hw.key(k); session.key(k); })
      : V.input.onHit(function (h) { lastHit = performance.now(); hw.hitLane(h.lane); session.hit(h); });
    if (piano) hw.bindTouch();
    var padEls = {}, offPads = null;
    if (padded) {
      offPads = V.pads.bindGrid(root);
      V.$$('[data-pad]', root).forEach(function (b) { padEls[b.dataset.pad] = b; });
      session.on('judge', function (ev) { if (ev.grade === 'demo') V.pads.flash(padEls[ev.lane]); });
    }
    session.on('judge', function (ev) { hw.feedback(ev); });
    session.on('tempo', function (bpm) {
      bpmOut.textContent = bpm + ' BPM';
      var so = V.$('.speed-out', root);
      if (so) { so.textContent = bpm + ' BPM'; newBpm = bpm; }
    });
    session.on('loop', function (info) {
      if (info.sped) hw.showBanner('Nice! Speeding up to ' + info.bpm + ' BPM');
      else if (info.acc >= 0.9 && info.atTarget) hw.showBanner('Full speed and ' + Math.round(info.acc * 100) + '%. Try Play for stars');
      else hw.showBanner('That loop: ' + Math.round(info.acc * 100) + '%');
    });
    session.on('end', function (r) {
      ended = true;
      if (aborted) return;
      setTimeout(function () { finish(r); }, 350);
    });

    function finish(r) {
      r.seconds = playedMs / 1000;
      if (mode === 'listen') { back.heard = true; return App.go('lesson', back); }
      if (calibrate) return App.go(leaveTo, { calibration: r, step: 3 });
      if (mode === 'practice' && r.total === 0) return App.go('lesson', back);
      if (mode === 'free' && r.seconds < 10) return App.go('lesson', back);
      var rec = V.store.recordResult(lesson.id, r), news = V.rewards.check();
      if (mode === 'free') {
        App.go('lesson', back);
        V.ui.toast(news.goal ? 'Daily goal done. Nice jamming.' : news.badges.length ? 'New badge: ' + news.badges[0].name : 'Nice jamming. That counts towards today’s practice.');
        return;
      }
      App.go('results', { lessonId: lesson.id, result: r, rec: rec, news: news });
    }

    // Fill the song bar up to where we are, and mark the part being played.
    function showProgress(now) {
      var beat = session.songBeat(Math.max(0, session.beatAt(now)));
      var cur = session.sectionAt(beat);
      session.sections.forEach(function (s, i) {
        var f = V.clamp((beat - s.start) / (s.end - s.start), 0, 1);
        fillEls[i].style.transform = 'scaleX(' + f.toFixed(4) + ')';
      });
      if (cur !== nowPart) {
        nowPart = cur;
        partEls.forEach(function (el, i) { el.classList.toggle('now', i === cur); });
      }
    }

    function frame() {
      var now = performance.now();
      // In Learn slowly the notes wait for the player, so time spent finding one counts while they're trying.
      if (!session.held && (!session.paused || now - lastHit < 8000) && session.beatAt(now) >= 0) playedMs += Math.min(100, now - lastTick);
      lastTick = now;
      session.update(now);
      hw.draw(now);
      if (padded) V.pads.showNext(padEls, session, now);
      showProgress(now);
      if (scored && now - lastHud > 200) {
        lastHud = now;
        var r = session.result();
        accEl.textContent = r.total ? Math.round(r.acc * 100) + '%' : '0%';
      }
      if (!ended) raf = requestAnimationFrame(frame);
    }
    // Keep audio scheduling going even if animation frames stall.
    timer = setInterval(function () { session.update(performance.now()); }, 25);

    /* ----- pause, carry on, start again, loop a part ----- */
    function pause() {
      if (ended || session.held) return;
      clearInterval(countTimer);
      countEl.hidden = true;
      session.hold();
      pauseEl.hidden = false;
      V.$('[data-resume]', root).focus();
    }
    // Counts 3, 2, 1 with the click so the player can get their sticks ready.
    function resume() {
      if (!session.held || !pauseEl || pauseEl.hidden) return;
      pauseEl.hidden = true;
      var n = 3;
      countEl.hidden = false;
      countEl.textContent = n;
      V.audio.click(V.audio.ctx ? V.audio.ctx.currentTime : 0, true);
      clearInterval(countTimer);
      countTimer = setInterval(function () {
        n--;
        if (n > 0) { countEl.textContent = n; V.audio.click(V.audio.ctx.currentTime, false); return; }
        clearInterval(countTimer);
        countEl.hidden = true;
        session.release();
      }, 600);
    }
    function leave() {
      aborted = true;
      session.stop();
      // Stopping early still counts as practice.
      var news = null;
      if (!calibrate && mode !== 'listen' && lastHit && playedMs > 15000) { V.store.addPractice(playedMs / 1000); news = V.rewards.check(); }
      App.go(leaveTo, calibrate ? {} : back);
      if (news && news.goal) V.ui.toast('That’s today’s practice goal done.');
    }
    function restart(change) {
      aborted = true;
      session.stop();
      var p = { lessonId: params.lessonId, mode: mode, bpm: session.startBpm, section: session.section, hand: session.hand, instrument: params.instrument, returnTo: params.returnTo };
      Object.keys(change || {}).forEach(function (k) { p[k] = change[k]; });
      App.go('play', p);
    }
    V.$('[data-pause]', root).addEventListener('click', pause);
    V.$('[data-resume]', root).addEventListener('click', resume);
    V.$('[data-restart]', root).addEventListener('click', function () { restart(live ? {} : { bpm: newBpm }); });
    V.$('[data-leave]', root).addEventListener('click', leave);
    V.$$('[data-finish]', root).forEach(function (b) { b.addEventListener('click', function () { session.stop(); }); });
    // Looping a part is practice, whatever you were doing before.
    V.$$('[data-loop]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var all = b.dataset.loop === 'all';
        restart({ mode: 'practice', section: all ? null : +b.dataset.loop, bpm: mode === 'practice' ? session.bpm : Math.min(session.bpm, lesson.bpm) });
      });
    });
    var speedOut = V.$('.speed-out', root), newBpm = session.bpm;
    V.$$('[data-speed]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        newBpm = lesson.audio ? V.songs.step(lesson, newBpm, +b.dataset.speed) : V.clamp(newBpm + (+b.dataset.speed), 30, 220);
        speedOut.textContent = V.speedText(lesson, newBpm);
        if (live) session.setBpm(newBpm);
        else {
          var again = V.$('[data-restart]', root);
          again.textContent = newBpm === session.bpm ? 'Start again' : 'Start again at ' + V.speedText(lesson, newBpm).toLowerCase().replace('bpm', 'BPM');
          V.$('[data-resume]', root).hidden = newBpm !== session.bpm;
        }
      });
    });
    function onKey(e) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (session.held) { if (!pauseEl.hidden) resume(); } else pause();
    }
    document.addEventListener('keydown', onKey);
    V.$$('[data-tempo]', root).forEach(function (b) {
      b.addEventListener('click', function () { session.setBpm(session.bpm + (+b.dataset.tempo)); });
    });
    var auto = V.$('[data-auto]', root);
    if (auto) auto.addEventListener('change', function () { session.autoSpeed = auto.checked; });
    var padsBtn = V.$('[data-pads]', root), padsEl = V.$('.touchpads', root);
    if (padsBtn) padsBtn.addEventListener('click', function () {
      padsEl.hidden = !padsEl.hidden;
      padsBtn.setAttribute('aria-pressed', String(!padsEl.hidden));
      requestAnimationFrame(function () { hw.resize(); });
    });
    V.$$('.tp', root).forEach(function (b) {
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        V.input.emitHit(b.dataset.lane, 100, e.timeStamp || performance.now(), 'touch', null);
        b.classList.add('down');
        setTimeout(function () { b.classList.remove('down'); }, 110);
      });
    });

    // Switching to another tab or window pauses, so nothing is lost.
    function onVis() { if (document.hidden && !ended) pause(); }
    document.addEventListener('visibilitychange', onVis);
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () {}); } catch (e) { /* ignore */ }

    session.start();
    raf = requestAnimationFrame(frame);
    App.session = session;
    App.highway = hw;

    return function () {
      ended = true;
      cancelAnimationFrame(raf);
      clearInterval(timer);
      if (session.track) session.track.stop(0.1);
      ro.disconnect();
      offHit();
      if (offPads) offPads();
      if (padded) V.pads.hush();
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('keydown', onKey);
      clearInterval(countTimer);
      if (wake) { try { wake.release(); } catch (e) { /* ignore */ } }
      App.session = null;
      App.highway = null;
    };
  };
})(window.V);
