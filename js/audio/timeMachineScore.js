/**
 * MochiTree Song Library:
 * 1.《Time Machine》— mj apanay (ft. aren park) | Original Key: D♭ Major
 * 2.《In Other Words》— Ed Sheeran (Play)        | Original Key: G Major
 *
 * Every sequential brush or tap across the Mochi ornaments advances one note of
 * the active song with harmonic voicings and synchronized poetic lyrics.
 */

export const CHORD_VOICINGS = {
  // ----《Time Machine》D♭ Major Voicings ----
  'G♭maj7': [54, 58, 61, 65], // Gb3, Bb3, Db4, F4
  'Fm7':    [53, 56, 60, 63], // F3,  Ab3, C4,  Eb4
  'E♭m7':   [51, 54, 58, 61], // Eb3, Gb3, Bb3, Db4
  'A♭7':    [56, 60, 63, 66], // Ab3, C4,  Eb4, Gb4
  'D♭maj7': [49, 56, 60, 61], // Db3, Ab3, C4,  Db4

  // ----《In Other Words》G Major Voicings ----
  'G':      [55, 59, 62, 67], // G3,  B3,  D4,  G4
  'Gmaj7':  [55, 59, 62, 66], // G3,  B3,  D4,  F#4
  'D':      [50, 57, 62, 66], // D3,  A3,  D4,  F#4
  'Em7':    [52, 59, 62, 67], // E3,  B3,  D4,  G4
  'C':      [48, 55, 60, 64], // C3,  G3,  C4,  E4
  'Cmaj7':  [48, 55, 59, 64], // C3,  G3,  B3,  E4
  'B7':     [47, 54, 57, 63], // B2,  F#3, A3,  D#4
  'Cm':     [48, 55, 60, 63]  // C3,  G3,  C4,  Eb4 (tender minor-iv turn)
};

// D♭ Major pentatonic / major scale pool for auxiliary interactions
export const DB_MAJOR_MIDI = [61, 63, 65, 68, 70, 73, 75, 77, 80, 82, 85, 87];

// G Major pentatonic / major scale pool for auxiliary interactions
export const G_MAJOR_MIDI = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88];

