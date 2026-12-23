'use strict';
/* The play screen: the note highway, the song bar across the top, and the controls. */
(function (V) {
  var Screens = V.screens = V.screens || {};
  var MODE_LABEL = { listen: 'Listening', learn: 'Learn slowly', practice: 'Practice', perform: 'Play for stars', calibrate: 'Hit the snare with each click' };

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
    var lesson = calibrate ? V.CALIBRATION : V.lessonById(params.lessonId);
    if (!lesson) return App.go('home');
    var mode = params.mode;
    var session = new V.Session({ lesson: lesson, mode: mode, bpm: params.bpm || lesson.bpm, section: params.section });
    var pads = wantPads();
    var scored = mode === 'perform' || mode === 'practice';
    var partName = session.section != null ? session.sections[0].name : '';
    var back = { id: lesson.id, bpm: session.startBpm, section: session.section };

    root.innerHTML =
      '<div class="play">' +
      '<div class="hud">' +
      '<button class="btn ghost hud-stop" data-stop>' + (mode === 'practice' ? 'Finish' : 'Stop') + '</button>' +
      '<div class="hud-title"><strong>' + esc(lesson.title) + '</strong><span>' + MODE_LABEL[mode] +
      (partName ? ': ' + esc(partName) : '') + '</span></div>' +
      '<div class="hud-tempo">' +
      (mode === 'practice' ? '<button class="btn ghost sq" data-tempo="-5" aria-label="Slower">−</button>' : '') +
      '<output class="bpm-out">' + session.bpm + ' BPM</output>' +
      (mode === 'practice' ? '<button class="btn ghost sq" data-tempo="5" aria-label="Faster">+</button>' +
        '<label class="toggle"><input type="checkbox" data-auto checked><span>Auto speed-up</span></label>' : '') +
      '</div>' +
      (scored ? '<div class="hud-score"><span class="acc">0%</span><span class="acc-label">Score</span></div>' : '') +
      '<button class="btn ghost hud-pads" data-pads aria-pressed="' + pads + '">Pads</button>' +
      '</div>' +
      songBarHtml(session) +
      '<div class="stage"><canvas aria-label="Note highway"></canvas></div>' +
      '<div class="touchpads"' + (pads ? '' : ' hidden') + '>' +
      V.HIGHWAY_LANES.map(function (l) {
        return '<button class="tp' + (session.usedLanes[l] ? '' : ' unused') + '" data-lane="' + l + '" style="--c:' + V.LANE[l].color + '">' + V.LANE[l].short + '</button>';
      }).join('') +
      '<button class="tp kick' + (session.usedLanes.kick ? '' : ' unused') + '" data-lane="kick" style="--c:' + V.LANE.kick.color + '">Kick</button>' +
      '</div></div>';

    var canvas = V.$('canvas', root);
    var hw = new V.Highway(canvas, session);
    var accEl = V.$('.acc', root);
    var bpmOut = V.$('.bpm-out', root);
    var partEls = V.$$('.songbar .part', root);
    var fillEls = partEls.map(function (el) { return V.$('.part-fill', el); });
    var nowPart = -1;
    var raf = 0, timer = 0, lastHud = 0, ended = false, aborted = false;
    var wake = null;

    var ro = new ResizeObserver(function () { hw.resize(); });
    ro.observe(canvas);

    var offHit = V.input.onHit(function (h) { hw.hitLane(h.lane); session.hit(h); });
    session.on('judge', function (ev) { hw.feedback(ev); });
    session.on('tempo', function (bpm) { bpmOut.textContent = bpm + ' BPM'; });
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
      if (mode === 'listen') return App.go('lesson', back);
      if (calibrate) return App.go('kit', { calibration: r });
      if (mode === 'practice' && r.total === 0) return App.go('lesson', back);
      var rec = V.store.recordResult(lesson.id, r);
      App.go('results', { lessonId: lesson.id, result: r, rec: rec });
    }

    // Fill the song bar up to where we are, and mark the part being played.
    function showProgress(now) {
      var beat = session.songBeat(session.beatAt(now));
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
      session.update(now);
      hw.draw(now);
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

    V.$('[data-stop]', root).addEventListener('click', function () {
      if (mode === 'practice') { session.stop(); return; }
      aborted = true;
      session.stop();
      App.go(calibrate ? 'kit' : 'lesson', calibrate ? {} : back);
    });
    V.$$('[data-tempo]', root).forEach(function (b) {
      b.addEventListener('click', function () { session.setBpm(session.bpm + (+b.dataset.tempo)); });
    });
    var auto = V.$('[data-auto]', root);
    if (auto) auto.addEventListener('change', function () { session.autoSpeed = auto.checked; });
    var padsBtn = V.$('[data-pads]', root), padsEl = V.$('.touchpads', root);
    padsBtn.addEventListener('click', function () {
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

    function onVis() {
      if (document.hidden && !ended) { aborted = true; session.stop(); App.go(calibrate ? 'kit' : 'lesson', calibrate ? {} : back); }
    }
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
      ro.disconnect();
      offHit();
      document.removeEventListener('visibilitychange', onVis);
      if (wake) { try { wake.release(); } catch (e) { /* ignore */ } }
      App.session = null;
      App.highway = null;
    };
  };
})(window.V);
