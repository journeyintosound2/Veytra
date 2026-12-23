'use strict';
/*
 * Reasons to come back: a short daily goal, a practice run, three challenges a week, and badges.
 *
 * The rules are kind on purpose. A day or two off never breaks a run, nothing is ever taken away,
 * and no message tells anyone they have missed out.
 */
(function (V) {
  var DAY = 86400000;
  var REST_DAYS = 2;       // days off that a run can have in a row and still carry on
  var esc = V.esc;

  // Midday, so a clock change can't push a date on to the day before or after.
  function noon(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); }
  function fromIso(k) { var p = k.split('-'); return new Date(+p[0], p[1] - 1, +p[2], 12); }
  function gapDays(a, b) { return Math.round((b - a) / DAY); }
  function monday(d) { d = noon(d); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  /* ---------- the numbers behind it all ---------- */
  // Practice days in a row, allowing for rest days. {now, best, alive}
  function runs(log) {
    var days = Object.keys(log).filter(function (k) { return log[k] > 0; }).sort().map(fromIso);
    var best = 0, n = 0, comeback = false;
    days.forEach(function (d, i) {
      var gap = i ? gapDays(days[i - 1], d) : 1;
      if (gap > 7) comeback = true;
      n = i && gap <= REST_DAYS + 1 ? n + 1 : 1;
      best = Math.max(best, n);
    });
    var alive = days.length > 0 && gapDays(days[days.length - 1], noon(new Date())) <= REST_DAYS + 1;
    return { now: alive ? n : 0, best: best, days: days.length, comeback: comeback };
  }

  function stats() {
    var S = V.store, r = S.rewardsFor(), all = S.progress[S.activeId] || {}, hist = S.historyFor();
    var secs = Object.keys(r.log).reduce(function (t, k) { return t + r.log[k]; }, 0);
    var s = { run: runs(r.log), mins: Math.floor(secs / 60), stars: S.totalStars(), full: 0, plays: 0, tries: 0, learned: 0, own: 0, jams: {}, both: {}, loops: S.loopsFor().length, combo: 0, best: 0, better: 0 };
    Object.keys(all).forEach(function (id) {
      var p = all[id];
      s.plays += p.plays || 0;
      s.tries = Math.max(s.tries, p.plays || 0);
      s.best = Math.max(s.best, p.best || 0);
      if (p.stars === 3) s.full++;
      if (p.learned) s.learned++;
      if (/^song-/.test(id) && p.plays) s.own++;
      var jam = /^jam-([a-z]+)-/.exec(id);
      if (jam && p.stars) s.jams[jam[1]] = true;
      var l = V.lessonById(id);
      if (l && p.plays) s.both[l.instrument || 'drums'] = true;
    });
    var first = {};
    hist.forEach(function (e) {
      s.combo = Math.max(s.combo, e.run || 0);
      if (e.mode !== 'perform' || e.acc == null) return;
      if (first[e.lesson] == null) first[e.lesson] = e.acc;
      s.better = Math.max(s.better, e.acc - first[e.lesson]);
    });
    s.weekly = Object.keys(r.weekly).length;
    return s;
  }

  /* ---------- badges ---------- */
  // Each has a number to reach, so a badge that isn't earned yet can say how close it is.
  var BADGES = [
    { id: 'first-go', name: 'First sounds', how: 'Finish anything at all', icon: 'spark', color: '#FFD23F', need: 1, at: function (s) { return s.plays; } },
    { id: 'first-star', name: 'First star', how: 'Earn a star', icon: 'star', color: '#FFD23F', need: 1, at: function (s) { return s.stars; } },
    { id: 'slow', name: 'Slow and smart', how: 'Finish Learn slowly in 5 lessons', icon: 'clock', color: '#2ED3B7', need: 5, at: function (s) { return s.learned; } },
    { id: 'full-house', name: 'Three stars', how: 'Earn all three stars on something', icon: 'stars', color: '#FF9F1C', need: 1, at: function (s) { return s.full; } },
    { id: 'stars-10', name: '10 stars', how: 'Earn 10 lesson stars', icon: 'star', color: '#FF9F1C', need: 10, at: function (s) { return s.stars; } },
    { id: 'stars-25', name: '25 stars', how: 'Earn 25 lesson stars', icon: 'star', color: '#FF4F79', need: 25, at: function (s) { return s.stars; } },
    { id: 'stars-50', name: '50 stars', how: 'Earn 50 lesson stars', icon: 'star', color: '#A06BFF', need: 50, at: function (s) { return s.stars; } },
    { id: 'stars-100', name: '100 stars', how: 'Earn 100 lesson stars', icon: 'trophy', color: '#4E7BFF', need: 100, at: function (s) { return s.stars; } },
    { id: 'run-3', name: 'Warming up', how: 'Reach a 3-day practice run', icon: 'flame', color: '#FFD23F', need: 3, at: function (s) { return s.run.best; } },
    { id: 'run-7', name: 'On fire', how: 'Reach a 7-day practice run', icon: 'flame', color: '#FF9F1C', need: 7, at: function (s) { return s.run.best; } },
    { id: 'run-20', name: 'Unstoppable', how: 'Reach a 20-day practice run', icon: 'flame', color: '#FF4F79', need: 20, at: function (s) { return s.run.best; } },
    { id: 'hour', name: 'One hour in', how: 'Play for an hour in total', icon: 'clock', color: '#3EC6FF', need: 60, unit: 'min', at: function (s) { return s.mins; } },
    { id: 'five-hours', name: 'Five hours in', how: 'Play for five hours in total', icon: 'clock', color: '#4E7BFF', need: 300, unit: 'min', at: function (s) { return s.mins; } },
    { id: 'row-25', name: '25 in a row', how: 'Hit 25 notes in a row', icon: 'chain', color: '#3EC6FF', need: 25, at: function (s) { return s.combo; } },
    { id: 'row-100', name: '100 in a row', how: 'Hit 100 notes in a row', icon: 'chain', color: '#A06BFF', need: 100, at: function (s) { return s.combo; } },
    { id: 'sharp', name: 'Spot on', how: 'Score 97% or better', icon: 'target', color: '#FF4F79', need: 97, unit: '%', at: function (s) { return Math.floor(s.best * 100); } },
    { id: 'better', name: 'Look how far', how: 'Beat your first score on something by 20 points', icon: 'climb', color: '#2ED3B7', need: 20, unit: 'points', at: function (s) { return Math.floor(s.better * 100 + 0.001); } },
    { id: 'try-again', name: 'Never give up', how: 'Play the same thing 8 times', icon: 'loop', color: '#A06BFF', need: 8, at: function (s) { return s.tries; } },
    { id: 'comeback', name: 'Welcome back', how: 'Pick it up again after a long break', icon: 'heart', color: '#FF4F79', need: 1, at: function (s) { return s.run.comeback ? 1 : 0; } },
    { id: 'jams', name: 'In the band', how: 'Earn a star on 3 jam songs', icon: 'note', color: '#F472B6', need: 3, at: function (s) { return Object.keys(s.jams).length; } },
    { id: 'own-song', name: 'My kind of music', how: 'Play along with a song of your own', icon: 'note', color: '#FFD23F', need: 1, at: function (s) { return s.own; } },
    { id: 'both', name: 'Two instruments', how: 'Play something on two of the drums, piano and pads', icon: 'keys', color: '#2ED3B7', need: 2, at: function (s) { return Object.keys(s.both).length; } },
    { id: 'loop-maker', name: 'Beat maker', how: 'Save a loop in the Pad studio', icon: 'loop', color: '#A06BFF', need: 1, at: function (s) { return s.loops; } },
    { id: 'weekly-3', name: 'Challenger', how: 'Finish 3 weekly challenges', icon: 'flag', color: '#FF9F1C', need: 3, at: function (s) { return s.weekly; } },
    { id: 'weekly-12', name: 'Champion', how: 'Finish 12 weekly challenges', icon: 'trophy', color: '#FFD23F', need: 12, at: function (s) { return s.weekly; } }
  ];
  // And one for finishing each group of lessons, on the instrument being played.
  function worldBadges(instrument) {
    return V.COURSES[instrument].worlds.filter(V.worldOpen).map(function (w) {
      return {
        id: 'world-' + w.id, name: w.title, how: 'Earn a star on every lesson in ' + w.title, icon: 'medal', color: w.color, need: w.lessons.length, world: true,
        at: function () { return w.lessons.filter(function (l) { var p = V.store.lessonProgress(l.id); return p && p.stars > 0; }).length; }
      };
    });
  }
  function allBadges() { return V.INSTRUMENTS.reduce(function (all, i) { return all.concat(worldBadges(i)); }, BADGES); }

  var ICONS = {
    spark: '<path d="M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z"/>',
    star: '<path d="M12 2.6l2.85 6.05 6.6.78-4.88 4.5 1.3 6.52L12 17.2l-5.87 3.25 1.3-6.52-4.88-4.5 6.6-.78z"/>',
    stars: '<path d="M12 2l1.9 4 4.4.5-3.2 3 .8 4.3L12 11.700l-3.900 2.100.800-4.300-3.200-3 4.400-.500zM5 14l1.200 2.500 2.800.300-2 1.900.500 2.700L5 20.100l-2.500 1.300.500-2.700-2-1.900 2.800-.300zM19 14l1.200 2.500 2.800.300-2 1.900.500 2.700-2.500-1.300-2.500 1.300.500-2.700-2-1.900 2.800-.300z"/>',
    flame: '<path d="M12.500 1.500c.600 4 5.900 6.200 5.900 12.200a6.400 6.400 0 0 1-12.800 0c0-2.900 1.500-4.700 2.700-6.200.300 1.500.900 2.400 1.900 2.900-.300-3.600.600-6.700 2.300-8.900z"/>',
    clock: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1.300 4.500v6l4.800 3 1.300-2.100-3.500-2.200V6.500z"/>',
    chain: '<path d="M5 8.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zm14 0a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/>',
    target: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 3.200a6.800 6.800 0 1 0 0 13.600 6.800 6.800 0 0 0 0-13.600zM12 8.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7z"/>',
    climb: '<path d="M3 17h4v4H3zM10 12h4v9h-4zM17 6h4v15h-4zM3 11l8-8 1.700 1.700-8 8z"/>',
    loop: '<path d="M12 4a8 8 0 0 1 7.400 5H22l-4 5.500L14 9h2.500A5.200 5.200 0 1 0 17 14.500l2.500 1.300A8 8 0 1 1 12 4z"/>',
    heart: '<path d="M12 21S2.500 15 2.500 8.500A5.300 5.300 0 0 1 12 5.300a5.300 5.300 0 0 1 9.500 3.200C21.500 15 12 21 12 21z"/>',
    note: '<path d="M9 17.500V5l12-3v13.500a3.400 3.400 0 1 1-2.600-3.300V6.500l-6.800 1.700v9.300A3.400 3.400 0 1 1 9 14.300z"/>',
    keys: '<path fill-rule="evenodd" d="M3 4h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm4 0v8h3V4zm7 0v8h3V4z"/>',
    flag: '<path d="M5 2h2.500v1.500H20L17 8.500l3 5H7.500V22H5z"/>',
    trophy: '<path d="M7 2h10v2h4v3.500a4.500 4.500 0 0 1-4.400 4.500 5 5 0 0 1-3.300 2.800V18H17v3H7v-3h3.700v-3.200A5 5 0 0 1 7.400 12 4.500 4.500 0 0 1 3 7.500V4h4zm0 4H5v1.500A2.500 2.500 0 0 0 7 10zm10 0v4a2.500 2.500 0 0 0 2-2.500V6z"/>',
    medal: '<path d="M7 1h4l1 4 1-4h4l-2.600 7.200a7 7 0 1 1-4.800 0zm5 9.500l-1.300 2.700-3 .400 2.200 2.100-.500 2.900 2.600-1.400 2.600 1.400-.500-2.900 2.200-2.100-3-.400z"/>',
    tick: '<path d="M4 12.500l5 5L20.500 6" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">' + ICONS[name] + '</svg>'; }

  function badgeHtml(b, earned, have) {
    var left = Math.min(have, b.need);
    return '<li class="badge' + (earned ? ' got' : '') + '" style="--c:' + b.color + '"><span class="badge-disc">' + icon(b.icon) + '</span>' +
      '<strong>' + esc(b.name) + '</strong><span class="muted small">' + esc(b.how) + '</span>' +
      (earned ? '' : b.need > 1 ? '<span class="badge-bar" role="img" aria-label="' + left + ' of ' + b.need + '"><i style="width:' + Math.round(100 * left / b.need) + '%"></i></span><em>' + left + ' of ' + b.need + (b.unit === '%' ? '%' : b.unit ? ' ' + b.unit : '') + '</em>' : '') + '</li>';
  }

  /* ---------- this week's challenges ---------- */
  // One is picked from each list, so every week has something steady, something to earn and something to explore.
  var POOL = [
    [
      { id: 'days', need: 3, text: 'Practise on 3 different days', at: function (w) { return w.days; } },
      { id: 'minutes', need: 15, unit: 'min', text: 'Play for 15 minutes', at: function (w) { return w.mins; } },
      { id: 'loops', need: 12, text: 'Play 12 loops in Practice', at: function (w) { return w.loops; } },
      { id: 'goals', need: 2, text: 'Reach your daily goal twice', at: function (w) { return w.goals; } }
    ],
    [
      { id: 'newstars', need: 4, text: 'Earn 4 new stars', at: function (w) { return w.gain; } },
      { id: 'combo', need: 20, text: 'Hit 20 notes in a row', at: function (w) { return w.run; } },
      { id: 'ninety', need: 1, text: 'Score 90% or better once', at: function (w) { return w.ninety; } },
      { id: 'threestar', need: 1, text: 'Finish something with three stars', at: function (w) { return w.three; } }
    ],
    [
      { id: 'songs', need: 2, text: 'Play a whole song for stars, twice', at: function (w) { return w.songs; } },
      { id: 'slowly', need: 2, text: 'Use Learn slowly twice', at: function (w) { return w.learn; } },
      { id: 'again', need: 2, text: 'Go back and replay 2 lessons you’ve already starred', at: function (w) { return w.again; } },
      { id: 'jam', need: 1, text: 'Play a jam song, or jam in the Pad studio', at: function (w) { return w.jam; } }
    ]
  ];
  function week() {
    var start = monday(new Date()), key = V.store.isoDay(start), from = start.getTime() - DAY / 2, r = V.store.rewardsFor();
    var w = { days: 0, mins: 0, goals: 0, loops: 0, gain: 0, run: 0, ninety: 0, three: 0, songs: 0, learn: 0, again: 0, jam: 0 }, secs = 0, again = {};
    var dots = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12), got = r.log[V.store.isoDay(d)] || 0;
      if (got > 0) w.days++;
      if (got >= r.goal * 60) w.goals++;
      secs += got;
      dots.push({ name: 'MTWTFSS'.charAt(i), secs: got, met: got >= r.goal * 60, today: V.store.isoDay(d) === V.store.isoDay(new Date()) });
    }
    w.mins = Math.floor(secs / 60);
    V.store.historyFor().forEach(function (e) {
      if (e.t < from) return;
      w.loops += e.loops || 0;
      w.gain += e.gain || 0;
      w.run = Math.max(w.run, e.run || 0);
      if (e.mode === 'learn') w.learn++;
      if (/^jam-|^pads-studio$/.test(e.lesson)) w.jam++;
      if (e.mode !== 'perform') return;
      if (e.acc >= 0.9) w.ninety++;
      if (e.stars === 3) w.three++;
      var l = V.lessonById(e.lesson), p = V.store.lessonProgress(e.lesson);
      if (/^(jam|song)-/.test(e.lesson) || (l && l.song)) w.songs++;
      if (e.stars && !e.gain && p && p.stars) again[e.lesson] = true;
    });
    w.again = Object.keys(again).length;
    var n = Math.round(start.getTime() / DAY / 7);
    return {
      key: key, days: dots, mins: w.mins,
      list: POOL.map(function (set, i) {
        // Three lists stepping at different rates, so the same trio doesn't come round every month.
        var c = set[(n * [1, 3, 1][i] + Math.floor(n / 4) * [0, 1, 2][i]) % set.length], have = Math.min(c.need, c.at(w));
        return { id: c.id, text: c.text, need: c.need, unit: c.unit, have: have, done: have >= c.need || !!r.weekly[key + ' ' + c.id] };
      })
    };
  }

  /* ---------- pictures for the screens ---------- */
  function ring(part, inside, cls) {
    var len = 2 * Math.PI * 42, full = part >= 1;
    return '<div class="ring ' + (cls || '') + (full ? ' full' : '') + '"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/>' +
      (part > 0 ? '<circle class="ring-on" cx="50" cy="50" r="42" stroke-dasharray="' + (len * Math.min(1, part)).toFixed(1) + ' ' + len.toFixed(1) + '"/>' : '') + '</svg><div>' + inside + '</div></div>';
  }
  function minsText(secs) { return secs > 0 && secs < 60 ? '<b>&lt;1</b>' : '<b>' + Math.floor(secs / 60) + '</b>'; }
  function runText(run) {
    if (run.now >= 2) return '<strong>' + run.now + '-day run.</strong> A day or two off won’t break it.';
    if (run.now === 1) return 'Play again tomorrow, or the day after, to start a run.';
    return run.days ? 'Good to see you. Any practice today starts a new run.' : 'A few minutes a day is plenty.';
  }

  var R = V.rewards = {
    BADGES: BADGES,
    icon: icon,
    today: function () {
      var r = V.store.rewardsFor(), secs = r.log[V.store.isoDay(new Date())] || 0;
      return { secs: secs, goal: r.goal, met: secs >= r.goal * 60 };
    },
    run: function () { return runs(V.store.rewardsFor().log); },
    week: week,
    setGoal: function (mins) {
      var r = V.store.rewardsFor();
      r.goal = mins;
      V.store.saveRewards();
    },

    // Call after a go has been recorded. Saves anything newly earned and returns it:
    // {badges: [...], goal: true if today's goal was just met, weekly: [...]}
    check: function () {
      if (!V.store.activeId) return { badges: [], goal: false, weekly: [] };
      var r = V.store.rewardsFor(), quiet = !!r.isNew && V.store.historyFor().length > 1;
      delete r.isNew;
      var out = { badges: [], goal: false, weekly: [] }, now = Date.now(), t = this.today(), wk = week();
      if (t.met && r.goalDay !== V.store.isoDay(new Date())) { r.goalDay = V.store.isoDay(new Date()); out.goal = true; }
      wk.list.forEach(function (c) {
        if (c.done && !r.weekly[wk.key + ' ' + c.id]) { r.weekly[wk.key + ' ' + c.id] = now; out.weekly.push(c); }
      });
      var s = stats();
      allBadges().forEach(function (b) {
        if (r.badges[b.id] || b.at(s) < b.need) return;
        r.badges[b.id] = now;
        out.badges.push(b);
      });
      V.store.saveRewards();
      // Someone who was playing before badges existed gets theirs without a parade.
      return quiet ? { badges: [], goal: out.goal, weekly: [] } : out;
    },

    // The card on the home screen.
    todayHtml: function () {
      var t = this.today(), wk = week();
      return '<section class="today panel"><h2>Today</h2><div class="today-top">' +
        ring(t.secs / (t.goal * 60), minsText(t.secs) + '<span>of ' + t.goal + ' min</span>') +
        '<div><p class="today-msg">' + (t.met ? '<strong>Goal done.</strong> Anything more is a bonus.' : t.secs > 0 ? 'Nice start. ' + plural(Math.max(1, Math.ceil(t.goal - t.secs / 60)), 'minute') + ' to go.' : 'Play for ' + t.goal + ' minutes.') + '</p>' +
        '<p class="muted small">' + runText(this.run()) + '</p></div></div>' +
        '<ol class="week-dots" aria-label="Days practised this week">' + wk.days.map(function (d) {
          return '<li class="' + (d.secs ? 'on' : '') + (d.met ? ' met' : '') + (d.today ? ' today' : '') + '"><i>' + (d.met ? icon('tick') : '') + '</i><b>' + d.name + '</b></li>';
        }).join('') + '</ol></section>';
    },
    challengesHtml: function () {
      return '<section class="panel challenges"><h2>This week’s challenges</h2><ul>' + week().list.map(function (c) {
        return '<li class="' + (c.done ? 'done' : '') + '"><span class="ch-ico">' + icon(c.done ? 'tick' : 'flag') + '</span><div><strong>' + esc(c.text) + '</strong>' +
          '<span class="ch-bar" role="img" aria-label="' + c.have + ' of ' + c.need + '"><i style="width:' + Math.round(100 * (c.done ? 1 : c.have / c.need)) + '%"></i></span></div>' +
          '<em>' + (c.done ? 'Done' : c.have + ' of ' + c.need + (c.unit ? ' ' + c.unit : '')) + '</em></li>';
      }).join('') + '</ul></section>';
    },
    // Every badge, for the progress page. The other instruments' lesson badges only show once earned.
    badgesHtml: function () {
      var r = V.store.rewardsFor(), s = stats(), mine = V.instrument();
      var list = V.INSTRUMENTS.reduce(function (all, i) { return all.concat(worldBadges(i).filter(function (b) { return i === mine || r.badges[b.id]; })); }, BADGES);
      var got = list.filter(function (b) { return r.badges[b.id]; }), rest = list.filter(function (b) { return !r.badges[b.id]; });
      got.sort(function (a, b) { return r.badges[b.id] - r.badges[a.id]; });
      rest.sort(function (a, b) { return b.at(s) / b.need - a.at(s) / a.need; });
      return '<section class="panel badges-panel"><h2>Badges <span class="count-tag">' + got.length + ' of ' + list.length + '</span></h2>' +
        (got.length ? '<ul class="badges">' + got.map(function (b) { return badgeHtml(b, true, b.need); }).join('') + '</ul>' : '<p class="muted">Your first one is waiting. Play any lesson to the end.</p>') +
        '<h3 class="sub">Nearly there</h3><ul class="badges">' + rest.slice(0, 4).map(function (b) { return badgeHtml(b, false, b.at(s)); }).join('') + '</ul>' +
        (rest.length > 4 ? '<details class="more"><summary>See the other ' + (rest.length - 4) + '</summary><ul class="badges">' + rest.slice(4).map(function (b) { return badgeHtml(b, false, b.at(s)); }).join('') + '</ul></details>' : '') + '</section>';
    },
    // What a go has just earned, for the results screen.
    newsHtml: function (news) {
      var t = this.today(), html = '';
      // A first go can earn a handful at once. Show two properly rather than a wall of them.
      var show = news.badges.length > 3 ? 2 : 3, rest = news.badges.length - show;
      news.badges.slice(0, show).forEach(function (b) {
        html += '<li class="news-badge" style="--c:' + b.color + '"><span class="badge-disc">' + icon(b.icon) + '</span><div><em>New badge</em><strong>' + esc(b.name) + '</strong><span>' + esc(b.how) + '</span></div></li>';
      });
      news.weekly.forEach(function (c) {
        html += '<li class="news-badge" style="--c:#FF9F1C"><span class="badge-disc">' + icon('flag') + '</span><div><em>Challenge done</em><strong>' + esc(c.text) + '</strong></div></li>';
      });
      return '<section class="news">' + (html ? '<ul>' + html + '</ul>' : '') +
        (rest > 0 ? '<p><button class="link" data-go="progress">And ' + plural(rest, 'more new badge') + '. See them all</button></p>' : '') +
        '<div class="news-today">' + ring(t.secs / (t.goal * 60), t.met ? icon('tick') : minsText(t.secs), 'mini') + '<p>' +
        (news.goal ? '<strong>That’s today’s goal done.</strong> See you next time, or keep going if you’re having fun.' : t.met ? '<strong>Today’s goal is done.</strong> This is all bonus.' : t.secs < 60 ? 'Less than a minute played so far today.' : '<strong>' + Math.floor(t.secs / 60) + ' of ' + t.goal + ' minutes</strong> played today.') + '</p></div></section>';
    }
  };

  /* ---------- a small celebration ---------- */
  var COLORS = ['#FFD23F', '#FF4F79', '#3EC6FF', '#2ED3B7', '#A06BFF', '#FF9F1C'];
  V.celebrate = function (pieces) {
    if (V.simpleFx() || !pieces) return;
    var cv = document.createElement('canvas'), c = cv.getContext('2d'), w = cv.width = innerWidth, h = cv.height = innerHeight, t0 = performance.now(), bits = [];
    cv.className = 'confetti';
    cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    for (var i = 0; i < pieces; i++) {
      var side = i % 2 ? 1 : -1;
      bits.push({ x: w / 2 + side * w * 0.32, y: h * 0.45, vx: -side * (60 + Math.random() * 420), vy: -260 - Math.random() * 420, s: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, c: COLORS[i % COLORS.length] });
    }
    (function frame(now) {
      var t = (now - t0) / 1000;
      if (t > 2.4 || !cv.isConnected) { cv.remove(); return; }
      c.clearRect(0, 0, w, h);
      c.globalAlpha = Math.min(1, (2.4 - t) / 0.6);
      bits.forEach(function (b) {
        c.save();
        c.translate(b.x + b.vx * t * (1 - t * 0.16), b.y + b.vy * t + 480 * t * t);
        c.rotate(b.r + b.vr * t);
        c.fillStyle = b.c;
        c.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
        c.restore();
      });
      requestAnimationFrame(frame);
    })(t0);
  };
})(window.V);