// Verified melody transposed +1 semitone from C-major sheet to original D♭ Major
// Each entry: { m: MIDI, c?: chordName on downbeat, ms: auto-play step ms, l: lyric phrase, climax?: boolean }
export const TIME_MACHINE_SCORE = [
  // ---- Verse 1A: "Staring at stars, watching the moon" ----
  { m: 70, c: 'G♭maj7', ms: 460, l: 'Staring at stars, watching the moon' },
  { m: 73, ms: 340, l: 'Staring at stars, watching the moon' },
  { m: 75, ms: 360, l: 'Staring at stars, watching the moon' },
  { m: 77, ms: 580, l: 'Staring at stars, watching the moon' },

  { m: 70, c: 'Fm7', ms: 460, l: 'Staring at stars, watching the moon' },
  { m: 73, ms: 340, l: 'Staring at stars, watching the moon' },
  { m: 75, ms: 360, l: 'Staring at stars, watching the moon' },
  { m: 77, ms: 620, l: 'Staring at stars, watching the moon' },

  // ---- Verse 1B: "Hoping that one day they'll lead me to you" ----
  { m: 70, c: 'E♭m7', ms: 420, l: "Hoping that one day they'll lead me to you" },
  { m: 73, ms: 340, l: "Hoping that one day they'll lead me to you" },
  { m: 75, ms: 380, l: "Hoping that one day they'll lead me to you" },
  { m: 77, c: 'A♭7', ms: 440, l: "Hoping that one day they'll lead me to you" },
  { m: 75, ms: 340, l: "Hoping that one day they'll lead me to you" },
  { m: 73, ms: 420, l: "Hoping that one day they'll lead me to you" },
  { m: 77, c: 'D♭maj7', ms: 420, l: "Hoping that one day they'll lead me to you" },
  { m: 80, ms: 440, l: "Hoping that one day they'll lead me to you" },
  { m: 75, ms: 360, l: "Hoping that one day they'll lead me to you" },
  { m: 73, ms: 680, l: "Hoping that one day they'll lead me to you" },

  // ---- Verse 1C: "Wait every night 'cause if a star falls" ----
  { m: 70, c: 'G♭maj7', ms: 440, l: "Wait every night 'cause if a star falls" },
  { m: 73, ms: 340, l: "Wait every night 'cause if a star falls" },
  { m: 75, ms: 360, l: "Wait every night 'cause if a star falls" },
  { m: 77, ms: 480, l: "Wait every night 'cause if a star falls" },
  { m: 68, ms: 340, l: "Wait every night 'cause if a star falls" },

  { m: 70, c: 'Fm7', ms: 440, l: "Wait every night 'cause if a star falls" },
  { m: 73, ms: 340, l: "Wait every night 'cause if a star falls" },
  { m: 75, ms: 360, l: "Wait every night 'cause if a star falls" },
  { m: 77, ms: 580, l: "Wait every night 'cause if a star falls" },

  // ---- Verse 1D: "I'll wish to go back to the times that I loved" ----
  { m: 68, ms: 300, l: "I'll wish to go back to the times that I loved" },
  { m: 70, c: 'E♭m7', ms: 400, l: "I'll wish to go back to the times that I loved" },
  { m: 73, ms: 340, l: "I'll wish to go back to the times that I loved" },
  { m: 75, ms: 380, l: "I'll wish to go back to the times that I loved" },
  { m: 77, c: 'A♭7', ms: 420, l: "I'll wish to go back to the times that I loved" },
  { m: 75, ms: 340, l: "I'll wish to go back to the times that I loved" },
  { m: 73, ms: 400, l: "I'll wish to go back to the times that I loved" },
  { m: 77, c: 'D♭maj7', ms: 400, l: "I'll wish to go back to the times that I loved" },
  { m: 80, ms: 440, l: "I'll wish to go back to the times that I loved" },
  { m: 75, ms: 360, l: "I'll wish to go back to the times that I loved" },
  { m: 73, ms: 720, l: "I'll wish to go back to the times that I loved" },

  // ---- Chorus 1: "Why do the stars shine so bright in the sky" ----
  { m: 82, c: 'G♭maj7', ms: 440, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 80, ms: 320, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 82, ms: 360, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 77, ms: 360, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 75, ms: 340, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 73, ms: 460, l: 'Why do the stars shine so bright in the sky', chorus: true },

  { m: 82, c: 'Fm7', ms: 440, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 80, ms: 340, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 82, ms: 380, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 77, ms: 600, l: 'Why do the stars shine so bright in the sky', chorus: true },

  // ---- Chorus 2: "If most of the people are sleeping at night?" ----
  { m: 73, ms: 300, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 82, c: 'E♭m7', ms: 420, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 80, ms: 340, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 82, ms: 380, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 77, c: 'A♭7', ms: 420, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 75, ms: 340, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 73, ms: 420, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 80, c: 'D♭maj7', ms: 420, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 80, ms: 360, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 82, ms: 400, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 77, ms: 660, l: 'If most of the people are sleeping at night?', chorus: true },

  // ---- Chorus 3: "Why do we only have one chance at life?" ----
  { m: 70, c: 'G♭maj7', ms: 420, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 73, ms: 340, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 75, ms: 340, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 77, ms: 400, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 75, ms: 340, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 73, ms: 460, l: 'Why do we only have one chance at life?', chorus: true },

  { m: 82, c: 'Fm7', ms: 440, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 80, ms: 340, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 82, ms: 380, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 77, ms: 620, l: 'Why do we only have one chance at life?', chorus: true },

  // ---- Chorus Finale: "I wish I could go back in time" ----
  { m: 68, ms: 320, l: 'I wish I could go back in time', chorus: true },
  { m: 70, c: 'E♭m7', ms: 420, l: 'I wish I could go back in time', chorus: true },
  { m: 73, ms: 340, l: 'I wish I could go back in time', chorus: true },
  { m: 75, ms: 380, l: 'I wish I could go back in time', chorus: true },
  { m: 77, c: 'A♭7', ms: 460, l: 'I wish I could go back in time', chorus: true },
  { m: 75, ms: 380, l: 'I wish I could go back in time', chorus: true },
  { m: 73, ms: 460, l: 'I wish I could go back in time', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 1180, l: 'I wish I could go back in time', chorus: true, climax: true }
];

