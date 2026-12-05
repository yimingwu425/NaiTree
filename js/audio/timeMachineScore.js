/**
 * MochiTree Complete Song Library:
 * 1.《Time Machine》— mj apanay (ft. aren park) | Original Key: D♭ Major (Full Song: V1 → C1 → V2 → C2 → Bridge → Outro)
 * 2.《In Other Words》— Ed Sheeran (Play)        | Original Key: G Major  (Official Sheet Music Melody: Intro → V1 → Pre-Chorus → Chorus → Bridge → Final Chorus → Outro)
 *
 * Every sequential brush or tap across the Mochi ornaments advances one note of
 * the active song with authentic chord voicings and synchronized poetic lyrics.
 */

export const CHORD_VOICINGS = {
  // ----《Time Machine》D♭ Major Voicings ----
  'G♭maj7': [54, 58, 61, 65], // Gb3, Bb3, Db4, F4
  'Fm7':    [53, 56, 60, 63], // F3,  Ab3, C4,  Eb4
  'E♭m7':   [51, 54, 58, 61], // Eb3, Gb3, Bb3, Db4
  'A♭7':    [56, 60, 63, 66], // Ab3, C4,  Eb4, Gb4
  'D♭maj7': [49, 56, 60, 61], // Db3, Ab3, C4,  Db4
  'B♭7':    [46, 53, 56, 58], // Bb2, F3,  Ab3, Bb3

  // ----《In Other Words》G Major Voicings ----
  'G':      [43, 50, 55, 59], // G2,  D3,  G3,  B3
  'Gmaj7':  [43, 50, 54, 59], // G2,  D3,  F#3, B3
  'D':      [50, 54, 57, 62], // D3,  F#3, A3,  D4
  'Em7':    [52, 55, 59, 62], // E3,  G3,  B3,  D4
  'Em':     [52, 55, 59, 64], // E3,  G3,  B3,  E4
  'C':      [48, 52, 55, 60], // C3,  E3,  G3,  C4
  'Csus2':  [48, 55, 57, 62], // C3,  G3,  A3,  D4
  'Cmaj7':  [48, 52, 55, 59], // C3,  E3,  G3,  B3
  'B/D#':   [51, 54, 59, 63], // D#3, F#3, B3,  D#4 (iconic passing chord!)
  'B7':     [47, 54, 57, 63], // B2,  F#3, A3,  D#4
  'Cm':     [48, 51, 55, 60]  // C3,  Eb3, G3,  C4  (tender minor-iv turn!)
};

// D♭ Major pentatonic / major scale pool for auxiliary interactions
export const DB_MAJOR_MIDI = [61, 63, 65, 68, 70, 73, 75, 77, 80, 82, 85, 87];

// G Major pentatonic / major scale pool for auxiliary interactions
export const G_MAJOR_MIDI = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88];

