/**
 *《Time Machine》— mj apanay (ft. aren park)
 * Original Key: D♭ Major (IVmaj7 - iii7 - ii7 - V7 - Imaj7)
 * Every sequential brush across the Mochi ornaments advances one note of the
 * song with harmonic Rhodes/nylon voicings and synchronized poetic lyrics.
 */

export const CHORD_VOICINGS = {
  'G♭maj7': [54, 58, 61, 65], // Gb3, Bb3, Db4, F4
  'Fm7':    [53, 56, 60, 63], // F3,  Ab3, C4,  Eb4
  'E♭m7':   [51, 54, 58, 61], // Eb3, Gb3, Bb3, Db4
  'A♭7':    [56, 60, 63, 66], // Ab3, C4,  Eb4, Gb4
  'D♭maj7': [49, 56, 60, 61]  // Db3, Ab3, C4,  Db4
};

// D♭ Major pentatonic / major scale pool for auxiliary interactions (poke, lake, fireworks)
export const DB_MAJOR_MIDI = [61, 63, 65, 68, 70, 73, 75, 77, 80, 82, 85, 87];

// Verified melody transposed +1 semitone from C-major sheet to original D♭ Major
// Each entry: { m: MIDI, c?: chordName on downbeat, ms: waltz auto-play step ms, l: lyric phrase, climax?: boolean }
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
  { m: 68, ms: 320, l: 'I wish I could go back in time ✦', chorus: true },
  { m: 70, c: 'E♭m7', ms: 420, l: 'I wish I could go back in time ✦', chorus: true },
  { m: 73, ms: 340, l: 'I wish I could go back in time ✦', chorus: true },
  { m: 75, ms: 380, l: 'I wish I could go back in time ✦', chorus: true },
  { m: 77, c: 'A♭7', ms: 460, l: 'I wish I could go back in time ✦', chorus: true },
  { m: 75, ms: 380, l: 'I wish I could go back in time ✦', chorus: true },
  { m: 73, ms: 460, l: 'I wish I could go back in time ✦', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 1180, l: 'I wish I could go back in time ✦', chorus: true, climax: true }
];
