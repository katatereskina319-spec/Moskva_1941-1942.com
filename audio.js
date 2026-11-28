/* =====================================================================
   audio.js — фоновая военная музыка с кнопкой включения/выключения.
   1) Если рядом лежит файл audio/music.mp3 — играет он (по кругу).
   2) Иначе браузер сам «исполняет» оригинальный маршевый наигрыш
      (Web Audio API: духовые, бас, барабан). Внешние файлы не нужны.
   ===================================================================== */
(function () {
  "use strict";
  var ctx = null, bus = null, timer = null, playing = false, fileAudio = null, noiseBuf = null;
  var BPM = 104, BEAT = 60 / BPM, LOOP_BEATS = 32;

  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* Мелодия (си-минор → ля минор): [доля, нота MIDI, длительность в долях] */
  var MELODY = [
    [0, 69, 1.5], [1.5, 72, .5], [2, 76, 1], [3, 76, 1],
    [4, 74, 1.5], [5.5, 72, .5], [6, 71, 1], [7, 69, 1],
    [8, 72, 1.5], [9.5, 71, .5], [10, 69, 1], [11, 67, 1],
    [12, 69, 2], [14, 64, 2],
    [16, 69, 1.5], [17.5, 72, .5], [18, 76, 1], [19, 81, 1],
    [20, 71, 1.5], [21.5, 68, .5], [22, 64, 1], [23, 68, 1],
    [24, 69, 1], [25, 72, 1], [26, 76, 1], [27, 74, 1],
    [28, 72, 1], [29, 71, 1], [30, 69, 2]
  ];
  var ROOTS  = [45, 50, 48, 45, 45, 40, 45, 45];
  var CHORDS = [[57, 60, 64], [62, 65, 69], [60, 64, 67], [57, 60, 64], [57, 60, 64], [59, 64, 68], [57, 60, 64], [57, 60, 64]];

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    var len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseBuf = b;
    return true;
  }

  function tone(t, f, dur, type, vol, cutoff) {
    var o = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f;
    fl.type = "lowpass"; fl.frequency.value = cutoff || 1800;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.setTargetAtTime(vol * 0.6, t + 0.05, 0.2);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.92, 0.05);
    o.connect(fl); fl.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.25);
  }

  function snare(t, vol) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), hp = ctx.createBiquadFilter();
    s.buffer = noiseBuf; hp.type = "highpass"; hp.frequency.value = 1500;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    s.connect(hp); hp.connect(g); g.connect(bus);
    s.start(t); s.stop(t + 0.16);
  }

  function kick(t) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.22);
  }

  function scheduleLoop(t0) {
    var i;
    MELODY.forEach(function (n) { tone(t0 + n[0] * BEAT, hz(n[1]), n[2] * BEAT * 0.95, "sawtooth", 0.11, 2200); });
    for (var bar = 0; bar < 8; bar++) {
      var tb = t0 + bar * 4 * BEAT, root = ROOTS[bar], ch = CHORDS[bar];
      for (i = 0; i < 4; i++) {
        var t = tb + i * BEAT;
        tone(t, hz(i % 2 ? root + 7 : root), BEAT * 0.8, "triangle", 0.2, 700);   // бас «ум-па»
        if (i % 2) ch.forEach(function (m) { tone(t, hz(m), BEAT * 0.45, "square", 0.025, 1200); }); // аккорд «па»
        if (i % 2 === 0) kick(t); else snare(t, 0.22);                                              // барабан
        snare(t + BEAT * 0.75, 0.07);                                                                // дробь
      }
    }
  }

  function startSynth() {
    if (!init()) return false;
    stopSynth();
    bus = ctx.createGain(); bus.gain.value = 0.55; bus.connect(ctx.destination);
    var next = ctx.currentTime + 0.15;
    (function loop() {
      if (!playing) return;
      scheduleLoop(next);
      var wait = (next + LOOP_BEATS * BEAT - ctx.currentTime - 1) * 1000;
      next += LOOP_BEATS * BEAT;
      timer = setTimeout(loop, Math.max(500, wait));
    })();
    return true;
  }

  function stopSynth() {
    clearTimeout(timer); timer = null;
    if (bus) {
      var b = bus; bus = null;
      try { b.gain.setTargetAtTime(0, ctx.currentTime, 0.05); } catch (e) {}
      setTimeout(function () { try { b.disconnect(); } catch (e) {} }, 400);
    }
  }

  function start() {
    if (playing) return;
    playing = true;
    // 1) пробуем настоящую запись audio/music.mp3
    try {
      fileAudio = new Audio("audio/music.mp3");
      fileAudio.loop = true; fileAudio.volume = 0.6;
      var p = fileAudio.play();
      if (p && p.catch) p.catch(function () { fileAudio = null; if (playing) startSynth(); });
    } catch (e) { fileAudio = null; startSynth(); }
  }

  function stop() {
    playing = false;
    if (fileAudio) { try { fileAudio.pause(); } catch (e) {} fileAudio = null; }
    stopSynth();
  }

  window.Music = { start: start, stop: stop, isPlaying: function () { return playing; } };
})();
