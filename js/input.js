'use strict';
/*
 * Input layer: turns USB-MIDI drum kits, on-screen pads and computer keys
 * into one stream of "hits": {lane, vel, t (performance.now ms), source, note}.
 *
 * Pads (V.PAD_LANES) make hits too. A keyboard with pads, like the Arturia KeyLab, sends its pads
 * on MIDI channel 10 and its keys on another channel, which is how the two are told apart.
 *
 * On the piano it makes a stream of keys going down and up instead:
 * {down, note, vel, t, source}. input.mode says which instrument is being listened to, and
 * a kit and a piano can be plugged in together without setting each other off.
 *
 * A future native iPad wrapper only needs to call
 *   window.veytraMidi(statusByte, data1, data2, performanceNowMs)
 * for every incoming MIDI message, and the rest of the app works unchanged.
 */
(function (V) {
  // General MIDI drum notes, plus common alternates used by Alesis, Roland and Yamaha modules.
  var GM_MAP = {
    35: 'kick', 36: 'kick',
    37: 'snare', 38: 'snare', 39: 'snare', 40: 'snare',
    42: 'hihat', 46: 'hihat', 22: 'hihat', 26: 'hihat',
    49: 'crash', 57: 'crash', 55: 'crash', 52: 'crash',
    51: 'ride', 59: 'ride', 53: 'ride',
    48: 'tom1', 50: 'tom1',
    45: 'tom2', 47: 'tom2',
    41: 'tom3', 43: 'tom3', 58: 'tom3'
    // The hi-hat pedal "chick" (PEDAL_NOTE) is left out on purpose so pressing the pedal isn't a hit.
  };
  var PEDAL_NOTE = 44;
  // Two ways a kit can say the hi-hat is open: its own note numbers, or a separate
  // pedal-position message (controller 4) alongside one shared hi-hat note.
  var OPEN_HAT_NOTES = { 46: true, 26: true };
  var PEDAL_CC = 4;

  var hits = V.emitter();
  var raw = V.emitter();
  var status = V.emitter();
  var pedal = V.emitter();
  var keys = V.emitter();

  // Keyboards that have pads as well as keys, and make no sound of their own.
  var CONTROLLER = /keylab|minilab|microlab|keystep|beatstep|launchkey|\bmpk|\bmpd|oxygen|axiom|impulse|\batom\b|panorama|impact l|komplete kontrol/i;
  // These also show up as a second device, for their play and stop buttons. It sends notes that aren't music.
  function isControlPort(name) { return CONTROLLER.test(name) && /\bDAW\b|\bMCU\b|\bHUI\b|^MIDIIN\d/i.test(name); }
  var PAD_CHANNEL = 9;                  // channel 10, counting from 0

  // Guess what is plugged in from its name. The piano and pad setups record any they had to learn.
  // 'both' is keys and pads on one device.
  function kindOf(name) {
    var known = V.store.settings.midiKinds;
    if (!name) return null;
    if (CONTROLLER.test(name)) return 'both';
    if (known && known[name]) return known[name];
    if (/drum|alesis|turbo|nitro|\bdtx|\btd-?\d/i.test(name)) return 'drums';
    if (/piano|portable|dgx|ypg|clavinova|yamaha|keyboard/i.test(name)) return 'piano';
    return null;                // could be either
  }

  var input = V.input = {
    onHit: hits.on,
    onRaw: raw.on,
    onStatus: status.on,
    onPedal: pedal.on,
    onKey: keys.on,
    mode: 'drums',          // the instrument being listened to; set as each screen opens
    held: {},               // piano keys that are down now: {note: true}
    lastDevice: null,       // the name of the device the last piano key came from
    pedalPos: null,         // last hi-hat pedal position (0-127), or null if the kit has never sent one
    defaultMap: GM_MAP,
    midiSupported: typeof navigator.requestMIDIAccess === 'function',
    state: 'idle',          // idle | connecting | ready | denied | unsupported
    devices: [],            // what could be a drum kit
    pianos: [],             // what could be a piano
    padDevices: [],         // what could have pads
    access: null,
    lastSource: null,

    seen: {},               // every note number heard since the page opened: {note: {count, vel}}

    map: function () { return V.store.settings.noteMap || GM_MAP; },
    // A kit map made by the current "Map my kit" says outright which note is the hi-hat pedal
    // (saved as 'pedal'), so a kit wired differently still works. Older saved maps, and the
    // standard map, fall back to the usual pedal note.
    isPedalNote: function (n) {
      var s = V.store.settings;
      if (s.noteMap && s.noteMapV >= 2 && s.noteMap[n]) return s.noteMap[n] === 'pedal';
      return n === PEDAL_NOTE;
    },
    laneForNote: function (n) {
      if (this.isPedalNote(n)) return null;
      var lane = this.map()[n];
      return lane && V.LANE[lane] ? lane : null;
    },
    // Save one pad's drum (or 'pedal' for the hi-hat pedal), keeping the rest of the map.
    assign: function (note, lane) {
      var s = V.store.settings;
      var map = Object.assign({}, this.map());
      if (!(s.noteMap && s.noteMapV >= 2) && !map[PEDAL_NOTE]) map[PEDAL_NOTE] = 'pedal';
      map[note] = lane;
      s.noteMap = map;
      s.noteMapV = 2;
      V.store.saveSettings();
    },
    hasKit: function () { return this.state === 'ready' && this.devices.length > 0; },
    hasPiano: function () { return this.state === 'ready' && this.pianos.length > 0; },
    hasPads: function () { return this.state === 'ready' && this.padDevices.length > 0; },
    // Does this device rely on the computer for its sound?
    isController: function (name) { return kindOf(name) === 'both'; },
    controllerName: function () { return this.pianos.find(function (n) { return kindOf(n) === 'both'; }) || null; },
    // The keys on the piano that's plugged in, for pictures of it. Eighty-eight unless its name says otherwise.
    keySpan: function () {
      var n = this.controllerName(), size = n && this.pianos[0] === n ? +(/\b(25|32|37|49|61|88)\b/.exec(n) || [])[1] : 0;
      return { 25: { lo: 48, hi: 72 }, 32: { lo: 48, hi: 79 }, 37: { lo: 48, hi: 84 }, 49: { lo: 36, hi: 84 }, 61: { lo: 36, hi: 96 } }[size] || { lo: 21, hi: 108 };
    },
    // Moves every key up or down, for a keyboard set an octave out. A controller has its own setting,
    // so correcting it doesn't put a real piano out.
    shiftKey: function () { return this.controllerName() && (!this.lastDevice || this.isController(this.lastDevice)) ? 'controllerShift' : 'pianoShift'; },
    // Which pad sent this? A layout saved by "Teach Veytra my pads" wins. Otherwise it's the KeyLab's own,
    // which counts up from note 36 at the bottom left.
    padFor: function (channel, note) {
      var map = V.store.settings.padMap;
      if (map) return map[channel + ':' + note] || null;
      if (channel !== PAD_CHANNEL || note < 36 || note > 51) return null;
      return 'p' + (13 - 4 * Math.floor((note - 36) / 4) + (note - 36) % 4);
    },
    learnPads: function (name) {
      var s = V.store.settings;
      if (!name || kindOf(name)) return;
      s.midiKinds = Object.assign({}, s.midiKinds);
      s.midiKinds[name] = 'both';
      V.store.saveSettings();
      if (this.access) this.refresh();
    },
    setMode: function (m) { this.liftAll(); this.mode = m; },
    learnPiano: function (name) {
      var s = V.store.settings;
      if (!name || kindOf(name)) return;
      s.midiKinds = Object.assign({}, s.midiKinds);
      s.midiKinds[name] = 'piano';
      V.store.saveSettings();
      if (this.access) this.refresh();
    },

    // One piano key. A key that is already down is ignored: with two voices layered, some
    // keyboards send every key twice.
    emitKey: function (down, note, vel, t, source, shift) {
      if (!!this.held[note] === down) return;
      if (down) this.held[note] = true; else delete this.held[note];
      this.lastSource = source;
      keys.emit({ down: down, note: note, vel: vel, t: t, source: source, shift: !!shift });
    },
    liftAll: function () {
      var self = this, now = performance.now();
      Object.keys(this.held).forEach(function (n) { self.emitKey(false, +n, 0, now, 'lift'); });
    },

    // Is this hi-hat hit an open one? The hi-hat check (touch.js) finds out how this kit says so:
    //   {way: 'note', open: [note numbers]}            the open hi-hat has notes of its own
    //   {way: 'pedal', at: 64, openAbove: true}        one shared note, and the pedal's position decides
    //   {way: 'none'}                                  open and closed sound the same to Veytra
    // Until it has been run, the usual note numbers are the best guess.
    isOpenHat: function (lane, note) {
      if (lane !== 'hihat') return false;
      var hat = V.store.settings.hat;
      if (!hat || !hat.way) return !!OPEN_HAT_NOTES[note];
      if (hat.way === 'note') return (hat.open || []).indexOf(note) >= 0;
      if (hat.way === 'pedal') return this.pedalPos != null && (this.pedalPos > hat.at) === !!hat.openAbove;
      return false;
    },

    // shift: the Shift key was held on a computer keyboard, which stands in for a loud hit or an open hi-hat.
    emitHit: function (lane, vel, t, source, note, shift) {
      this.lastSource = source;
      hits.emit({ lane: lane, vel: vel, t: t, source: source, note: note, shift: !!shift, open: source === 'keys' ? lane === 'hihat' && !!shift : this.isOpenHat(lane, note) });
    },

    // name: the device it came from. Left out by the native bridge, which only ever has one.
    handleMidi: function (bytes, ts, name) {
      if (!bytes || bytes.length < 3) return;
      var cmd = bytes[0] & 0xf0, kind = kindOf(name);
      if (this.mode === 'piano') {
        if (kind === 'drums' || (name && this.pianos.indexOf(name) < 0) || (cmd !== 0x90 && cmd !== 0x80)) return;
        if ((bytes[0] & 15) === PAD_CHANNEL) return;       // a pad, not a key
        var at = performance.now();
        this.lastDevice = name || null;
        this.emitKey(cmd === 0x90 && bytes[2] > 0, bytes[1] + (V.store.settings[kind === 'both' ? 'controllerShift' : 'pianoShift'] || 0), bytes[2], ts && Math.abs(at - ts) < 1000 ? ts : at, 'midi');
        return;
      }
      if (this.mode === 'pads') {
        if (kind === 'drums' || kind === 'piano' || cmd !== 0x90 || bytes[2] === 0) return;
        var heard = performance.now(), ch = bytes[0] & 15, pad = this.padFor(ch, bytes[1]);
        if (ts && Math.abs(heard - ts) < 1000) heard = ts;
        this.lastDevice = name || null;
        raw.emit({ note: bytes[1], vel: bytes[2], t: heard, lane: pad, ch: ch });
        if (pad) this.emitHit(pad, bytes[2], heard, 'midi', bytes[1]);
        return;
      }
      if (kind === 'piano' || kind === 'both') return;
      if (cmd === 0xb0 && bytes[1] === PEDAL_CC) { this.pedalPos = bytes[2]; pedal.emit(bytes[2]); return; }
      if (cmd !== 0x90 || bytes[2] === 0) return; // only note-on with velocity
      var now = performance.now();
      // MIDI timestamps share performance.now()'s clock; fall back if missing or odd.
      var t = (ts && Math.abs(now - ts) < 1000) ? ts : now;
      var note = bytes[1];
      var vel = bytes[2];
      var lane = this.laneForNote(note);
      var seen = this.seen[note] || (this.seen[note] = { count: 0, vel: 0 });
      seen.count++;
      seen.vel = vel;
      raw.emit({ note: note, vel: vel, t: t, lane: lane });
      if (lane) this.emitHit(lane, vel, t, 'midi', note);
    },

    connectMidi: function () {
      var self = this;
      if (!this.midiSupported) { this.setState('unsupported'); return Promise.resolve(false); }
      if (this.access) { this.refresh(); return Promise.resolve(true); }
      this.setState('connecting');
      return navigator.requestMIDIAccess({ sysex: false }).then(function (access) {
        self.access = access;
        access.onstatechange = function () { self.refresh(); };
        self.refresh();
        return true;
      }).catch(function () {
        self.setState('denied');
        return false;
      });
    },

    refresh: function () {
      var self = this;
      var devs = [];
      this.access.inputs.forEach(function (inp) {
        var name = inp.name || 'MIDI device';
        if (isControlPort(name)) return;
        inp.onmidimessage = function (e) { self.handleMidi(e.data, e.timeStamp, name); };
        if (inp.state !== 'disconnected') devs.push(name);
      });
      this.devices = devs.filter(function (n) { var k = kindOf(n); return k !== 'piano' && k !== 'both'; });
      // An unnamed device only counts as a piano when there isn't a clearer one.
      var sure = devs.filter(function (n) { var k = kindOf(n); return k === 'piano' || k === 'both'; });
      this.pianos = sure.length ? sure : devs.filter(function (n) { return kindOf(n) !== 'drums'; });
      var padded = devs.filter(function (n) { return kindOf(n) === 'both'; });
      this.padDevices = padded.length ? padded : devs.filter(function (n) { return !kindOf(n); });
      if (!this.pianos.length) this.liftAll();
      this.setState('ready');
    },

    setState: function (s) { this.state = s; status.emit(s); },

    // Reconnect silently on load if the browser already granted MIDI access.
    autoConnect: function () {
      var self = this;
      if (!this.midiSupported) { this.setState('unsupported'); return; }
      try {
        navigator.permissions.query({ name: 'midi' }).then(function (p) {
          if (p.state === 'granted') self.connectMidi();
        }).catch(function () {});
      } catch (e) { /* permissions API missing */ }
    },

    statusLabel: function (instrument) {
      if (instrument === 'piano') {
        if (this.state === 'ready') return this.pianos.length ? this.pianos[0] : 'No piano found';
        if (this.state === 'unsupported') return 'On-screen keys';
        if (this.state === 'idle') return 'Connect piano';
      }
      if (instrument === 'pads') {
        if (this.state === 'ready') return this.padDevices.length ? this.padDevices[0] : 'No pads found';
        if (this.state === 'idle') return 'Connect pads';
      }
      switch (this.state) {
        case 'ready': return this.devices.length ? this.devices[0] : 'No kit found';
        case 'connecting': return 'Connecting';
        case 'denied': return 'MIDI blocked';
        case 'unsupported': return 'On-screen pads';
        default: return 'Connect kit';
      }
    }
  };

  // Native bridge for a future iOS/Android wrapper.
  window.veytraMidi = function (s, d1, d2, ts) { input.handleMidi([s, d1, d2], ts); };

  // On the piano, the middle row plays C to C from middle C, the row above has the black keys,
  // and the bottom row is the octave below. Positions, not letters, so any keyboard layout works.
  var PIANO_KEYS = {
    KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72,
    KeyZ: 48, KeyX: 50, KeyC: 52, KeyV: 53, KeyB: 55, KeyN: 57, KeyM: 59
  };
  // The pads are the four-by-four block from 1 to 4 down to Z to V.
  var PAD_KEYS = {
    Digit1: 'p1', Digit2: 'p2', Digit3: 'p3', Digit4: 'p4', KeyQ: 'p5', KeyW: 'p6', KeyE: 'p7', KeyR: 'p8',
    KeyA: 'p9', KeyS: 'p10', KeyD: 'p11', KeyF: 'p12', KeyZ: 'p13', KeyX: 'p14', KeyC: 'p15', KeyV: 'p16'
  };
  function pianoKey(e, down) {
    var note = PIANO_KEYS[e.code];
    if (note != null) input.emitKey(down, note, e.shiftKey ? 120 : 84, e.timeStamp || performance.now(), 'keys', e.shiftKey);
  }
  window.addEventListener('keyup', function (e) { if (input.mode === 'piano') pianoKey(e, false); });
  window.addEventListener('blur', function () { if (input.lastSource === 'keys') input.liftAll(); });

  // Computer keyboard: A S D F G H J for the lanes, Space for kick.
  window.addEventListener('keydown', function (e) {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    // Typing in a box shouldn't play notes. Tick boxes and sliders don't use these keys.
    if ((tag === 'INPUT' && !/^(checkbox|radio|range)$/.test(e.target.type)) || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (input.mode === 'piano') { pianoKey(e, true); return; }
    if (input.mode === 'pads') {
      if (PAD_KEYS[e.code]) input.emitHit(PAD_KEYS[e.code], e.shiftKey ? 124 : 92, e.timeStamp || performance.now(), 'keys', null, e.shiftKey);
      return;
    }
    var lane = V.KEY_TO_LANE[(e.key || '').toLowerCase()];
    if (!lane) return;
    var screen = document.body.dataset.screen;
    if (screen === 'play' || screen === 'kit') e.preventDefault();
    else if (lane === 'kick') return; // let Space work normally on menus
    input.emitHit(lane, e.shiftKey ? 124 : 92, e.timeStamp || performance.now(), 'keys', null, e.shiftKey);
  });
})(window.V);
