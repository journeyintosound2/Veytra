'use strict';
/* My progress: how much this player has practised, and how each lesson is going. */
(function (V) {
  var Screens = V.screens = V.screens || {};
  var MODE = { learn: 'Learn slowly', practice: 'Practice', perform: 'Play for stars', free: 'Free play' };

  function when(t) {
    var d = new Date(t), now = new Date();
    var days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    var time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    if (days === 0) return 'Today, ' + time;
    if (days === 1) return 'Yesterday, ' + time;
    return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  }

  Screens.progress = function () {
    var App = V.app, ui = V.ui, esc = V.esc;
    var root = document.getElementById('app');
    var p = V.store.active();
    if (!p) return App.go('profiles');
    var hist = V.store.historyFor();
    var days = V.store.days(14);
    var maxMins = Math.max(10, Math.max.apply(null, days.map(function (d) { return d.mins; })));
    var week = days.slice(7).reduce(function (t, d) { return t + d.mins; }, 0);
    var log = V.store.rewardsFor().log;
    var allSecs = Math.max(hist.reduce(function (t, e) { return t + (e.secs || 0); }, 0), Object.keys(log).reduce(function (t, k) { return t + log[k]; }, 0));
    var activeDays = days.filter(function (d) { return d.goes; }).length;
    var lessons = V.courseLessons(V.instrument());
    var totalStars = V.store.totalStars(null, V.instrument()), maxStars = lessons.length * 3;
    var played = lessons.filter(function (l) { var lp = V.store.lessonProgress(l.id); return lp && lp.plays; });

    root.innerHTML = ui.header() +
      '<main class="wrap progress-page">' +
      '<button class="back" data-go="home">All lessons</button>' +
      '<h1>' + esc(p.name) + '’s progress</h1>' +
      '<dl class="stat-row">' +
      '<div><dt>Last 7 days</dt><dd>' + week + '<span> min</span></dd></div>' +
      '<div><dt>All practice</dt><dd>' + (allSecs >= 3600 ? (Math.round(allSecs / 360) / 10) + '<span> hours</span>' : Math.round(allSecs / 60) + '<span> min</span>') + '</dd></div>' +
      '<div><dt>' + { drums: 'Drum', piano: 'Piano', pads: 'Pad' }[V.instrument()] + ' stars</dt><dd>' + totalStars + '<span> of ' + maxStars + '</span></dd></div>' +
      '<div><dt>Days practised</dt><dd>' + activeDays + '<span> of the last 14</span></dd></div>' +
      '</dl>' +
      '<section class="panel goal-panel"><div><h2>Daily goal</h2><p class="muted">Short and often beats one long go. Change it whenever you like.</p></div>' +
      '<fieldset class="seg"><legend class="sr-only">Minutes a day</legend><div class="seg-opts">' + [3, 5, 10, 15, 20].map(function (m) {
        return '<label><input type="radio" name="goal" value="' + m + '"' + (V.rewards.today().goal === m ? ' checked' : '') + '><span>' + m + ' min</span></label>';
      }).join('') + '</div></fieldset></section>' +
      V.rewards.badgesHtml() +
      '<section class="panel"><h2>The last two weeks</h2>' +
      '<ol class="day-bars">' + days.map(function (d, i) {
        var label = d.date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
        return '<li class="' + (d.goes ? 'on' : '') + (i === 13 ? ' today' : '') + '" title="' + d.mins + ' minutes">' +
          '<em>' + (d.mins || '') + '</em><span style="height:' + Math.round(6 + 90 * d.mins / maxMins) + 'px"></span><b>' + label + '</b></li>';
      }).join('') + '</ol>' +
      '<p class="muted small">Minutes practised each day. Today is on the right.</p></section>' +
      '<div class="progress-grid">' +
      '<section class="panel"><h2>Lessons</h2>' +
      (played.length ? '<ul class="lesson-rows">' + played.map(function (l) {
        var lp = V.store.lessonProgress(l.id);
        return '<li><button class="lesson-row" data-lesson="' + l.id + '" style="--wc:' + l.world.color + '">' +
          '<span class="lr-title">' + esc(l.title) + '</span>' + ui.stars(lp.stars, 'small') +
          '<span class="muted small">' + (lp.best ? 'Best ' + Math.round(lp.best * 100) + '%' + (lp.bestBpm ? ' at ' + lp.bestBpm + ' BPM' : '') + ', ' : '') +
          lp.plays + ' go' + (lp.plays === 1 ? '' : 'es') + '</span></button></li>';
      }).join('') + '</ul>' : '<p class="muted">Nothing played yet. Your lessons will show up here.</p>') +
      '</section>' +
      '<section class="panel"><h2>Recent practice</h2>' +
      (hist.length ? '<ul class="history">' + hist.slice(-12).reverse().map(function (e) {
        var l = V.lessonById(e.lesson);
        if (!l) return '';
        var part = e.section != null && l.song && l.song[e.section] ? ', ' + l.song[e.section].name : '';
        return '<li><span class="h-main"><strong>' + esc(l.title) + ((l.audio || l.jam) && !l.free ? ', ' + esc(l.levelName) : '') + '</strong><span class="muted small">' + esc(when(e.t)) + ' · ' + MODE[e.mode] + esc(part) + ' · ' + V.speedText(l, e.bpm) + '</span></span>' +
          '<span class="h-score">' + (e.mode === 'perform' ? ui.stars(e.stars, 'small') : '') + (e.acc == null ? '<span class="muted small">' + (e.mode === 'free' ? 'jammed' : 'learned') + '</span>' : '<b>' + Math.round(e.acc * 100) + '%</b>') + '</span></li>';
      }).join('') + '</ul>' : '<p class="muted">Every go you have is listed here, with your score.</p>') +
      '</section></div>' +
      '</main>';

    ui.bindGo(root);
    V.$$('input[name=goal]', root).forEach(function (i) { i.addEventListener('change', function () { V.rewards.setGoal(+i.value); ui.toast('Goal set to ' + i.value + ' minutes a day.'); }); });
    V.$$('[data-lesson]', root).forEach(function (b) {
      b.addEventListener('click', function () { App.go('lesson', { id: b.dataset.lesson }); });
    });
  };
})(window.V);