// =========================================================================
// 1.《Time Machine》— mj apanay (ft. aren park) | COMPLETE FULL SONG (D♭ Major)
// Verse 1 -> Chorus 1 -> Verse 2 -> Chorus 2 -> Bridge -> Outro
// =========================================================================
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

  // ---- Chorus 1A: "Why do the stars shine so bright in the sky" ----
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

  // ---- Chorus 1B: "If most of the people are sleeping at night?" ----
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

  // ---- Chorus 1C: "Why do we only have one chance at life?" ----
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

  // ---- Chorus 1D: "I wish I could go back in time" ----
  { m: 68, ms: 320, l: 'I wish I could go back in time', chorus: true },
  { m: 70, c: 'E♭m7', ms: 420, l: 'I wish I could go back in time', chorus: true },
  { m: 73, ms: 340, l: 'I wish I could go back in time', chorus: true },
  { m: 75, ms: 380, l: 'I wish I could go back in time', chorus: true },
  { m: 77, c: 'A♭7', ms: 460, l: 'I wish I could go back in time', chorus: true },
  { m: 75, ms: 380, l: 'I wish I could go back in time', chorus: true },
  { m: 73, ms: 460, l: 'I wish I could go back in time', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 920, l: 'I wish I could go back in time', chorus: true, climax: true },

  // ---- Verse 2A: "Pictures remind me of things I forgot" ----
  { m: 70, c: 'G♭maj7', ms: 440, l: 'Pictures remind me of things I forgot' },
  { m: 73, ms: 340, l: 'Pictures remind me of things I forgot' },
  { m: 75, ms: 360, l: 'Pictures remind me of things I forgot' },
  { m: 77, ms: 540, l: 'Pictures remind me of things I forgot' },

  { m: 70, c: 'Fm7', ms: 440, l: 'Pictures remind me of things I forgot' },
  { m: 73, ms: 340, l: 'Pictures remind me of things I forgot' },
  { m: 75, ms: 360, l: 'Pictures remind me of things I forgot' },
  { m: 77, ms: 580, l: 'Pictures remind me of things I forgot' },

  // ---- Verse 2B: "But also of all of the things that I've lost" ----
  { m: 70, c: 'E♭m7', ms: 400, l: "But also of all of the things that I've lost" },
  { m: 73, ms: 340, l: "But also of all of the things that I've lost" },
  { m: 75, ms: 360, l: "But also of all of the things that I've lost" },
  { m: 77, c: 'A♭7', ms: 420, l: "But also of all of the things that I've lost" },
  { m: 75, ms: 340, l: "But also of all of the things that I've lost" },
  { m: 73, ms: 400, l: "But also of all of the things that I've lost" },
  { m: 77, c: 'D♭maj7', ms: 420, l: "But also of all of the things that I've lost" },
  { m: 80, ms: 440, l: "But also of all of the things that I've lost" },
  { m: 75, ms: 360, l: "But also of all of the things that I've lost" },
  { m: 73, ms: 660, l: "But also of all of the things that I've lost" },

  // ---- Verse 2C: "Can't get them back, they won't fall from above" ----
  { m: 70, c: 'G♭maj7', ms: 440, l: "Can't get them back, they won't fall from above" },
  { m: 73, ms: 340, l: "Can't get them back, they won't fall from above" },
  { m: 75, ms: 360, l: "Can't get them back, they won't fall from above" },
  { m: 77, ms: 480, l: "Can't get them back, they won't fall from above" },
  { m: 68, ms: 340, l: "Can't get them back, they won't fall from above" },
  { m: 70, c: 'Fm7', ms: 440, l: "Can't get them back, they won't fall from above" },
  { m: 73, ms: 340, l: "Can't get them back, they won't fall from above" },
  { m: 75, ms: 360, l: "Can't get them back, they won't fall from above" },
  { m: 77, ms: 580, l: "Can't get them back, they won't fall from above" },

  // ---- Verse 2D: "So I try to forget all the times that I loved" ----
  { m: 68, ms: 300, l: 'So I try to forget all the times that I loved' },
  { m: 70, c: 'E♭m7', ms: 400, l: 'So I try to forget all the times that I loved' },
  { m: 73, ms: 340, l: 'So I try to forget all the times that I loved' },
  { m: 75, ms: 380, l: 'So I try to forget all the times that I loved' },
  { m: 77, c: 'A♭7', ms: 420, l: 'So I try to forget all the times that I loved' },
  { m: 75, ms: 340, l: 'So I try to forget all the times that I loved' },
  { m: 73, ms: 400, l: 'So I try to forget all the times that I loved' },
  { m: 77, c: 'D♭maj7', ms: 420, l: 'So I try to forget all the times that I loved' },
  { m: 80, ms: 440, l: 'So I try to forget all the times that I loved' },
  { m: 75, ms: 360, l: 'So I try to forget all the times that I loved' },
  { m: 73, ms: 700, l: 'So I try to forget all the times that I loved' },

  // ---- Chorus 2A: "Why do we remember beautiful lies?" ----
  { m: 82, c: 'G♭maj7', ms: 440, l: 'Why do we remember beautiful lies?', chorus: true },
  { m: 80, ms: 320, l: 'Why do we remember beautiful lies?', chorus: true },
  { m: 82, ms: 360, l: 'Why do we remember beautiful lies?', chorus: true },
  { m: 77, ms: 360, l: 'Why do we remember beautiful lies?', chorus: true },
  { m: 75, ms: 340, l: 'Why do we remember beautiful lies?', chorus: true },
  { m: 73, ms: 460, l: 'Why do we remember beautiful lies?', chorus: true },

  { m: 82, c: 'Fm7', ms: 440, l: 'We end up regretting them most of our lives', chorus: true },
  { m: 80, ms: 340, l: 'We end up regretting them most of our lives', chorus: true },
  { m: 82, ms: 380, l: 'We end up regretting them most of our lives', chorus: true },
  { m: 77, ms: 580, l: 'We end up regretting them most of our lives', chorus: true },

  // ---- Chorus 2B: "Why do we only have one chance to try?" ----
  { m: 70, c: 'E♭m7', ms: 420, l: 'Why do we only have one chance to try?', chorus: true },
  { m: 73, ms: 340, l: 'Why do we only have one chance to try?', chorus: true },
  { m: 75, ms: 360, l: 'Why do we only have one chance to try?', chorus: true },
  { m: 77, c: 'A♭7', ms: 420, l: 'Why do we only have one chance to try?', chorus: true },
  { m: 75, ms: 340, l: 'Why do we only have one chance to try?', chorus: true },
  { m: 73, ms: 460, l: 'Why do we only have one chance to try?', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 720, l: 'I wish I could go back in time', chorus: true },

  // ---- Bridge A: "Each time I fall asleep, I always see you there in my dreams" ----
  { m: 77, c: 'G♭maj7', ms: 460, l: 'Each time I fall asleep', chorus: true },
  { m: 78, ms: 360, l: 'Each time I fall asleep', chorus: true },
  { m: 80, ms: 400, l: 'Each time I fall asleep', chorus: true },
  { m: 82, ms: 540, l: 'Each time I fall asleep', chorus: true },

  { m: 80, c: 'Fm7', ms: 420, l: 'I always see you there in my dreams', chorus: true },
  { m: 78, ms: 340, l: 'I always see you there in my dreams', chorus: true },
  { m: 77, ms: 360, l: 'I always see you there in my dreams', chorus: true },
  { m: 75, c: 'E♭m7', ms: 400, l: 'I always see you there in my dreams', chorus: true },
  { m: 77, ms: 360, l: 'I always see you there in my dreams', chorus: true },
  { m: 75, c: 'A♭7', ms: 420, l: 'I always see you there in my dreams', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 620, l: 'I always see you there in my dreams', chorus: true },

  // ---- Bridge B: "It's like going back in a time machine" ----
  { m: 70, c: 'G♭maj7', ms: 420, l: "It's like going back in a time machine", chorus: true },
  { m: 73, ms: 340, l: "It's like going back in a time machine", chorus: true },
  { m: 75, ms: 360, l: "It's like going back in a time machine", chorus: true },
  { m: 77, ms: 420, l: "It's like going back in a time machine", chorus: true },
  { m: 80, c: 'Fm7', ms: 440, l: "It's like going back in a time machine", chorus: true },
  { m: 77, ms: 380, l: "It's like going back in a time machine", chorus: true },
  { m: 75, c: 'E♭m7', ms: 420, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 73, ms: 360, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 77, c: 'A♭7', ms: 440, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 75, ms: 380, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 680, l: 'I know when I wake up, your time with me will end', chorus: true },

  // ---- Bridge C: "So don't let me fall asleep / I don't wanna meet you there in my dreams" ----
  { m: 77, c: 'G♭maj7', ms: 460, l: "So don't let me fall asleep", chorus: true },
  { m: 78, ms: 360, l: "So don't let me fall asleep", chorus: true },
  { m: 80, ms: 400, l: "So don't let me fall asleep", chorus: true },
  { m: 82, ms: 540, l: "So don't let me fall asleep", chorus: true },

  { m: 80, c: 'Fm7', ms: 420, l: "I don't wanna meet you there in my dreams", chorus: true },
  { m: 78, ms: 340, l: "I don't wanna meet you there in my dreams", chorus: true },
  { m: 77, ms: 360, l: "I don't wanna meet you there in my dreams", chorus: true },
  { m: 75, c: 'E♭m7', ms: 400, l: "I don't wanna meet you there in my dreams", chorus: true },
  { m: 77, ms: 360, l: "I don't wanna meet you there in my dreams", chorus: true },
  { m: 75, c: 'A♭7', ms: 420, l: "I don't wanna meet you there in my dreams", chorus: true },
  { m: 73, c: 'D♭maj7', ms: 620, l: "I know that we'll never build a time machine", chorus: true },

  // ---- Bridge D & Outro: "It's time for me to try and wake up again / I'm trying to wake up again" ----
  { m: 70, c: 'G♭maj7', ms: 440, l: "It's time for me to try and wake up again" },
  { m: 73, ms: 360, l: "It's time for me to try and wake up again" },
  { m: 75, c: 'Fm7', ms: 400, l: "It's time for me to try and wake up again" },
  { m: 77, c: 'B♭7', ms: 460, l: 'I fall asleep, but honestly I wanna see you in my dreams' },
  { m: 75, c: 'E♭m7', ms: 440, l: 'I fall asleep, but honestly I wanna see you in my dreams' },
  { m: 73, ms: 420, l: 'I fall asleep, but honestly I wanna see you in my dreams' },
  { m: 75, c: 'A♭7', ms: 480, l: "I'm trying to wake up again", chorus: true },
  { m: 77, ms: 440, l: "I'm trying to wake up again", chorus: true },
  { m: 75, ms: 520, l: "I'm trying to wake up again", chorus: true },
  { m: 73, c: 'D♭maj7', ms: 1280, l: "I'm trying to wake up again", chorus: true, climax: true }
];

