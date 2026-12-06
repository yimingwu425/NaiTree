/**
 * NaiTree Complete Song Library (8 Songs):
 * 1.《Time Machine》— mj apanay (ft. aren park)      | D♭ Major (Rhodes)
 * 2.《In Other Words》— Ed Sheeran                   | G Major  (Felt Piano)
 * 3.《All I Want for Christmas Is You》— Mariah Carey| G Major  (Snow-Globe Celesta)
 * 4.《Snowman》— Sia                                 | D♭ Major (Cozy Piano)
 * 5.《Christmas Without You》— Ava Max               | D♭ Major (Snow-Globe Celesta)
 * 6.《Christmas List》— Anson Seabra                 | B♭ Major (Felt Piano)
 * 7.《Last Christmas》— Wham!                        | D Major  (Warm Rhodes)
 * 8.《Under the Tree》— Ed Sheeran                   | C Major  (Acoustic Piano)
 *
 * Every sequential brush or tap across the Mochi ornaments advances one note of
 * the active song with authentic chord voicings and synchronized poetic lyrics.
 */

export const CHORD_VOICINGS = {
  // ---- D♭ Major Voicings (Time Machine, Snowman, Christmas Without You) ----
  'G♭maj7': [54, 58, 61, 65], // Gb3, Bb3, Db4, F4
  'Fm7':    [53, 56, 60, 63], // F3,  Ab3, C4,  Eb4
  'E♭m7':   [51, 54, 58, 61], // Eb3, Gb3, Bb3, Db4
  'A♭7':    [56, 60, 63, 66], // Ab3, C4,  Eb4, Gb4
  'D♭maj7': [49, 56, 60, 61], // Db3, Ab3, C4,  Db4
  'B♭7':    [46, 53, 56, 58], // Bb2, F3,  Ab3, Bb3
  'D♭':     [49, 53, 56, 61], // Db3, F3,  Ab3, Db4
  'B♭m7':   [46, 53, 56, 61], // Bb2, F3,  Ab3, Db4
  'F7':     [41, 48, 51, 57], // F2,  C3,  Eb3, A3
  'G♭':     [42, 49, 54, 58], // Gb2, Db3, Gb3, Bb3
  'G♭m':    [42, 49, 54, 57], // Gb2, Db3, Gb3, A3 (tender minor-iv turn)
  'A♭':     [44, 51, 56, 60], // Ab2, Eb3, Ab3, C4

  // ---- G Major Voicings (In Other Words, All I Want for Christmas Is You) ----
  'G':      [43, 50, 55, 59], // G2,  D3,  G3,  B3
  'Gmaj7':  [43, 50, 54, 59], // G2,  D3,  F#3, B3
  'G/B':    [47, 50, 55, 59], // B2,  D3,  G3,  B3
  'D':      [50, 54, 57, 62], // D3,  F#3, A3,  D4
  'Em7':    [52, 55, 59, 62], // E3,  G3,  B3,  D4
  'Em':     [52, 55, 59, 64], // E3,  G3,  B3,  E4
  'C':      [48, 52, 55, 60], // C3,  E3,  G3,  C4
  'Csus2':  [48, 55, 57, 62], // C3,  G3,  A3,  D4
  'Cmaj7':  [48, 52, 55, 59], // C3,  E3,  G3,  B3
  'B/D#':   [51, 54, 59, 63], // D#3, F#3, B3,  D#4
  'B7':     [47, 54, 57, 63], // B2,  F#3, A3,  D#4
  'Cm':     [48, 51, 55, 60], // C3,  Eb3, G3,  C4

  // ---- B♭ Major Voicings (Christmas List) ----
  'B♭':     [46, 53, 58, 62], // Bb2, F3,  Bb3, D4
  'Dm7':    [50, 53, 57, 60], // D3,  F3,  A3,  C4
  'Gm7':    [43, 50, 53, 58], // G2,  D3,  F3,  Bb3
  'E♭':     [51, 55, 58, 63], // Eb3, G3,  Bb3, Eb4
  'Cm7':    [48, 51, 55, 58], // C3,  Eb3, G3,  Bb3
  'F':      [41, 48, 53, 57], // F2,  C3,  F3,  A3

  // ---- D Major Voicings (Last Christmas) ----
  'Bm7':    [47, 54, 57, 62], // B2,  F#3, A3,  D4
  'A7':     [45, 52, 55, 61], // A2,  E3,  G3,  C#4
  'A':      [45, 52, 57, 61], // A2,  E3,  A3,  C#4

  // ---- C Major Voicings (Under the Tree) ----
  'C/E':    [52, 55, 60, 64], // E3,  G3,  C4,  E4
  'Am':     [45, 52, 57, 60], // A2,  E3,  A3,  C4
  'Am7':    [45, 52, 55, 60], // A2,  E3,  G3,  C4
  'Fmaj7':  [41, 48, 52, 57]  // F2,  C3,  E3,  A3
};

