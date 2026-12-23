'use strict';
/* Play-along songs: the shelf on the home screen, the page for each song, and matching the beat. */
(function (V) {
  var Screens = V.screens = V.screens || {};
  var NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2.5v12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.2" cy="18" r="3.2" fill="currentColor"/><circle cx="17.2" cy="15.6" r="3.2" fill="currentColor"/></svg>';

  function clock(secs) {
    secs = Math.max(0, Math.round(secs));
    return Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2);
  }
  function tempoText(bpm) { return Math.round(bpm * 100) / 100 + ' BPM'; }
  function why(err) {
    return {
      locked: 'That song is locked to the Apple Music app, so Veytra can’t open it. A song bought from the iTunes Store, or an MP3, will work.',
      unreadable: 'Veytra couldn’t open that file. It needs an ordinary MP3, M4A or WAV. Songs downloaded from Apple Music or Spotify are locked and won’t open.',
      short: 'That recording is under 15 seconds, which is too short to play along to.',
      long: 'That recording is over 15 minutes. Please pick a single song.',
      storage: 'The browser couldn’t keep a copy of the song. The disk may be full, or this may be a private window.',
      missing: 'The recording isn’t in this browser any more. Add the same file again and your stars will still be here.'
    }[err && err.message] || 'Something went wrong with that song. Please try again.';
  }

  /* ---------- the shelf on the home screen ---------- */
  function songStars(key) {
    return V.songs.levels(V.instrument()).reduce(function (t, l) {
      var p = V.store.lessonProgress('song-' + key + '-' + l.id);
      return t + (p ? p.stars : 0);
    }, 0);
  }

  V.songShelf = function () {
    var S = V.songs, list = S.list(), piano = V.instrument() === 'piano', max = S.levels(V.instrument()).length * 3;
    return '<section class="world songs" style="--wc:#F472B6">' +
      '<div class="world-head"><div class="world-title"><span class="world-ico" aria-hidden="true">' + NOTE + '</span><div><h2>Play along</h2>' +
      '<p>' + (piano ? 'Play the chords of a song you own, along with the recording.' : 'Drum a simple beat over a song you own.') + '</p></div></div>' +
      '<label class="btn file-btn">Add a song<input type="file" accept="audio/*,.mp3,.m4a,.wav,.aac,.flac" data-add-song></label></div>' +
      '<p class="song-msg cal-msg" role="status" hidden></p>' +
      (list.length ? '<ol class="pads">' + list.map(function (m) {
        var gone = S.checked && !S.have[m.key];
        return '<li><button class="pad" data-song="' + m.key + '"' + (gone ? ' data-gone' : '') + '><span class="head">' + NOTE + '</span>' +
          '<span class="pad-body"><span class="pad-title">' + V.esc(m.title) + '</span>' +
          '<span class="pad-skill">' + (gone ? 'Add the file again on this computer to play it.' : songStars(m.key) + ' of ' + max + ' stars, ' + clock(m.last)) + '</span></span></button></li>';
      }).join('') + '</ol>'
        : '<p class="muted small songs-empty">Pick an MP3, M4A or WAV from this computer. The song stays in this browser and is never uploaded.' + (piano && !V.store.knowsBasics() ? ' You don’t need any lessons first: the easiest part is one key at a time.' : '') + '</p>') +
      '</section>';
  };

  V.bindSongShelf = function (root) {
    var msg = V.$('.song-msg', root), input = V.$('[data-add-song]', root);
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      V.audio.ensure();
      msg.hidden = false;
      msg.textContent = 'Opening ' + file.name + '…';
      V.songs.add(file).then(function (got) {
        if (!input.isConnected) return;
        if (got.known) V.app.go('song', { key: got.key });
        else V.app.go('songsetup', { key: got.key, title: got.title });
      }).catch(function (e) { msg.textContent = why(e); });
    });
    V.$$('[data-song]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        if ('gone' in b.dataset) { msg.hidden = false; msg.textContent = why(new Error('missing')); return; }
        V.app.go('song', { key: b.dataset.song });
      });
    });
  };

  /* ---------- one song ---------- */
  // params: {key, level} from the shelf, or {id, section, bpm} coming back from the play screen.
  Screens.song = function (params) {
    var App = V.app, ui = V.ui, esc = V.esc, S = V.songs;
    var root = document.getElementById('app');
    var from = params.id ? V.lessonById(params.id) : null;
    var key = from ? from.audio.key : params.key;
    var meta = S.meta(key);
    if (!meta) return App.go('home');
    var piano = (from ? from.instrument : V.instrument()) === 'piano', levels = S.levels(piano ? 'piano' : 'drums');
    // The piano needs the song's chords, so they're worked out the first time.
    if (piano && !S.hasChords(meta)) return App.go('chords', { key: key });
    var levelId = from ? from.levelId : params.level;
    if (!levelId) {
      // Suggest the easiest one this player hasn't earned two stars on.
      // A pianist who knows the basics can go past One note.
      var from1 = piano && V.store.knowsBasics() ? levels.slice(1) : levels;
      var todo = from1.find(function (x) { var p = V.store.lessonProgress('song-' + key + '-' + x.id); return !p || p.stars < 2; });
      levelId = (todo || levels[levels.length - 1]).id;
    }
    var l = S.lesson(key, levelId);
    var prog = V.store.lessonProgress(l.id);
    var rate = S.rate(l, params.bpm || (prog && prog.practiceBpm) || l.bpm);
    var parts = l.song.map(function (p, i) { return { name: p.name, index: i, rest: p.rest }; }).filter(function (p) { return !p.rest; });
    var part = params.section != null ? params.section : l.practice;
    var used = {}, chords = piano ? S.chordList(meta) : null;
    if (!piano) l.song.forEach(function (p) { if (!p.rest) p.bars.forEach(function (b) { Object.keys(l.patterns[b]).forEach(function (lane) { used[lane] = true; }); }); });
    var shown = Object.keys(l.patterns).filter(function (n) { return n !== 'rest'; });

    function mode(id, title, text) {
      return '<button class="mode' + (id === 'perform' ? ' primary' : '') + '" data-mode="' + id + '"><span class="m-ico">' + ui.MODE_ICONS[id] + '</span><strong>' + title + '</strong><span>' + text + '</span></button>';
    }

    root.innerHTML = ui.header() +
      '<main class="wrap lesson song-page" style="--wc:' + l.world.color + '">' +
      '<button class="back" data-go="home">All lessons</button>' +
      '<div class="lesson-head"><p class="eyebrow">Play along, ' + clock(meta.last) + '</p><h1>' + esc(meta.title) + '</h1></div>' +
      '<section class="panel"><h2>' + (piano ? 'Pick your part' : 'Pick your beat') + '</h2><div class="levels" role="radiogroup" aria-label="' + (piano ? 'Pick your part' : 'Pick your beat') + '">' +
      levels.map(function (x, i) {
        var p = V.store.lessonProgress('song-' + key + '-' + x.id);
        return '<button class="level" role="radio" aria-checked="' + (x.id === levelId) + '" data-level="' + x.id + '"><span class="level-n">' + (i + 1) + '</span>' +
          '<strong>' + x.name + '</strong><span class="muted small">' + x.blurb + '</span>' + ui.stars(p ? p.stars : 0, 'small') + '</button>';
      }).join('') + '</div></section>' +
      '<section class="play-panel panel"><div class="modes">' +
      mode('listen', 'Listen', piano ? 'Hear your part over the song' : 'Hear the beat over the song') +
      mode('learn', 'Learn slowly', 'No song yet. Notes wait for you') +
      mode('practice', 'Practice', 'Loops one part of the song') +
      mode('perform', 'Play for stars', 'The whole song, scored') + '</div>' +
      '<div class="play-options song-options">' +
      '<fieldset class="seg"><legend>Speed</legend><div class="seg-opts">' + S.RATES.map(function (r) {
        return '<label><input type="radio" name="rate" value="' + r + '"' + (r === rate ? ' checked' : '') + '><span>' + (r === 1 ? 'Full speed' : Math.round(r * 100) + '%') + '</span></label>';
      }).join('') + '</div></fieldset>' +
      '<fieldset class="seg parts"><legend>Practise which part?</legend><div class="seg-opts">' + parts.map(function (p) {
        return '<label><input type="radio" name="part" value="' + p.index + '"' + (p.index === part ? ' checked' : '') + '><span>' + esc(p.name) + '</span></label>';
      }).join('') + '</div></fieldset>' + (piano ? V.pianoUi.handPicker(l, params.hand) : '') + '</div></section>' +
      (piano ? '<section class="panel"><h2>The chords in this song</h2><p class="muted small">Press one to hear it. The numbers are right-hand fingers, and 1 is the thumb.</p>' + V.pianoUi.chordCards(chords) + '</section>' : '') +
      '<div class="lesson-grid">' +
      '<section class="how panel"><h2>How to play it</h2>' + (piano ? V.pianoUi.handsFig(l) : '<div class="uses-fig">' + ui.kitSvg(used) +
      '<p class="muted small">You’ll play: <strong>' + esc(V.laneList(V.LANES.filter(function (x) { return used[x]; }))) + '</strong></p></div>') +
      '<ol class="steps">' + l.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<p class="tip"><strong>Coach tip.</strong> ' + esc(l.tip) + '</p></section>' +
      '<section class="pattern panel"><h2>' + (shown.length > 1 ? 'The patterns' : 'The pattern') + '</h2><div class="pattern-grid">' +
      shown.map(function (n) { return piano ? V.pianoUi.barHtml(n, l) : ui.gridHtml(n, l.patterns[n], l); }).join('') + '</div>' +
      '<p class="muted small">The third star needs full speed.</p></section></div>' +
      '<section class="panel song-admin"><div><h2>' + (piano ? 'Something not right?' : 'For grown-ups') + '</h2><p class="muted small">' + tempoText(meta.bpm) + '. The recording is kept only in this browser.</p></div><div class="row">' +
      (piano ? '<button class="btn" data-fix-chords>Fix the chords</button>' : '') +
      '<button class="btn" data-fix>Fix the beat or parts</button><button class="btn ghost" data-remove-song>Remove this song</button></div></section>' +
      '</main>';

    ui.bindGo(root);
    if (piano) {
      V.pianoUi.bindChordCards(root);
      V.$('[data-fix-chords]', root).addEventListener('click', function () { V.audio.ensure(); App.go('chords', { key: key }); });
    }
    function chosenBpm() { return l.bpm * +V.$('input[name=rate]:checked', root).value; }
    function chosenPart() { var p = V.$('input[name=part]:checked', root); return p ? +p.value : null; }
    V.$$('[data-level]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var y = window.scrollY;
        App.go('song', { id: 'song-' + key + '-' + b.dataset.level, bpm: chosenBpm(), section: chosenPart() });
        window.scrollTo(0, y);
        V.$('[data-level="' + b.dataset.level + '"]', root).focus({ preventScroll: true });
      });
    });
    V.$$('[data-mode]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        V.audio.ensure();
        var m = b.dataset.mode;
        App.go('play', { lessonId: l.id, mode: m, bpm: m === 'learn' ? l.startBpm : chosenBpm(), section: m === 'practice' ? chosenPart() : null, hand: piano ? V.pianoUi.pickedHand(root, m) : null });
      });
    });
    V.$('[data-fix]', root).addEventListener('click', function () { V.audio.ensure(); App.go('songsetup', { key: key }); });
    V.$('[data-remove-song]', root).addEventListener('click', function (e) {
      var b = e.currentTarget;
      if (b.dataset.armed) { S.remove(key).then(function () { App.go('home'); ui.toast('Song removed from Veytra. Your own file hasn’t changed.'); }); return; }
      b.dataset.armed = '1';
      b.textContent = 'Press again to remove';
      setTimeout(function () { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Remove this song'; } }, 3000);
    });
  };

  // Shown while a song is read from storage, or a slower copy is made.
  function waiting(title, text) {
    document.getElementById('app').innerHTML = '<div class="play song-wait"><div role="status"><span class="spin" aria-hidden="true"></span><h1>' + V.esc(title) + '</h1><p class="muted">' + text + '</p></div></div>';
  }
  V.songWaiting = waiting;
  V.songProblem = why;
  V.loadSong = function (lesson, params) {
    var gone = false;
    waiting(lesson.title, V.songs.rate(lesson, params.bpm) === 1 ? 'Getting the song ready.' : 'Slowing the song down. This takes a few seconds.');
    V.songs.prepare(lesson, params.bpm).then(function () {
      if (!gone) V.app.go('play', params);
    }).catch(function (e) {
      if (gone) return;
      V.app.go('home');
      V.ui.toast(why(e));
    });
    return function () { gone = true; };
  };

  /* ---------- matching the beat ---------- */
  Screens.songsetup = function (params) {
    var App = V.app, S = V.songs, key = params.key, gone = false, inner = null;
    var had = S.meta(key);
    waiting(had ? had.title : params.title, 'Listening for the beat.');
    S.analyse(key).then(function (found) {
      if (gone) return;
      inner = matchBeat(key, found, had, params.title);
    }).catch(function (e) {
      if (gone) return;
      if (!had) S.discard(key);
      App.go('home');
      V.ui.toast(why(e));
    });
    return function () { gone = true; if (inner) inner(); };
  };

  function matchBeat(key, found, had, title) {
    var App = V.app, S = V.songs, ui = V.ui, esc = V.esc, A = V.audio;
    var root = document.getElementById('app');
    var buf = S._loaded.buf;
    // Drums and piano can each sit out different parts of a song.
    var piano = V.instrument() === 'piano', who = piano ? 'piano' : 'drums';
    // Work on a copy, so leaving without saving changes nothing.
    var m = had ? JSON.parse(JSON.stringify(had)) : {
      key: key, title: title || 'My song', added: Date.now(), bpm: found.bpm, offset: found.offset, breaks: found.breaks,
      last: found.last, loud: found.loud, volume: 1, click: false, parts: null
    };
    // Songs set up before Veytra could follow a stop and restart (version 2) are matched afresh.
    if (had && !(had.v >= 2)) { m.bpm = found.bpm; m.offset = found.offset; m.breaks = found.breaks; m.last = found.last; m.parts = null; }
    m.v = 2;
    var saved = false;

    // Beat one of bar one: the first bar line that has some of the song in its bar.
    function settle() {
      var bar = 240 / m.bpm;
      m.offset = ((m.offset % bar) + bar) % bar;
      while (m.offset + bar <= found.first + 0.1) m.offset += bar;
      // Keep names and ticks the grown-up has set, unless the parts themselves have changed.
      var fresh = S.defaultParts(m, found), old = m.parts;
      m.parts = old && old.length === fresh.length ? old : fresh;
    }
    settle();

    root.innerHTML = ui.header() +
      '<main class="wrap song-setup" style="--wc:#F472B6">' +
      '<button class="back" data-leave>' + (had ? 'Back to the song' : 'Cancel') + '</button>' +
      '<h1>Match the beat</h1>' +
      '<p class="lede muted">' + (piano ? 'Once per song. After this, Veytra works out the chords.' : 'A job for a grown-up, once per song.') + '</p>' +
      '<label class="field song-name"><span>Song name</span><input name="title" maxlength="40" autocomplete="off" value="' + esc(m.title) + '"></label>' +
      '<section class="panel"><h2>1. Is the click in time?</h2>' +
      (had || found.sure ? '' : '<p class="cal-msg">Veytra isn’t sure about this one, so listen closely.</p>') +
      '<p class="muted">Press play. The click should land right on the beat. Then check near the end: if it is still in time there, the whole song is right.</p>' +
      '<div class="counter" aria-hidden="true"><b>1</b><b>2</b><b>3</b><b>4</b></div>' +
      '<div class="wave" data-wave><svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">' +
      found.peaks.map(function (p, i) { var h = Math.max(1, p * 56); return '<rect x="' + i + '" y="' + (30 - h / 2).toFixed(1) + '" width="0.7" height="' + h.toFixed(1) + '"/>'; }).join('') +
      '</svg><i></i></div>' +
      '<div class="row"><button class="btn primary" data-play>Play</button><button class="btn" data-jump="0">From the start</button><button class="btn" data-jump="0.45">Middle</button><button class="btn" data-jump="0.85">Near the end</button><output class="tempo-out"></output></div>' +
      '<details><summary>The click is out of time</summary><div class="fixes">' +
      '<div><button class="btn" data-half>Click is twice too fast</button><button class="btn" data-double>Click is twice too slow</button></div>' +
      '<div><button class="btn" data-nudge="-0.01">A touch earlier</button><button class="btn" data-nudge="0.01">A touch later</button><span class="muted small">Moves every click by a hundredth of a second.</span></div>' +
      '<div><button class="btn" data-tap>Tap the beat myself</button><span class="muted small">For when the click is simply wrong.</span></div>' +
      '<div class="tapper" hidden><button class="btn primary big" data-tap-pad>Tap here</button><p class="muted" role="status"></p></div>' +
      '<label class="bpm-type"><span>Or type the tempo (BPM)</span><input type="number" name="bpm" min="40" max="240" step="0.01"></label>' +
      '</div></details></section>' +
      '<section class="panel"><h2>2. Is the high click on the 1?</h2>' +
      '<p class="muted">Count along: <strong>1</strong>, 2, 3, 4. The high click should land on the 1, where a line of the song usually begins. If it lands on another number, move it along until it fits.</p>' +
      '<div class="row"><button class="btn" data-shift="-1">Move the 1 along a beat</button></div>' +
      '<div class="breaks"></div></section>' +
      '<section class="panel"><h2>3. Where ' + (piano ? 'does the piano' : 'do the drums') + ' play?</h2>' +
      '<p class="muted">Untick any part to just listen, such as a quiet beginning. You can rename the parts too, for example Verse or Chorus.</p>' +
      '<ol class="part-list"></ol></section>' +
      '<section class="panel"><h2>Sound</h2>' +
      '<label class="slider"><span>Song volume</span><input type="range" name="volume" min="0.2" max="2" step="0.05" value="' + m.volume + '"></label>' +
      '<label class="check"><input type="checkbox" name="click"' + (m.click ? ' checked' : '') + '><span>Keep the click going while ' + (piano ? 'you' : 'they') + ' play</span></label></section>' +
      '<div class="row song-save"><button class="btn primary big" data-save>Save this song</button></div>' +
      '</main>';

    var playBtn = V.$('[data-play]', root), head = V.$('.wave i', root), counts = V.$$('.counter b', root);
    var bpmIn = V.$('input[name=bpm]', root), tapper = V.$('.tapper', root), tapMsg = V.$('.tapper p', root);
    var src = null, startPos = 0, startAt = 0, nextBeat = 0, pos = 0, timer = 0, raf = 0, taps = null, partEnd = null;

    function songTime(perf) { return startPos + A.perfToCtx(perf) - startAt; }
    // Every beat that gets a click: [{t, one}]. There are none in a break, where the pulse floats.
    var grid = [];
    function makeGrid() {
      var spb = 60 / m.bpm;
      grid = [];
      for (var k = -Math.floor(m.offset / spb); k < 0; k++) grid.push({ t: m.offset + k * spb, n: ((k % 4) + 4) % 4 });
      S.layout(m).forEach(function (p) {
        if (!p.gap) for (var i = 0; i < p.bars * 4; i++) grid.push({ t: p.from + i * spb, n: i % 4 });
      });
    }
    // The first beat that hasn't had its click yet.
    function aim(from) {
      nextBeat = grid.findIndex(function (g) { return g.t >= from - 1e-6; });
      if (nextBeat < 0) nextBeat = grid.length;
    }
    function play(from, until) {
      stop();
      A.ensure();
      startPos = V.clamp(from, 0, Math.max(0, buf.duration - 1));
      startAt = A.ctx.currentTime + 0.08;
      partEnd = until || null;
      src = S.play(buf, startAt, startPos, S.gainFor(m.loud, m.volume), null);
      aim(startPos);
      playBtn.textContent = 'Stop';
      timer = setInterval(clicks, 25);
      raf = requestAnimationFrame(show);
    }
    function stop() {
      if (src) { pos = V.clamp(songTime(performance.now()), 0, buf.duration); src.stop(0.05); src = null; }
      clearInterval(timer);
      cancelAnimationFrame(raf);
      playBtn.textContent = 'Play';
      counts.forEach(function (c) { c.classList.remove('on'); });
    }
    function clicks() {
      var now = startPos + A.ctx.currentTime - startAt;
      if (now >= buf.duration || (partEnd && now >= partEnd)) { stop(); return; }
      while (nextBeat < grid.length) {
        var t = grid[nextBeat].t;
        if (t > now + 0.12) break;
        // While someone taps, the click stays quiet so it can't lead them.
        if (!taps && t >= startPos - 0.001) A.click(startAt + t - startPos, grid[nextBeat].n === 0);
        nextBeat++;
      }
    }
    function show() {
      var t = songTime(performance.now()), n = -1;
      for (var i = nextBeat; i >= 0; i--) if (grid[i] && grid[i].t <= t + 0.01) { if (t - grid[i].t < 60 / m.bpm + 0.02) n = grid[i].n; break; }
      head.style.left = V.clamp(100 * t / buf.duration, 0, 100) + '%';
      counts.forEach(function (c, i) { c.classList.toggle('on', !taps && i === n); });
      raf = requestAnimationFrame(show);
    }
    function changed() {
      settle();
      makeGrid();
      if (src) aim(startPos + A.ctx.currentTime - startAt + 0.12);
      render();
    }
    function on(p) { return piano ? p.piano !== false : p.play; }
    function render() {
      V.$('.tempo-out', root).textContent = tempoText(m.bpm);
      bpmIn.value = Math.round(m.bpm * 100) / 100;
      var list = V.$('.part-list', root), lay = S.layout(m);
      list.innerHTML = m.parts.map(function (p, i) {
        var from = lay[i].from, at = lay[i].to;
        return '<li><input type="checkbox" data-on="' + i + '" aria-label="' + (piano ? 'Piano plays' : 'Drums play') + ' in this part"' + (on(p) ? ' checked' : '') + (lay[i].gap ? ' disabled' : '') + '>' +
          '<input type="text" data-name="' + i + '" maxlength="14" aria-label="Name of part ' + (i + 1) + '" value="' + esc(p.name) + '">' +
          '<span class="muted small">' + clock(from) + ' to ' + clock(at) + (lay[i].gap ? ', no steady beat' : '') + '</span>' +
          '<button class="btn ghost small-btn" data-hear="' + from + '" data-until="' + at + '">Hear it</button></li>';
      }).join('');
      V.$('.breaks', root).innerHTML = (m.breaks || []).map(function (b, i) {
        return '<div class="break-row"><p><strong>The beat stops at ' + clock(b.from) + ' and starts again at ' + clock(b.to) + '.</strong> <span class="muted">The click rests in between. Check that the 1 is right after it starts again too.</span></p>' +
          '<div class="row"><button class="btn small-btn" data-hear-break="' + i + '">Hear it start again</button><button class="btn small-btn" data-shift="' + i + '">Move that 1 along a beat</button><button class="btn ghost small-btn" data-no-break="' + i + '">There’s no stop here</button></div></div>';
      }).join('');
      V.$$('[data-hear-break]', root).forEach(function (x) { x.addEventListener('click', function () { endTaps(); play(m.breaks[+x.dataset.hearBreak].to - 4); }); });
      V.$$('.breaks [data-shift]', root).forEach(function (x) { x.addEventListener('click', function () { m.breaks[+x.dataset.shift].to += 60 / m.bpm; changed(); }); });
      V.$$('[data-no-break]', root).forEach(function (x) { x.addEventListener('click', function () { m.breaks.splice(+x.dataset.noBreak, 1); changed(); }); });
      V.$$('[data-on]', list).forEach(function (x) { x.addEventListener('change', function () { m.parts[+x.dataset.on][piano ? 'piano' : 'play'] = x.checked; }); });
      V.$$('[data-name]', list).forEach(function (x) { x.addEventListener('input', function () { m.parts[+x.dataset.name].name = x.value.trim() || 'Part ' + (+x.dataset.name + 1); }); });
      V.$$('[data-hear]', list).forEach(function (x) { x.addEventListener('click', function () { endTaps(); play(+x.dataset.hear, +x.dataset.until); }); });
    }

    /* ----- tapping ----- */
    var NEED = 16;
    function endTaps() { taps = null; tapper.hidden = true; }
    function tap(perf, delay) {
      if (!taps || !src) return;
      taps.push(songTime(perf - (delay || 0)));
      if (taps.length < NEED) { tapMsg.textContent = (NEED - taps.length) + ' more to go. Keep it steady.'; return; }
      var got = V.beat.fromTaps(found, taps), first = taps[0];
      if (!got) { taps = []; tapMsg.textContent = 'Those taps were too uneven to use. Try again, starting on a 1.'; return; }
      m.bpm = got.bpm;
      // The first tap was on a 1, so that beat starts the bar.
      var one = got.phase + Math.round((first - got.phase) * got.bpm / 60) * 60 / got.bpm, bar = 240 / got.bpm;
      // Tapped after a break: that sets the count from there on, and leaves the start of the song alone.
      var after = m.breaks.filter(function (b) { return first >= b.to - bar; }).pop();
      if (after) after.to = one + Math.round((after.to - one) / bar) * bar;
      else m.offset = one;
      endTaps();
      changed();
      ui.toast('Got it: ' + tempoText(m.bpm) + '. Listen to the click now.');
    }
    // Pads and the keyboard work for tapping too.
    var offHit = piano ? V.input.onKey(function (k) { if (k.down) tap(k.t, V.store.settings.pianoLatencyMs); }) : V.input.onHit(function (h) { tap(h.t, V.store.settings.latencyMs); });
    V.$('[data-tap-pad]', root).addEventListener('pointerdown', function (e) { e.preventDefault(); tap(e.timeStamp || performance.now()); });
    V.$('[data-tap]', root).addEventListener('click', function (e) {
      e.currentTarget.blur();       // so the space bar taps the beat and doesn't press this button again
      play(src ? songTime(performance.now()) : pos || m.offset);
      taps = [];
      tapper.hidden = false;
      tapMsg.textContent = 'Listen first. Then tap 16 beats, starting on a 1. Use this button' + (piano ? ' or any key on the piano.' : ', the space bar or any drum.');
    });

    playBtn.addEventListener('click', function () { if (src) { endTaps(); stop(); } else play(pos >= buf.duration - 1 ? 0 : pos); });
    V.$$('[data-jump]', root).forEach(function (b) { b.addEventListener('click', function () { endTaps(); play(+b.dataset.jump * buf.duration); }); });
    V.$('[data-wave]', root).addEventListener('click', function (e) {
      var r = e.currentTarget.getBoundingClientRect();
      endTaps();
      play((e.clientX - r.left) / r.width * buf.duration);
    });
    V.$('[data-half]', root).addEventListener('click', function () { if (m.bpm / 2 >= 40) { m.bpm /= 2; changed(); } });
    V.$('[data-double]', root).addEventListener('click', function () { if (m.bpm * 2 <= 240) { m.bpm *= 2; changed(); } });
    V.$$('[data-nudge]', root).forEach(function (b) { b.addEventListener('click', function () { m.offset += +b.dataset.nudge; m.breaks.forEach(function (x) { x.to += +b.dataset.nudge; }); changed(); }); });
    V.$('[data-shift="-1"]', root).addEventListener('click', function () { m.offset += 60 / m.bpm; changed(); });
    bpmIn.addEventListener('change', function () {
      var v = +bpmIn.value;
      if (v >= 40 && v <= 240) { m.bpm = v; changed(); } else render();
    });
    V.$('input[name=volume]', root).addEventListener('input', function (e) { m.volume = +e.target.value; if (src) src.setGain(S.gainFor(m.loud, m.volume)); });
    V.$('input[name=click]', root).addEventListener('change', function (e) { m.click = e.target.checked; });
    V.$('input[name=title]', root).addEventListener('input', function (e) { m.title = e.target.value.trim() || 'My song'; });
    V.$('[data-leave]', root).addEventListener('click', function () { if (had) App.go('song', { key: key }); else App.go('home'); });
    V.$('[data-save]', root).addEventListener('click', function () {
      if (!S.layout(m).some(function (p, i) { return !p.gap && on(m.parts[i]); })) { ui.toast('Tick at least one part for the ' + who + ' to play.'); return; }
      saved = true;
      S.save(m);
      App.go('song', { key: key });
    });
    ui.bindGo(root);
    makeGrid();
    render();
    App.songDraft = m;       // for tests

    return function () {
      stop();
      offHit();
      App.songDraft = null;
      if (!had && !saved) S.discard(key);
    };
  }
})(window.V);
