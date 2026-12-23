'use strict';
/* First-time kit setup: connect the kit, check every pad, check the timing. */
(function (V) {
  var Screens = V.screens = V.screens || {};
  var STEPS = ['Connect', 'Check the pads', 'Check the timing'];

  Screens.setup = function (params) {
    var App = V.app, ui = V.ui, esc = V.esc;
    var root = document.getElementById('app');
    var s = V.store.settings;
    var step = V.clamp((params && params.step) || 1, 1, 3);
    var calMsg = step === 3 ? ui.applyCalibration(params && params.calibration) : '';
    var offs = [];

    function done() { s.setupDone = true; V.store.saveSettings(); App.go('home'); }

    var body = '';
    if (step === 1) {
      body = '<h2>Connect your kit</h2>' +
        '<ol class="steps">' +
        '<li>Plug the USB cable from the back of the drum module into this computer.</li>' +
        '<li>Switch the drum module on.</li>' +
        '<li>Press Connect kit. If the browser asks to use MIDI devices, choose Allow.</li></ol>' +
        '<div class="conn setup-status">' + ui.connectionHtml(true) + '</div>' +
        '<div class="row"><button class="btn" data-connect>Connect kit</button>' +
        '<button class="btn primary" data-next' + (V.input.hasKit() ? '' : ' disabled') + '>Next: check the pads</button></div>';
    } else if (step === 2) {
      body = '<h2>Hit every pad and press both pedals</h2>' +
        '<p class="muted">Each drum here lights up and gets a tick when Veytra hears it. Check that the right one lights up each time.</p>' +
        ui.kitSvg() +
        '<ul class="pad-ticks">' + V.LANES.map(function (l) {
          return '<li data-tick="' + l + '" style="--c:' + V.LANE[l].color + '"><i></i>' + V.LANE[l].name + '</li>';
        }).join('') + '</ul>' +
        '<p class="readout" aria-live="polite">Waiting for a hit</p>' +
        '<div class="row"><button class="btn primary" data-next>They all light up correctly</button>' +
        '<button class="btn" data-map>A pad lights the wrong drum, or none</button></div>';
    } else {
      body = '<h2>Check the timing</h2>' +
        '<p class="muted">Every setup has a tiny delay between hitting a pad and the computer hearing it. Play the snare along with 16 clicks, and Veytra measures the delay and corrects for it.</p>' +
        (calMsg ? '<p class="cal-msg">' + esc(calMsg) + '</p>' : '') +
        '<div class="row"><button class="btn' + (calMsg ? '' : ' primary') + '" data-cal>' + (calMsg ? 'Check it again' : 'Check my timing') + '</button>' +
        '<button class="btn' + (calMsg ? ' primary' : ' ghost') + '" data-done>' + (calMsg ? 'All done. Let’s play' : 'Skip this for now') + '</button></div>';
    }

    root.innerHTML = ui.header() +
      '<main class="wrap setup">' +
      '<button class="back" data-go="home">All lessons</button>' +
      '<h1>Set up your kit</h1>' +
      '<ol class="setup-steps">' + STEPS.map(function (name, i) {
        return '<li class="' + (i + 1 === step ? 'now' : i + 1 < step ? 'done' : '') + '"><span>' + (i + 1) + '</span>' + name + '</li>';
      }).join('') + '</ol>' +
      '<section class="panel setup-panel">' + body + '</section>' +
      (step > 1 ? '<button class="link" data-prev>Back a step</button>' : '') +
      '<button class="link" data-skip>Skip setup</button>' +
      '</main>';

    ui.bindGo(root);
    V.$('[data-skip]', root).addEventListener('click', done);
    var prev = V.$('[data-prev]', root);
    if (prev) prev.addEventListener('click', function () { App.go('setup', { step: step - 1 }); });

    if (step === 1) {
      var next = V.$('[data-next]', root);
      var refresh = function () {
        V.$('.setup-status', root).innerHTML = ui.connectionHtml(true);
        // The sun-coloured button is always the one to press now.
        var here = V.input.hasKit(), c = V.$('[data-connect]', root);
        next.disabled = !here;
        c.textContent = here ? 'Check again' : 'Connect kit';
        c.classList.toggle('primary', !here);
        next.classList.toggle('primary', here);
      };
      refresh();
      offs.push(V.input.onStatus(refresh));
      V.$('[data-connect]', root).addEventListener('click', function () { V.input.connectMidi().then(refresh); });
      next.addEventListener('click', function () { App.go('setup', { step: 2 }); });
    } else if (step === 2) {
      var svg = V.$('.kit-svg', root), readout = V.$('.readout', root);
      offs.push(V.input.onHit(function (h) {
        var g = V.$('[data-lane="' + h.lane + '"]', svg);
        if (g) { g.classList.add('lit'); setTimeout(function () { g.classList.remove('lit'); }, 180); }
        var t = V.$('[data-tick="' + h.lane + '"]', root);
        if (t) t.classList.add('on');
        readout.textContent = V.LANE[h.lane].name;
      }));
      offs.push(V.input.onRaw(function (e) {
        if (!e.lane) readout.textContent = V.input.isPedalNote(e.note) ? 'Hi-hat pedal (it doesn’t count as a hit, which is right)' : 'Veytra heard a pad it doesn’t know yet';
      }));
      // A quick look at the hi-hat pedal on the way through, if there's a kit to ask.
      V.$('[data-next]', root).addEventListener('click', function () {
        if (V.input.hasKit() && !s.hat) App.go('hatcheck', { back: { screen: 'setup', params: { step: 3 } } });
        else App.go('setup', { step: 3 });
      });
      V.$('[data-map]', root).addEventListener('click', function () { App.go('kit', { startMap: true, returnTo: 'setup' }); });
    } else {
      V.$('[data-cal]', root).addEventListener('click', function () {
        V.audio.ensure();
        App.go('play', { mode: 'calibrate', bpm: 90, returnTo: 'setup' });
      });
      V.$('[data-done]', root).addEventListener('click', done);
    }

    return function () { offs.forEach(function (off) { off(); }); };
  };
})(window.V);