// Scale pools for auxiliary interactions
export const DB_MAJOR_MIDI = [61, 63, 65, 68, 70, 73, 75, 77, 80, 82, 85, 87];
export const G_MAJOR_MIDI  = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88];
export const BB_MAJOR_MIDI = [58, 60, 62, 65, 67, 70, 72, 74, 77, 79, 82, 84];
export const D_MAJOR_MIDI  = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88];
export const C_MAJOR_MIDI  = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86];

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

// =========================================================================
// 3.《All I Want for Christmas Is You》— Mariah Carey | Original Key: G Major
// Sparkling snow-globe celesta intro -> Verse -> Chorus -> Bridge -> Final Chorus
// =========================================================================
export const ALL_I_WANT_SCORE = [
  // ---- Iconic Music-Box Intro: "I don't want a lot for Christmas" ----
  { m: 67, c: 'G', ms: 380, l: "I don't want a lot for Christmas" },
  { m: 71, ms: 340, l: "I don't want a lot for Christmas" },
  { m: 74, ms: 360, l: "I don't want a lot for Christmas" },
  { m: 78, ms: 360, l: "I don't want a lot for Christmas" },
  { m: 79, ms: 420, l: "I don't want a lot for Christmas" },
  { m: 78, ms: 340, l: "I don't want a lot for Christmas" },
  { m: 76, ms: 360, l: "I don't want a lot for Christmas" },
  { m: 74, ms: 560, l: "I don't want a lot for Christmas" },

  // ---- "There is just one thing I need" ----
  { m: 81, c: 'G/B', ms: 400, l: 'There is just one thing I need' },
  { m: 79, ms: 340, l: 'There is just one thing I need' },
  { m: 79, ms: 340, l: 'There is just one thing I need' },
  { m: 78, ms: 360, l: 'There is just one thing I need' },
  { m: 79, ms: 360, l: 'There is just one thing I need' },
  { m: 78, ms: 340, l: 'There is just one thing I need' },
  { m: 76, ms: 360, l: 'There is just one thing I need' },
  { m: 74, ms: 560, l: 'There is just one thing I need' },

  // ---- "I don't care about the presents underneath the Christmas tree" ----
  { m: 76, c: 'C', ms: 360, l: "I don't care about the presents" },
  { m: 79, ms: 340, l: "I don't care about the presents" },
  { m: 81, ms: 380, l: "I don't care about the presents" },
  { m: 79, ms: 340, l: "I don't care about the presents" },
  { m: 76, ms: 340, l: "I don't care about the presents" },
  { m: 74, ms: 340, l: "I don't care about the presents" },
  { m: 72, ms: 480, l: "I don't care about the presents" },

  { m: 75, c: 'Cm', ms: 380, l: 'Underneath the Christmas tree' },
  { m: 79, ms: 340, l: 'Underneath the Christmas tree' },
  { m: 81, ms: 400, l: 'Underneath the Christmas tree' },
  { m: 79, ms: 360, l: 'Underneath the Christmas tree' },
  { m: 75, ms: 360, l: 'Underneath the Christmas tree' },
  { m: 74, ms: 360, l: 'Underneath the Christmas tree' },
  { m: 72, ms: 580, l: 'Underneath the Christmas tree' },

  // ---- "I just want you for my own / More than you could ever know" ----
  { m: 74, c: 'G', ms: 380, l: 'I just want you for my own' },
  { m: 71, ms: 340, l: 'I just want you for my own' },
  { m: 67, ms: 340, l: 'I just want you for my own' },
  { m: 69, ms: 320, l: 'I just want you for my own' },
  { m: 71, c: 'Em', ms: 360, l: 'I just want you for my own' },
  { m: 74, ms: 380, l: 'I just want you for my own' },
  { m: 72, ms: 520, l: 'I just want you for my own' },

  { m: 71, c: 'C', ms: 360, l: 'More than you could ever know' },
  { m: 69, ms: 320, l: 'More than you could ever know' },
  { m: 67, ms: 320, l: 'More than you could ever know' },
  { m: 69, ms: 320, l: 'More than you could ever know' },
  { m: 71, ms: 360, l: 'More than you could ever know' },
  { m: 69, ms: 360, l: 'More than you could ever know' },
  { m: 67, ms: 540, l: 'More than you could ever know' },

  // ---- Chorus: "Make my wish come true / All I want for Christmas is you" ----
  { m: 69, c: 'D', ms: 380, l: 'Make my wish come true', chorus: true },
  { m: 71, ms: 340, l: 'Make my wish come true', chorus: true },
  { m: 74, ms: 360, l: 'Make my wish come true', chorus: true },
  { m: 76, ms: 400, l: 'Make my wish come true', chorus: true },
  { m: 74, ms: 560, l: 'Make my wish come true', chorus: true },

  { m: 71, c: 'G', ms: 340, l: 'All I want for Christmas is you', chorus: true },
  { m: 72, ms: 320, l: 'All I want for Christmas is you', chorus: true },
  { m: 74, ms: 360, l: 'All I want for Christmas is you', chorus: true },
  { m: 76, c: 'Em', ms: 380, l: 'All I want for Christmas is you', chorus: true },
  { m: 74, ms: 340, l: 'All I want for Christmas is you', chorus: true },
  { m: 71, c: 'C', ms: 360, l: 'All I want for Christmas is you', chorus: true },
  { m: 69, c: 'D', ms: 400, l: 'All I want for Christmas is you', chorus: true },
  { m: 67, c: 'G', ms: 760, l: 'All I want for Christmas is you', chorus: true, climax: true },

  // ---- Bridge: "Oh, all the lights are shining so brightly everywhere" ----
  { m: 75, c: 'B7', ms: 380, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 78, ms: 340, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 79, c: 'Em', ms: 380, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 78, ms: 340, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 76, ms: 360, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 74, ms: 480, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },

  { m: 75, c: 'Cm', ms: 380, l: 'Santa, won\'t you bring me the one I really need?', chorus: true },
  { m: 79, ms: 340, l: 'Santa, won\'t you bring me the one I really need?', chorus: true },
  { m: 81, ms: 380, l: 'Santa, won\'t you bring me the one I really need?', chorus: true },
  { m: 79, c: 'G', ms: 340, l: 'Won\'t you please bring my baby to me?', chorus: true },
  { m: 78, ms: 340, l: 'Won\'t you please bring my baby to me?', chorus: true },
  { m: 76, c: 'C', ms: 360, l: 'Won\'t you please bring my baby to me?', chorus: true },
  { m: 74, c: 'D', ms: 540, l: 'Won\'t you please bring my baby to me?', chorus: true },

  // ---- Final Chorus & Sparkling Outro ----
  { m: 79, c: 'G', ms: 360, l: 'Make my wish come true, baby', chorus: true },
  { m: 78, ms: 340, l: 'Make my wish come true, baby', chorus: true },
  { m: 76, c: 'Em', ms: 360, l: 'Make my wish come true, baby', chorus: true },
  { m: 74, ms: 460, l: 'Make my wish come true, baby', chorus: true },

  { m: 71, c: 'C', ms: 360, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 74, ms: 360, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 76, c: 'D', ms: 400, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 78, ms: 420, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 79, c: 'Gmaj7', ms: 1220, l: 'All I want for Christmas is you', chorus: true, climax: true }
];

