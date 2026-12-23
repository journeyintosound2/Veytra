'use strict';
/* The results screen: stars, a score for each drum and each part of the song, and what to do next. */
(function (V) {
  var Screens = V.screens = V.screens || {};

  function pct(x) { return Math.round(x * 100); }

  function timingSentence(r) {
    if (r.hitsTimed < 6) return '';
    var m = Math.round(r.medianOffset);
    if (Math.abs(m) < 12) return 'Your timing sat right on the beat.';
    if (m < 0) return 'You tended to play a little early, by about ' + (-m) + ' ms. Relax and let each beat come to you.';
    return 'You tended to play a little late, by about ' + m + ' ms. Listen for the click and arrive with it.' +
      (m > 35 ? ' If this happens every time, run Check my timing in the settings.' : '');
  }

  // "a little early" / "a little late" for one drum or one part, or nothing if it was on the beat.
  function leanNote(x) {
    if (x.hitsTimed < 4 || Math.abs(x.meanOffset) < 25) return '';
    var g = x.meanOffset < 0 ? V.GRADE.early : V.GRADE.late;
    return '<span class="lean" style="--c:' + g.color + '">a little ' + g.text.toLowerCase() + '</span>';
  }

  var PIANO_TIP = {
    hold: 'Some long notes were let go early. Keep the key down until the end of the block reaches it.',
    L: 'The left hand needs a little more time. Choose Left only and loop it slowly, then add the right.',
    R: 'The right hand needs a little more time. Choose Right only and loop it slowly, then add the left.'
  };
  function pianoTip(r) {
    if (r.holds.full + r.holds.short >= 3 && r.holds.short / (r.holds.full + r.holds.short) > 0.25) return PIANO_TIP.hold;
    if (r.hands.length === 2 && Math.abs(r.hands[0].acc - r.hands[1].acc) > 0.1) return PIANO_TIP[r.hands[0].acc < r.hands[1].acc ? 'R' : 'L'];
    return '';
  }

  function row(name, x, color, flag) {
    return '<li class="score-row' + (flag ? ' weak' : '') + '" style="--c:' + color + '">' +
      '<span class="score-name"><i></i>' + V.esc(name) + '</span>' +
      '<span class="score-bar"><span style="width:' + pct(x.acc) + '%"></span></span>' +
      '<span class="score-val">' + pct(x.acc) + '%</span>' +
      '<span class="score-note">' + (flag ? '<span class="lean" style="--c:var(--bronze)">trickiest part</span>' : leanNote(x)) + '</span></li>';
  }

  // The part of the song that went worst, if one clearly did.
  function weakestPart(r) {
    if (r.section != null || r.sections.length < 2) return null;
    var worst = null;
    r.sections.forEach(function (s) {
      if (s.total >= 4 && s.index != null && (!worst || s.acc < worst.acc)) worst = s;
    });
    return worst && worst.acc < 0.9 && r.acc - worst.acc >= 0.04 ? worst : null;
  }

  var DRUM_TIPS = {
    kick: 'Your kick was the trickiest drum. Say “boom” out loud each time the wide green bar lands.',
    snare: 'The snare needs a little more work. Count out loud and listen for where it lands.',
    hihat: 'Keep the hi-hat ticking like a clock, with small, relaxed taps from the wrist.',
    crash: 'Get your arm moving towards the crash one beat early, so you arrive on time.',
    ride: 'Keep the ride steady and even, with small, relaxed taps from the wrist.',
    tom1: 'Look at the next tom just before you hit it, so your stick knows where to go.',
    tom2: 'Look at the next tom just before you hit it, so your stick knows where to go.',
    tom3: 'Look at the next tom just before you hit it, so your stick knows where to go.'
  };

  // The same for the pads, by row.
  function padTip(lane) {
    var n = +lane.slice(1), name = V.LANE[lane].name.toLowerCase();
    if (n > 12) return 'The ' + name + ' was your trickiest pad. Keep that finger resting on it, so there’s no reaching to do.';
    return 'The ' + name + ' was your trickiest pad. Look at it a moment before you need it, and start moving early.';
  }

  // One thing to work on, chosen from whatever stood out most.
  // Loud and soft, or open and closed, when a lesson asks for them.
  var TOUCH = {
    loud: ['Loud notes', '#F97316', 'Your loud notes could be bigger. Lift the stick higher before you hit, and let it fall.', 'Your strong notes could be stronger. Let the weight of your arm drop into the keys.'],
    soft: ['Soft notes', '#38BDF8', 'Your soft notes came out strong. Start with the stick just above the drum, and barely lift it.', 'Your soft notes came out strong. Stay close to the keys and press them slowly.'],
    open: ['Open hi-hat', '#EAB308', 'Some open notes were still closed. Lift your foot a little earlier.'],
    closed: ['Closed hi-hat', '#A16207', 'Some closed notes were still open. Press the pedal right down, and get there early.']
  };
  var PAD_TOUCH = { loud: 'Your loud taps could be bigger. Lift your finger a little higher, and let it drop.', soft: 'Your soft taps came out strong. Start with your finger almost touching the pad.' };
  function touchRows(r) {
    return Object.keys(TOUCH).filter(function (k) { return r.touch && r.touch[k][1] >= 3; }).map(function (k) { return { id: k, acc: r.touch[k][0] / r.touch[k][1] }; });
  }

  function coachTip(r, weak, pads) {
    if (r.total < 8) return '';
    var rough = touchRows(r).sort(function (a, b) { return a.acc - b.acc; })[0];
    if (rough && rough.acc < 0.75) return (pads && PAD_TOUCH[rough.id]) || TOUCH[rough.id][r.hands ? 3 : 2] || TOUCH[rough.id][2];
    var m = r.medianOffset;
    if (weak && weak.acc < 0.75 && r.acc - weak.acc > 0.1) {
      return weak.name + ' was the trickiest part. Loop just that bit slowly until it feels easy, then play the whole song again.';
    }
    var own = r.hands ? pianoTip(r) : '';
    if (own) return own;
    var lanes = r.hands ? [] : r.lanes.filter(function (x) { return x.total >= 4; }).sort(function (a, b) { return a.acc - b.acc; });
    if (lanes.length > 1 && lanes[0].acc < 0.8 && lanes[1].acc - lanes[0].acc > 0.1) return pads ? padTip(lanes[0].lane) : DRUM_TIPS[lanes[0].lane];
    if (r.acc >= 0.92 && Math.abs(m) < 20) return 'Clean and steady all the way through. ' + (r.hands ? 'That is what makes a tune easy to listen to.' : 'That is how a drummer holds a band together.');
    if (r.hitsTimed >= 6 && m <= -25) return 'You were a little ahead of the beat. Breathe out, relax your shoulders and let each beat come to you.';
    if (r.hitsTimed >= 6 && m >= 25) return 'You were a little behind the beat. Listen for the click and aim to land right with it.';
    if (r.counts.miss / r.total > 0.08) return 'A few notes got away. Try it 10 BPM slower and keep your eyes on the line, not on your hands.';
    if (r.acc < 0.8) return 'You’re getting there. Loop it in Practice until the count feels steady, then have another go.';
    return 'Nice and even. To turn Goods into Perfects, listen to the click while you play.';
  }

  // Scores from this player's recent scored goes at this lesson, so they can see themselves improving.
  function trend(lessonId) {
    var goes = V.store.historyFor().filter(function (e) { return e.lesson === lessonId && e.mode === 'perform' && e.acc != null; }).slice(-8);
    if (goes.length < 2) return '';
    var first = goes[0].acc, last = goes[goes.length - 1].acc;
    var best = Math.max.apply(null, goes.slice(0, -1).map(function (e) { return e.acc; }));
    var note = last > best ? 'Your best yet.' : last >= first + 0.03 ? 'Up from ' + pct(first) + '% when you started.' : 'Keep going. Every go counts.';
    return '<section class="panel trend"><h2>Your last ' + goes.length + ' goes</h2><ol class="trend-bars">' +
      goes.map(function (e, i) {
        return '<li class="' + (i === goes.length - 1 ? 'now' : '') + '"><em>' + pct(e.acc) + '</em><span style="height:' + Math.round(6 + 64 * e.acc) + 'px"></span></li>';
      }).join('') + '</ol><p class="muted small">' + note + '</p></section>';
  }

  function report(r, weak) {
    var drums = r.lanes.filter(function (x) { return x.total > 0; });
    var html = '<div class="report">';
    if (r.hands) {
      if (r.hands.length > 1) {
        html += '<section class="panel"><h2>Each hand</h2><ul class="score-list">' + r.hands.map(function (x) { return row(V.HAND[x.hand].name, x, V.HAND[x.hand].color, false); }).join('') + '</ul></section>';
      }
      html += '<section class="panel"><h2>Each key</h2><ul class="score-list">' + drums.map(function (x) {
        // The same letter can turn up in two octaves, so say which is the low one.
        var low = x.lane < V.MIDDLE_C;
        return row((low ? 'Low ' : '') + V.noteName(x.lane), x, low ? V.HAND.L.color : V.HAND.R.color, false);
      }).join('') + '</ul></section>';
    } else if (drums.length) {
      html += '<section class="panel"><h2>Each ' + (/^p\d/.test(drums[0].lane) ? 'pad' : 'drum') + '</h2><ul class="score-list">' +
        drums.map(function (x) { return row(V.LANE[x.lane].name, x, V.LANE[x.lane].color, false); }).join('') + '</ul></section>';
    }
    var touch = touchRows(r);
    if (touch.length) {
      html += '<section class="panel"><h2>How you played it</h2><ul class="score-list wide">' + touch.map(function (x) {
        return row(TOUCH[x.id][0], { acc: x.acc, hitsTimed: 0 }, TOUCH[x.id][1], false);
      }).join('') + '</ul></section>';
    }
    if (r.section == null && r.sections.length > 1) {
      html += '<section class="panel"><h2>Each part of the song</h2><ul class="score-list">' +
        r.sections.filter(function (s) { return s.total > 0; }).map(function (s) { return row(s.name, s, '#E8B04B', weak === s); }).join('') + '</ul></section>';
    }
    return html + '</div>';
  }

  Screens.results = function (params) {
    var App = V.app, ui = V.ui, esc = V.esc;
    var root = document.getElementById('app');
    var l = V.lessonById(params.lessonId);
    var r = params.result;
    var piano = l.instrument === 'piano', pads = l.instrument === 'pads';
    var rec = params.rec || {};
    var next = V.nextLesson(l);
    var nextOpen = next && V.isUnlocked(next);
    var onePart = r.section != null ? l.song[r.section] : null;
    var weak = r.mode === 'perform' ? weakestPart(r) : null;
    var tip = r.mode === 'learn' ? '' : coachTip(r, weak, pads);
    var tipHtml = tip ? '<p class="coach"><strong>Coach tip.</strong> ' + esc(tip) + '</p>' : '';
    var slower = V.clamp(Math.round(Math.min(r.bpm, l.bpm) * 0.8 / 5) * 5, l.startBpm, l.bpm);
    if (l.audio) slower = V.songs.step(l, r.bpm, -1);
    var harder = r.stars > 0 ? (l.audio ? V.songs.harder(l) : l.jam ? V.jams.harder(l) : null) : null;     // the next beat up, for the same song
    function speed(bpm) { return V.speedText(l, bpm); }
    var news = params.news || { badges: [], weekly: [], goal: false }, newsHtml = V.rewards.newsHtml(news);
    var body = '';
    var actions = '';
    var BUTTONS = '<!--buttons-->';      // straight under the score, so nobody has to scroll to carry on

    if (r.mode === 'learn') {
      body = '<h1>You learned it</h1>' +
        '<p class="lede">You found every note. Now play it in time with the click.</p>' +
        (r.wrong ? '<p class="muted">You tried ' + r.wrong + ' other ' + (piano ? 'key' : pads ? 'pad' : 'drum') + (r.wrong === 1 ? '' : 's') + ' along the way. That’s how you learn ' + (piano ? 'the keys' : pads ? 'the pads' : 'the kit') + '.</p>' : '') + BUTTONS + newsHtml;
      actions = '<button class="btn primary big" data-play="practice"' + (l.song && l.practice != null ? ' data-section="' + l.practice + '"' : '') + '>Practice it</button>' +
        '<button class="btn" data-play="perform">Play for stars</button>';
    } else if (r.mode === 'practice') {
      var best = r.loops.reduce(function (m, x) { return Math.max(m, x.acc); }, 0);
      body = '<h1>Practice done</h1>' +
        '<div class="big-number">' + pct(r.acc) + '<span>%</span></div>' +
        '<p class="lede">' + (onePart ? 'You practised ' + esc(onePart.name) + '. ' : '') +
        (r.loops.length ? r.loops.length + ' loop' + (r.loops.length === 1 ? '' : 's') + ' played. Best loop ' + pct(best) + '%. ' : '') +
        (l.audio ? 'You played at ' + speed(r.bpm).toLowerCase() : 'You finished at ' + r.bpm + ' BPM') + (r.bpm > r.startBpm ? ', up from ' + r.startBpm : '') + '.</p>' +
        BUTTONS + newsHtml + tipHtml + report(r, null) +
        '<p class="muted">' + timingSentence(r) + '</p>';
      var keep = '<button class="btn" data-play="practice" data-bpm="' + r.bpm + '"' + (onePart ? ' data-section="' + r.section + '"' : '') + '>Keep practising' + (onePart ? ' this part' : '') + '</button>';
      actions = onePart
        ? '<button class="btn primary big" data-play="perform" data-bpm="' + r.bpm + '">Play the whole song for stars</button>' + keep
        : '<button class="btn primary big" data-play="perform" data-bpm="' + r.bpm + '">Play for stars at ' + speed(r.bpm).replace('Full', 'full') + '</button>' + keep;
    } else {
      var full = l.audio ? '' : ' (' + l.bpm + ' BPM)';
      var head = ['Nearly there', 'You’ve got it', piano ? 'Lovely playing' : 'Great groove', piano ? 'Beautifully played' : 'Rock solid'][r.stars];
      var sub = [
        'Try it a little slower, or use Learn slowly to lock in the pattern.',
        'Play it again to tighten it up. 80% earns two stars.',
        r.capped ? 'Play at full speed' + full + ' to earn the third star.' : 'So close. 92% earns three stars.',
        'That’s as good as it gets. Ready for the next one?'
      ][r.stars];
      if (r.stars === 2 && !r.capped && r.bpm < l.bpm) sub = 'So close. 92% at full speed' + full + ' earns three stars.';
      body = ui.stars(r.stars, 'huge') +
        '<h1>' + head + '</h1>' +
        '<div class="big-number">' + pct(r.acc) + '<span>%</span></div>' +
        '<p class="lede">' + sub + '</p>' +
        (rec.newStars > 0 && nextOpen && r.stars > 0 && next ? '<p class="unlock">New lesson unlocked: ' + esc(next.title) + '</p>' : '') +
        BUTTONS + newsHtml + tipHtml + report(r, weak) + trend(l.id) +
        '<details class="more detail"><summary>All the numbers</summary><dl class="breakdown">' +
        '<div><dt>Perfect</dt><dd>' + r.counts.perfect + '</dd></div>' +
        '<div><dt>Good</dt><dd>' + r.counts.good + '</dd></div>' +
        '<div><dt>Early or late</dt><dd>' + r.counts.ok + '</dd></div>' +
        '<div><dt>Missed</dt><dd>' + r.counts.miss + '</dd></div>' +
        '<div><dt>' + (piano ? 'Extra notes' + (r.gentle ? ' (a few are fine)' : '') : (pads ? 'Extra taps' : 'Extra hits') + (r.gentle ? ' (not counted)' : '')) + '</dt><dd>' + r.counts.extra + '</dd></div>' +
        (piano && r.holds.full + r.holds.short ? '<div><dt>Long notes held</dt><dd>' + r.holds.full + ' of ' + (r.holds.full + r.holds.short) + '</dd></div>' : '') +
        '<div><dt>Best run</dt><dd>' + r.maxCombo + '</dd></div>' +
        '</dl>' +
        '<p class="muted">' + timingSentence(r) + ' Played at ' + speed(r.bpm).replace('Full', 'full') + '.</p></details>';
      var faster = l.audio ? V.songs.step(l, r.bpm, 1) : Math.min(l.bpm, r.bpm + 5);
      var canNext = nextOpen && r.stars > 0;
      // The first button is the one we'd suggest: fix the tricky part, or move on.
      var lead = weak && r.stars < 3 ? 'part' : canNext ? 'next' : harder && r.stars >= 2 ? 'harder' : 'again';
      actions =
        (weak ? '<button class="btn' + (lead === 'part' ? ' primary big' : '') + '" data-play="practice" data-section="' + weak.index + '" data-bpm="' + slower + '">Practise this bit: ' + esc(weak.name) + '</button>' : '') +
        (canNext ? '<button class="btn' + (lead === 'next' ? ' primary big' : '') + '" data-next>Next lesson: ' + esc(next.title) + '</button>' : '') +
        (harder && r.stars >= 2 ? '<button class="btn' + (lead === 'harder' ? ' primary big' : '') + '" data-harder>Next ' + (piano ? 'part' : 'beat') + ': ' + esc(harder.levelName) + '</button>' : '') +
        '<button class="btn' + (lead === 'again' ? ' primary big' : '') + '" data-play="perform" data-bpm="' + r.bpm + '">Play again</button>' +
        (r.bpm < l.bpm && r.stars >= 2 ? '<button class="btn" data-play="perform" data-bpm="' + faster + '">Try at ' + speed(faster).replace('Full', 'full') + '</button>' : '') +
        (r.stars < 2 && !weak ? '<button class="btn" data-play="practice" data-bpm="' + Math.max(l.startBpm - 10, Math.min(r.bpm, l.startBpm)) + '"' +
          (l.song && l.practice != null ? ' data-section="' + l.practice + '"' : '') + '>Practice it</button>' : '');
    }

    root.innerHTML = ui.header() +
      '<main class="wrap results" style="--wc:' + l.world.color + '">' +
      '<p class="muted results-lesson">' + esc(l.title) + (l.audio || l.jam ? ', ' + esc(l.levelName) : '') + '</p>' +
      body.replace(BUTTONS, function () { return '<div class="actions">' + actions + '<button class="btn ghost" data-back>Back to ' + (l.audio || l.jam ? 'the song' : 'lesson') + '</button></div>'; }) +
      '</main>';

    ui.bindGo(root);
    // Something to see and hear for a new star, a badge or a finished goal.
    if (r.mode === 'perform' && r.stars > 0 && r.section == null) V.audio.chime(r.stars);
    else if (news.badges.length || news.goal) V.audio.chime(2);
    if (rec.newStars > 0 || news.badges.length || news.goal) V.celebrate(r.stars === 3 ? 140 : 80);
    V.$$('[data-play]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        V.audio.ensure();
        App.go('play', {
          lessonId: l.id, mode: b.dataset.play, bpm: +(b.dataset.bpm || r.bpm),
          section: b.dataset.section != null ? +b.dataset.section : null,
          hand: r.hand && (b.dataset.play === 'practice' || b.dataset.play === 'learn') ? r.hand : null
        });
      });
    });
    var up = V.$('[data-harder]', root);
    if (up) up.addEventListener('click', function () { App.go('lesson', { id: harder.id }); });
    var n = V.$('[data-next]', root);
    if (n) n.addEventListener('click', function () { App.go('lesson', { id: next.id }); });
    V.$('[data-back]', root).addEventListener('click', function () { App.go('lesson', { id: l.id, section: r.section, hand: r.hand }); });
  };
})(window.V);
