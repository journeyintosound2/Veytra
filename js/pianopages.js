'use strict';
/* The piano's own screens: choosing an instrument, connecting the piano, and the pictures on lesson pages. */
(function (V) {
  var Screens = V.screens = V.screens || {}, esc = V.esc;
  var DRIVER = 'https://usa.yamaha.com/support/updates/usb-midi-driver-for-mac.html';

  /* ---------- pictures ---------- */
  // opts: { lo, hi, marks: {note: {color, label}}, names (letters on the white keys), w, h }
  function keyboardSvg(opts) {
    var w = opts.w || 560, h = opts.h || 130, keys = V.keyLayout({ lo: opts.lo, hi: opts.hi }, 0, w), marks = opts.marks || {};
    var white = '', black = '';
    Object.keys(keys).forEach(function (n) {
      var k = keys[n], m = marks[n], kh = k.black ? h * 0.6 : h, r = Math.min(13, k.w * 0.4);
      var s = '<g data-key="' + n + '" class="pk' + (k.black ? ' bk' : '') + (m ? ' in' : '') + '"' + (m ? ' style="--c:' + m.color + '"' : '') + '>' +
        '<rect x="' + (k.x + 0.75).toFixed(1) + '" y="0" width="' + (k.w - 1.5).toFixed(1) + '" height="' + kh + '" rx="' + Math.min(4, k.w * 0.15).toFixed(1) + '"/>' +
        (m && m.label ? '<circle cx="' + (k.x + k.w / 2).toFixed(1) + '" cy="' + (kh - (k.black ? 16 : opts.names ? 42 : 18)) + '" r="' + r.toFixed(1) + '"/><text class="finger" x="' + (k.x + k.w / 2).toFixed(1) + '" y="' + (kh - (k.black ? 16 : opts.names ? 42 : 18) + 4.5) + '">' + esc(m.label) + '</text>' : '') +
        (opts.names && !k.black ? '<text x="' + (k.x + k.w / 2).toFixed(1) + '" y="' + (h - 10) + '">' + V.noteName(+n) + '</text>' : '') + '</g>';
      if (k.black) black += s; else white += s;
    });
    return '<svg class="piano-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(opts.alt || 'Piano keys') + '">' + white + black + '</svg>';
  }
  function marksFor(l) {
    var marks = {};
    V.lessonBars(l).forEach(function (b) {
      V.readBar(l.patterns[b], 4).forEach(function (n) { marks[n.lane] = { color: V.HAND[n.hand].color, label: n.finger ? String(n.finger) : '', hand: n.hand }; });
    });
    return marks;
  }
  function usesHands(l) {
    var m = marksFor(l), out = {};
    Object.keys(m).forEach(function (n) { out[m[n].hand] = true; });
    return out;
  }
  // Where on the whole piano, then a closer look with finger numbers.
  function handsFig(l) {
    var marks = marksFor(l), keys = Object.keys(marks).map(Number), range = V.pianoRange(keys), hands = usesHands(l), dots = {};
    keys.forEach(function (k) { dots[k] = { color: marks[k].color }; });
    var span = V.input.keySpan(), mid = V.keyLayout(span, 0, 1)[60];
    return '<div class="uses-fig piano-fig"><p class="muted small">Where on the piano. The dot marks middle C.</p><div class="whole">' +
      keyboardSvg({ lo: span.lo, hi: span.hi, marks: dots, w: 640, h: 44, alt: 'The whole piano, with this lesson’s keys coloured in' }) +
      '<i style="left:' + (100 * (mid.x + mid.w / 2)).toFixed(2) + '%"></i></div>' +
      keyboardSvg({ lo: range.lo, hi: range.hi, marks: marks, names: true, w: 420, h: 130, alt: 'The keys to use, with finger numbers' }) +
      '<p class="hand-key">' + ['L', 'R'].filter(function (h) { return hands[h]; }).map(function (h) { return '<span style="--c:' + V.HAND[h].color + '"><i></i>' + V.HAND[h].name + '</span>'; }).join('') +
      '<span class="muted small">Finger 1 is always the thumb.</span></p></div>';
  }
  // One bar, as blocks across four counts.
  function barHtml(name, l) {
    var notes = V.readBar(l.patterns[name], 4), html = '';
    ['R', 'L'].forEach(function (hand) {
      var mine = notes.filter(function (n) { return n.hand === hand; });
      if (!mine.length) return;
      html += '<span class="pb-hand" style="--c:' + V.HAND[hand].color + '">' + hand + '</span><div class="pb-row">';
      var at = {};
      mine.forEach(function (n) { (at[n.t] = at[n.t] || []).push(n); });
      Object.keys(at).map(Number).sort(function (a, b) { return a - b; }).forEach(function (t) {
        var g = at[t];
        html += '<span class="pb-note" style="--c:' + V.HAND[hand].color + ';grid-column:' + (Math.round(t * 2) + 1) + ' / span ' + Math.round(g[0].dur * 2) + '">' +
          g.map(function (n) { return V.noteName(n.lane); }).join(' ') + (g.length === 1 && g[0].finger && g[0].dur >= 1 ? '<small>' + g[0].finger + '</small>' : '') + '</span>';
      });
      html += '</div>';
    });
    return '<figure class="grid-fig piano-bar"><figcaption>' + esc((l.names && l.names[name]) || name) + '</figcaption><div class="pb">' + html +
      '<span></span><div class="pb-row count">' + [1, 2, 3, 4].map(function (n) { return '<b>' + n + '</b>'; }).join('') + '</div></div></figure>';
  }
  function chordCards(names) {
    return '<ul class="chord-cards">' + names.map(function (c) {
      var s = V.chordShape(c), marks = {};
      s.keys.forEach(function (k, i) { marks[k] = { color: V.HAND.R.color, label: String(s.fingers[i]) }; });
      return '<li><button data-chord="' + c + '"><strong>' + esc(V.chordText(c, true)) + '</strong>' +
        keyboardSvg({ lo: 59, hi: 74, marks: marks, w: 200, h: 84, alt: s.keys.map(V.noteName).join(', ') }) + '<span class="muted small">' + s.keys.map(V.noteName).join(', ') + '</span></button></li>';
    }).join('') + '</ul>';
  }
  function bindChordCards(root) {
    V.$$('[data-chord]', root).forEach(function (b) {
      b.addEventListener('click', function () { V.chordShape(b.dataset.chord).keys.forEach(function (k) { V.piano.play(k, null, 84, 1.6); }); });
    });
  }
  function handPicker(l, hand) {
    var u = l.audio ? { R: true, L: l.hands } : usesHands(l);
    if (!(u.R && u.L)) return '';
    return '<fieldset class="seg hands"><legend>Which hands?</legend><div class="seg-opts">' + [['', 'Both'], ['R', 'Right only'], ['L', 'Left only']].map(function (x) {
      return '<label><input type="radio" name="hand" value="' + x[0] + '"' + ((hand || '') === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>';
    }).join('') + '</div><p class="muted small">For Learn slowly and Practice. In Practice, Veytra plays the other hand for you.</p></fieldset>';
  }
  function pickedHand(root, mode) {
    var h = V.$('input[name=hand]:checked', root);
    return h && (mode === 'learn' || mode === 'practice') ? h.value || null : null;
  }

  // The setup steps keep their own help open or shut, so they ask for this without it.
  function connectionHtml(noHelp) {
    var I = V.input, kit = I.devices && I.devices[0];
    if (I.state === 'unsupported') {
      return '<p><strong>This browser can’t hear a USB piano.</strong></p><p class="muted">Safari and iPads don’t support it. Open Veytra in Chrome or Edge on a Mac or Windows computer. You can still play with the on-screen keys here.</p>';
    }
    if (I.state === 'denied') return '<p><strong>MIDI access was blocked.</strong></p><p class="muted">The browser remembers that choice. Select the icon just left of the web address, open the site settings, set MIDI devices to Allow, then reload this page.</p>';
    if (I.hasPiano()) return '<p><strong>Connected.</strong> Veytra can hear:</p><ul class="devices">' + I.pianos.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' + (I.controllerName() ? '<p class="muted">The ' + esc(I.controllerName()) + ' makes no sound of its own, so Veytra plays the piano for it.</p>' : '');
    if (I.state === 'ready') {
      return '<p><strong>No piano found yet.</strong>' + (kit ? ' Veytra can hear ' + esc(kit) + ', but that looks like a drum kit.' : '') +
        '</p><p class="muted">Leave this page open. As soon as the computer sees the piano, it shows up here by itself.</p>' + (noHelp ? '' : helpHtml(true));
    }
    return noHelp ? '' : '<p>Connect the piano to this computer with a USB cable and switch it on.</p>';
  }
  function helpHtml(open) {
    return '<details class="piano-help"' + (open ? ' open' : '') + '><summary>The piano isn’t showing up</summary><ul>' +
      '<li>If another music app already hears this piano on this computer, the cable and driver should be fine. Close that app, then come back here.</li>' +
      '<li>Use the piano’s square TO HOST socket, not the flat USB one. Plug straight into the computer, not through a hub. Some USB cables only carry power, so try another if you have one.</li>' +
      '<li>An Arturia KeyLab needs no driver. Close Analog Lab if it’s open.</li>' +
      '<li>Some older pianos need the maker’s USB-MIDI driver. For a Yamaha on a Mac, that is <a href="' + DRIVER + '" target="_blank" rel="noopener">Yamaha’s USB-MIDI driver</a>. Windows has its own version on the same site.</li>' +
      '<li>On a Yamaha DGX, PC Mode must not be set to PC1, because that stops the keys being sent. Hold DEMO for a second and choose OFF.</li></ul></details>';
  }

  V.pianoUi = {
    keyboardSvg: keyboardSvg, handsFig: handsFig, barHtml: barHtml, chordCards: chordCards, bindChordCards: bindChordCards,
    handPicker: handPicker, pickedHand: pickedHand, connectionHtml: connectionHtml,
    hint: function () {
      if (V.input.hasPiano()) return '';
      if (V.input.state === 'unsupported') return '<aside class="hint panel"><p><strong>This browser can’t hear a USB piano.</strong> You can still try everything with the on-screen keys. To use the piano, open Veytra in Chrome or Edge on a computer.</p></aside>';
      if (!V.store.settings.pianoSetupDone) {
        return '<aside class="hint panel setup-card"><div><p><strong>Set up your piano</strong></p><p class="muted">Three quick steps: connect it, find middle C, and check the timing.</p></div>' +
          '<div class="row"><button class="btn primary" data-go="pianosetup">Set up my piano</button><button class="link" data-skip-setup>Not now</button></div></aside>';
      }
      return '<aside class="hint panel"><p>Connect the piano to this computer with a USB cable, switch it on, then connect.</p><button class="btn" data-connect>Connect piano</button></aside>';
    }
  };

  // Sixteen small squares, a few of them lit.
  function padsPic() {
    var lit = { 1: 1, 6: 1, 8: 1, 11: 1, 12: 1, 14: 1 }, s = '';
    for (var i = 0; i < 16; i++) s += '<rect x="' + (4 + i % 4 * 40) + '" y="' + (4 + Math.floor(i / 4) * 40) + '" width="34" height="34" rx="8" fill="' + (lit[i] ? V.LANE['p' + (i + 1)].color : '#12297a') + '"/>';
    return '<svg class="pads-pic" viewBox="0 0 162 162" aria-hidden="true">' + s + '</svg>';
  }

  /* ---------- drums, piano or pads? ---------- */
  Screens.instrument = function () {
    var root = document.getElementById('app'), p = V.store.active();
    if (!p) return V.app.go('profiles');
    root.innerHTML = '<main class="wrap profiles board"><h1>What would you like to play, ' + esc(p.name) + '?</h1>' +
      '<p class="lede">You can swap at any time from the home screen.</p><div class="pick-instrument">' +
      '<button data-instrument="drums"><span class="pick-pic">' + V.ui.kitSvg() + '</span><strong>Drums</strong></button>' +
      '<button data-instrument="piano"><span class="pick-pic">' + keyboardSvg({ lo: 60, hi: 72, marks: { 60: { color: '#3EC6FF' }, 64: { color: '#3EC6FF' }, 67: { color: '#3EC6FF' } }, w: 260, h: 130 }) + '</span><strong>Piano</strong></button>' +
      '<button data-instrument="pads"><span class="pick-pic">' + padsPic() + '</span><strong>Pads</strong></button>' +
      '</div></main>';
    V.$$('[data-instrument]', root).forEach(function (b) {
      b.addEventListener('click', function () { V.store.setInstrument(b.dataset.instrument); V.app.go('home'); });
    });
  };

  /* ---------- new to the piano, or not? ---------- */
  Screens.pianostart = function () {
    var root = document.getElementById('app'), p = V.store.active(), C = V.HAND.R.color, L = V.HAND.L.color;
    if (!p) return V.app.go('profiles');
    root.innerHTML = '<main class="wrap profiles board"><h1>Have you played piano before, ' + esc(p.name) + '?</h1>' +
      '<p class="lede">Either way, you can play along with your own songs straight away. You can change this later on the home screen.</p><div class="pick-instrument">' +
      '<button data-start="new"><span class="pick-pic">' + keyboardSvg({ lo: 60, hi: 72, marks: { 60: { color: C, label: '1' } }, w: 260, h: 110 }) + '</span><strong>I’m new to this</strong>' +
      '<span>Start by finding middle C. Lessons open one at a time, and no reading of music is needed.</span></button>' +
      '<button data-start="basics"><span class="pick-pic">' + keyboardSvg({ lo: 48, hi: 67, marks: { 48: { color: L }, 60: { color: C }, 64: { color: C }, 67: { color: C } }, w: 260, h: 110 }) + '</span><strong>I know the basics</strong>' +
      '<span>You can find the notes and play a simple tune. Every lesson is open, and you start with both hands.</span></button>' +
      '</div></main>';
    V.$$('[data-start]', root).forEach(function (b) {
      b.addEventListener('click', function () { V.store.setPianoStart(b.dataset.start); V.app.go('home'); });
    });
  };

  // Lights keys on a picture as they're played.
  function watchKeys(svg, each) {
    return V.input.onKey(function (k) {
      var g = V.$('[data-key="' + k.note + '"]', svg);
      if (g) g.classList.toggle('lit', k.down);
      if (k.down && each) each(k);
    });
  }
  function where(note) {
    var gap = Math.round((note - 60) / 12), n = Math.abs(gap);
    return V.noteName(note) + (note === 60 ? ' (middle C)' : note % 12 === 0 ? ', ' + n + ' octave' + (n === 1 ? '' : 's') + (gap > 0 ? ' above' : ' below') + ' middle C' : '');
  }

  /* ---------- your piano ---------- */
  Screens.piano = function (params) {
    var App = V.app, ui = V.ui, s = V.store.settings, root = document.getElementById('app'), offs = [];
    var msg = ui.applyCalibration(params && params.calibration, 'piano');
    var span = V.input.keySpan(), silent = V.input.controllerName(), shiftKey = V.input.shiftKey();
    root.innerHTML = ui.header() + '<main class="wrap kit"><button class="back" data-go="home">All lessons</button><h1>Piano and settings</h1>' + ui.settingsTabs('piano') +
      '<div class="kit-grid"><section class="panel"><h2>Connection</h2><div class="conn">' + connectionHtml() + '</div>' +
      (V.input.midiSupported ? '<div class="row"><button class="btn primary" data-connect>' + (V.input.hasPiano() ? 'Check again' : 'Connect piano') + '</button><button class="btn ghost" data-go="pianosetup">Run the setup steps</button></div>' : '') + '</section>' +
      '<section class="panel"><h2>Test the keys</h2><p class="muted">Play anything. The matching key lights up here.</p>' + keyboardSvg({ lo: span.lo, hi: span.hi, w: 720, h: 90, alt: 'Piano keys. Keys light up as you play.' }) +
      '<p class="readout" aria-live="polite">Waiting for a key</p>' + (s[shiftKey] ? '<button class="btn ghost" data-unshift>Stop moving the notes by ' + Math.abs(s[shiftKey]) / 12 + ' octave' + (Math.abs(s[shiftKey]) > 12 ? 's' : '') + '</button>' : '') + '</section>' +
      '<section class="panel timing"><h2>Check my timing</h2><p class="muted">Play middle C along with 16 clicks. Veytra measures any delay from the piano and cable, then corrects for it.</p>' +
      (msg ? '<p class="cal-msg">' + esc(msg) + '</p>' : '') + '<button class="btn" data-cal>Check my timing</button>' +
      '<label class="slider"><span>Timing correction</span><input type="range" name="pianoLatencyMs" min="-80" max="150" value="' + s.pianoLatencyMs + '"><output>' + s.pianoLatencyMs + ' ms</output></label></section>' +
      '<section class="panel"><h2>Soft and loud</h2><p class="muted">' + (V.touch.known('piano') ? 'Veytra knows how softly and how loudly this player plays.' : 'For lessons that score how strongly you play. Each player does this once.') + '</p><button class="btn" data-touch>' + (V.touch.known('piano') ? 'Do it again' : 'Show my soft and loud') + '</button></section>' +
      '<section class="panel"><h2>Help on the notes</h2><p class="muted">What to show on the falling notes. Take some away as you get more confident.</p>' +
      '<div class="seg"><div class="seg-opts">' + [['full', 'Letters and fingers'], ['letters', 'Letters'], ['none', 'Nothing']].map(function (x) {
        return '<label><input type="radio" name="noteHelp" value="' + x[0] + '"' + (s.noteHelp === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>';
      }).join('') + '</div></div></section>' +
      '<section class="panel"><h2>Piano sound</h2>' + (silent ? '<p class="muted">The ' + esc(silent) + ' makes no sound of its own, so Veytra plays the piano for it. Turn this off if you’d rather hear another music app.</p><label class="check"><input type="checkbox" name="controllerSound"' + (s.controllerSound ? ' checked' : '') + '><span>Play Veytra’s piano sound</span></label>' : '<p class="muted">The piano makes its own sound, so Veytra stays quiet when you play it. Turn this on if you’d rather hear Veytra’s piano, with the real piano’s volume turned down.</p>' +
      '<label class="check"><input type="checkbox" name="pianoSounds"' + (s.pianoSounds === 'always' ? ' checked' : '') + '><span>Play Veytra’s piano sound as well</span></label>') +
      '<p class="muted small">No piano handy? On a computer keyboard, A to K play from middle C up, with the black keys on the row above. Z to M play the octave below.</p></section></div></main>';
    ui.bindGo(root);
    ui.bindSettingsTabs(root);
    offs.push(watchKeys(V.$('.piano-svg', root), function (k) { V.$('.readout', root).textContent = where(k.note); }));
    offs.push(V.input.onStatus(function () { V.$('.conn', root).innerHTML = connectionHtml(); }));
    var c = V.$('[data-connect]', root), u = V.$('[data-unshift]', root);
    if (c) c.addEventListener('click', function () { V.input.connectMidi(); });
    V.$('[data-touch]', root).addEventListener('click', function () { App.go('touch', { instrument: 'piano', back: { screen: 'piano' } }); });
    if (u) u.addEventListener('click', function () { s[shiftKey] = 0; V.store.saveSettings(); App.go('piano'); });
    V.$('[data-cal]', root).addEventListener('click', function () { V.audio.ensure(); App.go('play', { mode: 'calibrate', instrument: 'piano', bpm: 90, returnTo: 'piano' }); });
    V.$('input[name=pianoLatencyMs]', root).addEventListener('input', function (e) { s.pianoLatencyMs = +e.target.value; e.target.nextElementSibling.textContent = e.target.value + ' ms'; V.store.saveSettings(); });
    V.$$('input[name=noteHelp]', root).forEach(function (r) { r.addEventListener('change', function () { s.noteHelp = r.value; V.store.saveSettings(); }); });
    var own = V.$('input[name=controllerSound]', root), extra = V.$('input[name=pianoSounds]', root);
    if (own) own.addEventListener('change', function () { s.controllerSound = own.checked; V.store.saveSettings(); });
    if (extra) extra.addEventListener('change', function (e) { s.pianoSounds = e.target.checked ? 'always' : 'auto'; V.store.saveSettings(); });
    return function () { offs.forEach(function (f) { f(); }); };
  };

  /* ---------- first-time setup ---------- */
  Screens.pianosetup = function (params) {
    var App = V.app, ui = V.ui, s = V.store.settings, root = document.getElementById('app'), offs = [];
    var step = V.clamp((params && params.step) || 1, 1, 3), msg = step === 3 ? ui.applyCalibration(params && params.calibration, 'piano') : '';
    var found = false, lastC = null, body, span = V.input.keySpan();
    function done() { s.pianoSetupDone = true; V.store.saveSettings(); App.go('home'); }
    if (step === 1 && !V.input.midiSupported) {
      body = '<h2>Connect your piano</h2>' + connectionHtml() + '<div class="row"><button class="btn primary" data-done>Carry on with the on-screen keys</button></div>';
    } else if (step === 1) {
      body = '<h2>Connect your piano</h2><ol class="steps"><li>Close any other music app. With the piano switched off, run a USB cable from its TO HOST socket to this computer. On a KeyLab, it’s the USB socket on the back.</li><li>Switch the piano on.</li>' +
        '<li>Press Connect piano. If the browser asks to use MIDI devices, choose Allow.</li></ol><div class="conn setup-status" aria-live="polite">' + connectionHtml(true) + '</div>' +
        '<div class="row"><button class="btn" data-connect>Connect piano</button><button class="btn primary" data-next' + (V.input.hasPiano() ? '' : ' disabled') + '>Next: find middle C</button></div>' + helpHtml(false);
    } else if (step === 2) {
      body = '<h2>Find middle C</h2><p class="muted">Look for the two black keys nearest the middle of the piano. Middle C is the white key just to their left. Press it.</p>' +
        '<div class="piano-fig"><div class="whole">' + keyboardSvg({ lo: span.lo, hi: span.hi, marks: { 60: { color: '#F59E0B' } }, w: 720, h: 90, alt: 'The whole piano with middle C coloured in' }) + '</div></div>' +
        '<p class="readout" aria-live="polite">Waiting for a key</p><div class="no-key" hidden><p><strong>Pressed a key and nothing happened?</strong></p><ul>' +
        '<li>Close any other music app, then try the key again.</li>' +
        '<li>On a Yamaha DGX, hold DEMO for a second and set PC Mode to OFF. PC1 stops the keys being sent.</li>' +
        '<li>On a KeyLab, press Oct − and Oct + together to put the keys back to normal.</li>' +
        '<li>Switch the piano off, wait a few seconds, then switch it back on.</li></ul></div><div class="row"><button class="btn primary" data-next disabled>Next: check the timing</button><button class="btn ghost" data-shift hidden>This is my middle C</button></div>';
    } else {
      body = '<h2>Check the timing</h2><p class="muted">Every setup has a tiny delay between pressing a key and the computer hearing it. Play middle C along with 16 clicks, and Veytra corrects for it.</p>' +
        (msg ? '<p class="cal-msg">' + esc(msg) + '</p>' : '') + '<div class="row"><button class="btn' + (msg ? '' : ' primary') + '" data-cal>' + (msg ? 'Check it again' : 'Check my timing') + '</button>' +
        '<button class="btn' + (msg ? ' primary' : ' ghost') + '" data-done>' + (msg ? 'All done' : 'Skip this for now') + '</button></div>';
    }
    root.innerHTML = ui.header() + '<main class="wrap setup"><button class="back" data-go="home">All lessons</button><h1>Set up your piano</h1><ol class="setup-steps">' +
      ['Connect', 'Find middle C', 'Check the timing'].map(function (n, i) { return '<li class="' + (i + 1 === step ? 'now' : i + 1 < step ? 'done' : '') + '"><span>' + (i + 1) + '</span>' + n + '</li>'; }).join('') + '</ol>' +
      '<section class="panel setup-panel">' + body + '</section>' + (step > 1 ? '<button class="link" data-prev>Back a step</button>' : '') + '<button class="link" data-skip>Skip setup</button></main>';
    ui.bindGo(root);
    V.$('[data-skip]', root).addEventListener('click', done);
    var prev = V.$('[data-prev]', root), next = V.$('[data-next]', root);
    if (prev) prev.addEventListener('click', function () { App.go('pianosetup', { step: step - 1 }); });
    if (next) next.addEventListener('click', function () { App.go('pianosetup', { step: step + 1 }); });
    if (step === 1 && !next) {
      V.$('[data-done]', root).addEventListener('click', done);
    } else if (step === 1) {
      var connect = V.$('[data-connect]', root), help = V.$('.piano-help', root);
      var refresh = function () {
        var here = V.input.hasPiano(), looked = V.input.state === 'ready';
        V.$('.setup-status', root).innerHTML = connectionHtml(true);
        next.disabled = !here;
        connect.textContent = looked ? 'Check again' : 'Connect piano';
        connect.classList.toggle('primary', !here);
        next.classList.toggle('primary', here);
        help.hidden = here;
        if (looked && !here) help.open = true;
      };
      refresh();
      offs.push(V.input.onStatus(refresh));
      connect.addEventListener('click', function () {
        var again = V.input.state === 'ready';
        V.input.connectMidi().then(function () {
          refresh();
          if (again && !V.input.hasPiano()) ui.toast('Still no piano. Try the steps in the list.');
        });
      });
    } else if (step === 2) {
      var out = V.$('.readout', root), shift = V.$('[data-shift]', root), quiet = V.$('.no-key', root);
      var wait = setTimeout(function () { quiet.hidden = false; }, 12000);
      offs.push(function () { clearTimeout(wait); });
      offs.push(watchKeys(V.$('.piano-svg', root), function (k) {
        clearTimeout(wait);
        quiet.hidden = true;
        if (found) return;
        if (k.note === 60) {
          found = true;
          V.input.learnPiano(V.input.lastDevice);
          out.textContent = 'That’s it. This is middle C.';
          next.disabled = false;
          shift.hidden = true;
          return;
        }
        var isC = k.note % 12 === 0;
        out.textContent = (isC ? 'That’s a C, but not the middle one. ' : 'That’s ' + V.noteName(k.note) + '. ') + 'Try further to the ' + (k.note > 60 ? 'left.' : 'right.');
        // A piano set an octave out sends the wrong C. Only offer the fix for a C.
        lastC = isC ? k.note : null;
        shift.hidden = !isC;
      }));
      shift.addEventListener('click', function () {
        var shiftKey = V.input.shiftKey();
        s[shiftKey] = (s[shiftKey] || 0) + 60 - lastC;
        V.store.saveSettings();
        V.input.liftAll();
        found = true;
        next.disabled = false;
        shift.hidden = true;
        out.textContent = 'Done. Veytra will treat that key as middle C.';
      });
    } else {
      V.$('[data-cal]', root).addEventListener('click', function () { V.audio.ensure(); App.go('play', { mode: 'calibrate', instrument: 'piano', bpm: 90, returnTo: 'pianosetup' }); });
      V.$('[data-done]', root).addEventListener('click', done);
    }
    return function () { offs.forEach(function (f) { f(); }); };
  };
})(window.V);