// =========================================================================
// 4.《Snowman》— Sia | Original Key: D♭ Major (Warm Swaying 6/8 Lullaby)
// Verse -> Pre-Chorus -> Chorus -> Final Chorus
// =========================================================================
export const SNOWMAN_SCORE = [
  // ---- Verse 1A: "Don't cry, snowman, not in front of me" ----
  { m: 65, c: 'D♭', ms: 420, l: "Don't cry, snowman, not in front of me" },
  { m: 68, ms: 360, l: "Don't cry, snowman, not in front of me" },
  { m: 70, ms: 400, l: "Don't cry, snowman, not in front of me" },
  { m: 68, ms: 360, l: "Don't cry, snowman, not in front of me" },
  { m: 65, c: 'B♭m7', ms: 380, l: "Don't cry, snowman, not in front of me" },
  { m: 63, ms: 360, l: "Don't cry, snowman, not in front of me" },
  { m: 61, ms: 380, l: "Don't cry, snowman, not in front of me" },
  { m: 65, ms: 560, l: "Don't cry, snowman, not in front of me" },

  // ---- Verse 1B: "Who'll catch your tears if you can't catch me, darling?" ----
  { m: 65, c: 'E♭m7', ms: 400, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 68, ms: 360, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 70, ms: 380, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 72, c: 'A♭7', ms: 400, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 70, ms: 360, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 68, ms: 360, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 65, c: 'D♭', ms: 420, l: "If you can't catch me, darling" },
  { m: 63, ms: 360, l: "If you can't catch me, darling" },
  { m: 61, ms: 620, l: "If you can't catch me, darling" },

  // ---- Verse 1C: "Don't cry, snowman, don't leave me this way" ----
  { m: 65, c: 'D♭', ms: 420, l: "Don't cry, snowman, don't leave me this way" },
  { m: 68, ms: 360, l: "Don't cry, snowman, don't leave me this way" },
  { m: 70, ms: 400, l: "Don't cry, snowman, don't leave me this way" },
  { m: 68, c: 'B♭m7', ms: 360, l: "Don't cry, snowman, don't leave me this way" },
  { m: 65, ms: 380, l: "A puddle of water can't hold me close, baby" },
  { m: 68, c: 'E♭m7', ms: 380, l: "A puddle of water can't hold me close, baby" },
  { m: 70, ms: 380, l: "A puddle of water can't hold me close, baby" },
  { m: 68, c: 'A♭7', ms: 400, l: "Can't hold me close, baby" },
  { m: 65, ms: 380, l: "Can't hold me close, baby" },
  { m: 61, c: 'D♭', ms: 620, l: "Can't hold me close, baby" },

  // ---- Chorus 1A: "I want you to know that I'm never leaving" ----
  { m: 68, c: 'F7', ms: 380, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 70, ms: 340, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 72, ms: 360, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 73, c: 'B♭m7', ms: 440, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 72, ms: 340, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 70, ms: 360, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 68, ms: 360, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 66, c: 'G♭', ms: 380, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 68, ms: 360, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 70, c: 'A♭7', ms: 420, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 68, ms: 540, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },

  // ---- Chorus 1B: "Yeah, you are my home, my home for all seasons" ----
  { m: 65, c: 'D♭', ms: 380, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 68, ms: 360, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 73, ms: 420, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 72, c: 'B♭m7', ms: 360, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 70, ms: 360, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 68, c: 'E♭m7', ms: 380, l: "So come on, let's go", chorus: true },
  { m: 70, c: 'A♭7', ms: 420, l: "So come on, let's go", chorus: true },
  { m: 68, c: 'D♭', ms: 680, l: "So come on, let's go", chorus: true, climax: true },

  // ---- Chorus 1C: "Let's go below zero and hide from the sun" ----
  { m: 73, c: 'D♭', ms: 380, l: "Let's go below zero and hide from the sun", chorus: true },
  { m: 75, ms: 340, l: "Let's go below zero and hide from the sun", chorus: true },
  { m: 77, ms: 400, l: "Let's go below zero and hide from the sun", chorus: true },
  { m: 73, c: 'B♭m7', ms: 380, l: "I love you forever where we'll have some fun", chorus: true },
  { m: 72, ms: 360, l: "I love you forever where we'll have some fun", chorus: true },
  { m: 70, c: 'E♭m7', ms: 380, l: "Yes, let's hit the North Pole and live happily", chorus: true },
  { m: 68, c: 'A♭7', ms: 400, l: "Please don't cry no tears now, it's Christmas, baby", chorus: true },
  { m: 65, ms: 420, l: "Please don't cry no tears now, it's Christmas, baby", chorus: true },
  { m: 68, ms: 460, l: 'My snowman and me', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 1220, l: 'My snowman and me', chorus: true, climax: true }
];

