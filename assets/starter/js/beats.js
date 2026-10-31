/* Where VZ.G (js/lib.js) takes its beats from. Left empty, it uses the campaign BGM's fixed grid (references/beat.md).
   For a song or any other track, scripts/song_map.py rewrites this file with the beats measured in it (references/song.md).
   Load it before js/lib.js. */
window.BEATS = null;        // every beat, in film seconds
window.BEAT_DOWN = 0;       // which of BEATS is bar 0's downbeat (a pickup before it is BEATS[0])
window.BEATS_PER_BAR = 4;
window.SECTIONS = null;     // { name: film seconds }, e.g. { chorus: 48.59 }