// =========================================================================
//《In Other Words》— Ed Sheeran (Original Key: G Major, ~82 BPM)
// Warm acoustic felt-piano & harp ballad arrangement
// =========================================================================
export const IN_OTHER_WORDS_SCORE = [
  // ---- Verse 1A: "Give me your eyes, bringing in the morning" ----
  { m: 71, c: 'G', ms: 460, l: 'Give me your eyes, bringing in the morning' },
  { m: 74, ms: 380, l: 'Give me your eyes, bringing in the morning' },
  { m: 76, ms: 400, l: 'Give me your eyes, bringing in the morning' },
  { m: 74, ms: 540, l: 'Give me your eyes, bringing in the morning' },

  { m: 71, c: 'D', ms: 420, l: 'Give me your eyes, bringing in the morning' },
  { m: 69, ms: 360, l: 'Give me your eyes, bringing in the morning' },
  { m: 67, ms: 380, l: 'Give me your eyes, bringing in the morning' },
  { m: 69, ms: 480, l: 'Give me your eyes, bringing in the morning' },

  // ---- Verse 1B: "Give me sunrise" ----
  { m: 71, c: 'Em7', ms: 440, l: 'Give me sunrise' },
  { m: 74, ms: 420, l: 'Give me sunrise' },
  { m: 71, ms: 480, l: 'Give me sunrise' },
  { m: 69, c: 'Cmaj7', ms: 440, l: 'Give me sunrise' },
  { m: 67, ms: 660, l: 'Give me sunrise' },

  // ---- Verse 1C: "Give me your smile, all your hidden corners" ----
  { m: 71, c: 'G', ms: 460, l: 'Give me your smile, all your hidden corners' },
  { m: 74, ms: 380, l: 'Give me your smile, all your hidden corners' },
  { m: 76, ms: 400, l: 'Give me your smile, all your hidden corners' },
  { m: 74, ms: 520, l: 'Give me your smile, all your hidden corners' },

  { m: 74, c: 'D', ms: 420, l: 'Give me your smile, all your hidden corners' },
  { m: 71, ms: 360, l: 'Give me your smile, all your hidden corners' },
  { m: 69, ms: 380, l: 'Give me your smile, all your hidden corners' },
  { m: 67, ms: 480, l: 'Give me your smile, all your hidden corners' },

  // ---- Verse 1D: "Give me all your light" ----
  { m: 71, c: 'Em7', ms: 440, l: 'Give me all your light' },
  { m: 74, ms: 380, l: 'Give me all your light' },
  { m: 76, ms: 460, l: 'Give me all your light' },
  { m: 74, c: 'C', ms: 460, l: 'Give me all your light' },
  { m: 71, ms: 680, l: 'Give me all your light' },

  // ---- Pre-Chorus 1: "Give me a chance, give me now and then" ----
  { m: 76, c: 'Em7', ms: 440, l: 'Give me a chance, give me now and then' },
  { m: 74, ms: 360, l: 'Give me a chance, give me now and then' },
  { m: 71, ms: 380, l: 'Give me a chance, give me now and then' },
  { m: 74, ms: 480, l: 'Give me a chance, give me now and then' },

  { m: 76, c: 'Cmaj7', ms: 440, l: 'Give me a chance, give me now and then' },
  { m: 74, ms: 360, l: 'Give me a chance, give me now and then' },
  { m: 72, ms: 400, l: 'Give me a chance, give me now and then' },
  { m: 71, ms: 560, l: 'Give me a chance, give me now and then' },

  // ---- Pre-Chorus 2: "Give me promises, nothing left to prove" ----
  { m: 74, c: 'G', ms: 440, l: 'Give me promises, nothing left to prove' },
  { m: 71, ms: 360, l: 'Give me promises, nothing left to prove' },
  { m: 67, ms: 360, l: 'Give me promises, nothing left to prove' },
  { m: 69, ms: 380, l: 'Give me promises, nothing left to prove' },
  { m: 71, ms: 440, l: 'Give me promises, nothing left to prove' },
  { m: 74, c: 'D', ms: 440, l: 'Give me promises, nothing left to prove' },
  { m: 76, ms: 420, l: 'Give me promises, nothing left to prove' },
  { m: 74, ms: 680, l: 'Give me promises, nothing left to prove' },

  // ---- Chorus 1: "Give me all your wins, give me all you lose" ----
  { m: 79, c: 'G', ms: 460, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 78, ms: 360, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 76, ms: 380, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 74, ms: 500, l: 'Give me all your wins, give me all you lose', chorus: true },

  { m: 74, c: 'D', ms: 440, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 76, ms: 360, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 78, ms: 400, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 74, ms: 560, l: 'Give me all your wins, give me all you lose', chorus: true },

  // ---- Chorus 2: "In other words, give me all of you" ----
  { m: 71, c: 'Em7', ms: 420, l: 'In other words, give me all of you', chorus: true },
  { m: 74, ms: 360, l: 'In other words, give me all of you', chorus: true },
  { m: 76, ms: 400, l: 'In other words, give me all of you', chorus: true },
  { m: 79, ms: 520, l: 'In other words, give me all of you', chorus: true },

  { m: 76, c: 'C', ms: 440, l: 'In other words, give me all of you', chorus: true },
  { m: 74, ms: 380, l: 'In other words, give me all of you', chorus: true },
  { m: 72, ms: 420, l: 'In other words, give me all of you', chorus: true },
  { m: 71, ms: 680, l: 'In other words, give me all of you', chorus: true },

  // ---- Chorus 3: "Give me all your days till our days are through" ----
  { m: 79, c: 'G', ms: 460, l: 'Give me all your days till our days are through', chorus: true },
  { m: 78, ms: 360, l: 'Give me all your days till our days are through', chorus: true },
  { m: 76, ms: 380, l: 'Give me all your days till our days are through', chorus: true },
  { m: 74, ms: 480, l: 'Give me all your days till our days are through', chorus: true },

  { m: 75, c: 'B7', ms: 460, l: 'Give me all your days till our days are through', chorus: true },
  { m: 78, ms: 380, l: 'Give me all your days till our days are through', chorus: true },
  { m: 71, ms: 380, l: 'Give me all your days till our days are through', chorus: true },
  { m: 75, ms: 500, l: 'Give me all your days till our days are through', chorus: true },

  { m: 76, c: 'Em7', ms: 440, l: 'Give me all your days till our days are through', chorus: true },
  { m: 79, ms: 400, l: 'Give me all your days till our days are through', chorus: true },
  { m: 78, ms: 380, l: 'Give me all your days till our days are through', chorus: true },
  { m: 76, ms: 520, l: 'Give me all your days till our days are through', chorus: true },

  // ---- Chorus Finale: "In other words, give me all of you" (signature Cm -> Gmaj7 turn) ----
  { m: 76, c: 'Cm', ms: 480, l: 'In other words, give me all of you', chorus: true },
  { m: 75, ms: 440, l: 'In other words, give me all of you', chorus: true },
  { m: 72, ms: 460, l: 'In other words, give me all of you', chorus: true },
  { m: 74, ms: 520, l: 'In other words, give me all of you', chorus: true },
  { m: 71, c: 'Gmaj7', ms: 540, l: 'In other words, give me all of you', chorus: true },
  { m: 67, ms: 1220, l: 'In other words, give me all of you', chorus: true, climax: true }
];

export const SONG_LIBRARY = {
  'time-machine': {
    id: 'time-machine',
    title: 'Time Machine',
    artist: 'mj apanay',
    keyLabel: 'D♭ Major',
    padFreqs: [138.59, 207.65, 277.18, 349.23], // Db3, Ab3, Db4, F4
    scaleMidi: DB_MAJOR_MIDI,
    arpeggioMidi: [61, 65, 68, 73, 77, 80],
    defaultChord: 'G♭maj7',
    timbre: 'rhodes',
    chorusStartIdx: 38,
    score: TIME_MACHINE_SCORE
  },
  'in-other-words': {
    id: 'in-other-words',
    title: 'In Other Words',
    artist: 'Ed Sheeran',
    keyLabel: 'G Major',
    padFreqs: [98.00, 146.83, 196.00, 246.94], // G2, D3, G3, B3
    scaleMidi: G_MAJOR_MIDI,
    arpeggioMidi: [62, 67, 71, 74, 79, 83],
    defaultChord: 'G',
    timbre: 'piano',
    chorusStartIdx: 42,
    score: IN_OTHER_WORDS_SCORE
  }
};