// =========================================================================
// 5.《Christmas Without You》— Ava Max | Original Key: D♭ Major (Celesta)
// Verse -> Pre-Chorus -> Chorus -> Bridge -> Final Chorus
// =========================================================================
export const CHRISTMAS_WITHOUT_YOU_SCORE = [
  // ---- Verse 1: "Lights on the trees under falling snow" ----
  { m: 68, c: 'D♭', ms: 380, l: 'Lights on the trees under falling snow' },
  { m: 70, ms: 340, l: 'Lights on the trees under falling snow' },
  { m: 73, ms: 380, l: 'Lights on the trees under falling snow' },
  { m: 70, ms: 340, l: 'Lights on the trees under falling snow' },
  { m: 68, c: 'E♭m7', ms: 380, l: 'Lights on the trees under falling snow' },
  { m: 65, ms: 500, l: 'Lights on the trees under falling snow' },

  { m: 66, c: 'G♭', ms: 380, l: "You get a bit closer when the winter's cold" },
  { m: 68, ms: 340, l: "You get a bit closer when the winter's cold" },
  { m: 70, ms: 360, l: "You get a bit closer when the winter's cold" },
  { m: 73, ms: 380, l: "You get a bit closer when the winter's cold" },
  { m: 72, c: 'A♭', ms: 400, l: "You get a bit closer when the winter's cold" },
  { m: 68, ms: 540, l: "You get a bit closer when the winter's cold" },

  // ---- Pre-Chorus: "So when I wake up on Christmas Day" ----
  { m: 70, c: 'B♭m7', ms: 380, l: 'So when I wake up on Christmas Day' },
  { m: 73, ms: 360, l: 'So when I wake up on Christmas Day' },
  { m: 75, ms: 380, l: 'So when I wake up on Christmas Day' },
  { m: 73, c: 'Fm7', ms: 400, l: 'I hope the first thing I see is your face' },
  { m: 72, ms: 360, l: 'I hope the first thing I see is your face' },
  { m: 70, c: 'G♭', ms: 380, l: 'I hope the first thing I see is your face' },
  { m: 68, c: 'A♭7', ms: 560, l: 'I hope the first thing I see is your face' },

  // ---- Chorus 1A: "Wherever you go, you light up the room" ----
  { m: 77, c: 'G♭', ms: 380, l: 'Wherever you go, you light up the room', chorus: true },
  { m: 77, ms: 340, l: 'Wherever you go, you light up the room', chorus: true },
  { m: 75, ms: 360, l: 'Wherever you go, you light up the room', chorus: true },
  { m: 73, c: 'A♭', ms: 380, l: 'Wherever you go, you light up the room', chorus: true },
  { m: 75, ms: 360, l: 'Wherever you go, you light up the room', chorus: true },
  { m: 77, c: 'Fm7', ms: 420, l: "I hope that you'll make it back home soon", chorus: true },
  { m: 75, ms: 360, l: "I hope that you'll make it back home soon", chorus: true },
  { m: 73, c: 'B♭m7', ms: 480, l: "I hope that you'll make it back home soon", chorus: true },

  // ---- Chorus 1B: "'Cause it won't feel like Christmas without you" ----
  { m: 70, c: 'E♭m7', ms: 360, l: "'Cause it won't feel like Christmas without you", chorus: true },
  { m: 73, ms: 340, l: "'Cause it won't feel like Christmas without you", chorus: true },
  { m: 75, ms: 380, l: "'Cause it won't feel like Christmas without you", chorus: true },
  { m: 77, c: 'A♭7', ms: 420, l: "'Cause it won't feel like Christmas without you", chorus: true },
  { m: 75, ms: 380, l: "'Cause it won't feel like Christmas without you", chorus: true },
  { m: 73, c: 'D♭', ms: 720, l: "'Cause it won't feel like Christmas without you", chorus: true, climax: true },

  // ---- Bridge: "Wherever you are, you brighten the moon" ----
  { m: 77, c: 'G♭', ms: 400, l: 'Wherever you are, you brighten the moon', chorus: true },
  { m: 78, ms: 360, l: 'Wherever you are, you brighten the moon', chorus: true },
  { m: 80, c: 'A♭', ms: 400, l: 'Wherever you are, you brighten the moon', chorus: true },
  { m: 77, c: 'Fm7', ms: 380, l: "I hope that you'll make it back home soon", chorus: true },
  { m: 75, c: 'B♭m7', ms: 420, l: "I hope that you'll make it back home soon", chorus: true },

  // ---- Final Chorus with Tender Minor-iv G♭m Turn ----
  { m: 73, c: 'G♭', ms: 380, l: "'Cause it won't feel like Christmas", chorus: true },
  { m: 75, ms: 380, l: "'Cause it won't feel like Christmas", chorus: true },
  { m: 76, c: 'G♭m', ms: 440, l: "No, it won't feel like Christmas without you", chorus: true },
  { m: 75, ms: 400, l: "No, it won't feel like Christmas without you", chorus: true },
  { m: 73, c: 'A♭7', ms: 460, l: 'Christmas without you', chorus: true },
  { m: 73, c: 'D♭maj7', ms: 1200, l: 'Christmas without you', chorus: true, climax: true }
];