// =========================================================================
// 2.《In Other Words》— Ed Sheeran (Play, 2025) | Original Key: G Major (~82 BPM)
// Transcribed directly from official Hal Leonard / Michael Habrom Piano-Vocal Score:
//   Verse motif:  G(A4-G4) -> D(F#4-G4) -> Em7(G4-F#4) -> C(E4-D4-E4-D4)
//   Build motif:  G(B4-B4-B4-A4-B4) -> D(B4-B4-A4-G4) -> Em7(A4-A4-A4-G4-A4) -> C(A4-A4-G4-A4)
//   Chorus:       C -> G -> D -> Em7 -> C -> G -> D | C -> G -> D -> B/D# -> Em7 -> C -> D -> G
//   Bridge:       D -> B/D# -> Em7 -> C -> Cm -> D
// =========================================================================
export const IN_OTHER_WORDS_SCORE = [
  // ---- Verse 1A: "Give me your eyes, bringing in the morning" (Official Score M5-M6) ----
  { m: 69, c: 'G', ms: 420, l: 'Give me your eyes, bringing in the morning' },     // Give (A4)
  { m: 67, ms: 440, l: 'Give me your eyes, bringing in the morning' },            // me   (G4)
  { m: 66, c: 'D', ms: 360, l: 'Give me your eyes, bringing in the morning' },    // your (F#4)
  { m: 67, ms: 620, l: 'Give me your eyes, bringing in the morning' },            // eyes (G4, tied into Em7)
  { m: 67, c: 'Em7', ms: 360, l: 'Give me your eyes, bringing in the morning' },  // bring- (G4)
  { m: 66, ms: 340, l: 'Give me your eyes, bringing in the morning' },            // -ing (F#4)
  { m: 64, c: 'C', ms: 340, l: 'Give me your eyes, bringing in the morning' },    // in   (E4)
  { m: 62, ms: 340, l: 'Give me your eyes, bringing in the morning' },            // the  (D4)
  { m: 64, ms: 360, l: 'Give me your eyes, bringing in the morning' },            // morn- (E4)
  { m: 62, ms: 620, l: 'Give me your eyes, bringing in the morning' },            // -ing (D4)

  // ---- Verse 1B: "Give me sunrise" (Official Score M7-M8) ----
  { m: 69, c: 'G', ms: 420, l: 'Give me sunrise' },                               // Give (A4)
  { m: 67, ms: 460, l: 'Give me sunrise' },                                       // me   (G4)
  { m: 66, c: 'D', ms: 380, l: 'Give me sunrise' },                               // sun- (F#4)
  { m: 67, c: 'Em', ms: 580, l: 'Give me sunrise' },                              // -rise (G4)
  { m: 67, c: 'Csus2', ms: 520, l: 'Give me sunrise' },                           // piano tail (G4)

  // ---- Verse 1C: "Give me your smile, all your hidden corners" (Official Score M9-M10) ----
  { m: 69, c: 'G', ms: 420, l: 'Give me your smile, all your hidden corners' },   // Give (A4)
  { m: 67, ms: 440, l: 'Give me your smile, all your hidden corners' },           // me   (G4)
  { m: 66, c: 'D', ms: 360, l: 'Give me your smile, all your hidden corners' },   // your (F#4)
  { m: 67, ms: 600, l: 'Give me your smile, all your hidden corners' },           // smile (G4)
  { m: 67, c: 'Em7', ms: 360, l: 'Give me your smile, all your hidden corners' }, // all  (G4)
  { m: 66, ms: 340, l: 'Give me your smile, all your hidden corners' },           // your (F#4)
  { m: 64, c: 'C', ms: 340, l: 'Give me your smile, all your hidden corners' },   // hid- (E4)
  { m: 62, ms: 340, l: 'Give me your smile, all your hidden corners' },           // -den (D4)
  { m: 64, ms: 360, l: 'Give me your smile, all your hidden corners' },           // cor- (E4)
  { m: 62, ms: 600, l: 'Give me your smile, all your hidden corners' },           // -ners (D4)

  // ---- Verse 1D: "Give me surprise" (Official Score M11-M12) ----
  { m: 69, c: 'G', ms: 420, l: 'Give me surprise' },                              // Give (A4)
  { m: 67, ms: 440, l: 'Give me surprise' },                                      // me   (G4)
  { m: 66, c: 'D', ms: 380, l: 'Give me surprise' },                              // sur- (F#4)
  { m: 67, c: 'Em', ms: 540, l: 'Give me surprise' },                             // -prise (G4)

  // ---- Verse 1 Build: "Give me all your flaws and all your quirks" (Official Score M12-M13) ----
  { m: 67, c: 'Csus2', ms: 280, l: 'Give me all your flaws and all your quirks' }, // Give (G4)
  { m: 69, ms: 280, l: 'Give me all your flaws and all your quirks' },            // me   (A4)
  { m: 71, c: 'G', ms: 340, l: 'Give me all your flaws and all your quirks' },    // all  (B4)
  { m: 71, ms: 320, l: 'Give me all your flaws and all your quirks' },            // your (B4)
  { m: 71, ms: 360, l: 'Give me all your flaws and all your quirks' },            // flaws (B4)
  { m: 69, ms: 280, l: 'Give me all your flaws and all your quirks' },            // and  (A4)
  { m: 71, c: 'D', ms: 340, l: 'Give me all your flaws and all your quirks' },    // all  (B4)
  { m: 71, ms: 320, l: 'Give me all your flaws and all your quirks' },            // your (B4)
  { m: 71, ms: 380, l: 'Give me all your flaws and all your quirks' },            // quirks (B4)
  { m: 69, ms: 280, l: 'How you braid your hair and tie your shirts' },           // how  (A4)
  { m: 67, ms: 280, l: 'How you braid your hair and tie your shirts' },           // you  (G4)

  // ---- Verse 1 Build Cont: "How you braid your hair and tie your shirts" (Official Score M14) ----
  { m: 69, c: 'Em7', ms: 340, l: 'How you braid your hair and tie your shirts' }, // braid (A4)
  { m: 69, ms: 320, l: 'How you braid your hair and tie your shirts' },           // your  (A4)
  { m: 69, ms: 360, l: 'How you braid your hair and tie your shirts' },           // hair  (A4)
  { m: 67, ms: 280, l: 'How you braid your hair and tie your shirts' },           // and   (G4)
  { m: 69, c: 'C', ms: 340, l: 'How you braid your hair and tie your shirts' },   // tie   (A4)
  { m: 69, ms: 320, l: 'How you braid your hair and tie your shirts' },           // your  (A4)
  { m: 69, ms: 460, l: 'How you braid your hair and tie your shirts' },           // shirts (A4)

  // ---- Pre-Chorus: "Give me how you laugh, how you hurt when you do" (M16-M17) ----
  { m: 71, c: 'G', ms: 340, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 71, ms: 320, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 71, ms: 340, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 69, ms: 300, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 71, c: 'D', ms: 360, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 69, ms: 340, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 66, ms: 320, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 67, c: 'Em7', ms: 380, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 69, c: 'C', ms: 480, l: 'Give me how you laugh, how you hurt when you do' },

  // ---- Pre-Chorus 2: "Give me what you hide away and think is uncool" (M18-M21) ----
  { m: 71, c: 'G', ms: 340, l: 'Give me what you hide away and think is uncool' },
  { m: 71, ms: 320, l: 'Give me what you hide away and think is uncool' },
  { m: 71, ms: 340, l: 'Give me what you hide away and think is uncool' },
  { m: 69, ms: 280, l: 'Give me what you hide away and think is uncool' },
  { m: 74, c: 'D', ms: 380, l: 'Give me what you hide away and think is uncool' },
  { m: 69, ms: 340, l: 'Give me what you hide away and think is uncool' },
  { m: 69, c: 'Em7', ms: 360, l: 'Give me what you hide away and think is uncool' },
  { m: 67, c: 'C', ms: 460, l: 'Give me what you hide away and think is uncool' },

  // ---- Chorus 1A: "Give me all your fears / Give me all your dreams" (C -> G -> D -> Em7) ----
  { m: 76, c: 'C', ms: 400, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 76, ms: 340, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 74, ms: 360, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 71, c: 'G', ms: 560, l: 'Give me all your fears, give me all your dreams', chorus: true },

  { m: 74, c: 'D', ms: 400, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 74, ms: 340, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 71, ms: 360, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 71, c: 'Em7', ms: 560, l: 'Give me all your fears, give me all your dreams', chorus: true },

  // ---- Chorus 1B: "Give me all you're scared to lose" (C -> G -> D) ----
  { m: 76, c: 'C', ms: 400, l: "Give me all you're scared to lose", chorus: true },
  { m: 76, ms: 340, l: "Give me all you're scared to lose", chorus: true },
  { m: 74, ms: 360, l: "Give me all you're scared to lose", chorus: true },
  { m: 71, c: 'G', ms: 420, l: "Give me all you're scared to lose", chorus: true },
  { m: 69, ms: 360, l: "Give me all you're scared to lose", chorus: true },
  { m: 69, c: 'D', ms: 620, l: "Give me all you're scared to lose", chorus: true },

  // ---- Chorus 1C: "Give me all your future / Give me all your blues" (C -> G -> D -> B/D# -> Em7) ----
  { m: 76, c: 'C', ms: 400, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 76, ms: 340, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 74, ms: 360, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 71, c: 'G', ms: 520, l: 'Give me all your future, give me all your blues', chorus: true },

  { m: 74, c: 'D', ms: 400, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 74, ms: 340, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 75, c: 'B/D#', ms: 420, l: 'Give me all your future, give me all your blues', chorus: true }, // iconic D -> B/D# chromatic climb!
  { m: 76, c: 'Em7', ms: 580, l: 'Give me all your future, give me all your blues', chorus: true },

  // ---- Chorus 1D: "In other words, give me all of you" (C -> D -> G) ----
  { m: 72, c: 'C', ms: 380, l: 'In other words, give me all of you', chorus: true },
  { m: 71, ms: 340, l: 'In other words, give me all of you', chorus: true },
  { m: 69, ms: 360, l: 'In other words, give me all of you', chorus: true },
  { m: 67, ms: 400, l: 'In other words, give me all of you', chorus: true },
  { m: 69, c: 'D', ms: 380, l: 'In other words, give me all of you', chorus: true },
  { m: 71, ms: 380, l: 'In other words, give me all of you', chorus: true },
  { m: 69, ms: 400, l: 'In other words, give me all of you', chorus: true },
  { m: 67, c: 'G', ms: 780, l: 'In other words, give me all of you', chorus: true },

  // ---- Bridge: "All the stars in the moonlit sky / Couldn't match what you are to me" (D -> B/D# -> Em7 -> C -> Cm -> D) ----
  { m: 74, c: 'D', ms: 440, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 74, ms: 360, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 75, c: 'B/D#', ms: 420, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 76, c: 'Em7', ms: 420, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 74, c: 'D', ms: 380, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 72, c: 'C', ms: 560, l: 'All the stars in the moonlit sky', chorus: true },

  { m: 72, c: 'Cm', ms: 460, l: "Couldn't match what you are to me", chorus: true }, // heart-melting minor-iv Cm!
  { m: 75, ms: 420, l: "Couldn't match what you are to me", chorus: true },
  { m: 74, ms: 380, l: "Couldn't match what you are to me", chorus: true },
  { m: 72, ms: 380, l: "Couldn't match what you are to me", chorus: true },
  { m: 71, ms: 400, l: "Couldn't match what you are to me", chorus: true },
  { m: 69, c: 'D', ms: 700, l: "Couldn't match what you are to me", chorus: true },

  // ---- Quiet Pre-Chorus Return: "Give me your hand / Give me your forever / Give me a chance" ----
  { m: 69, c: 'G', ms: 440, l: 'Give me your hand, give me your forever' },
  { m: 67, ms: 440, l: 'Give me your hand, give me your forever' },
  { m: 66, c: 'D', ms: 380, l: 'Give me your hand, give me your forever' },
  { m: 67, c: 'Em7', ms: 540, l: 'Give me your hand, give me your forever' },
  { m: 64, c: 'C', ms: 400, l: 'Give me your hand, give me your forever' },
  { m: 62, ms: 440, l: 'Give me a chance' },
  { m: 69, c: 'G', ms: 440, l: 'Give me a chance' },
  { m: 67, c: 'D', ms: 560, l: 'Give me a chance' },

  // ---- Final Chorus: "Give me all your wins, give me all you lose / In other words, give me all of you" ----
  { m: 76, c: 'C', ms: 400, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 76, ms: 340, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 74, ms: 360, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 71, c: 'G', ms: 520, l: 'Give me all your wins, give me all you lose', chorus: true },

  { m: 74, c: 'D', ms: 400, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 74, ms: 340, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 75, c: 'B/D#', ms: 420, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 76, c: 'Em7', ms: 580, l: 'Give me all your wins, give me all you lose', chorus: true },

  { m: 72, c: 'C', ms: 380, l: 'In other words, give me all of you', chorus: true },
  { m: 71, ms: 340, l: 'In other words, give me all of you', chorus: true },
  { m: 69, ms: 360, l: 'In other words, give me all of you', chorus: true },
  { m: 67, ms: 400, l: 'In other words, give me all of you', chorus: true },
  { m: 69, c: 'D', ms: 400, l: 'In other words, give me all of you', chorus: true },
  { m: 71, ms: 400, l: 'In other words, give me all of you', chorus: true },
  { m: 67, c: 'G', ms: 700, l: 'In other words, give me all of you', chorus: true },

  // ---- Outro: "Give me all your days till our days are through / In other words, give me all of you" ----
  { m: 74, c: 'D', ms: 440, l: 'Give me all your days till our days are through', chorus: true },
  { m: 75, c: 'B/D#', ms: 420, l: 'Give me all your days till our days are through', chorus: true },
  { m: 76, c: 'Em7', ms: 420, l: 'Give me all your days till our days are through', chorus: true },
  { m: 74, c: 'D', ms: 400, l: 'Give me all your days till our days are through', chorus: true },
  { m: 72, c: 'C', ms: 560, l: 'Give me all your days till our days are through', chorus: true },

  { m: 72, c: 'C', ms: 420, l: 'In other words, give me all of you', chorus: true },
  { m: 71, ms: 380, l: 'In other words, give me all of you', chorus: true },
  { m: 69, c: 'D', ms: 460, l: 'In other words, give me all of you', chorus: true },
  { m: 71, ms: 480, l: 'In other words, give me all of you', chorus: true },
  { m: 67, c: 'Gmaj7', ms: 1280, l: 'In other words, give me all of you', chorus: true, climax: true }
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
    chorusStartIdx: 64,
    score: IN_OTHER_WORDS_SCORE
  }
};
