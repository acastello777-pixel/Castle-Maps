/* Castle Maps — hidden driving game radio.
 * Original music generated in-app with WebAudio (no audio files).
 * 5 stations x 3 songs, each a full arrangement of 3+ minutes.
 * Hooks used from castle-drive.js (all optional):
 *   window.CastleDriveRadioHost = { context(), destination(), radioOn(), setRadio(on), isOpen() }
 */
(function () {
  'use strict';
  if (window.CastleRadio) return;

  var KEY = 'castle_maps_game_radio_v1';
  var LOOKAHEAD = 0.30;      // seconds scheduled ahead
  var TICK_MS = 60;
  var MIN_SONG = 180;
  var OUT_LEVEL = 0.62;
  var TRIM = { lofi: 1.0, funk: 0.95, yacht: 0.8, jazz: 0.72, rnb: 0.8 };

  // ---------------------------------------------------------------- utils
  function midiF(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // Chord symbols -> pitch classes. Root is relative to the song key.
  var QUAL = {
    '': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11],
    '9': [0, 4, 7, 10, 14], 'm9': [0, 3, 7, 10, 14], 'maj9': [0, 4, 7, 11, 14], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9],
    '13': [0, 4, 10, 14, 21], 'm11': [0, 3, 7, 10, 14, 17], '7s9': [0, 4, 10, 13], 'sus': [0, 5, 7], '69': [0, 4, 7, 9, 14],
    'm7b5': [0, 3, 6, 10], 'dim7': [0, 3, 6, 9], '7b9': [0, 4, 10, 13], 'add9': [0, 4, 7, 14], 'maj7s11': [0, 4, 7, 11, 18]
  };
  function parseChord(sym) {
    var m = /^([A-G])([#b]?)(.*)$/.exec(sym);
    var base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    var q = m[3];
    if (!QUAL[q]) q = '';
    return { pc: (base + 12) % 12, iv: QUAL[q], sym: sym };
  }
  // Voice a chord smoothly near the previous voicing, inside [lo, hi].
  function voice(ch, lo, hi, prev) {
    var pcs = ch.iv.map(function (i) { return (ch.pc + i) % 12; });
    var best = null, bestScore = 1e9;
    for (var start = lo; start <= lo + 11; start++) {
      var notes = [], n = start;
      // build ascending chord starting at/after "start" with first note a chord tone
      while (pcs.indexOf(n % 12) === -1) n++;
      var idx = pcs.indexOf(n % 12);
      var cur = n;
      for (var k = 0; k < pcs.length; k++) {
        var pc = pcs[(idx + k) % pcs.length];
        while (cur % 12 !== pc) cur++;
        notes.push(cur); cur++;
      }
      if (notes[notes.length - 1] > hi + 4) continue;
      var score;
      if (prev) {
        score = 0;
        for (var a = 0; a < notes.length; a++) {
          var d = 99; for (var b = 0; b < prev.length; b++) d = Math.min(d, Math.abs(notes[a] - prev[b]));
          score += d;
        }
      } else score = Math.abs(notes[0] - (lo + 3));
      if (score < bestScore) { bestScore = score; best = notes; }
    }
    return best;
  }

  // ---------------------------------------------------------------- songs
  // Sections: n name, b bars, d drums level 0..4, bs bass style, k keys style, l lead style, p progression
  function S(n, b, d, bs, k, l, p) { return { n: n, b: b, d: d, bs: bs, k: k, l: l, p: p }; }

  var STATIONS = [
    { id: 'lofi', name: 'Lofi', songs: [
      { title: 'Porch Light', bpm: 76, swing: 0.17, key: 5, vinyl: true, keys: 'rhodes', leadTone: 'ep',
        prog: { A: ['Fmaj9', 'Dm9', 'Bbmaj7', 'C13'], B: ['Dm9', 'G13', 'Cmaj9', 'A7b9'], C: ['Bbmaj7', 'Am7', 'Gm9', 'C13'], D: ['Fmaj9', 'Ebmaj9', 'Dm9', 'Dbmaj9'], E: ['Bbmaj7', 'C13', 'Fmaj9', 'Fmaj9'] },
        form: [S('intro', 4, 0, 'none', 'pad', 'none', 'A'), S('intro', 4, 1, 'soft', 'comp', 'none', 'A'),
          S('verse', 8, 2, 'soft', 'comp', 'sparse', 'A'), S('verse', 8, 2, 'soft', 'comp', 'answer', 'B'),
          S('chorus', 8, 3, 'soft', 'comp', 'hook', 'C'), S('verse2', 8, 3, 'soft', 'arp', 'vary', 'B'),
          S('verse2', 8, 2, 'soft', 'comp', 'vary', 'A'), S('bridge', 8, 1, 'none', 'pad', 'bridge', 'D'),
          S('chorus', 8, 3, 'soft', 'comp', 'hook', 'C'), S('chorus', 8, 3, 'soft', 'arp', 'hook2', 'C'),
          S('outro', 4, 2, 'soft', 'comp', 'sparse', 'A'), S('outro', 4, 0, 'none', 'pad', 'none', 'E')] },
      { title: 'Late Bus Home', bpm: 72, swing: 0.2, key: 2, vinyl: true, keys: 'rhodes', leadTone: 'vibes',
        prog: { A: ['Dm9', 'Bm7b5', 'E7b9', 'A7'], B: ['Gm9', 'C13', 'Fmaj7', 'Em7b5'], C: ['Bbmaj7', 'A7', 'Dm9', 'Dm9'], D: ['Gm9', 'Gm9', 'A7s9', 'A7s9'] },
        form: [S('intro', 4, 0, 'none', 'pad', 'none', 'C'), S('intro', 4, 1, 'soft', 'comp', 'sparse', 'A'),
          S('verse', 8, 2, 'soft', 'comp', 'sparse', 'A'), S('verse', 8, 2, 'walk', 'comp', 'answer', 'B'),
          S('chorus', 8, 3, 'soft', 'comp', 'hook', 'C'), S('verse2', 8, 3, 'walk', 'arp', 'vary', 'A'),
          S('verse2', 8, 2, 'soft', 'comp', 'vary', 'B'), S('bridge', 8, 1, 'none', 'pad', 'bridge', 'D'),
          S('chorus', 8, 3, 'soft', 'comp', 'hook', 'C'), S('chorus', 8, 3, 'walk', 'arp', 'hook2', 'A'),
          S('outro', 4, 1, 'soft', 'comp', 'sparse', 'B'), S('outro', 2, 0, 'none', 'pad', 'none', 'C')] },
      { title: 'Window Seat', bpm: 80, swing: 0.15, key: 8, vinyl: true, keys: 'rhodes', leadTone: 'ep',
        prog: { A: ['Abmaj9', 'Fm9', 'Dbmaj9', 'Eb13'], B: ['Bbm9', 'Eb13', 'Abmaj9', 'Gm7b5'], C: ['Dbmaj9', 'Cm7', 'Bbm9', 'Eb13'], D: ['Fm9', 'Emaj9', 'Eb13', 'D7b9'] },
        form: [S('intro', 4, 0, 'none', 'arp', 'none', 'A'), S('intro', 4, 1, 'soft', 'comp', 'none', 'A'),
          S('verse', 8, 2, 'soft', 'comp', 'sparse', 'A'), S('verse', 8, 2, 'soft', 'arp', 'answer', 'B'),
          S('chorus', 8, 3, 'soft', 'comp', 'hook', 'C'), S('verse2', 8, 3, 'soft', 'comp', 'vary', 'A'),
          S('verse2', 8, 2, 'soft', 'arp', 'vary', 'B'), S('bridge', 8, 1, 'soft', 'pad', 'bridge', 'D'),
          S('chorus', 8, 3, 'soft', 'comp', 'hook', 'C'), S('chorus', 8, 3, 'soft', 'arp', 'hook2', 'C'),
          S('outro', 4, 1, 'soft', 'comp', 'answer', 'A'), S('outro', 4, 0, 'none', 'pad', 'none', 'A')] }
    ] },
    { id: 'funk', name: 'Funk', songs: [
      { title: 'Sidewalk Strut', bpm: 106, swing: 0.06, key: 4, keys: 'clav', leadTone: 'clav',
        prog: { A: ['E9', 'E9', 'E9', 'E9'], B: ['A9', 'A9', 'E9', 'E9'], C: ['G9', 'A9', 'E9', 'E9'], D: ['C#m7', 'F#9', 'Bm7', 'E9'] },
        form: [S('intro', 4, 1, 'none', 'stab', 'none', 'A'), S('intro', 4, 3, 'funk', 'stab', 'riff', 'A'),
          S('verse', 8, 3, 'funk', 'stab', 'riff', 'A'), S('verse', 8, 3, 'funk', 'stab', 'answer', 'B'),
          S('chorus', 8, 4, 'funk', 'stab', 'hook', 'C'), S('verse2', 8, 4, 'funk', 'stab', 'vary', 'A'),
          S('verse2', 8, 3, 'funk', 'stab', 'vary', 'B'), S('bridge', 8, 2, 'soft', 'pad', 'bridge', 'D'),
          S('chorus', 8, 4, 'funk', 'stab', 'hook', 'C'), S('chorus', 8, 4, 'funk', 'stab', 'hook2', 'C'),
          S('outro', 8, 3, 'funk', 'stab', 'riff', 'A'), S('outro', 4, 1, 'none', 'stab', 'none', 'A')] },
      { title: 'Gold Tooth Grin', bpm: 112, swing: 0.05, key: 9, keys: 'clav', leadTone: 'clav',
        prog: { A: ['Am7', 'Am7', 'D9', 'D9'], B: ['Am7', 'G9', 'Am7', 'E7s9'], C: ['Fmaj7', 'G9', 'Am7', 'Am7'], D: ['Dm9', 'Dm9', 'E7s9', 'E7s9'] },
        form: [S('intro', 4, 2, 'funk', 'stab', 'none', 'A'), S('intro', 4, 3, 'funk', 'stab', 'riff', 'A'),
          S('verse', 8, 3, 'funk', 'stab', 'riff', 'A'), S('verse', 8, 4, 'funk', 'stab', 'answer', 'B'),
          S('chorus', 8, 4, 'funk', 'stab', 'hook', 'C'), S('verse2', 8, 3, 'funk', 'stab', 'vary', 'B'),
          S('verse2', 8, 4, 'funk', 'stab', 'vary', 'A'), S('bridge', 8, 1, 'soft', 'pad', 'bridge', 'D'),
          S('chorus', 8, 4, 'funk', 'stab', 'hook', 'C'), S('chorus', 8, 4, 'funk', 'stab', 'hook2', 'A'),
          S('outro', 8, 3, 'funk', 'stab', 'riff', 'A'), S('outro', 6, 2, 'funk', 'stab', 'none', 'A')] },
      { title: 'Night Shift', bpm: 100, swing: 0.08, key: 7, keys: 'clav', leadTone: 'ep',
        prog: { A: ['Gm7', 'Gm7', 'C9', 'C9'], B: ['Ebmaj9', 'D7s9', 'Gm7', 'Gm7'], C: ['Cm7', 'F9', 'Bbmaj7', 'D7s9'], D: ['Abmaj7', 'Abmaj7', 'D7s9', 'D7s9'] },
        form: [S('intro', 4, 1, 'none', 'stab', 'none', 'A'), S('intro', 4, 3, 'funk', 'stab', 'none', 'A'),
          S('verse', 8, 3, 'funk', 'stab', 'riff', 'A'), S('verse', 8, 3, 'funk', 'stab', 'answer', 'B'),
          S('chorus', 8, 4, 'funk', 'stab', 'hook', 'C'), S('verse2', 8, 4, 'funk', 'stab', 'vary', 'A'),
          S('verse2', 8, 3, 'funk', 'stab', 'vary', 'B'), S('bridge', 8, 2, 'soft', 'pad', 'bridge', 'D'),
          S('chorus', 8, 4, 'funk', 'stab', 'hook', 'C'), S('chorus', 8, 4, 'funk', 'stab', 'hook2', 'C'),
          S('outro', 4, 3, 'funk', 'stab', 'riff', 'A'), S('outro', 4, 1, 'soft', 'pad', 'none', 'A')] }
    ] },
    { id: 'yacht', name: 'Yacht rock', songs: [
      { title: 'Harbor Lights', bpm: 98, swing: 0.03, key: 0, keys: 'ep', leadTone: 'ep',
        prog: { A: ['Cmaj7', 'Bm7', 'Em7', 'A7'], B: ['Fmaj7', 'Em7', 'Dm7', 'G13'], C: ['Am7', 'D9', 'Gmaj7', 'Cmaj7'], D: ['Dm7', 'G13', 'Cmaj7', 'E7b9'] },
        form: [S('intro', 4, 1, 'soft', 'arp', 'none', 'A'), S('intro', 4, 2, 'yacht', 'comp', 'sparse', 'A'),
          S('verse', 8, 3, 'yacht', 'comp', 'sparse', 'A'), S('verse', 8, 3, 'yacht', 'comp', 'answer', 'B'),
          S('prechorus', 4, 3, 'yacht', 'comp', 'vary', 'D'), S('chorus', 8, 4, 'yacht', 'comp', 'hook', 'C'),
          S('verse2', 8, 3, 'yacht', 'arp', 'vary', 'A'), S('verse2', 8, 3, 'yacht', 'comp', 'vary', 'B'),
          S('bridge', 8, 2, 'soft', 'pad', 'bridge', 'D'), S('chorus', 8, 4, 'yacht', 'comp', 'hook', 'C'),
          S('chorus', 8, 4, 'yacht', 'comp', 'hook2', 'C'), S('outro', 4, 2, 'yacht', 'arp', 'sparse', 'A'),
          S('outro', 4, 1, 'soft', 'pad', 'none', 'A')] },
      { title: 'Sunday Sail', bpm: 104, swing: 0.02, key: 7, keys: 'ep', leadTone: 'guitar',
        prog: { A: ['Gmaj7', 'F#m7', 'Bm7', 'E7'], B: ['Cmaj7', 'Bm7', 'Am7', 'D13'], C: ['Em7', 'A9', 'Dmaj7', 'Gmaj7'], D: ['Am7', 'D13', 'Bm7', 'E7b9'] },
        form: [S('intro', 4, 1, 'soft', 'arp', 'none', 'B'), S('intro', 4, 2, 'yacht', 'comp', 'none', 'A'),
          S('verse', 8, 3, 'yacht', 'comp', 'sparse', 'A'), S('verse', 8, 3, 'yacht', 'comp', 'answer', 'B'),
          S('prechorus', 4, 3, 'yacht', 'comp', 'vary', 'D'), S('chorus', 8, 4, 'yacht', 'comp', 'hook', 'C'),
          S('verse2', 8, 3, 'yacht', 'arp', 'vary', 'A'), S('verse2', 8, 3, 'yacht', 'comp', 'vary', 'B'),
          S('bridge', 8, 2, 'soft', 'pad', 'bridge', 'D'), S('chorus', 8, 4, 'yacht', 'comp', 'hook', 'C'),
          S('chorus', 8, 4, 'yacht', 'comp', 'hook2', 'C'), S('outro', 4, 2, 'yacht', 'arp', 'answer', 'B'),
          S('outro', 4, 1, 'soft', 'pad', 'none', 'A')] },
      { title: 'Coastline Drive', bpm: 94, swing: 0.04, key: 3, keys: 'ep', leadTone: 'ep',
        prog: { A: ['Ebmaj7', 'Dm7', 'Gm7', 'C7'], B: ['Abmaj7', 'Gm7', 'Fm7', 'Bb13'], C: ['Cm7', 'F9', 'Bbmaj7', 'Ebmaj7'], D: ['Fm7', 'Bb13', 'Ebmaj7', 'G7b9'] },
        form: [S('intro', 4, 0, 'none', 'pad', 'sparse', 'A'), S('intro', 4, 2, 'yacht', 'comp', 'none', 'A'),
          S('verse', 8, 3, 'yacht', 'comp', 'sparse', 'A'), S('verse', 8, 3, 'yacht', 'comp', 'answer', 'B'),
          S('prechorus', 4, 3, 'yacht', 'comp', 'vary', 'D'), S('chorus', 8, 4, 'yacht', 'comp', 'hook', 'C'),
          S('verse2', 8, 3, 'yacht', 'arp', 'vary', 'A'), S('verse2', 8, 3, 'yacht', 'comp', 'vary', 'B'),
          S('bridge', 8, 1, 'soft', 'pad', 'bridge', 'D'), S('chorus', 8, 4, 'yacht', 'comp', 'hook', 'C'),
          S('chorus', 8, 4, 'yacht', 'comp', 'hook2', 'C'), S('outro', 4, 2, 'yacht', 'arp', 'sparse', 'A'),
          S('outro', 4, 0, 'none', 'pad', 'none', 'A')] }
    ] },
    { id: 'jazz', name: 'Jazz', songs: [
      { title: 'Corner Booth', bpm: 132, swing: 0.3, key: 10, keys: 'piano', leadTone: 'piano', ride: true,
        prog: { A: ['Bbm7', 'Eb13', 'Abmaj7', 'Abmaj7', 'Dbmaj7', 'Dm7b5', 'G7b9', 'Cm7', 'F7', 'Bbm7', 'Eb13', 'Abmaj7'],
                B: ['Dbmaj7', 'Dbm7', 'Cm7', 'F7', 'Bbm7', 'Eb13', 'Abmaj7', 'G7b9'],
                C: ['Fm7', 'Bb13', 'Ebmaj7', 'Ebmaj7', 'Dm7b5', 'G7b9', 'Cm7', 'F7'] },
        form: [S('intro', 4, 1, 'walk', 'comp', 'none', 'B'), S('head', 12, 3, 'walk', 'comp', 'hook', 'A'),
          S('solo', 12, 3, 'walk', 'comp', 'solo', 'A'), S('solo', 12, 3, 'walk', 'comp', 'solo2', 'A'),
          S('bridge', 8, 2, 'walk', 'comp', 'bridge', 'C'), S('solo', 8, 3, 'walk', 'comp', 'solo', 'B'), S('solo', 12, 3, 'walk', 'comp', 'solo2', 'A'),
          S('head', 12, 3, 'walk', 'comp', 'hook', 'A'), S('head', 12, 4, 'walk', 'comp', 'hook2', 'A'),
          S('outro', 4, 2, 'walk', 'comp', 'sparse', 'B'), S('outro', 4, 0, 'none', 'pad', 'none', 'B')] },
      { title: 'Blue Awning', bpm: 120, swing: 0.31, key: 5, keys: 'piano', leadTone: 'vibes', ride: true,
        prog: { A: ['Fm7', 'Bb13', 'Ebmaj7', 'Abmaj7', 'Dbmaj7', 'G7b9', 'Cm7', 'C7b9'],
                B: ['Fm7', 'Fm7', 'Bbm7', 'Bbm7', 'Gm7b5', 'C7b9', 'Fm7', 'C7b9'],
                C: ['Abmaj7', 'Dbmaj7', 'Gm7b5', 'C7b9', 'Fm7', 'Bb13', 'Ebmaj7', 'C7b9'] },
        form: [S('intro', 4, 1, 'walk', 'comp', 'none', 'C'), S('head', 8, 3, 'walk', 'comp', 'hook', 'A'),
          S('head', 8, 3, 'walk', 'comp', 'answer', 'B'), S('solo', 8, 3, 'walk', 'comp', 'solo', 'A'),
          S('solo', 8, 3, 'walk', 'comp', 'solo2', 'B'), S('bridge', 8, 2, 'walk', 'comp', 'bridge', 'C'),
          S('solo', 8, 4, 'walk', 'comp', 'solo2', 'A'), S('solo', 8, 3, 'walk', 'comp', 'solo', 'B'), S('solo', 8, 3, 'walk', 'comp', 'solo2', 'A'), S('head', 8, 3, 'walk', 'comp', 'hook', 'A'),
          S('head', 8, 3, 'walk', 'comp', 'hook2', 'B'), S('outro', 4, 1, 'walk', 'comp', 'sparse', 'C'),
          S('outro', 4, 0, 'none', 'pad', 'none', 'A')] },
      { title: 'After Hours Trio', bpm: 108, swing: 0.28, key: 0, keys: 'piano', leadTone: 'piano', ride: true, brushes: true,
        prog: { A: ['Cmaj7', 'A7b9', 'Dm7', 'G13', 'Em7', 'A7b9', 'Dm7', 'G13'],
                B: ['Fmaj7', 'Fm6', 'Em7', 'A7b9', 'Dm7', 'G13', 'Cmaj7', 'G13'],
                C: ['Am7', 'D13', 'Gmaj7', 'Gmaj7', 'Gm7', 'C13', 'Fmaj7', 'E7b9'] },
        form: [S('intro', 4, 1, 'walk', 'comp', 'none', 'B'), S('head', 8, 2, 'walk', 'comp', 'hook', 'A'),
          S('head', 8, 3, 'walk', 'comp', 'answer', 'B'), S('solo', 8, 3, 'walk', 'comp', 'solo', 'A'),
          S('solo', 8, 3, 'walk', 'comp', 'solo2', 'B'), S('bridge', 8, 2, 'walk', 'comp', 'bridge', 'C'), S('solo', 8, 3, 'walk', 'comp', 'solo2', 'B'),
          S('solo', 8, 3, 'walk', 'comp', 'solo', 'A'), S('head', 8, 3, 'walk', 'comp', 'hook', 'A'),
          S('head', 8, 3, 'walk', 'comp', 'hook2', 'B'), S('outro', 4, 1, 'walk', 'comp', 'sparse', 'B'),
          S('outro', 2, 0, 'none', 'pad', 'none', 'A')] }
    ] },
    { id: 'rnb', name: 'R&B', songs: [
      { title: 'Velvet Evening', bpm: 84, swing: 0.1, key: 1, keys: 'ep', leadTone: 'ep',
        prog: { A: ['Dbmaj9', 'Cm7', 'Bbm9', 'Eb13'], B: ['Gbmaj9', 'Fm7', 'Bbm9', 'Eb13'], C: ['Bbm9', 'Abm9', 'Gbmaj9', 'Ab13'], D: ['Ebm9', 'Ab13', 'Dbmaj9', 'C7b9'] },
        form: [S('intro', 4, 0, 'none', 'pad', 'sparse', 'A'), S('intro', 4, 2, 'rnb', 'comp', 'none', 'A'),
          S('verse', 8, 3, 'rnb', 'comp', 'sparse', 'A'), S('verse', 8, 3, 'rnb', 'comp', 'answer', 'B'),
          S('prechorus', 4, 3, 'rnb', 'comp', 'vary', 'D'), S('chorus', 8, 4, 'rnb', 'comp', 'hook', 'C'),
          S('verse2', 8, 3, 'rnb', 'arp', 'vary', 'A'), S('verse2', 8, 3, 'rnb', 'comp', 'vary', 'B'),
          S('bridge', 8, 1, 'soft', 'pad', 'bridge', 'D'), S('chorus', 8, 4, 'rnb', 'comp', 'hook', 'C'),
          S('chorus', 8, 4, 'rnb', 'comp', 'hook2', 'C'), S('outro', 4, 2, 'rnb', 'arp', 'sparse', 'A'),
          S('outro', 4, 0, 'none', 'pad', 'none', 'A')] },
      { title: 'Slow Glow', bpm: 78, swing: 0.12, key: 6, keys: 'ep', leadTone: 'ep',
        prog: { A: ['Gbmaj9', 'Fm7', 'Ebm9', 'Ab13'], B: ['Cbmaj9', 'Bbm7', 'Ebm9', 'Ab13'], C: ['Ebm9', 'Dbm9', 'Cbmaj9', 'Db13'], D: ['Abm9', 'Db13', 'Gbmaj9', 'F7b9'] },
        form: [S('intro', 4, 0, 'none', 'pad', 'none', 'A'), S('intro', 4, 2, 'rnb', 'comp', 'sparse', 'A'),
          S('verse', 8, 3, 'rnb', 'comp', 'sparse', 'A'), S('verse', 8, 3, 'rnb', 'comp', 'answer', 'B'),
          S('prechorus', 4, 2, 'rnb', 'comp', 'vary', 'D'), S('chorus', 8, 4, 'rnb', 'comp', 'hook', 'C'),
          S('verse2', 8, 3, 'rnb', 'arp', 'vary', 'A'), S('verse2', 8, 3, 'rnb', 'comp', 'vary', 'B'),
          S('bridge', 8, 1, 'soft', 'pad', 'bridge', 'D'), S('chorus', 8, 4, 'rnb', 'comp', 'hook', 'C'),
          S('chorus', 8, 4, 'rnb', 'comp', 'hook2', 'C'), S('outro', 4, 2, 'rnb', 'arp', 'answer', 'A'),
          S('outro', 2, 0, 'none', 'pad', 'none', 'A')] },
      { title: 'City Lights Slow Jam', bpm: 90, swing: 0.09, key: 10, keys: 'ep', leadTone: 'guitar',
        prog: { A: ['Bbmaj9', 'Am7', 'Gm9', 'C13'], B: ['Ebmaj9', 'Dm7', 'Gm9', 'C13'], C: ['Gm9', 'Fm9', 'Ebmaj9', 'F13'], D: ['Cm9', 'F13', 'Bbmaj9', 'A7b9'] },
        form: [S('intro', 4, 1, 'soft', 'arp', 'none', 'A'), S('intro', 4, 2, 'rnb', 'comp', 'sparse', 'A'),
          S('verse', 8, 3, 'rnb', 'comp', 'sparse', 'A'), S('verse', 8, 3, 'rnb', 'comp', 'answer', 'B'),
          S('prechorus', 4, 3, 'rnb', 'comp', 'vary', 'D'), S('chorus', 8, 4, 'rnb', 'comp', 'hook', 'C'),
          S('verse2', 8, 3, 'rnb', 'arp', 'vary', 'A'), S('verse2', 8, 3, 'rnb', 'comp', 'vary', 'B'),
          S('bridge', 8, 1, 'soft', 'pad', 'bridge', 'D'), S('chorus', 8, 4, 'rnb', 'comp', 'hook', 'C'),
          S('chorus', 8, 4, 'rnb', 'comp', 'hook2', 'C'), S('outro', 4, 2, 'rnb', 'arp', 'sparse', 'A'),
          S('outro', 4, 1, 'soft', 'pad', 'none', 'A')] }
    ] }
  ];

  // ---------------------------------------------------------------- arrangement
  // Builds a flat list of bars: { sec, barInSec, secBars, chord, nextChord, idx, fill, last }
  function arrange(song) {
    var bars = [];
    song.form.forEach(function (sec, si) {
      var prog = song.prog[sec.p].map(parseChord);
      for (var b = 0; b < sec.b; b++) {
        bars.push({ sec: sec, si: si, barInSec: b, secBars: sec.b, chord: prog[b % prog.length], progLen: prog.length, idx: bars.length });
      }
    });
    for (var i = 0; i < bars.length; i++) {
      var nx = bars[i + 1];
      bars[i].nextChord = nx ? nx.chord : bars[i].chord;
      bars[i].sectionEnd = !nx || nx.si !== bars[i].si;
      bars[i].last = !nx;
    }
    var barSec = 240 / song.bpm;
    return { bars: bars, barSec: barSec, duration: bars.length * barSec };
  }

  // ---------------------------------------------------------------- buffers
  var bufCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function buffers(ctx) {
    if (bufCache && bufCache.has(ctx)) return bufCache.get(ctx);
    var sr = ctx.sampleRate, out = {};
    var n = Math.floor(sr * 1), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = rng(7);
    for (var i = 0; i < n; i++) d[i] = r() * 2 - 1;
    out.noise = b;
    // vinyl: soft hiss + crackles + occasional pops
    n = Math.floor(sr * 3); b = ctx.createBuffer(1, n, sr); d = b.getChannelData(0); r = rng(99);
    var vrate = sr / 48000; // keep crackle density and pop length the same at any sample rate
    var lp = 0;
    for (i = 0; i < n; i++) {
      var w = r() * 2 - 1; lp += 0.08 * (w - lp);
      var v = lp * 0.35;
      if (r() < 0.0016 / vrate) v += (r() * 2 - 1) * (0.25 + r() * 0.5);
      d[i] = v;
    }
    for (i = 0; i < 20; i++) { var p = Math.floor(r() * (n - 400)); var amp = 0.5 + r() * 0.5; var plen = Math.floor(300 * vrate); for (var k = 0; k < plen; k++) d[p + k] += amp * Math.exp(-k / (60 * vrate)) * (k % 2 ? -1 : 1) * 0.6; }
    out.vinyl = b;
    // reverb impulse: decaying noise, stereo, slightly darkened
    n = Math.floor(sr * 1.4); b = ctx.createBuffer(2, n, sr); r = rng(1234);
    for (var c = 0; c < 2; c++) {
      d = b.getChannelData(c); var l2 = 0;
      for (i = 0; i < n; i++) { var x = (r() * 2 - 1) * Math.pow(1 - i / n, 2.6); l2 += 0.35 * (x - l2); d[i] = l2 * (i < sr * 0.012 ? i / (sr * 0.012) : 1); }
    }
    out.ir = b;
    if (bufCache) bufCache.set(ctx, out);
    return out;
  }

  // ---------------------------------------------------------------- engine (one per "deck")
  function Engine(ctx, dest) {
    this.ctx = ctx;
    var e = this;
    e.out = ctx.createGain(); e.out.gain.value = 0;
    e.comp = ctx.createDynamicsCompressor();
    e.comp.threshold.value = -20; e.comp.knee.value = 18; e.comp.ratio.value = 3.2; e.comp.attack.value = 0.006; e.comp.release.value = 0.22;
    e.lim = ctx.createDynamicsCompressor();
    e.lim.threshold.value = -3; e.lim.knee.value = 0; e.lim.ratio.value = 20; e.lim.attack.value = 0.002; e.lim.release.value = 0.08;
    e.trim = ctx.createGain(); e.trim.gain.value = 1;
    e.out.connect(e.trim); e.trim.connect(e.comp); e.comp.connect(e.lim); e.lim.connect(e.safety = ctx.createWaveShaper());
    (function (ws) { var n = 2048, c = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1, a = Math.abs(x); var y = a < 0.8 ? a : 0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19); c[i] = x < 0 ? -y : y; } ws.curve = c; ws.oversample = '2x'; })(e.safety);
    e.safety.connect(dest);

    e.duck = ctx.createGain();           // sidechain bus (keys, lead, vinyl)
    e.music = ctx.createGain();          // un-ducked bus (bass)
    e.drums = ctx.createGain();
    e.duck.connect(e.out); e.music.connect(e.out); e.drums.connect(e.out);
    e.rev = ctx.createConvolver(); e.rev.buffer = buffers(ctx).ir;
    e.revG = ctx.createGain(); e.revG.gain.value = 0.9;
    e.rev.connect(e.revG); e.revG.connect(e.out);
    e.nodes = [];
    e.station = null;
  }

  Engine.prototype.send = function (node, bus, rev, pan) {
    var ctx = this.ctx, tail = node;
    if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); tail = p; }
    tail.connect(bus);
    if (rev) { var s = ctx.createGain(); s.gain.value = rev; tail.connect(s); s.connect(this.rev); }
  };
  Engine.prototype.keep = function (src, end) { this.nodes.push({ src: src, end: end }); };
  Engine.prototype.sweep = function (now) {
    var k = [];
    for (var i = 0; i < this.nodes.length; i++) { if (this.nodes[i].end > now - 0.5) k.push(this.nodes[i]); }
    this.nodes = k;
  };
  Engine.prototype.kill = function (when) {
    var self = this;
    this.nodes.forEach(function (n) { try { n.src.stop(when); } catch (x) {} });
    this.nodes = [];
    if (this.vinylSrc) { try { this.vinylSrc.stop(when); } catch (x) {} this.vinylSrc = null; }
    setTimeout(function () { try { self.out.disconnect(); } catch (x) {} }, Math.max(0, (when - this.ctx.currentTime) * 1000) + 1500);
  };

  // --- instruments
  function env(g, t, a, peak, hold, rel, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (hold > 0) g.gain.setTargetAtTime(peak * 0.55, t + a, hold);
    g.gain.setTargetAtTime(0.0001, t + a + Math.max(0.01, end), rel);
  }
  function osc(ctx, type, f, t, stop) { var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(stop); return o; }

  Engine.prototype.kick = function (t, v, soft) {
    var ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(soft ? 120 : 160, t);
    o.frequency.exponentialRampToValueAtTime(soft ? 46 : 42, t + 0.07);
    var len = soft ? 0.32 : 0.26;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * (soft ? 0.75 : 0.95), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.drums); o.start(t); o.stop(t + len + 0.05); this.keep(o, t + len);
    // click
    if (!soft) { var c = ctx.createOscillator(), cg = ctx.createGain(); c.type = 'triangle'; c.frequency.value = 1200; cg.gain.setValueAtTime(v * 0.12, t); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.012); c.connect(cg); cg.connect(this.drums); c.start(t); c.stop(t + 0.02); this.keep(c, t + 0.02); }
    // sidechain duck
    var d = this.duck.gain, depth = this.station && this.station.id === 'lofi' ? 0.62 : 0.8;
    d.cancelScheduledValues(t); d.setValueAtTime(depth, t); d.setTargetAtTime(1, t + 0.03, 0.09);
  };
  Engine.prototype.snare = function (t, v, brush) {
    var ctx = this.ctx, B = buffers(ctx);
    var n = ctx.createBufferSource(); n.buffer = B.noise;
    var hp = ctx.createBiquadFilter(); hp.type = brush ? 'bandpass' : 'highpass'; hp.frequency.value = brush ? 3200 : 1400; hp.Q.value = 0.7;
    var g = ctx.createGain(), len = brush ? 0.16 : 0.17;
    g.gain.setValueAtTime(v * (brush ? 0.35 : 0.55), t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(hp); hp.connect(g); this.send(g, this.drums, 0.22, 0.05); n.start(t, Math.random() * 1.5); n.stop(t + len + 0.02); this.keep(n, t + len);
    if (!brush) {
      var o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle';
      o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
      og.gain.setValueAtTime(v * 0.45, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(og); this.send(og, this.drums, 0.18, 0); o.start(t); o.stop(t + 0.12); this.keep(o, t + 0.12);
    }
  };
  Engine.prototype.hat = function (t, v, open, ride) {
    var ctx = this.ctx, B = buffers(ctx);
    var n = ctx.createBufferSource(); n.buffer = B.noise;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = ride ? 5200 : 7400;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ride ? 7000 : 10000; bp.Q.value = 0.8;
    var g = ctx.createGain(), len = open ? 0.26 : ride ? 0.2 : 0.045;
    g.gain.setValueAtTime(v * (ride ? 0.22 : 0.3), t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    n.connect(hp); hp.connect(bp); bp.connect(g); this.send(g, this.drums, ride ? 0.12 : 0.05, ride ? 0.25 : -0.2);
    n.start(t, Math.random() * 1.5); n.stop(t + len + 0.02); this.keep(n, t + len);
    if (ride) { var o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.value = 3800; og.gain.setValueAtTime(v * 0.05, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(og); og.connect(this.drums); o.start(t); o.stop(t + 0.3); this.keep(o, t + 0.3); }
  };
  Engine.prototype.tom = function (t, v, f) {
    var ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.4, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    g.gain.setValueAtTime(v * 0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g); this.send(g, this.drums, 0.2, (f - 150) / 100); o.start(t); o.stop(t + 0.32); this.keep(o, t + 0.3);
  };

  Engine.prototype.bass = function (t, m, dur, v, style) {
    var ctx = this.ctx, f = midiF(m), stop = t + dur + 0.15;
    var g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = style === 'funk' ? 3 : 0.8;
    var o = ctx.createOscillator(); o.type = style === 'funk' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
    var sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = f;
    var sg = ctx.createGain(); sg.gain.value = style === 'funk' ? 0.7 : 0.9;
    var og = ctx.createGain(); og.gain.value = style === 'funk' ? 0.35 : 0.6;
    o.connect(og); sub.connect(sg); og.connect(lp); sg.connect(lp); lp.connect(g);
    var cut = style === 'funk' ? 1400 : style === 'walk' ? 700 : 520;
    lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + Math.min(dur, 0.4));
    var rel = style === 'funk' ? 0.05 : 0.09;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.55 * 0.42, t + 0.008);
    g.gain.setTargetAtTime(v * 0.38 * 0.42, t + 0.02, 0.25);
    g.gain.setTargetAtTime(0.0001, t + Math.max(0.03, dur - 0.02), rel);
    g.connect(this.music);
    o.start(t); sub.start(t); o.stop(stop); sub.stop(stop); this.keep(o, stop); this.keep(sub, stop);
  };

  Engine.prototype.keys = function (t, notes, dur, v, tone, pan) {
    var ctx = this.ctx, e = this;
    var stop = t + dur + 0.9;
    notes.forEach(function (m, i) {
      var f = midiF(m), g = ctx.createGain(), tt = t + i * (tone === 'guitar' ? 0.012 : 0.004);
      var peak = v * (tone === 'organ' ? 0.17 : 0.21) / Math.sqrt(notes.length / 3);
      if (tone === 'rhodes' || tone === 'ep') {
        // tine EP: carrier sine + FM bell partial that decays fast
        var car = osc(ctx, 'sine', f, tt, stop), mod = osc(ctx, 'sine', f * 2, tt, stop);
        var mg = ctx.createGain(); mg.gain.setValueAtTime(f * (tone === 'rhodes' ? 1.4 : 2.2), tt); mg.gain.exponentialRampToValueAtTime(f * 0.05, tt + 0.35);
        mod.connect(mg); mg.connect(car.frequency);
        var body = osc(ctx, 'sine', f * 2, tt, stop), bg = ctx.createGain(); bg.gain.value = tone === 'rhodes' ? 0.12 : 0.2;
        car.connect(g); body.connect(bg); bg.connect(g);
        e.keep(car, stop); e.keep(mod, stop); e.keep(body, stop);
        env(g, tt, 0.006, peak, 0.9, 0.18, dur * 0.8);
      } else if (tone === 'clav' || tone === 'guitar') {
        var o = osc(ctx, tone === 'clav' ? 'sawtooth' : 'triangle', f, tt, stop);
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = tone === 'clav' ? 4 : 1.2;
        lp.frequency.setValueAtTime(tone === 'clav' ? 3800 : 2600, tt); lp.frequency.exponentialRampToValueAtTime(tone === 'clav' ? 500 : 700, tt + 0.18);
        o.connect(lp); lp.connect(g); e.keep(o, stop);
        if (tone === 'guitar') { var o2 = osc(ctx, 'sine', f * 2.003, tt, stop), g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(lp); e.keep(o2, stop); }
        env(g, tt, 0.003, peak * 0.8, 0.12, 0.05, Math.min(dur, 0.22));
      } else if (tone === 'organ') {
        [1, 2, 3].forEach(function (h, j) { var o = osc(ctx, 'sine', f * h, tt, stop), hg = ctx.createGain(); hg.gain.value = [1, 0.5, 0.25][j]; o.connect(hg); hg.connect(g); e.keep(o, stop); });
        env(g, tt, 0.02, peak, 0, 0.06, dur);
      } else { // piano
        var p1 = osc(ctx, 'triangle', f, tt, stop), p2 = osc(ctx, 'sine', f * 2.001, tt, stop), pg = ctx.createGain(); pg.gain.value = 0.3;
        var lpf = ctx.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.setValueAtTime(4200, tt); lpf.frequency.exponentialRampToValueAtTime(900, tt + 0.8);
        p1.connect(lpf); p2.connect(pg); pg.connect(lpf); lpf.connect(g); e.keep(p1, stop); e.keep(p2, stop);
        env(g, tt, 0.004, peak * 1.1, 0.5, 0.15, dur * 0.7);
      }
      e.send(g, e.duck, tone === 'clav' ? 0.08 : 0.2, pan || 0);
    });
  };

  Engine.prototype.lead = function (t, m, dur, v, tone) {
    var ctx = this.ctx, f = midiF(m), stop = t + dur + 0.6, g = ctx.createGain();
    if (tone === 'vibes') {
      var o = osc(ctx, 'sine', f, t, stop), o2 = osc(ctx, 'sine', f * 4, t, stop), g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); o2.connect(g2); g2.connect(g); this.keep(o, stop); this.keep(o2, stop);
      env(g, t, 0.004, v * 0.30, 0.6, 0.2, dur);
    } else if (tone === 'clav' || tone === 'guitar') {
      this.keys(t, [m], dur, v * 1.3, tone, 0.15); return;
    } else if (tone === 'piano') {
      this.keys(t, [m], dur, v * 1.25, 'piano', 0.12); return;
    } else {
      var c = osc(ctx, 'sine', f, t, stop), md = osc(ctx, 'sine', f, t, stop), mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 0.8, t); mg.gain.exponentialRampToValueAtTime(f * 0.02, t + 0.5);
      md.connect(mg); mg.connect(c.frequency);
      var vib = osc(ctx, 'sine', 5.2, t, stop), vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.006, t + 0.4);
      vib.connect(vg); vg.connect(c.frequency);
      c.connect(g); this.keep(c, stop); this.keep(md, stop); this.keep(vib, stop);
      env(g, t, 0.012, v * 0.30, 0.8, 0.12, dur * 0.85);
    }
    this.send(g, this.duck, 0.28, 0.12);
  };

  Engine.prototype.vinyl = function () {
    if (this.vinylSrc) return;
    var ctx = this.ctx, s = ctx.createBufferSource(); s.buffer = buffers(ctx).vinyl; s.loop = true;
    var g = ctx.createGain(); g.gain.value = 0.05;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300;
    s.connect(hp); hp.connect(g); g.connect(this.duck); s.start(); this.vinylSrc = s;
  };

  // ---------------------------------------------------------------- pattern playing
  // 16-step grids per genre. Each char: K kick, k soft kick, S snare, g ghost, H hat, h soft hat, O open hat, R ride, . rest
  var DRUMS = {
    lofi:  ['K..h..g.S..hK..h', 'K..h..g.S..hk.gh', 'K..hK.g.S.gh..kh', 'K.....g.S....k..'],
    funk:  ['K.hgK.gHS.gK.hgh', 'KhKg.hgKS.kK.hgH', 'K.hgkKg.Sgh.Kghg', 'K...g...S.g.....'],
    yacht: ['K..H..H.S..H..H.', 'K..H.kH.S..HK.H.', 'K..H..H.S.kH..HO', 'K..h....S..h....'],
    jazz:  ['R.RRr.R.R.RRr.R.', 'R.RRr.R.R.RRr.RK', 'R.RRr.RRR.RRr.R.', 'R.......R.......'],
    rnb:   ['K..h..h.S..hK.h.', 'K..h.kh.S.h.K.hh', 'K.h...hKS..hk.h.', 'K.......S.......']
  };
  var FILLS = {
    lofi:  'K..hS.gS.sSsSsS.'.replace(/s/g, 'g'),
    funk:  'K.hgS.S.gSSgSSSS',
    yacht: 'K..HS.S.S.SSTTTT'.replace(/T/g, 'S'),
    jazz:  'R.RRS.S.S..S.S.S',
    rnb:   'K..hS.gS..SS.SSS'
  };

  function stepTime(barStart, step, spb, swing) {
    var t = barStart + step * spb / 4;
    if (step % 2 === 1) t += swing * spb / 2;
    return t;
  }

  Engine.prototype.playDrums = function (song, st, bar, barStart, r) {
    var id = st.id, lvl = bar.sec.d;
    if (lvl === 0 && !(bar.sectionEnd && bar.last)) return;
    var spb = 60 / song.bpm;
    var grid;
    if (bar.sectionEnd && bar.sec.d > 0 && !bar.last) grid = FILLS[id];
    else {
      var set = DRUMS[id];
      grid = set[lvl >= 4 ? 1 : lvl <= 1 ? 3 : (bar.idx % 4 === 3 ? 2 : 0)];
      if (lvl <= 1 && id !== 'jazz') grid = set[3];
      if (lvl === 1 && (id === 'jazz')) grid = set[3];
    }
    var fill = grid === FILLS[id];
    var soft = id === 'lofi';
    for (var s = 0; s < 16; s++) {
      var ch = grid.charAt(s), t = stepTime(barStart, s, spb, song.swing);
      var hum = 0.92 + r() * 0.12;
      if (ch === 'K') this.kick(t, 0.95 * hum, soft);
      else if (ch === 'k') this.kick(t, 0.6 * hum, soft);
      else if (ch === 'S') this.snare(t, (fill ? 0.55 + 0.4 * s / 16 : 0.85) * hum, song.brushes);
      else if (ch === 'g') { if (lvl >= 2 || id === 'funk') this.snare(t, 0.22 * hum, song.brushes); }
      else if (ch === 'H') this.hat(t, 0.8 * hum, false, false);
      else if (ch === 'h') this.hat(t, 0.45 * hum, false, false);
      else if (ch === 'O') this.hat(t, 0.6 * hum, true, false);
      else if (ch === 'R') this.hat(t, 0.8 * hum, false, true);
      else if (ch === 'r') this.hat(t, 0.35 * hum, false, true);
      if ((ch === 'S' || ch === 'g') && id === 'jazz') { /* jazz keeps hats on 2 & 4 */ }
      // jazz hi-hat pedal on 2 and 4
      if (id === 'jazz' && lvl >= 2 && (s === 4 || s === 12)) this.hat(t, 0.35, false, false);
      // funk / rnb extra 16th hats already in grid
    }
    if (fill && id !== 'jazz') { this.tom(stepTime(barStart, 14, spb, song.swing), 0.5, 120); }
    // crash at the start of choruses
    if (bar.barInSec === 0 && (bar.sec.n === 'chorus' || bar.sec.n === 'head') && lvl >= 3) this.hat(barStart, 0.7, true, true);
  };

  function chordRootBass(ch, octaveBase) {
    var m = octaveBase + ch.pc; if (m >= octaveBase + 12) m -= 12; return m;
  }

  Engine.prototype.playBass = function (song, st, bar, barStart, r, nextRoot) {
    var style = bar.sec.bs; if (style === 'none') return;
    var spb = 60 / song.bpm, id = st.id;
    var root = 36 + bar.chord.pc; if (root > 43) root -= 12;
    var fifth = root + 7, oct = root + 12;
    var iv = bar.chord.iv;
    var third = root + iv[1], sev = root + (iv[3] !== undefined ? iv[3] : 10);
    var self = this;
    function b(step, m, len, v) { self.bass(stepTime(barStart, step, spb, song.swing), m, len * spb / 4, v, style === 'walk' ? 'walk' : id === 'funk' ? 'funk' : 'round'); }
    var approach = nextRoot > root + 6 ? nextRoot - 1 : nextRoot < root - 6 ? nextRoot + 1 : (nextRoot === root ? root + (r() < 0.5 ? -1 : 2) : nextRoot + (nextRoot > root ? -1 : 1));
    if (style === 'walk') {
      b(0, root, 3.6, 0.8); b(4, third, 3.6, 0.72); b(8, fifth, 3.6, 0.75);
      b(12, bar.barInSec % 2 ? approach : sev, 3.6, 0.7);
      return;
    }
    if (style === 'soft') {
      b(0, root, 6, 0.75);
      if (id === 'lofi') { if (bar.idx % 2) b(10, fifth, 3, 0.55); else b(8, oct, 4, 0.5); }
      else { b(8, fifth, 5, 0.6); }
      if (bar.sectionEnd) b(14, approach, 2, 0.5);
      return;
    }
    if (style === 'funk') {
      var pat = bar.idx % 2 ? [[0, root, 2, .9], [3, root, 1, .6], [4, oct, 1, .7], [6, root, 2, .75], [8, fifth, 2, .7], [10, root, 1, .6], [11, sev, 1, .55], [12, oct, 2, .75], [14, root, 1, .7], [15, approach, 1, .5]]
                            : [[0, root, 2, .9], [2, root, 1, .55], [3, oct, 1, .7], [6, fifth, 2, .7], [8, root, 1, .8], [10, root, 1, .55], [12, sev, 2, .65], [14, oct, 1, .7]];
      if (bar.sec.n === 'chorus' && bar.idx % 4 === 2) pat.push([13, fifth + 12 > 55 ? fifth : fifth + 12, 1, .6]);
      pat.forEach(function (p) { b(p[0], p[1], p[2], p[3]); });
      return;
    }
    if (style === 'yacht') {
      b(0, root, 3, 0.85); b(3, root, 1, 0.5); b(6, oct, 2, 0.65); b(8, fifth, 3, 0.75); b(11, fifth, 1, 0.5); b(14, bar.sectionEnd ? approach : oct, 2, 0.6);
      return;
    }
    if (style === 'rnb') {
      b(0, root, 5, 0.85); b(6, root, 2, 0.55); b(8, fifth, 3, 0.7); b(11, oct, 2, 0.6); b(13, sev, 2, 0.55);
      if (bar.idx % 2) b(15, approach, 1, 0.45);
      return;
    }
  };

  Engine.prototype.playKeys = function (song, st, bar, barStart, r, prevRef) {
    var style = bar.sec.k; if (style === 'none') return;
    var spb = 60 / song.bpm, id = st.id, tone = song.keys;
    var lo = id === 'funk' ? 55 : 52, hi = 76;
    var notes = voice(bar.chord, lo, hi, prevRef.v); prevRef.v = notes;
    var self = this;
    function k(step, dur, v, nn, tn) { self.keys(stepTime(barStart, step, spb, song.swing), nn || notes, dur * spb / 4, v, tn || tone, -0.12); }
    var last = bar.sectionEnd;
    if (style === 'pad') {
      k(0, 15, 0.55);
      return;
    }
    if (style === 'arp') {
      var order = [0, 1, 2, 3, 2, 1, 0, 2];
      for (var s = 0; s < 8; s++) { var m = notes[order[s] % notes.length] + (s >= 4 ? 12 : 0); self.keys(stepTime(barStart, s * 2, spb, song.swing), [m], spb * 0.45, 0.42, tone, -0.2 + s * 0.05); }
      return;
    }
    if (style === 'stab') { // funk clav/guitar stabs on the 16ths
      var hits = bar.idx % 2 ? [[0, .6], [3, .8], [6, .6], [10, .85], [13, .6]] : [[2, .7], [3, .5], [6, .8], [8, .5], [11, .8], [14, .6]];
      if (bar.sec.d <= 1) hits = [[0, .6], [6, .6], [11, .6]];
      hits.forEach(function (h) { k(h[0], 1.2, h[1], notes.slice(1), tone); });
      return;
    }
    // comp
    if (id === 'lofi') {
      k(0, 7, 0.7); if (bar.idx % 2) k(10, 4, 0.5); else k(8, 6, 0.55);
    } else if (id === 'yacht') {
      k(0, 3, 0.55); k(4, 2, 0.45); k(7, 2, 0.5); k(10, 2, 0.45); k(14, 2, 0.4);
    } else if (id === 'jazz') {
      // sparse Charleston-ish comping, varies by bar
      var v = bar.idx % 4;
      if (v === 0) { k(0, 3, 0.55); k(6, 2, 0.5); }
      else if (v === 1) { k(4, 3, 0.5); k(11, 2, 0.55); }
      else if (v === 2) { k(2, 2, 0.45); k(8, 4, 0.55); }
      else { k(6, 2, 0.5); k(12, 3, 0.5); }
    } else if (id === 'rnb') {
      k(0, 6, 0.65); k(7, 2, 0.45); k(10, 4, 0.55); if (bar.idx % 2) k(15, 1, 0.35);
    } else {
      k(0, 6, 0.6);
    }
    if (last && id !== 'jazz') { /* let ring */ }
  };

  // Lead / melody. Motifs are scale-degree sequences fitted to the chord tones + key scale.
  var MAJOR = [0, 2, 4, 5, 7, 9, 11];
  function scaleFor(song) { return MAJOR.map(function (d) { return (d + song.key) % 12; }); }
  function fit(m, chord, scale) {
    // snap m to nearest pitch that is a chord tone (preferred) or scale tone
    var best = m, bs = 1e9;
    for (var c = m - 3; c <= m + 3; c++) {
      var pc = ((c % 12) + 12) % 12;
      var isChord = chord.iv.some(function (i) { return (chord.pc + i) % 12 === pc; });
      var isScale = scale.indexOf(pc) !== -1;
      if (!isChord && !isScale) continue;
      var sc = Math.abs(c - m) + (isChord ? 0 : 0.6);
      if (sc < bs) { bs = sc; best = c; }
    }
    return best;
  }
  // motif: list of [step, degreeOffset, lengthSteps]
  var MOTIFS = {
    hook:   [[[0, 4, 3], [3, 2, 1], [4, 3, 4], [8, 5, 2], [10, 4, 2], [12, 2, 4]], [[0, 2, 2], [2, 3, 2], [4, 4, 6], [10, 3, 2], [12, 1, 4]],
             [[0, 5, 2], [2, 4, 2], [4, 2, 3], [7, 3, 1], [8, 4, 4], [12, 0, 4]], [[0, 3, 4], [4, 2, 2], [6, 1, 2], [8, 0, 6], [14, 1, 2]]],
    hook2:  [[[0, 7, 3], [3, 5, 1], [4, 6, 4], [8, 5, 2], [10, 4, 2], [12, 2, 4]], [[0, 4, 2], [2, 5, 2], [4, 7, 4], [8, 6, 2], [10, 5, 2], [12, 4, 4]],
             [[0, 2, 4], [4, 4, 2], [6, 5, 2], [8, 4, 3], [11, 2, 1], [12, 0, 4]], [[0, 5, 6], [6, 4, 2], [8, 2, 4], [12, 3, 3]]],
    sparse: [[[2, 2, 4], [8, 4, 6]], [[0, 3, 6], [10, 2, 4]], [[4, 4, 4], [12, 1, 3]], [[0, 1, 4], [6, 2, 6]]],
    answer: [[[0, 1, 2], [2, 2, 2], [4, 3, 4], [10, 2, 2], [12, 0, 3]], [[4, 5, 3], [7, 4, 1], [8, 2, 6]], [[0, 4, 2], [3, 3, 3], [8, 1, 4], [13, 2, 2]], [[2, 2, 3], [6, 4, 2], [8, 3, 6]]],
    vary:   [[[0, 3, 1], [1, 4, 1], [2, 5, 2], [4, 4, 3], [8, 2, 2], [10, 3, 2], [12, 4, 3]], [[0, 6, 2], [2, 5, 2], [4, 4, 2], [6, 3, 2], [8, 2, 6]],
             [[0, 2, 2], [4, 5, 2], [6, 4, 2], [8, 3, 4], [12, 5, 2], [14, 4, 2]], [[0, 4, 3], [3, 6, 3], [6, 5, 2], [8, 4, 4], [12, 2, 4]]],
    bridge: [[[0, 0, 6], [8, 2, 6]], [[0, 3, 4], [6, 2, 2], [8, 1, 6]], [[0, 4, 8], [10, 3, 4]], [[0, 2, 4], [4, 1, 4], [8, 0, 8]]],
    riff:   [[[0, 0, 1], [3, 0, 1], [4, 3, 1], [6, 2, 1], [8, 0, 1], [11, 4, 1], [12, 3, 2]], [[0, 0, 1], [2, 2, 1], [3, 3, 1], [6, 0, 2], [10, 3, 1], [12, 2, 1], [14, 1, 1]],
             [[0, 4, 1], [3, 3, 1], [4, 2, 2], [8, 0, 1], [10, 0, 1], [12, 2, 2]], [[0, 0, 2], [6, 3, 1], [7, 4, 1], [8, 3, 2], [12, 2, 1], [14, 0, 1]]],
    solo:   [[[0, 2, 1], [1, 3, 1], [2, 4, 2], [4, 5, 1], [5, 4, 1], [6, 3, 2], [8, 2, 1], [9, 1, 1], [10, 0, 2], [12, 2, 3]],
             [[0, 4, 2], [3, 5, 1], [4, 6, 2], [6, 5, 1], [7, 4, 1], [8, 3, 2], [11, 2, 1], [12, 4, 3]],
             [[2, 0, 1], [3, 2, 1], [4, 4, 1], [5, 6, 1], [6, 5, 2], [8, 4, 1], [10, 3, 1], [12, 2, 2], [14, 1, 1]],
             [[0, 5, 3], [4, 4, 1], [6, 3, 1], [8, 2, 2], [10, 4, 2], [12, 3, 4]]],
    solo2:  [[[0, 7, 1], [2, 6, 1], [3, 5, 1], [4, 4, 2], [7, 5, 1], [8, 6, 2], [10, 4, 1], [11, 3, 1], [12, 2, 3]],
             [[0, 3, 1], [1, 5, 1], [2, 7, 2], [4, 6, 1], [6, 4, 2], [8, 5, 1], [9, 3, 1], [10, 2, 2], [13, 1, 2]],
             [[0, 4, 1], [2, 2, 1], [4, 3, 1], [6, 5, 1], [8, 7, 3], [12, 6, 2], [14, 5, 1]],
             [[0, 2, 2], [2, 3, 1], [4, 4, 1], [5, 5, 1], [6, 6, 2], [8, 5, 4], [12, 3, 2], [14, 2, 1]]]
  };

  Engine.prototype.playLead = function (song, st, bar, barStart, r) {
    var style = bar.sec.l; if (!style || style === 'none') return;
    var motifs = MOTIFS[style] || MOTIFS.sparse;
    // leave breathing room: in sparse/answer styles play only on some bars
    var phraseBar = bar.barInSec % 4;
    if ((style === 'sparse') && phraseBar % 2 === 1) return;
    if (style === 'answer' && phraseBar === 0 && bar.sec.n !== 'chorus') return;
    if (style === 'bridge' && phraseBar === 3) return;
    var motif = motifs[(phraseBar + (bar.si % 2) + Math.floor(bar.barInSec / 4)) % motifs.length];
    var spb = 60 / song.bpm, scale = scaleFor(song);
    var base = 72 + (st.id === 'funk' ? -3 : 0);
    // map degree offsets onto the key's major scale starting near base
    var tonic = base - (((base - song.key) % 12) + 12) % 12;
    var self = this;
    motif.forEach(function (nt, i) {
      var deg = nt[1];
      var oct = Math.floor(deg / 7), d = ((deg % 7) + 7) % 7;
      var m = tonic + 12 * oct + MAJOR[d];
      while (m < base - 5) m += 12;
      m = fit(m, bar.chord, scale);
      if (style === 'hook2' && i === 0) m += 0;
      var t = stepTime(barStart, nt[0], spb, song.swing);
      var dur = nt[2] * spb / 4 * 0.92;
      var v = 0.75 + r() * 0.2;
      if (style === 'sparse' || style === 'bridge') v *= 0.8;
      self.lead(t, m, dur, v, song.leadTone);
    });
  };

  Engine.prototype.playBar = function (song, st, arr, i, barStart, state) {
    var bar = arr.bars[i];
    var r = state.r;
    this.playDrums(song, st, bar, barStart, r);
    var nextRoot = 36 + bar.nextChord.pc; if (nextRoot > 43) nextRoot -= 12;
    this.playBass(song, st, bar, barStart, r, nextRoot);
    this.playKeys(song, st, bar, barStart, r, state.prev);
    this.playLead(song, st, bar, barStart, r);
  };

  // ---------------------------------------------------------------- song player on a deck
  function Player(engine, stationIdx, songIdx, startAt, opts) {
    opts = opts || {};
    this.e = engine;
    this.si = stationIdx; this.gi = songIdx;
    this.st = STATIONS[stationIdx]; this.song = this.st.songs[songIdx];
    engine.station = this.st;
    engine.trim.gain.value = TRIM[this.st.id] || 1;
    this.arr = arrange(this.song);
    this.bar = 0;
    this.nextBarTime = startAt;
    this.state = { r: rng(hash(this.song.title)), prev: { v: null } };
    this.ended = false;
    this.limit = opts.limit || 0; // for offline renders
    if (this.song.vinyl) engine.vinyl();
  }
  Player.prototype.scheduleUntil = function (until) {
    var guard = 0;
    while (!this.ended && this.nextBarTime < until && guard++ < 4096) {
      if (this.bar >= this.arr.bars.length) { this.ended = true; this.endTime = this.nextBarTime; break; }
      this.e.playBar(this.song, this.st, this.arr, this.bar, this.nextBarTime, this.state);
      this.bar++;
      this.nextBarTime += this.arr.barSec;
      if (this.bar >= this.arr.bars.length) { this.ended = true; this.endTime = this.nextBarTime; }
    }
    this.e.sweep(this.e.ctx.currentTime);
  };
  Player.prototype.position = function () {
    var scheduled = this.bar * this.arr.barSec;
    var ahead = Math.max(0, this.nextBarTime - this.e.ctx.currentTime);
    return clamp(scheduled - ahead, 0, this.arr.duration);
  };

  // ---------------------------------------------------------------- offline rendering (previews / tests)
  function renderOffline(stationIdx, songIdx, seconds, sampleRate) {
    var st = STATIONS[stationIdx], song = st.songs[songIdx];
    var arr = arrange(song);
    var dur = Math.min(seconds || (arr.duration + 2.5), arr.duration + 2.5);
    var ctx = new OfflineAudioContext(2, Math.ceil(dur * (sampleRate || 44100)), sampleRate || 44100);
    var eng = new Engine(ctx, ctx.destination);
    eng.out.gain.setValueAtTime(0, 0); eng.out.gain.linearRampToValueAtTime(OUT_LEVEL, 0.4);
    var p = new Player(eng, stationIdx, songIdx, 0.05);
    p.scheduleUntil(dur + 1);
    eng.out.gain.setTargetAtTime(0, Math.max(0.5, dur - 1.2), 0.35);
    return ctx.startRendering();
  }

  // ---------------------------------------------------------------- live radio
  var host = function () { return window.CastleDriveRadioHost || null; };
  var radio = {
    station: 0, song: [0, 0, 0, 0, 0], off: false,
    ctx: null, ownCtx: false, deck: null, player: null, timer: null, running: false,
    staticGain: null, ui: null, loaded: false, transitions: 0, startedAt: 0
  };
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') {
        if (typeof s.station === 'number') radio.station = clamp(s.station | 0, 0, STATIONS.length - 1);
        if (Array.isArray(s.song)) s.song.forEach(function (v, i) { if (i < 5 && typeof v === 'number') radio.song[i] = ((v | 0) % 3 + 3) % 3; });
        radio.off = s.off === true;
      }
    } catch (e) {}
    radio.loaded = true;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ station: radio.station, song: radio.song, off: radio.off })); } catch (e) {}
  }
  function hostRadioOn() {
    var h = host();
    if (h && typeof h.radioOn === 'function') return !!h.radioOn();
    try { var s = JSON.parse(localStorage.getItem('castle_maps_game_sound_v1') || 'null'); return !!(s && s.radio === true); } catch (e) { return false; }
  }
  function gameOpen() {
    var h = host();
    if (h && typeof h.isOpen === 'function') return !!h.isOpen();
    return document.body.classList.contains('castle-drive-active');
  }
  function wantPlay() { return gameOpen() && !document.hidden && hostRadioOn() && !radio.off; }

  function getCtx() {
    var h = host();
    if (h && typeof h.context === 'function') { var c = h.context(); if (c) { radio.ctx = c; radio.ownCtx = false; return c; } }
    if (!radio.ctx || !radio.ownCtx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      radio.ctx = new AC(); radio.ownCtx = true;
    }
    return radio.ctx;
  }
  function dest() {
    var h = host();
    if (h && typeof h.destination === 'function') { var d = h.destination(); if (d) return d; }
    return radio.ctx.destination;
  }
  function resume() { var c = radio.ctx; if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} } }

  function staticBlip(t) {
    var ctx = radio.ctx, B = buffers(ctx);
    var n = ctx.createBufferSource(); n.buffer = B.noise;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.22); bp.frequency.exponentialRampToValueAtTime(1200, t + 0.5);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.05); g.gain.setTargetAtTime(0.0001, t + 0.3, 0.07);
    n.connect(bp); bp.connect(g); g.connect(dest()); n.start(t); n.stop(t + 0.6);
  }

  function startTimer() { if (!radio.timer) radio.timer = setInterval(tick, TICK_MS); }
  function stopTimer() { if (radio.timer) { clearInterval(radio.timer); radio.timer = null; } }

  function tick() {
    if (!radio.running || !radio.player) { stopTimer(); return; }
    if (!wantPlay()) { pause(); return; }
    var ctx = radio.ctx, p = radio.player;
    if (ctx.state !== 'running') return;
    p.scheduleUntil(ctx.currentTime + LOOKAHEAD);
    if (p.ended && ctx.currentTime > p.endTime - 0.05) {
      // song finished: glide to the next song on this station
      var next = (p.gi + 1) % p.st.songs.length;
      changeTo(p.si, next, false);
    }
    updateUI(false);
  }

  function fadeDeck(deck, to, t, tc) { if (!deck) return; try { deck.out.gain.cancelScheduledValues(t); deck.out.gain.setTargetAtTime(to, t, tc); } catch (e) {} }

  function startDeck(si, gi, fadeIn, blip) {
    var ctx = radio.ctx, now = ctx.currentTime;
    var deck = new Engine(ctx, dest());
    var p = new Player(deck, si, gi, now + (blip ? 0.35 : 0.08));
    radio.deck = deck; radio.player = p;
    deck.out.gain.setValueAtTime(0, now);
    deck.out.gain.setTargetAtTime(OUT_LEVEL, now + (blip ? 0.3 : 0.02), fadeIn || 0.35);
    if (blip) staticBlip(now + 0.02);
    p.scheduleUntil(now + LOOKAHEAD);
  }

  function play() {
    if (!wantPlay()) return;
    var ctx = getCtx(); if (!ctx) return;
    resume();
    if (radio.running) return;
    radio.running = true;
    if (radio.deck && radio.player && !radio.player.ended) {
      fadeDeck(radio.deck, OUT_LEVEL, ctx.currentTime, 0.4);
    } else {
      if (radio.deck) radio.deck.kill(ctx.currentTime);
      startDeck(radio.station, radio.song[radio.station], 0.6, false);
    }
    startTimer();
    updateUI(true);
  }
  function pause() {
    if (!radio.running) return;
    radio.running = false;
    stopTimer();
    if (radio.deck && radio.ctx) {
      var d = radio.deck, t = radio.ctx.currentTime;
      fadeDeck(d, 0, t, 0.12);
      d.kill(t + 0.6);
      radio.deck = null; radio.player = null;
    }
    updateUI(true);
  }
  function changeTo(si, gi, blip) {
    radio.station = si; radio.song[si] = gi; save();
    if (radio.running && radio.ctx) {
      var old = radio.deck, t = radio.ctx.currentTime;
      if (old) { fadeDeck(old, 0, t, blip ? 0.16 : 0.5); old.kill(t + (blip ? 0.9 : 2.2)); }
      radio.transitions++;
      startDeck(si, gi, blip ? 0.25 : 0.6, blip);
    }
    updateUI(true);
  }

  var api = {
    stations: function () { return STATIONS.map(function (s) { return { id: s.id, name: s.name, songs: s.songs.map(function (g) { return g.title; }) }; }); },
    songDuration: function (si, gi) { return arrange(STATIONS[si].songs[gi]).duration; },
    songSections: function (si, gi) { return STATIONS[si].songs[gi].form.map(function (f) { return f.n + ':' + f.b; }); },
    renderOffline: renderOffline,
    state: function () {
      var p = radio.player;
      return { station: radio.station, stationName: STATIONS[radio.station].name, song: radio.song[radio.station],
        songTitle: STATIONS[radio.station].songs[radio.song[radio.station]].title, off: radio.off, radioOn: hostRadioOn(),
        running: radio.running, timerActive: !!radio.timer, scheduling: radio.running && !!radio.timer,
        position: p ? p.position() : 0, duration: p ? p.arr.duration : 0, transitions: radio.transitions,
        section: p ? (p.arr.bars[Math.min(p.bar, p.arr.bars.length - 1)] || {}).sec.n : null };
    },
    nextStation: function (dir) { if (radio.off) { radio.off = false; } changeTo((radio.station + (dir || 1) + STATIONS.length) % STATIONS.length, radio.song[(radio.station + (dir || 1) + STATIONS.length) % STATIONS.length], true); sync(); },
    setStation: function (si) { si = ((si % STATIONS.length) + STATIONS.length) % STATIONS.length; radio.off = false; changeTo(si, radio.song[si], true); sync(); },
    skip: function () { var gi = (radio.song[radio.station] + 1) % 3; radio.off = false; changeTo(radio.station, gi, true); sync(); },
    turnOff: function () {
      radio.off = true; save();
      var h = host();
      if (h && typeof h.setRadio === 'function') h.setRadio(false);
      pause(); updateUI(true);
    },
    sync: function () { sync(); },
    _radio: radio
  };

  function sync() {
    if (!radio.loaded) load();
    if (wantPlay()) play(); else pause();
    watch();
    mountUI();
    updateUI(false);
  }

  // ---------------------------------------------------------------- UI
  var CSS = [
    '#cdRadioPill{position:absolute;top:calc(max(14px, env(safe-area-inset-top, 14px)) + 54px);left:14px;display:flex;align-items:center;gap:2px;padding:3px 4px;border-radius:999px;',
    'background:var(--cd-bg);color:var(--cd-ink);border:1px solid var(--cd-border);box-shadow:var(--cd-shadow);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
    'pointer-events:auto;font:300 12px "Inter",-apple-system,sans-serif;opacity:0;transform:translateY(-4px);transition:opacity .45s cubic-bezier(.22,.61,.36,1),transform .45s cubic-bezier(.22,.61,.36,1);z-index:3;}',
    '#castleDriveOverlay.cd-controls-on #cdRadioPill.cr-show{opacity:1;transform:translateY(0);}',
    '#cdRadioPill button{border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;padding:0;height:28px;min-width:28px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent;}',
    '#cdRadioPill button:active{transform:scale(.92);}',
    '#cdRadioPill .cr-name{flex-direction:column;align-items:flex-start;padding:0 6px;min-width:84px;max-width:150px;line-height:1.15;}',
    '#cdRadioPill .cr-st{font-size:12.5px;letter-spacing:.02em;white-space:nowrap;transition:opacity .25s ease;}',
    '#cdRadioPill .cr-song{font-size:10px;color:var(--cd-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;transition:opacity .25s ease;}',
    '#cdRadioPill .cr-ico{opacity:.8;font-size:15px;}',
    '#cdRadioPill .cr-skip svg{width:13px;height:13px;stroke:currentColor;fill:currentColor;stroke-width:1.4;stroke-linejoin:round;opacity:.8;}',
    '#cdRadioPill .cr-off{font-size:11px;color:var(--cd-muted);padding:0 8px 0 6px;letter-spacing:.03em;}',
    '#cdRadioPill .cr-div{width:1px;height:14px;background:var(--cd-border);margin:0 2px;}',
    '#castleDriveOverlay .cr-menu{margin-top:14px;border-top:1px solid var(--cd-border);padding-top:10px;}',
    '#castleDriveOverlay .cr-menu-label{font-size:12px;color:var(--cd-muted);margin-bottom:8px;display:flex;justify-content:space-between;}',
    '#castleDriveOverlay .cr-stations{display:flex;flex-wrap:wrap;gap:6px;}',
    '#castleDriveOverlay .cr-chip{border:1px solid var(--cd-border);background:transparent;color:var(--cd-ink);border-radius:999px;padding:6px 12px;font:300 12.5px "Inter",sans-serif;cursor:pointer;transition:border-color .3s ease,background-color .3s ease;}',
    '#castleDriveOverlay .cr-chip[aria-checked=true]{border-color:var(--cd-gold);background:var(--cd-gold-soft);}',
    '#castleDriveOverlay .cr-chip.cr-offchip{color:var(--cd-muted);}',
    '#castleDriveOverlay .cr-now{margin-top:8px;font-size:11px;color:var(--cd-muted);display:flex;justify-content:space-between;align-items:center;}',
    '#castleDriveOverlay .cr-now button{border:0;background:transparent;color:var(--cd-ink);font:300 12px "Inter",sans-serif;cursor:pointer;padding:4px 6px;}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('castleRadioCSS')) return;
    var s = document.createElement('style'); s.id = 'castleRadioCSS'; s.textContent = CSS; document.head.appendChild(s);
  }

  function mountUI() {
    var ov = document.getElementById('castleDriveOverlay');
    if (!ov) { radio.ui = null; return; }
    injectCSS();
    if (!ov.querySelector('#cdRadioPill')) {
      var pill = document.createElement('div');
      pill.id = 'cdRadioPill'; pill.setAttribute('role', 'group'); pill.setAttribute('aria-label', 'Game radio');
      pill.innerHTML = '<button type="button" class="cr-ico cr-prev" aria-label="Previous station">&#8249;</button>' +
        '<button type="button" class="cr-name" aria-label="Next station"><span class="cr-st"></span><span class="cr-song"></span></button>' +
        '<button type="button" class="cr-ico cr-next" aria-label="Next station">&#8250;</button>' +
        '<span class="cr-div"></span>' +
        '<button type="button" class="cr-skip" aria-label="Skip song"><svg viewBox="0 0 24 24"><path d="M5 5v14l9-7zM16 5h2.5v14H16z"/></svg></button>' +
        '<button type="button" class="cr-off" aria-label="Turn radio off">Off</button>';
      pill.querySelector('.cr-prev').addEventListener('click', function (e) { e.stopPropagation(); api.nextStation(-1); });
      pill.querySelector('.cr-next').addEventListener('click', function (e) { e.stopPropagation(); api.nextStation(1); });
      pill.querySelector('.cr-name').addEventListener('click', function (e) { e.stopPropagation(); api.nextStation(1); });
      pill.querySelector('.cr-skip').addEventListener('click', function (e) { e.stopPropagation(); api.skip(); });
      pill.querySelector('.cr-off').addEventListener('click', function (e) { e.stopPropagation(); api.turnOff(); });
      ['pointerdown', 'touchstart'].forEach(function (ev) { pill.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      ov.appendChild(pill);
    }
    var sound = ov.querySelector('.cd-sound');
    if (sound && !ov.querySelector('.cr-menu')) {
      var menu = document.createElement('div'); menu.className = 'cr-menu';
      menu.innerHTML = '<div class="cr-menu-label"><span>Radio station</span></div><div class="cr-stations" role="radiogroup" aria-label="Radio station"></div><div class="cr-now"><span class="cr-now-song"></span><button type="button" class="cr-now-skip">Skip song</button></div>';
      var wrap = menu.querySelector('.cr-stations');
      STATIONS.forEach(function (s, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'cr-chip'; b.setAttribute('role', 'radio'); b.setAttribute('data-station', i); b.textContent = s.name;
        b.addEventListener('click', function () {
          var h = host();
          radio.off = false;
          if (h && typeof h.setRadio === 'function' && !hostRadioOn()) h.setRadio(true);
          api.setStation(i);
        });
        wrap.appendChild(b);
      });
      var off = document.createElement('button'); off.type = 'button'; off.className = 'cr-chip cr-offchip'; off.setAttribute('role', 'radio'); off.setAttribute('data-station', 'off'); off.textContent = 'Off';
      off.addEventListener('click', function () { api.turnOff(); });
      wrap.appendChild(off);
      menu.querySelector('.cr-now-skip').addEventListener('click', function () { api.skip(); });
      sound.appendChild(menu);
      // when the existing radio switch is turned on, resume the station
      sound.querySelectorAll('[data-sound=radio]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(function () { if (hostRadioOn()) { radio.off = false; save(); } sync(); }, 0); }); });
    }
    radio.ui = ov;
  }

  var lastText = '';
  function updateUI(force) {
    var ov = radio.ui; if (!ov || !ov.isConnected) return;
    var pill = ov.querySelector('#cdRadioPill');
    var on = hostRadioOn() && !radio.off;
    var st = STATIONS[radio.station], song = st.songs[radio.song[radio.station]];
    if (pill) {
      pill.classList.toggle('cr-show', on);
      var txt = st.name + '|' + song.title;
      if (txt !== lastText || force) {
        var a = pill.querySelector('.cr-st'), b = pill.querySelector('.cr-song');
        if (lastText && txt !== lastText) { a.style.opacity = 0; b.style.opacity = 0; setTimeout(function () { a.textContent = st.name; b.textContent = song.title; a.style.opacity = 1; b.style.opacity = 1; }, 180); }
        else { a.textContent = st.name; b.textContent = song.title; }
        lastText = txt;
      }
    }
    ov.querySelectorAll('.cr-chip').forEach(function (c) {
      var d = c.getAttribute('data-station');
      c.setAttribute('aria-checked', String(d === 'off' ? !on : (on && Number(d) === radio.station)));
    });
    var ns = ov.querySelector('.cr-now-song'); if (ns) ns.textContent = on ? st.name + ' · ' + song.title : 'Radio off';
  }

  window.CastleRadio = api;

  // Fallback watcher: runs ONLY while the game is open (started by sync(), which castle-drive.js
  // calls when the game opens, closes and on sound changes). Nothing runs while the game is closed.
  var lastSig = '';
  var poll = null;
  function watch() {
    if (gameOpen()) { if (!poll) poll = setInterval(pollTick, 400); }
    else if (poll) { clearInterval(poll); poll = null; }
  }
  function pollTick() {
    if (!gameOpen()) { sync(); return; }
    var sig = (document.hidden ? '1' : '0') + (hostRadioOn() ? '1' : '0') + (document.getElementById('castleDriveOverlay') ? '1' : '0');
    if (sig !== lastSig) { lastSig = sig; sync(); }
    else mountUI();
  }
  document.addEventListener('visibilitychange', function () { if (radio.running || gameOpen()) sync(); });
  window.addEventListener('pagehide', function () { pause(); });
  load();
})();