// =========================================================================
// 6.《Christmas List》— Anson Seabra | Original Key: B♭ Major (~71 BPM Piano)
// Tender winter ballad: Verse -> Chorus -> Bridge -> Final Chorus
// =========================================================================
export const CHRISTMAS_LIST_SCORE = [
  // ---- Verse 1A: "There's an angel in the snow, she's knocking at my door" ----
  { m: 65, c: 'B♭', ms: 440, l: "There's an angel in the snow" },
  { m: 67, ms: 360, l: "There's an angel in the snow" },
  { m: 70, ms: 400, l: "There's an angel in the snow" },
  { m: 69, c: 'Dm7', ms: 400, l: "There's an angel in the snow" },
  { m: 67, c: 'Gm7', ms: 540, l: "There's an angel in the snow" },

  { m: 65, c: 'Dm7', ms: 400, l: "She's knocking at my door" },
  { m: 67, ms: 360, l: "She's knocking at my door" },
  { m: 70, c: 'Cm7', ms: 420, l: "She's knocking at my door" },
  { m: 69, ms: 380, l: 'Keeping my heart warm tonight' },
  { m: 67, c: 'F', ms: 400, l: 'Keeping my heart warm tonight' },
  { m: 65, ms: 600, l: 'Keeping my heart warm tonight' },

  // ---- Verse 1B: "And there's a table set for two" ----
  { m: 65, c: 'B♭', ms: 440, l: "And there's a table set for two" },
  { m: 67, ms: 360, l: "And there's a table set for two" },
  { m: 70, ms: 400, l: "And there's a table set for two" },
  { m: 72, c: 'Dm7', ms: 400, l: 'With the mistletoe in view' },
  { m: 70, c: 'Gm7', ms: 520, l: 'With the mistletoe in view' },

  { m: 67, c: 'E♭', ms: 400, l: 'Everything I need is right here with you' },
  { m: 70, ms: 380, l: 'Everything I need is right here with you' },
  { m: 72, c: 'F', ms: 420, l: 'Everything I need is right here with you' },
  { m: 70, c: 'B♭', ms: 640, l: 'Everything I need is right here with you' },

  // ---- Chorus 1A: "I don't need no presents wrapped in gold" ----
  { m: 74, c: 'E♭', ms: 420, l: "I don't need no presents wrapped in gold", chorus: true },
  { m: 72, ms: 360, l: "I don't need no presents wrapped in gold", chorus: true },
  { m: 70, ms: 380, l: "I don't need no presents wrapped in gold", chorus: true },
  { m: 72, c: 'F', ms: 420, l: "Just your hand inside of mine against the cold", chorus: true },
  { m: 74, ms: 380, l: "Just your hand inside of mine against the cold", chorus: true },
  { m: 77, c: 'B♭', ms: 540, l: "Just your hand inside of mine against the cold", chorus: true },

  // ---- Chorus 1B: "You're the only wish on my Christmas list" ----
  { m: 74, c: 'Gm7', ms: 400, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 72, ms: 360, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 70, c: 'E♭', ms: 400, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 67, ms: 380, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 69, c: 'Cm7', ms: 400, l: 'All I want is you this Christmas', chorus: true },
  { m: 72, c: 'F', ms: 460, l: 'All I want is you this Christmas', chorus: true },
  { m: 70, c: 'B♭', ms: 760, l: 'All I want is you this Christmas', chorus: true, climax: true },

  // ---- Bridge & Final Chorus ----
  { m: 75, c: 'E♭', ms: 420, l: 'Let the snow keep falling through the night', chorus: true },
  { m: 74, ms: 380, l: 'Let the snow keep falling through the night', chorus: true },
  { m: 72, c: 'Dm7', ms: 400, l: 'Every star is shining in your eyes', chorus: true },
  { m: 70, c: 'Gm7', ms: 480, l: 'Every star is shining in your eyes', chorus: true },

  { m: 72, c: 'Cm7', ms: 420, l: "You're the only thing on my Christmas list", chorus: true },
  { m: 74, c: 'F', ms: 440, l: "You're the only thing on my Christmas list", chorus: true },
  { m: 72, ms: 460, l: 'All I want is you this Christmas', chorus: true },
  { m: 70, c: 'B♭', ms: 1240, l: 'All I want is you this Christmas', chorus: true, climax: true }
];

