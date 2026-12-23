'use strict';
/* Veytra core: shared namespace, drum kit lanes and small helpers. */
window.V = window.V || {};

(function (V) {
  // Lanes on the note highway, left to right as seen from the drum stool.
  V.HIGHWAY_LANES = ['hihat', 'crash', 'snare', 'tom1', 'tom2', 'tom3', 'ride'];
  // The kick is drawn as a bar across every lane.
  V.LANES = V.HIGHWAY_LANES.concat(['kick']);

  V.LANE = {
    hihat: { name: 'Hi-hat',    short: 'HH', color: '#FFD23F', key: 'a', cymbal: true },
    crash: { name: 'Crash',     short: 'CR', color: '#FF9F1C', key: 's', cymbal: true },
    snare: { name: 'Snare',     short: 'SN', color: '#FF4F79', key: 'd' },
    tom1:  { name: 'Tom 1',     short: 'T1', color: '#3EC6FF', key: 'f' },
    tom2:  { name: 'Tom 2',     short: 'T2', color: '#4E7BFF', key: 'g' },
    tom3:  { name: 'Floor tom', short: 'T3', color: '#A06BFF', key: 'h' },
    ride:  { name: 'Ride',      short: 'RD', color: '#2ED3B7', key: 'j', cymbal: true },
    kick:  { name: 'Kick',      short: 'KK', color: '#B8F35A', key: ' ' }
  };

  V.KEY_TO_LANE = {};
  V.LANES.forEach(function (lane) { V.KEY_TO_LANE[V.LANE[lane].key] = lane; });

  // The sixteen pads of a pad controller, numbered as on the Arturia KeyLab: 1 is top left, 16 is
  // bottom right. Listed from the bottom row up, which is also their order on the highway.
  // key: the computer key, in the same four-by-four block. pads.js says what each one plays.
  V.PAD_LANES = ['p13', 'p14', 'p15', 'p16', 'p9', 'p10', 'p11', 'p12', 'p5', 'p6', 'p7', 'p8', 'p1', 'p2', 'p3', 'p4'];
  [
    ['Chord 1', 'C1', '#C4A1FF', '1'], ['Chord 2', 'C2', '#A06BFF', '2'], ['Chord 3', 'C3', '#E08BFF', '3'], ['Chord 4', 'C4', '#8B8CFF', '4'],
    ['Bass 1', 'B1', '#67E8F9', 'Q'], ['Bass 2', 'B2', '#3EC6FF', 'W'], ['Bass 3', 'B3', '#5B9DFF', 'E'], ['Bass 4', 'B4', '#2ED3B7', 'R'],
    ['Clap', 'CP', '#FF8AC2', 'A'], ['Tom', 'TM', '#7FA0FF', 'S'], ['Shaker', 'SH', '#6EE7B7', 'D'], ['Crash', 'CR', '#FDBA74', 'F'],
    ['Kick', 'KK', '#B8F35A', 'Z'], ['Snare', 'SN', '#FF4F79', 'X'], ['Hi-hat', 'HH', '#FFD23F', 'C'], ['Open hat', 'OH', '#FF9F1C', 'V']
  ].forEach(function (d, i) {
    V.LANE['p' + (i + 1)] = { name: d[0], short: d[1], color: d[2], key: d[3], cymbal: i === 11 || i > 13 };
  });

  V.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  V.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  V.$ = function (sel, root) { return (root || document).querySelector(sel); };
  V.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // Tiny event emitter.
  V.emitter = function () {
    var fns = new Set();
    return {
      on: function (fn) { fns.add(fn); return function () { fns.delete(fn); }; },
      emit: function () {
        var args = arguments;
        fns.forEach(function (f) { try { f.apply(null, args); } catch (e) { console.error(e); } });
      }
    };
  };

  // Named events: on('judge', fn) / emit('judge', data).
  V.events = function () {
    var map = {};
    return {
      on: function (name, fn) {
        (map[name] = map[name] || new Set()).add(fn);
        return function () { map[name].delete(fn); };
      },
      emit: function (name) {
        var args = Array.prototype.slice.call(arguments, 1);
        (map[name] || []).forEach(function (f) { try { f.apply(null, args); } catch (e) { console.error(e); } });
      }
    };
  };

  // Colours for timing feedback. Each always appears with its word, never on its own.
  V.GRADE = {
    perfect: { text: 'Perfect', color: '#FFD76A' },
    good:    { text: 'Good',    color: '#F2F0FA' },
    early:   { text: 'Early',   color: '#FFA347' },
    late:    { text: 'Late',    color: '#B49CFF' },
    miss:    { text: 'Miss',    color: '#FF6B6B' }
  };

  // Simpler visuals for slower computers. "auto" switches down by itself if frames run slow.
  V.slow = false;
  V.simpleFx = function () {
    var e = V.store.settings.effects;
    if (e === 'simple') return true;
    if (e === 'full') return false;
    return V.slow || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  // What the current player is learning: 'drums', 'piano' or 'pads'. Players from before the piano was added play drums.
  V.INSTRUMENTS = ['drums', 'piano', 'pads'];
  V.instrument = function () {
    var p = V.store.active();
    return p && V.INSTRUMENTS.indexOf(p.instrument) > 0 ? p.instrument : 'drums';
  };

  V.laneList = function (lanes) {
    var names = lanes.map(function (l) { return V.LANE[l].name.toLowerCase(); });
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  };
})(window.V);