// =========================================================================
// 7.《Last Christmas》— Wham! | Original Key: D Major (Iconic D -> Bm7 -> Em7 -> A7)
// Chorus 1 -> Verse 1 -> Pre-Chorus -> Final Chorus
// =========================================================================
export const LAST_CHRISTMAS_SCORE = [
  // ---- Chorus 1A: "Last Christmas, I gave you my heart" ----
  { m: 69, c: 'D', ms: 400, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, ms: 360, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 67, ms: 380, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 62, ms: 340, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, ms: 360, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, ms: 340, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 71, ms: 380, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 67, ms: 540, l: 'Last Christmas, I gave you my heart', chorus: true },

  // ---- Chorus 1B: "But the very next day, you gave it away" ----
  { m: 66, c: 'Bm7', ms: 340, l: 'But the very next day, you gave it away', chorus: true },
  { m: 67, ms: 320, l: 'But the very next day, you gave it away', chorus: true },
  { m: 69, ms: 360, l: 'But the very next day, you gave it away', chorus: true },
  { m: 69, ms: 340, l: 'But the very next day, you gave it away', chorus: true },
  { m: 71, ms: 360, l: 'But the very next day, you gave it away', chorus: true },
  { m: 67, ms: 340, l: 'But the very next day, you gave it away', chorus: true },
  { m: 66, ms: 340, l: 'But the very next day, you gave it away', chorus: true },
  { m: 64, ms: 360, l: 'But the very next day, you gave it away', chorus: true },
  { m: 66, ms: 540, l: 'But the very next day, you gave it away', chorus: true },

  // ---- Chorus 1C: "This year, to save me from tears" ----
  { m: 71, c: 'Em7', ms: 420, l: 'This year, to save me from tears', chorus: true },
  { m: 71, ms: 360, l: 'This year, to save me from tears', chorus: true },
  { m: 69, ms: 380, l: 'This year, to save me from tears', chorus: true },
  { m: 64, ms: 340, l: 'This year, to save me from tears', chorus: true },
  { m: 71, ms: 360, l: 'This year, to save me from tears', chorus: true },
  { m: 73, ms: 380, l: 'This year, to save me from tears', chorus: true },
  { m: 71, ms: 360, l: 'This year, to save me from tears', chorus: true },
  { m: 69, ms: 500, l: 'This year, to save me from tears', chorus: true },

  // ---- Chorus 1D: "I'll give it to someone special" ----
  { m: 67, c: 'A7', ms: 360, l: "I'll give it to someone special", chorus: true },
  { m: 66, ms: 340, l: "I'll give it to someone special", chorus: true },
  { m: 67, ms: 360, l: "I'll give it to someone special", chorus: true },
  { m: 66, ms: 360, l: "I'll give it to someone special", chorus: true },
  { m: 64, ms: 400, l: "I'll give it to someone special", chorus: true },
  { m: 62, c: 'D', ms: 720, l: "I'll give it to someone special", chorus: true, climax: true },

  // ---- Verse 1: "Once bitten and twice shy / I keep my distance, but you still catch my eye" ----
  { m: 66, c: 'D', ms: 380, l: 'Once bitten and twice shy' },
  { m: 69, ms: 340, l: 'Once bitten and twice shy' },
  { m: 74, ms: 380, l: 'Once bitten and twice shy' },
  { m: 73, ms: 360, l: 'I keep my distance, but you still catch my eye' },
  { m: 71, c: 'Bm7', ms: 380, l: 'I keep my distance, but you still catch my eye' },
  { m: 69, ms: 360, l: 'I keep my distance, but you still catch my eye' },
  { m: 66, ms: 500, l: 'I keep my distance, but you still catch my eye' },

  { m: 67, c: 'Em7', ms: 360, l: 'Tell me, baby, do you recognize me?' },
  { m: 69, ms: 340, l: 'Tell me, baby, do you recognize me?' },
  { m: 71, ms: 380, l: 'Tell me, baby, do you recognize me?' },
  { m: 69, c: 'A7', ms: 380, l: "Well, it's been a year, it doesn't surprise me" },
  { m: 67, ms: 360, l: "Well, it's been a year, it doesn't surprise me" },
  { m: 66, ms: 520, l: "Well, it's been a year, it doesn't surprise me" },

  // ---- Final Chorus ----
  { m: 69, c: 'D', ms: 400, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, ms: 360, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 67, ms: 380, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 71, c: 'Bm7', ms: 380, l: 'But the very next day, you gave it away', chorus: true },
  { m: 69, ms: 360, l: 'But the very next day, you gave it away', chorus: true },
  { m: 66, ms: 460, l: 'But the very next day, you gave it away', chorus: true },

  { m: 71, c: 'Em7', ms: 400, l: 'This year, to save me from tears', chorus: true },
  { m: 73, ms: 380, l: 'This year, to save me from tears', chorus: true },
  { m: 71, ms: 380, l: 'This year, to save me from tears', chorus: true },
  { m: 69, c: 'A7', ms: 420, l: "I'll give it to someone special", chorus: true },
  { m: 67, ms: 420, l: "I'll give it to someone special", chorus: true },
  { m: 66, ms: 460, l: "I'll give it to someone special", chorus: true },
  { m: 62, c: 'D', ms: 1240, l: "I'll give it to someone special", chorus: true, climax: true }
];

// =========================================================================
// 8.《Under the Tree》— Ed Sheeran (That Christmas) | Original Key: C Major
// Intimate acoustic piano ballad: Verse -> Chorus -> Bridge -> Outro
// =========================================================================
export const UNDER_THE_TREE_SCORE = [
  // ---- Verse 1A: "Standing by the window watching snowflakes fall" ----
  { m: 64, c: 'C', ms: 420, l: 'Standing by the window watching snowflakes fall' },
  { m: 67, ms: 360, l: 'Standing by the window watching snowflakes fall' },
  { m: 72, ms: 400, l: 'Standing by the window watching snowflakes fall' },
  { m: 71, c: 'G', ms: 400, l: 'Standing by the window watching snowflakes fall' },
  { m: 69, c: 'Am', ms: 460, l: 'Standing by the window watching snowflakes fall' },

  { m: 67, c: 'Fmaj7', ms: 400, l: 'Wishing I could hear your footsteps down the hall' },
  { m: 69, ms: 360, l: 'Wishing I could hear your footsteps down the hall' },
  { m: 67, c: 'C', ms: 400, l: 'Wishing I could hear your footsteps down the hall' },
  { m: 64, c: 'G', ms: 560, l: 'Wishing I could hear your footsteps down the hall' },

  // ---- Chorus 1A: "There is nothing under the tree that I wished for" ----
  { m: 72, c: 'C/E', ms: 400, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 72, ms: 340, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 74, c: 'F', ms: 380, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 72, ms: 340, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 71, c: 'C', ms: 380, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 69, ms: 360, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 67, c: 'G', ms: 560, l: 'There is nothing under the tree that I wished for', chorus: true },

  // ---- Chorus 1B: "I want you to come back to me and be like before" ----
  { m: 72, c: 'C/E', ms: 400, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 74, c: 'F', ms: 380, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 76, ms: 400, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 74, c: 'C', ms: 380, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 72, ms: 360, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 71, c: 'G', ms: 580, l: 'I want you to come back to me and be like before', chorus: true },

  // ---- Chorus 1C: "Have I lost you? And nothing will ever fill the hole" ----
  { m: 76, c: 'Am', ms: 420, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 74, ms: 360, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 72, c: 'F', ms: 400, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 71, ms: 360, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 69, c: 'C', ms: 380, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 67, c: 'G', ms: 560, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },

  // ---- Chorus 1D: "My heart will be here, under the tree, just letting you know" ----
  { m: 72, c: 'C/E', ms: 400, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 74, c: 'F', ms: 400, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 72, c: 'C', ms: 420, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 71, ms: 380, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 69, c: 'G', ms: 440, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 67, ms: 460, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 72, c: 'Cmaj7', ms: 780, l: 'My heart will be here, under the tree, just letting you know', chorus: true, climax: true },

  // ---- Bridge & Tender Outro ----
  { m: 76, c: 'Am7', ms: 440, l: 'Lights are glowing softly in the quiet night', chorus: true },
  { m: 74, ms: 380, l: 'Lights are glowing softly in the quiet night', chorus: true },
  { m: 72, c: 'Fmaj7', ms: 420, l: 'Every wish I whisper rises to the sky', chorus: true },
  { m: 71, c: 'G', ms: 520, l: 'Every wish I whisper rises to the sky', chorus: true },

  { m: 72, c: 'C/E', ms: 420, l: 'My heart will be here, under the tree', chorus: true },
  { m: 74, c: 'F', ms: 440, l: 'My heart will be here, under the tree', chorus: true },
  { m: 71, c: 'G', ms: 480, l: 'Just letting you know', chorus: true },
  { m: 72, c: 'Cmaj7', ms: 1260, l: 'Under the tree, just letting you know', chorus: true, climax: true }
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
  },
  'all-i-want': {
    id: 'all-i-want',
    title: 'All I Want for Christmas Is You',
    artist: 'Mariah Carey',
    keyLabel: 'G Major',
    padFreqs: [98.00, 146.83, 196.00, 246.94], // G2, D3, G3, B3
    scaleMidi: G_MAJOR_MIDI,
    arpeggioMidi: [67, 71, 74, 78, 79, 83],
    defaultChord: 'G',
    timbre: 'celesta',
    chorusStartIdx: 44,
    score: ALL_I_WANT_SCORE
  },
  'snowman': {
    id: 'snowman',
    title: 'Snowman',
    artist: 'Sia',
    keyLabel: 'D♭ Major',
    padFreqs: [138.59, 207.65, 277.18, 349.23], // Db3, Ab3, Db4, F4
    scaleMidi: DB_MAJOR_MIDI,
    arpeggioMidi: [61, 65, 68, 73, 77, 80],
    defaultChord: 'D♭',
    timbre: 'piano',
    chorusStartIdx: 27,
    score: SNOWMAN_SCORE
  },
  'christmas-without-you': {
    id: 'christmas-without-you',
    title: 'Christmas Without You',
    artist: 'Ava Max',
    keyLabel: 'D♭ Major',
    padFreqs: [138.59, 207.65, 277.18, 349.23], // Db3, Ab3, Db4, F4
    scaleMidi: DB_MAJOR_MIDI,
    arpeggioMidi: [61, 65, 68, 73, 77, 80],
    defaultChord: 'D♭',
    timbre: 'celesta',
    chorusStartIdx: 19,
    score: CHRISTMAS_WITHOUT_YOU_SCORE
  },
  'christmas-list': {
    id: 'christmas-list',
    title: 'Christmas List',
    artist: 'Anson Seabra',
    keyLabel: 'B♭ Major',
    padFreqs: [116.54, 174.61, 233.08, 293.66], // Bb2, F3, Bb3, D4
    scaleMidi: BB_MAJOR_MIDI,
    arpeggioMidi: [58, 62, 65, 70, 74, 77],
    defaultChord: 'B♭',
    timbre: 'piano',
    chorusStartIdx: 20,
    score: CHRISTMAS_LIST_SCORE
  },
  'last-christmas': {
    id: 'last-christmas',
    title: 'Last Christmas',
    artist: 'Wham!',
    keyLabel: 'D Major',
    padFreqs: [146.83, 220.00, 293.66, 369.99], // D3, A3, D4, F#4
    scaleMidi: D_MAJOR_MIDI,
    arpeggioMidi: [62, 66, 69, 74, 78, 81],
    defaultChord: 'D',
    timbre: 'rhodes',
    chorusStartIdx: 0,
    score: LAST_CHRISTMAS_SCORE
  },
  'under-the-tree': {
    id: 'under-the-tree',
    title: 'Under the Tree',
    artist: 'Ed Sheeran',
    keyLabel: 'C Major',
    padFreqs: [130.81, 196.00, 261.63, 329.63], // C3, G3, C4, E4
    scaleMidi: C_MAJOR_MIDI,
    arpeggioMidi: [60, 64, 67, 72, 76, 79],
    defaultChord: 'C',
    timbre: 'piano',
    chorusStartIdx: 9,
    score: UNDER_THE_TREE_SCORE
  }
};
