/**
 * NaiTree Complete Song Library (8 Songs — Exact Original BPM & Musical Beat Rhythms):
 * 1.《Time Machine》— mj apanay (ft. aren park)      | D♭ Major | 86 BPM  (Lo-Fi Rhodes)
 * 2.《In Other Words》— Ed Sheeran                   | G Major  | 82 BPM  (Felt Piano Ballad)
 * 3.《All I Want for Christmas Is You》— Mariah Carey| G Major  | 150 BPM (Festive Celesta)
 * 4.《Snowman》— Sia                                 | D♭ Major | 156 BPM 6/8 (Swaying Waltz Piano)
 * 5.《Christmas Without You》— OneRepublic           | G Major  | 69 BPM 12/8 (12/8 Soul Piano)
 * 6.《Christmas List》— Anson Seabra                 | B♭ Major | 72 BPM  (Tender Piano Ballad)
 * 7.《Last Christmas》— Wham!                        | D Major  | 108 BPM (80s Warm Rhodes)
 * 8.《Under the Tree》— Ed Sheeran                   | C Major  | 76 BPM  (Acoustic Piano Ballad)
 *
 * Each note carries its exact musical beat duration (`b`), automatically converted into
 * millisecond intervals (`ms`) from the song's true BPM so Auto Concert plays with
 * authentic phrasing, syncopation, and groove!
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

/**
 * Converts musical beat durations (`b`) at the song's true BPM into exact millisecond steps (`ms`).
 * Optional per-note `bpm` override supports authentic rubato -> tempo transitions (e.g., Mariah Carey intro).
 */
function buildTimedScore(defaultBpm, notes) {
  return notes.map((n) => {
    const bpm = n.bpm || defaultBpm;
    const b = n.b ?? 1.0;
    return {
      ...n,
      b,
      ms: Math.max(115, Math.round(b * (60000 / bpm)))
    };
  });
}

// =========================================================================
// 1.《Time Machine》— mj apanay (ft. aren park) | D♭ Major | 86 BPM (4/4 Lo-Fi)
// Exact rhythmic phrasing: syncopated 8ths + lingering dotted-half holds
// =========================================================================
export const TIME_MACHINE_SCORE = buildTimedScore(86, [
  // ---- Verse 1A: "Staring at stars, watching the moon" ----
  { m: 70, c: 'G♭maj7', b: 0.5, l: 'Staring at stars, watching the moon' },
  { m: 73, b: 0.5, l: 'Staring at stars, watching the moon' },
  { m: 75, b: 0.5, l: 'Staring at stars, watching the moon' },
  { m: 77, b: 2.5, l: 'Staring at stars, watching the moon' },

  { m: 70, c: 'Fm7', b: 0.5, l: 'Staring at stars, watching the moon' },
  { m: 73, b: 0.5, l: 'Staring at stars, watching the moon' },
  { m: 75, b: 0.5, l: 'Staring at stars, watching the moon' },
  { m: 77, b: 2.5, l: 'Staring at stars, watching the moon' },

  // ---- Verse 1B: "Hoping that one day they'll lead me to you" ----
  { m: 70, c: 'E♭m7', b: 0.5, l: "Hoping that one day they'll lead me to you" },
  { m: 73, b: 0.5, l: "Hoping that one day they'll lead me to you" },
  { m: 75, b: 0.5, l: "Hoping that one day they'll lead me to you" },
  { m: 77, c: 'A♭7', b: 0.75, l: "Hoping that one day they'll lead me to you" },
  { m: 75, b: 0.25, l: "Hoping that one day they'll lead me to you" },
  { m: 73, b: 0.5, l: "Hoping that one day they'll lead me to you" },
  { m: 77, c: 'D♭maj7', b: 0.5, l: "Hoping that one day they'll lead me to you" },
  { m: 80, b: 1.0, l: "Hoping that one day they'll lead me to you" },
  { m: 75, b: 0.5, l: "Hoping that one day they'll lead me to you" },
  { m: 73, b: 3.0, l: "Hoping that one day they'll lead me to you" },

  // ---- Verse 1C: "Wait every night 'cause if a star falls" ----
  { m: 70, c: 'G♭maj7', b: 0.5, l: "Wait every night 'cause if a star falls" },
  { m: 73, b: 0.5, l: "Wait every night 'cause if a star falls" },
  { m: 75, b: 0.5, l: "Wait every night 'cause if a star falls" },
  { m: 77, b: 1.75, l: "Wait every night 'cause if a star falls" },
  { m: 68, b: 0.75, l: "Wait every night 'cause if a star falls" },

  { m: 70, c: 'Fm7', b: 0.5, l: "Wait every night 'cause if a star falls" },
  { m: 73, b: 0.5, l: "Wait every night 'cause if a star falls" },
  { m: 75, b: 0.5, l: "Wait every night 'cause if a star falls" },
  { m: 77, b: 2.0, l: "Wait every night 'cause if a star falls" },

  // ---- Verse 1D: "I'll wish to go back to the times that I loved" ----
  { m: 68, b: 0.5, l: "I'll wish to go back to the times that I loved" },
  { m: 70, c: 'E♭m7', b: 0.5, l: "I'll wish to go back to the times that I loved" },
  { m: 73, b: 0.5, l: "I'll wish to go back to the times that I loved" },
  { m: 75, b: 0.5, l: "I'll wish to go back to the times that I loved" },
  { m: 77, c: 'A♭7', b: 0.75, l: "I'll wish to go back to the times that I loved" },
  { m: 75, b: 0.25, l: "I'll wish to go back to the times that I loved" },
  { m: 73, b: 0.5, l: "I'll wish to go back to the times that I loved" },
  { m: 77, c: 'D♭maj7', b: 0.5, l: "I'll wish to go back to the times that I loved" },
  { m: 80, b: 1.0, l: "I'll wish to go back to the times that I loved" },
  { m: 75, b: 0.5, l: "I'll wish to go back to the times that I loved" },
  { m: 73, b: 2.5, l: "I'll wish to go back to the times that I loved" },

  // ---- Chorus 1A: "Why do the stars shine so bright in the sky" ----
  { m: 82, c: 'G♭maj7', b: 0.5, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 80, b: 0.5, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 82, b: 0.5, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 77, b: 1.0, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 75, b: 0.5, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 73, b: 1.0, l: 'Why do the stars shine so bright in the sky', chorus: true },

  { m: 82, c: 'Fm7', b: 0.5, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 80, b: 0.5, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 82, b: 0.5, l: 'Why do the stars shine so bright in the sky', chorus: true },
  { m: 77, b: 2.0, l: 'Why do the stars shine so bright in the sky', chorus: true },

  // ---- Chorus 1B: "If most of the people are sleeping at night?" ----
  { m: 73, b: 0.5, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 82, c: 'E♭m7', b: 0.5, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 80, b: 0.5, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 82, b: 0.5, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 77, c: 'A♭7', b: 0.75, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 75, b: 0.25, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 73, b: 0.5, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 80, c: 'D♭maj7', b: 0.5, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 80, b: 0.5, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 82, b: 0.75, l: 'If most of the people are sleeping at night?', chorus: true },
  { m: 77, b: 2.75, l: 'If most of the people are sleeping at night?', chorus: true },

  // ---- Chorus 1C: "Why do we only have one chance at life?" ----
  { m: 70, c: 'G♭maj7', b: 0.5, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 73, b: 0.5, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 75, b: 0.5, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 77, b: 1.0, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 75, b: 0.5, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 73, b: 1.0, l: 'Why do we only have one chance at life?', chorus: true },

  { m: 82, c: 'Fm7', b: 0.5, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 80, b: 0.5, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 82, b: 0.5, l: 'Why do we only have one chance at life?', chorus: true },
  { m: 77, b: 2.0, l: 'Why do we only have one chance at life?', chorus: true },

  // ---- Chorus 1D: "I wish I could go back in time" ----
  { m: 68, b: 0.5, l: 'I wish I could go back in time', chorus: true },
  { m: 70, c: 'E♭m7', b: 0.5, l: 'I wish I could go back in time', chorus: true },
  { m: 73, b: 0.5, l: 'I wish I could go back in time', chorus: true },
  { m: 75, b: 0.5, l: 'I wish I could go back in time', chorus: true },
  { m: 77, c: 'A♭7', b: 1.0, l: 'I wish I could go back in time', chorus: true },
  { m: 75, b: 0.5, l: 'I wish I could go back in time', chorus: true },
  { m: 73, b: 0.5, l: 'I wish I could go back in time', chorus: true },
  { m: 73, c: 'D♭maj7', b: 4.0, l: 'I wish I could go back in time', chorus: true, climax: true },

  // ---- Verse 2A: "Pictures remind me of things I forgot" ----
  { m: 70, c: 'G♭maj7', b: 0.5, l: 'Pictures remind me of things I forgot' },
  { m: 73, b: 0.5, l: 'Pictures remind me of things I forgot' },
  { m: 75, b: 0.5, l: 'Pictures remind me of things I forgot' },
  { m: 77, b: 2.5, l: 'Pictures remind me of things I forgot' },

  { m: 70, c: 'Fm7', b: 0.5, l: 'Pictures remind me of things I forgot' },
  { m: 73, b: 0.5, l: 'Pictures remind me of things I forgot' },
  { m: 75, b: 0.5, l: 'Pictures remind me of things I forgot' },
  { m: 77, b: 2.5, l: 'Pictures remind me of things I forgot' },

  // ---- Verse 2B: "But also of all of the things that I've lost" ----
  { m: 70, c: 'E♭m7', b: 0.5, l: "But also of all of the things that I've lost" },
  { m: 73, b: 0.5, l: "But also of all of the things that I've lost" },
  { m: 75, b: 0.5, l: "But also of all of the things that I've lost" },
  { m: 77, c: 'A♭7', b: 0.75, l: "But also of all of the things that I've lost" },
  { m: 75, b: 0.25, l: "But also of all of the things that I've lost" },
  { m: 73, b: 0.5, l: "But also of all of the things that I've lost" },
  { m: 77, c: 'D♭maj7', b: 0.5, l: "But also of all of the things that I've lost" },
  { m: 80, b: 1.0, l: "But also of all of the things that I've lost" },
  { m: 75, b: 0.5, l: "But also of all of the things that I've lost" },
  { m: 73, b: 3.0, l: "But also of all of the things that I've lost" },

  // ---- Bridge: "Each time I fall asleep, I always see you there in my dreams" ----
  { m: 77, c: 'G♭maj7', b: 0.75, l: 'Each time I fall asleep', chorus: true },
  { m: 78, b: 0.5, l: 'Each time I fall asleep', chorus: true },
  { m: 80, b: 0.75, l: 'Each time I fall asleep', chorus: true },
  { m: 82, b: 2.0, l: 'Each time I fall asleep', chorus: true },

  { m: 80, c: 'Fm7', b: 0.5, l: 'I always see you there in my dreams', chorus: true },
  { m: 78, b: 0.5, l: 'I always see you there in my dreams', chorus: true },
  { m: 77, b: 1.0, l: 'I always see you there in my dreams', chorus: true },
  { m: 75, c: 'E♭m7', b: 0.5, l: 'I always see you there in my dreams', chorus: true },
  { m: 77, b: 0.5, l: 'I always see you there in my dreams', chorus: true },
  { m: 75, c: 'A♭7', b: 1.0, l: 'I always see you there in my dreams', chorus: true },
  { m: 73, c: 'D♭maj7', b: 3.0, l: 'I always see you there in my dreams', chorus: true },

  // ---- Bridge B: "It's like going back in a time machine" ----
  { m: 70, c: 'G♭maj7', b: 0.5, l: "It's like going back in a time machine", chorus: true },
  { m: 73, b: 0.5, l: "It's like going back in a time machine", chorus: true },
  { m: 75, b: 0.5, l: "It's like going back in a time machine", chorus: true },
  { m: 77, b: 0.5, l: "It's like going back in a time machine", chorus: true },
  { m: 80, c: 'Fm7', b: 1.0, l: "It's like going back in a time machine", chorus: true },
  { m: 77, b: 1.0, l: "It's like going back in a time machine", chorus: true },
  { m: 75, c: 'E♭m7', b: 0.5, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 73, b: 0.5, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 77, c: 'A♭7', b: 0.75, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 75, b: 0.75, l: 'I know when I wake up, your time with me will end', chorus: true },
  { m: 73, c: 'D♭maj7', b: 2.5, l: 'I know when I wake up, your time with me will end', chorus: true },

  // ---- Outro: "I'm trying to wake up again" ----
  { m: 70, c: 'G♭maj7', b: 0.75, l: "It's time for me to try and wake up again" },
  { m: 73, b: 0.5, l: "It's time for me to try and wake up again" },
  { m: 75, c: 'Fm7', b: 0.75, l: "It's time for me to try and wake up again" },
  { m: 77, c: 'B♭7', b: 1.0, l: 'I fall asleep, but honestly I wanna see you in my dreams' },
  { m: 75, c: 'E♭m7', b: 0.75, l: 'I fall asleep, but honestly I wanna see you in my dreams' },
  { m: 73, b: 1.25, l: 'I fall asleep, but honestly I wanna see you in my dreams' },
  { m: 75, c: 'A♭7', b: 1.0, l: "I'm trying to wake up again", chorus: true },
  { m: 77, b: 0.75, l: "I'm trying to wake up again", chorus: true },
  { m: 75, b: 1.25, l: "I'm trying to wake up again", chorus: true },
  { m: 73, c: 'D♭maj7', b: 4.0, l: "I'm trying to wake up again", chorus: true, climax: true }
]);

// =========================================================================
// 2.《In Other Words》— Ed Sheeran | G Major | 82 BPM (4/4 Acoustic Ballad)
// Exact Hal Leonard sheet-music rhythm: dotted-quarter motifs -> 8th-note build -> soaring chorus
// =========================================================================
export const IN_OTHER_WORDS_SCORE = buildTimedScore(82, [
  // ---- Verse 1A: "Give me your eyes, bringing in the morning" ----
  { m: 69, c: 'G', b: 0.75, l: 'Give me your eyes, bringing in the morning' },
  { m: 67, b: 0.75, l: 'Give me your eyes, bringing in the morning' },
  { m: 66, c: 'D', b: 0.5, l: 'Give me your eyes, bringing in the morning' },
  { m: 67, b: 2.0, l: 'Give me your eyes, bringing in the morning' },
  { m: 67, c: 'Em7', b: 0.5, l: 'Give me your eyes, bringing in the morning' },
  { m: 66, b: 0.5, l: 'Give me your eyes, bringing in the morning' },
  { m: 64, c: 'C', b: 0.5, l: 'Give me your eyes, bringing in the morning' },
  { m: 62, b: 0.5, l: 'Give me your eyes, bringing in the morning' },
  { m: 64, b: 0.5, l: 'Give me your eyes, bringing in the morning' },
  { m: 62, b: 1.5, l: 'Give me your eyes, bringing in the morning' },

  // ---- Verse 1B: "Give me sunrise" ----
  { m: 69, c: 'G', b: 0.75, l: 'Give me sunrise' },
  { m: 67, b: 0.75, l: 'Give me sunrise' },
  { m: 66, c: 'D', b: 0.5, l: 'Give me sunrise' },
  { m: 67, c: 'Em', b: 2.0, l: 'Give me sunrise' },
  { m: 67, c: 'Csus2', b: 2.0, l: 'Give me sunrise' },

  // ---- Verse 1C: "Give me your smile, all your hidden corners" ----
  { m: 69, c: 'G', b: 0.75, l: 'Give me your smile, all your hidden corners' },
  { m: 67, b: 0.75, l: 'Give me your smile, all your hidden corners' },
  { m: 66, c: 'D', b: 0.5, l: 'Give me your smile, all your hidden corners' },
  { m: 67, b: 2.0, l: 'Give me your smile, all your hidden corners' },
  { m: 67, c: 'Em7', b: 0.5, l: 'Give me your smile, all your hidden corners' },
  { m: 66, b: 0.5, l: 'Give me your smile, all your hidden corners' },
  { m: 64, c: 'C', b: 0.5, l: 'Give me your smile, all your hidden corners' },
  { m: 62, b: 0.5, l: 'Give me your smile, all your hidden corners' },
  { m: 64, b: 0.5, l: 'Give me your smile, all your hidden corners' },
  { m: 62, b: 1.5, l: 'Give me your smile, all your hidden corners' },

  // ---- Verse 1D: "Give me surprise" ----
  { m: 69, c: 'G', b: 0.75, l: 'Give me surprise' },
  { m: 67, b: 0.75, l: 'Give me surprise' },
  { m: 66, c: 'D', b: 0.5, l: 'Give me surprise' },
  { m: 67, c: 'Em', b: 2.0, l: 'Give me surprise' },

  // ---- Verse 1 Build: snappy 8th-note patter "Give me all your flaws and all your quirks" ----
  { m: 67, c: 'Csus2', b: 0.5, l: 'Give me all your flaws and all your quirks' },
  { m: 69, b: 0.5, l: 'Give me all your flaws and all your quirks' },
  { m: 71, c: 'G', b: 0.5, l: 'Give me all your flaws and all your quirks' },
  { m: 71, b: 0.5, l: 'Give me all your flaws and all your quirks' },
  { m: 71, b: 0.75, l: 'Give me all your flaws and all your quirks' },
  { m: 69, b: 0.25, l: 'Give me all your flaws and all your quirks' },
  { m: 71, c: 'D', b: 0.5, l: 'Give me all your flaws and all your quirks' },
  { m: 71, b: 0.5, l: 'Give me all your flaws and all your quirks' },
  { m: 71, b: 1.0, l: 'Give me all your flaws and all your quirks' },
  { m: 69, b: 0.5, l: 'How you braid your hair and tie your shirts' },
  { m: 67, b: 0.5, l: 'How you braid your hair and tie your shirts' },

  { m: 69, c: 'Em7', b: 0.5, l: 'How you braid your hair and tie your shirts' },
  { m: 69, b: 0.5, l: 'How you braid your hair and tie your shirts' },
  { m: 69, b: 0.75, l: 'How you braid your hair and tie your shirts' },
  { m: 67, b: 0.25, l: 'How you braid your hair and tie your shirts' },
  { m: 69, c: 'C', b: 0.5, l: 'How you braid your hair and tie your shirts' },
  { m: 69, b: 0.5, l: 'How you braid your hair and tie your shirts' },
  { m: 69, b: 1.5, l: 'How you braid your hair and tie your shirts' },

  // ---- Pre-Chorus ----
  { m: 71, c: 'G', b: 0.5, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 71, b: 0.5, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 71, b: 0.75, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 69, b: 0.25, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 71, c: 'D', b: 0.5, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 69, b: 0.5, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 66, b: 0.5, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 67, c: 'Em7', b: 1.0, l: 'Give me how you laugh, how you hurt when you do' },
  { m: 69, c: 'C', b: 1.5, l: 'Give me how you laugh, how you hurt when you do' },

  // ---- Chorus 1A: "Give me all your fears, give me all your dreams" ----
  { m: 76, c: 'C', b: 0.5, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 76, b: 0.5, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 74, b: 1.0, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 71, c: 'G', b: 2.0, l: 'Give me all your fears, give me all your dreams', chorus: true },

  { m: 74, c: 'D', b: 0.5, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 74, b: 0.5, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 71, b: 1.0, l: 'Give me all your fears, give me all your dreams', chorus: true },
  { m: 71, c: 'Em7', b: 2.0, l: 'Give me all your fears, give me all your dreams', chorus: true },

  // ---- Chorus 1B: "Give me all you're scared to lose" ----
  { m: 76, c: 'C', b: 0.5, l: "Give me all you're scared to lose", chorus: true },
  { m: 76, b: 0.5, l: "Give me all you're scared to lose", chorus: true },
  { m: 74, b: 0.5, l: "Give me all you're scared to lose", chorus: true },
  { m: 71, c: 'G', b: 1.0, l: "Give me all you're scared to lose", chorus: true },
  { m: 69, b: 0.5, l: "Give me all you're scared to lose", chorus: true },
  { m: 69, c: 'D', b: 2.5, l: "Give me all you're scared to lose", chorus: true },

  // ---- Chorus 1C: "Give me all your future, give me all your blues" ----
  { m: 76, c: 'C', b: 0.5, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 76, b: 0.5, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 74, b: 1.0, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 71, c: 'G', b: 2.0, l: 'Give me all your future, give me all your blues', chorus: true },

  { m: 74, c: 'D', b: 0.5, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 74, b: 0.5, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 75, c: 'B/D#', b: 1.0, l: 'Give me all your future, give me all your blues', chorus: true },
  { m: 76, c: 'Em7', b: 2.0, l: 'Give me all your future, give me all your blues', chorus: true },

  // ---- Chorus 1D: "In other words, give me all of you" ----
  { m: 72, c: 'C', b: 0.5, l: 'In other words, give me all of you', chorus: true },
  { m: 71, b: 0.5, l: 'In other words, give me all of you', chorus: true },
  { m: 69, b: 0.5, l: 'In other words, give me all of you', chorus: true },
  { m: 67, b: 0.5, l: 'In other words, give me all of you', chorus: true },
  { m: 69, c: 'D', b: 0.5, l: 'In other words, give me all of you', chorus: true },
  { m: 71, b: 0.75, l: 'In other words, give me all of you', chorus: true },
  { m: 69, b: 0.75, l: 'In other words, give me all of you', chorus: true },
  { m: 67, c: 'G', b: 3.0, l: 'In other words, give me all of you', chorus: true },

  // ---- Bridge: "All the stars in the moonlit sky / Couldn't match what you are to me" ----
  { m: 74, c: 'D', b: 0.75, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 74, b: 0.5, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 75, c: 'B/D#', b: 0.75, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 76, c: 'Em7', b: 1.0, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 74, c: 'D', b: 1.0, l: 'All the stars in the moonlit sky', chorus: true },
  { m: 72, c: 'C', b: 2.0, l: 'All the stars in the moonlit sky', chorus: true },

  { m: 72, c: 'Cm', b: 1.0, l: "Couldn't match what you are to me", chorus: true },
  { m: 75, b: 0.75, l: "Couldn't match what you are to me", chorus: true },
  { m: 74, b: 0.5, l: "Couldn't match what you are to me", chorus: true },
  { m: 72, b: 0.5, l: "Couldn't match what you are to me", chorus: true },
  { m: 71, b: 0.75, l: "Couldn't match what you are to me", chorus: true },
  { m: 69, c: 'D', b: 2.5, l: "Couldn't match what you are to me", chorus: true },

  // ---- Final Chorus & Outro ----
  { m: 76, c: 'C', b: 0.5, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 76, b: 0.5, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 74, b: 1.0, l: 'Give me all your wins, give me all you lose', chorus: true },
  { m: 71, c: 'G', b: 2.0, l: 'Give me all your wins, give me all you lose', chorus: true },

  { m: 74, c: 'D', b: 0.5, l: 'Give me all your days till our days are through', chorus: true },
  { m: 75, c: 'B/D#', b: 0.75, l: 'Give me all your days till our days are through', chorus: true },
  { m: 76, c: 'Em7', b: 0.75, l: 'Give me all your days till our days are through', chorus: true },
  { m: 74, c: 'D', b: 0.5, l: 'Give me all your days till our days are through', chorus: true },
  { m: 72, c: 'C', b: 1.5, l: 'Give me all your days till our days are through', chorus: true },

  { m: 72, c: 'C', b: 0.75, l: 'In other words, give me all of you', chorus: true },
  { m: 71, b: 0.5, l: 'In other words, give me all of you', chorus: true },
  { m: 69, c: 'D', b: 0.75, l: 'In other words, give me all of you', chorus: true },
  { m: 71, b: 1.0, l: 'In other words, give me all of you', chorus: true },
  { m: 67, c: 'Gmaj7', b: 4.0, l: 'In other words, give me all of you', chorus: true, climax: true }
]);

// =========================================================================
// 3.《All I Want for Christmas Is You》— Mariah Carey | G Major | 150 BPM
// Authentic slow rubato music-box intro (96 BPM) -> joyful 150 BPM sleigh-bell bounce!
// =========================================================================
export const ALL_I_WANT_SCORE = buildTimedScore(150, [
  // ---- Rubato Music-Box Intro (96 BPM): "I don't want a lot for Christmas" ----
  { m: 67, c: 'G', b: 0.75, bpm: 96, l: "I don't want a lot for Christmas" },
  { m: 71, b: 0.75, bpm: 96, l: "I don't want a lot for Christmas" },
  { m: 74, b: 0.75, bpm: 96, l: "I don't want a lot for Christmas" },
  { m: 78, b: 0.75, bpm: 96, l: "I don't want a lot for Christmas" },
  { m: 79, b: 1.0,  bpm: 96, l: "I don't want a lot for Christmas" },
  { m: 78, b: 0.5,  bpm: 96, l: "I don't want a lot for Christmas" },
  { m: 76, b: 0.75, bpm: 96, l: "I don't want a lot for Christmas" },
  { m: 74, b: 2.25, bpm: 96, l: "I don't want a lot for Christmas" },

  // ---- "There is just one thing I need" ----
  { m: 81, c: 'G/B', b: 0.75, bpm: 96, l: 'There is just one thing I need' },
  { m: 79, b: 0.5,  bpm: 96, l: 'There is just one thing I need' },
  { m: 79, b: 0.5,  bpm: 96, l: 'There is just one thing I need' },
  { m: 78, b: 0.75, bpm: 96, l: 'There is just one thing I need' },
  { m: 79, b: 0.75, bpm: 96, l: 'There is just one thing I need' },
  { m: 78, b: 0.5,  bpm: 96, l: 'There is just one thing I need' },
  { m: 76, b: 0.75, bpm: 96, l: 'There is just one thing I need' },
  { m: 74, b: 2.5,  bpm: 96, l: 'There is just one thing I need' },

  // ---- "I don't care about the presents underneath the Christmas tree" ----
  { m: 76, c: 'C', b: 0.5, bpm: 102, l: "I don't care about the presents" },
  { m: 79, b: 0.5, bpm: 102, l: "I don't care about the presents" },
  { m: 81, b: 0.75, bpm: 102, l: "I don't care about the presents" },
  { m: 79, b: 0.5, bpm: 102, l: "I don't care about the presents" },
  { m: 76, b: 0.5, bpm: 102, l: "I don't care about the presents" },
  { m: 74, b: 0.5, bpm: 102, l: "I don't care about the presents" },
  { m: 72, b: 1.75, bpm: 102, l: "I don't care about the presents" },

  { m: 75, c: 'Cm', b: 0.5, bpm: 100, l: 'Underneath the Christmas tree' },
  { m: 79, b: 0.5, bpm: 100, l: 'Underneath the Christmas tree' },
  { m: 81, b: 0.75, bpm: 100, l: 'Underneath the Christmas tree' },
  { m: 79, b: 0.5, bpm: 100, l: 'Underneath the Christmas tree' },
  { m: 75, b: 0.5, bpm: 100, l: 'Underneath the Christmas tree' },
  { m: 74, b: 0.75, bpm: 100, l: 'Underneath the Christmas tree' },
  { m: 72, b: 2.5, bpm: 100, l: 'Underneath the Christmas tree' },

  // ---- UPBEAT 150 BPM BOUNCE: "I just want you for my own / More than you could ever know" ----
  { m: 74, c: 'G', b: 0.5, l: 'I just want you for my own' },
  { m: 71, b: 0.5, l: 'I just want you for my own' },
  { m: 67, b: 1.0, l: 'I just want you for my own' },
  { m: 69, b: 0.5, l: 'I just want you for my own' },
  { m: 71, c: 'Em', b: 0.5, l: 'I just want you for my own' },
  { m: 74, b: 1.0, l: 'I just want you for my own' },
  { m: 72, b: 2.0, l: 'I just want you for my own' },

  { m: 71, c: 'C', b: 0.5, l: 'More than you could ever know' },
  { m: 69, b: 0.5, l: 'More than you could ever know' },
  { m: 67, b: 0.5, l: 'More than you could ever know' },
  { m: 69, b: 0.5, l: 'More than you could ever know' },
  { m: 71, b: 1.0, l: 'More than you could ever know' },
  { m: 69, b: 0.5, l: 'More than you could ever know' },
  { m: 67, b: 2.5, l: 'More than you could ever know' },

  // ---- Chorus (150 BPM): "Make my wish come true / All I want for Christmas is you" ----
  { m: 69, c: 'D', b: 1.0, l: 'Make my wish come true', chorus: true },
  { m: 71, b: 0.5, l: 'Make my wish come true', chorus: true },
  { m: 74, b: 1.0, l: 'Make my wish come true', chorus: true },
  { m: 76, b: 0.5, l: 'Make my wish come true', chorus: true },
  { m: 74, b: 2.5, l: 'Make my wish come true', chorus: true },

  { m: 71, c: 'G', b: 0.5, l: 'All I want for Christmas is you', chorus: true },
  { m: 72, b: 0.5, l: 'All I want for Christmas is you', chorus: true },
  { m: 74, b: 0.5, l: 'All I want for Christmas is you', chorus: true },
  { m: 76, c: 'Em', b: 0.5, l: 'All I want for Christmas is you', chorus: true },
  { m: 74, b: 0.5, l: 'All I want for Christmas is you', chorus: true },
  { m: 71, c: 'C', b: 0.5, l: 'All I want for Christmas is you', chorus: true },
  { m: 69, c: 'D', b: 1.0, l: 'All I want for Christmas is you', chorus: true },
  { m: 67, c: 'G', b: 4.0, l: 'All I want for Christmas is you', chorus: true, climax: true },

  // ---- Bridge (150 BPM): "Oh, all the lights are shining so brightly everywhere" ----
  { m: 75, c: 'B7', b: 1.0, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 78, b: 0.5, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 79, c: 'Em', b: 1.0, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 78, b: 0.5, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 76, b: 1.0, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },
  { m: 74, b: 2.0, l: 'Oh, all the lights are shining so brightly everywhere', chorus: true },

  { m: 75, c: 'Cm', b: 0.5, l: "Santa, won't you bring me the one I really need?", chorus: true },
  { m: 79, b: 0.5, l: "Santa, won't you bring me the one I really need?", chorus: true },
  { m: 81, b: 1.0, l: "Santa, won't you bring me the one I really need?", chorus: true },
  { m: 79, c: 'G', b: 0.5, l: "Won't you please bring my baby to me?", chorus: true },
  { m: 78, b: 0.5, l: "Won't you please bring my baby to me?", chorus: true },
  { m: 76, c: 'C', b: 1.0, l: "Won't you please bring my baby to me?", chorus: true },
  { m: 74, c: 'D', b: 2.0, l: "Won't you please bring my baby to me?", chorus: true },

  // ---- Final Chorus & Sparkling Outro ----
  { m: 79, c: 'G', b: 1.0, l: 'Make my wish come true, baby', chorus: true },
  { m: 78, b: 0.5, l: 'Make my wish come true, baby', chorus: true },
  { m: 76, c: 'Em', b: 1.0, l: 'Make my wish come true, baby', chorus: true },
  { m: 74, b: 1.5, l: 'Make my wish come true, baby', chorus: true },

  { m: 71, c: 'C', b: 0.5, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 74, b: 0.5, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 76, c: 'D', b: 1.0, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 78, b: 1.0, l: 'All I want for Christmas is you, baby', chorus: true },
  { m: 79, c: 'Gmaj7', b: 4.5, l: 'All I want for Christmas is you', chorus: true, climax: true }
]);

// =========================================================================
// 4.《Snowman》— Sia | D♭ Major | 156 BPM (6/8 Eighth-Note Pulse: 1-2-3, 4-5-6!)
// Authentic swaying 6/8 lullaby rhythm (every 6 beats = 1 compound bar!)
// =========================================================================
export const SNOWMAN_SCORE = buildTimedScore(156, [
  // ---- Verse 1A: "Don't cry, snowman, not in front of me" (12 eighth-beats = 2 bars of 6/8) ----
  { m: 65, c: 'D♭', b: 1.0, l: "Don't cry, snowman, not in front of me" },
  { m: 68, b: 2.0, l: "Don't cry, snowman, not in front of me" },
  { m: 70, b: 1.0, l: "Don't cry, snowman, not in front of me" },
  { m: 68, b: 2.0, l: "Don't cry, snowman, not in front of me" },
  { m: 65, c: 'B♭m7', b: 1.0, l: "Don't cry, snowman, not in front of me" },
  { m: 63, b: 1.0, l: "Don't cry, snowman, not in front of me" },
  { m: 61, b: 1.0, l: "Don't cry, snowman, not in front of me" },
  { m: 65, b: 3.0, l: "Don't cry, snowman, not in front of me" },

  // ---- Verse 1B: "Who'll catch your tears if you can't catch me, darling?" ----
  { m: 65, c: 'E♭m7', b: 1.0, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 68, b: 1.0, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 70, b: 1.0, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 72, c: 'A♭7', b: 2.0, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 70, b: 1.0, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 68, b: 1.0, l: "Who'll catch your tears if you can't catch me, darling?" },
  { m: 65, c: 'D♭', b: 1.0, l: "If you can't catch me, darling" },
  { m: 63, b: 1.0, l: "If you can't catch me, darling" },
  { m: 61, b: 3.0, l: "If you can't catch me, darling" },

  // ---- Verse 1C: "Don't cry, snowman, don't leave me this way" ----
  { m: 65, c: 'D♭', b: 1.0, l: "Don't cry, snowman, don't leave me this way" },
  { m: 68, b: 2.0, l: "Don't cry, snowman, don't leave me this way" },
  { m: 70, b: 1.0, l: "Don't cry, snowman, don't leave me this way" },
  { m: 68, c: 'B♭m7', b: 2.0, l: "Don't cry, snowman, don't leave me this way" },
  { m: 65, b: 1.0, l: "A puddle of water can't hold me close, baby" },
  { m: 68, c: 'E♭m7', b: 1.0, l: "A puddle of water can't hold me close, baby" },
  { m: 70, b: 1.0, l: "A puddle of water can't hold me close, baby" },
  { m: 68, c: 'A♭7', b: 2.0, l: "Can't hold me close, baby" },
  { m: 65, b: 1.0, l: "Can't hold me close, baby" },
  { m: 61, c: 'D♭', b: 3.0, l: "Can't hold me close, baby" },

  // ---- Chorus 1A: "I want you to know that I'm never leaving" ----
  { m: 68, c: 'F7', b: 1.0, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 70, b: 1.0, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 72, b: 1.0, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 73, c: 'B♭m7', b: 2.0, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 72, b: 1.0, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 70, b: 1.0, l: "I want you to know that I'm never leaving", chorus: true },
  { m: 68, b: 2.0, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 66, c: 'G♭', b: 1.0, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 68, b: 1.0, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 70, c: 'A♭7', b: 2.0, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },
  { m: 68, b: 2.0, l: "'Cause I'm Mrs. Snow, 'til death we'll be freezing", chorus: true },

  // ---- Chorus 1B: "Yeah, you are my home, my home for all seasons" ----
  { m: 65, c: 'D♭', b: 1.0, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 68, b: 1.0, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 73, b: 2.0, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 72, c: 'B♭m7', b: 1.0, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 70, b: 1.0, l: 'Yeah, you are my home, my home for all seasons', chorus: true },
  { m: 68, c: 'E♭m7', b: 2.0, l: "So come on, let's go", chorus: true },
  { m: 70, c: 'A♭7', b: 1.0, l: "So come on, let's go", chorus: true },
  { m: 68, c: 'D♭', b: 3.0, l: "So come on, let's go", chorus: true, climax: true },

  // ---- Chorus 1C: "Let's go below zero and hide from the sun" ----
  { m: 73, c: 'D♭', b: 1.0, l: "Let's go below zero and hide from the sun", chorus: true },
  { m: 75, b: 1.0, l: "Let's go below zero and hide from the sun", chorus: true },
  { m: 77, b: 2.0, l: "Let's go below zero and hide from the sun", chorus: true },
  { m: 73, c: 'B♭m7', b: 1.0, l: "I love you forever where we'll have some fun", chorus: true },
  { m: 72, b: 1.0, l: "I love you forever where we'll have some fun", chorus: true },
  { m: 70, c: 'E♭m7', b: 2.0, l: "Yes, let's hit the North Pole and live happily", chorus: true },
  { m: 68, c: 'A♭7', b: 1.0, l: "Please don't cry no tears now, it's Christmas, baby", chorus: true },
  { m: 65, b: 2.0, l: "Please don't cry no tears now, it's Christmas, baby", chorus: true },
  { m: 68, b: 1.0, l: 'My snowman and me', chorus: true },
  { m: 73, c: 'D♭maj7', b: 6.0, l: 'My snowman and me', chorus: true, climax: true }
]);

// =========================================================================
// 5.《Christmas Without You》— OneRepublic | G Major | 69 BPM (12/8 Soul Ballad)
// 12/8 compound pulse (207 eighth-notes/min: 1-2-3, 4-5-6, 7-8-9, 10-11-12!)
// Verse -> Pre-Chorus ("I missed Thanksgiving...") -> Soaring Chorus ("Christmas without you")
// =========================================================================
export const CHRISTMAS_WITHOUT_YOU_SCORE = buildTimedScore(207, [
  // ---- Verse 1A: "I'm turning down the street, there's no place I'd rather go" ----
  { m: 67, c: 'G', b: 1.0, l: "I'm turning down the street, there's no place I'd rather go" },
  { m: 71, b: 2.0, l: "I'm turning down the street, there's no place I'd rather go" },
  { m: 74, b: 2.0, l: "I'm turning down the street, there's no place I'd rather go" },
  { m: 71, b: 1.0, l: "I'm turning down the street, there's no place I'd rather go" },
  { m: 69, c: 'Em7', b: 2.0, l: "I'm turning down the street, there's no place I'd rather go" },
  { m: 67, b: 4.0, l: "I'm turning down the street, there's no place I'd rather go" },

  // ---- Verse 1B: "Every holiday, oh they feel the same, except for the ones when I'm with you" ----
  { m: 67, c: 'C', b: 1.0, l: 'Every holiday, oh they feel the same' },
  { m: 71, b: 2.0, l: 'Every holiday, oh they feel the same' },
  { m: 72, b: 2.0, l: 'Every holiday, oh they feel the same' },
  { m: 71, b: 1.0, l: 'Every holiday, oh they feel the same' },
  { m: 69, c: 'D', b: 2.0, l: "Except for the ones when I'm with you" },
  { m: 67, b: 1.0, l: "Except for the ones when I'm with you" },
  { m: 66, b: 1.0, l: "Except for the ones when I'm with you" },
  { m: 67, c: 'G', b: 5.0, l: "Except for the ones when I'm with you" },

  // ---- Pre-Chorus A: "I missed Thanksgiving, missed a birthday or two" ----
  { m: 72, c: 'C', b: 1.0, l: 'I missed Thanksgiving, missed a birthday or two' },
  { m: 74, b: 2.0, l: 'I missed Thanksgiving, missed a birthday or two' },
  { m: 76, b: 2.0, l: 'I missed Thanksgiving, missed a birthday or two' },
  { m: 74, c: 'G', b: 1.0, l: 'I missed Thanksgiving, missed a birthday or two' },
  { m: 71, b: 2.0, l: 'I missed Thanksgiving, missed a birthday or two' },
  { m: 74, b: 4.0, l: 'I missed Thanksgiving, missed a birthday or two' },

  // ---- Pre-Chorus B: "Didn't make St. Valentine's, but I was thinking of you" ----
  { m: 71, c: 'Em7', b: 1.0, l: "Didn't make St. Valentine's, but I was thinking of you" },
  { m: 74, b: 2.0, l: "Didn't make St. Valentine's, but I was thinking of you" },
  { m: 71, c: 'Bm7', b: 2.0, l: "Didn't make St. Valentine's, but I was thinking of you" },
  { m: 69, b: 1.0, l: "Didn't make St. Valentine's, but I was thinking of you" },
  { m: 72, c: 'C', b: 2.0, l: "Didn't make St. Valentine's, but I was thinking of you" },
  { m: 71, b: 1.0, l: "Didn't make St. Valentine's, but I was thinking of you" },
  { m: 69, c: 'D', b: 4.0, l: "Didn't make St. Valentine's, but I was thinking of you" },

  // ---- Chorus 1A: "Only one thing in the world that I couldn't do" ----
  { m: 76, c: 'C', b: 2.0, l: "Only one thing in the world that I couldn't do", chorus: true },
  { m: 74, b: 1.0, l: "Only one thing in the world that I couldn't do", chorus: true },
  { m: 72, b: 2.0, l: "Only one thing in the world that I couldn't do", chorus: true },
  { m: 71, c: 'G', b: 1.0, l: "Only one thing in the world that I couldn't do", chorus: true },
  { m: 74, b: 2.0, l: "Only one thing in the world that I couldn't do", chorus: true },
  { m: 71, c: 'D', b: 4.0, l: "Only one thing in the world that I couldn't do", chorus: true },

  // ---- Chorus 1B: "There's only one thing that kills me — Christmas without you" ----
  { m: 76, c: 'Em7', b: 2.0, l: "There's only one thing that kills me", chorus: true },
  { m: 74, b: 1.0, l: "There's only one thing that kills me", chorus: true },
  { m: 72, c: 'C', b: 2.0, l: "There's only one thing that kills me", chorus: true },
  { m: 71, b: 1.0, l: "There's only one thing that kills me", chorus: true },
  { m: 69, c: 'D', b: 2.0, l: 'Christmas without you', chorus: true },
  { m: 71, b: 1.0, l: 'Christmas without you', chorus: true },
  { m: 69, b: 2.0, l: 'Christmas without you', chorus: true },
  { m: 67, c: 'Gmaj7', b: 7.0, l: 'Christmas without you', chorus: true, climax: true },

  // ---- Bridge & Final Chorus ----
  { m: 76, c: 'C', b: 2.0, l: 'Only one thing in the world that I could never do', chorus: true },
  { m: 74, b: 1.0, l: 'Only one thing in the world that I could never do', chorus: true },
  { m: 76, c: 'G', b: 2.0, l: 'Only one thing in the world that I could never do', chorus: true },
  { m: 79, b: 3.0, l: 'Only one thing in the world that I could never do', chorus: true },
  { m: 78, c: 'D', b: 2.0, l: "There's only one thing that kills me", chorus: true },
  { m: 76, c: 'Em7', b: 2.0, l: "There's only one thing that kills me", chorus: true },
  { m: 74, c: 'C', b: 2.0, l: 'Christmas without you', chorus: true },
  { m: 71, c: 'D', b: 2.0, l: 'Christmas without you', chorus: true },
  { m: 69, b: 2.0, l: 'Christmas without you', chorus: true },
  { m: 67, c: 'Gmaj7', b: 9.0, l: 'Christmas without you', chorus: true, climax: true }
]);

// =========================================================================
// 6.《Christmas List》— Anson Seabra | B♭ Major | 72 BPM (Tender Piano Ballad)
// Intimate slow-tempo phrasing with delicate 8th-note pickups & warm holds
// =========================================================================
export const CHRISTMAS_LIST_SCORE = buildTimedScore(72, [
  // ---- Verse 1A: "There's an angel in the snow, she's knocking at my door" ----
  { m: 65, c: 'B♭', b: 0.5, l: "There's an angel in the snow" },
  { m: 67, b: 0.5, l: "There's an angel in the snow" },
  { m: 70, b: 0.5, l: "There's an angel in the snow" },
  { m: 69, c: 'Dm7', b: 0.5, l: "There's an angel in the snow" },
  { m: 67, c: 'Gm7', b: 2.0, l: "There's an angel in the snow" },

  { m: 65, c: 'Dm7', b: 0.5, l: "She's knocking at my door" },
  { m: 67, b: 0.5, l: "She's knocking at my door" },
  { m: 70, c: 'Cm7', b: 1.0, l: "She's knocking at my door" },
  { m: 69, b: 0.5, l: 'Keeping my heart warm tonight' },
  { m: 67, c: 'F', b: 0.5, l: 'Keeping my heart warm tonight' },
  { m: 65, b: 2.0, l: 'Keeping my heart warm tonight' },

  // ---- Verse 1B: "And there's a table set for two" ----
  { m: 65, c: 'B♭', b: 0.5, l: "And there's a table set for two" },
  { m: 67, b: 0.5, l: "And there's a table set for two" },
  { m: 70, b: 0.5, l: "And there's a table set for two" },
  { m: 72, c: 'Dm7', b: 0.5, l: 'With the mistletoe in view' },
  { m: 70, c: 'Gm7', b: 2.0, l: 'With the mistletoe in view' },

  { m: 67, c: 'E♭', b: 0.5, l: 'Everything I need is right here with you' },
  { m: 70, b: 0.5, l: 'Everything I need is right here with you' },
  { m: 72, c: 'F', b: 1.0, l: 'Everything I need is right here with you' },
  { m: 70, c: 'B♭', b: 2.0, l: 'Everything I need is right here with you' },

  // ---- Chorus 1A: "I don't need no presents wrapped in gold" ----
  { m: 74, c: 'E♭', b: 0.75, l: "I don't need no presents wrapped in gold", chorus: true },
  { m: 72, b: 0.25, l: "I don't need no presents wrapped in gold", chorus: true },
  { m: 70, b: 1.0, l: "I don't need no presents wrapped in gold", chorus: true },
  { m: 72, c: 'F', b: 0.5, l: 'Just your hand inside of mine against the cold', chorus: true },
  { m: 74, b: 0.5, l: 'Just your hand inside of mine against the cold', chorus: true },
  { m: 77, c: 'B♭', b: 2.0, l: 'Just your hand inside of mine against the cold', chorus: true },

  // ---- Chorus 1B: "You're the only wish on my Christmas list" ----
  { m: 74, c: 'Gm7', b: 0.5, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 72, b: 0.5, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 70, c: 'E♭', b: 0.75, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 67, b: 0.75, l: "You're the only wish on my Christmas list", chorus: true },
  { m: 69, c: 'Cm7', b: 0.5, l: 'All I want is you this Christmas', chorus: true },
  { m: 72, c: 'F', b: 1.0, l: 'All I want is you this Christmas', chorus: true },
  { m: 70, c: 'B♭', b: 3.0, l: 'All I want is you this Christmas', chorus: true, climax: true },

  // ---- Bridge & Final Chorus ----
  { m: 75, c: 'E♭', b: 0.75, l: 'Let the snow keep falling through the night', chorus: true },
  { m: 74, b: 0.75, l: 'Let the snow keep falling through the night', chorus: true },
  { m: 72, c: 'Dm7', b: 0.5, l: 'Every star is shining in your eyes', chorus: true },
  { m: 70, c: 'Gm7', b: 2.0, l: 'Every star is shining in your eyes', chorus: true },

  { m: 72, c: 'Cm7', b: 0.75, l: "You're the only thing on my Christmas list", chorus: true },
  { m: 74, c: 'F', b: 0.75, l: "You're the only thing on my Christmas list", chorus: true },
  { m: 72, b: 0.5, l: 'All I want is you this Christmas', chorus: true },
  { m: 70, c: 'B♭', b: 3.5, l: 'All I want is you this Christmas', chorus: true, climax: true }
]);

// =========================================================================
// 7.《Last Christmas》— Wham! | D Major | 108 BPM (4/4 Classic 80s Groove)
// Exact unmistakable 2-bar syncopated chorus: "Last(1) Christ-(1.5)mas(0.5)..."
// =========================================================================
export const LAST_CHRISTMAS_SCORE = buildTimedScore(108, [
  // ---- Chorus 1A: "Last Christmas, I gave you my heart" (8 beats = 2 bars of 4/4!) ----
  { m: 69, c: 'D', b: 1.0, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, b: 1.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 67, b: 0.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 62, b: 0.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, b: 0.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, b: 0.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 71, b: 0.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 67, b: 3.0, l: 'Last Christmas, I gave you my heart', chorus: true },

  // ---- Chorus 1B: "But the very next day, you gave it away" (8 beats = 2 bars!) ----
  { m: 66, c: 'Bm7', b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 67, b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 69, b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 69, b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 71, b: 1.0, l: 'But the very next day, you gave it away', chorus: true },
  { m: 67, b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 66, b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 64, b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 66, b: 3.5, l: 'But the very next day, you gave it away', chorus: true },

  // ---- Chorus 1C: "This year, to save me from tears" (8 beats = 2 bars!) ----
  { m: 71, c: 'Em7', b: 1.0, l: 'This year, to save me from tears', chorus: true },
  { m: 71, b: 1.5, l: 'This year, to save me from tears', chorus: true },
  { m: 69, b: 0.5, l: 'This year, to save me from tears', chorus: true },
  { m: 64, b: 0.5, l: 'This year, to save me from tears', chorus: true },
  { m: 71, b: 0.5, l: 'This year, to save me from tears', chorus: true },
  { m: 73, b: 0.5, l: 'This year, to save me from tears', chorus: true },
  { m: 71, b: 0.5, l: 'This year, to save me from tears', chorus: true },
  { m: 69, b: 3.0, l: 'This year, to save me from tears', chorus: true },

  // ---- Chorus 1D: "I'll give it to someone special" (8 beats = 2 bars!) ----
  { m: 67, c: 'A7', b: 0.5, l: "I'll give it to someone special", chorus: true },
  { m: 66, b: 0.5, l: "I'll give it to someone special", chorus: true },
  { m: 67, b: 0.5, l: "I'll give it to someone special", chorus: true },
  { m: 66, b: 0.5, l: "I'll give it to someone special", chorus: true },
  { m: 64, b: 1.0, l: "I'll give it to someone special", chorus: true },
  { m: 62, c: 'D', b: 4.0, l: "I'll give it to someone special", chorus: true, climax: true },

  // ---- Verse 1: "Once bitten and twice shy / I keep my distance..." ----
  { m: 66, c: 'D', b: 0.75, l: 'Once bitten and twice shy' },
  { m: 69, b: 0.75, l: 'Once bitten and twice shy' },
  { m: 74, b: 1.5, l: 'Once bitten and twice shy' },
  { m: 73, b: 0.5, l: 'I keep my distance, but you still catch my eye' },
  { m: 71, c: 'Bm7', b: 0.75, l: 'I keep my distance, but you still catch my eye' },
  { m: 69, b: 0.75, l: 'I keep my distance, but you still catch my eye' },
  { m: 66, b: 2.0, l: 'I keep my distance, but you still catch my eye' },

  { m: 67, c: 'Em7', b: 0.5, l: 'Tell me, baby, do you recognize me?' },
  { m: 69, b: 0.5, l: 'Tell me, baby, do you recognize me?' },
  { m: 71, b: 1.0, l: 'Tell me, baby, do you recognize me?' },
  { m: 69, c: 'A7', b: 0.75, l: "Well, it's been a year, it doesn't surprise me" },
  { m: 67, b: 0.75, l: "Well, it's been a year, it doesn't surprise me" },
  { m: 66, b: 2.5, l: "Well, it's been a year, it doesn't surprise me" },

  // ---- Final Chorus ----
  { m: 69, c: 'D', b: 1.0, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 69, b: 1.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 67, b: 1.5, l: 'Last Christmas, I gave you my heart', chorus: true },
  { m: 71, c: 'Bm7', b: 1.0, l: 'But the very next day, you gave it away', chorus: true },
  { m: 69, b: 0.5, l: 'But the very next day, you gave it away', chorus: true },
  { m: 66, b: 2.5, l: 'But the very next day, you gave it away', chorus: true },

  { m: 71, c: 'Em7', b: 1.0, l: 'This year, to save me from tears', chorus: true },
  { m: 73, b: 1.5, l: 'This year, to save me from tears', chorus: true },
  { m: 71, b: 1.5, l: 'This year, to save me from tears', chorus: true },
  { m: 69, c: 'A7', b: 0.5, l: "I'll give it to someone special", chorus: true },
  { m: 67, b: 0.5, l: "I'll give it to someone special", chorus: true },
  { m: 66, b: 1.0, l: "I'll give it to someone special", chorus: true },
  { m: 62, c: 'D', b: 4.0, l: "I'll give it to someone special", chorus: true, climax: true }
]);

// =========================================================================
// 8.《Under the Tree》— Ed Sheeran (That Christmas) | C Major | 76 BPM (4/4 Ballad)
// Intimate acoustic piano phrasing with tender 8th-note motion & resonant holds
// =========================================================================
export const UNDER_THE_TREE_SCORE = buildTimedScore(76, [
  // ---- Verse 1A: "Standing by the window watching snowflakes fall" ----
  { m: 64, c: 'C', b: 0.5, l: 'Standing by the window watching snowflakes fall' },
  { m: 67, b: 0.5, l: 'Standing by the window watching snowflakes fall' },
  { m: 72, b: 1.0, l: 'Standing by the window watching snowflakes fall' },
  { m: 71, c: 'G', b: 0.5, l: 'Standing by the window watching snowflakes fall' },
  { m: 69, c: 'Am', b: 1.5, l: 'Standing by the window watching snowflakes fall' },

  { m: 67, c: 'Fmaj7', b: 0.5, l: 'Wishing I could hear your footsteps down the hall' },
  { m: 69, b: 0.5, l: 'Wishing I could hear your footsteps down the hall' },
  { m: 67, c: 'C', b: 1.0, l: 'Wishing I could hear your footsteps down the hall' },
  { m: 64, c: 'G', b: 2.0, l: 'Wishing I could hear your footsteps down the hall' },

  // ---- Chorus 1A: "There is nothing under the tree that I wished for" ----
  { m: 72, c: 'C/E', b: 0.5, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 72, b: 0.5, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 74, c: 'F', b: 0.5, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 72, b: 0.5, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 71, c: 'C', b: 0.5, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 69, b: 0.5, l: 'There is nothing under the tree that I wished for', chorus: true },
  { m: 67, c: 'G', b: 2.0, l: 'There is nothing under the tree that I wished for', chorus: true },

  // ---- Chorus 1B: "I want you to come back to me and be like before" ----
  { m: 72, c: 'C/E', b: 0.5, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 74, c: 'F', b: 0.5, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 76, b: 1.0, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 74, c: 'C', b: 0.5, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 72, b: 0.5, l: 'I want you to come back to me and be like before', chorus: true },
  { m: 71, c: 'G', b: 2.0, l: 'I want you to come back to me and be like before', chorus: true },

  // ---- Chorus 1C: "Have I lost you? And nothing will ever fill the hole" ----
  { m: 76, c: 'Am', b: 0.75, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 74, b: 0.75, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 72, c: 'F', b: 0.5, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 71, b: 0.5, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 69, c: 'C', b: 0.5, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },
  { m: 67, c: 'G', b: 2.0, l: 'Have I lost you? And nothing will ever fill the hole', chorus: true },

  // ---- Chorus 1D: "My heart will be here, under the tree, just letting you know" ----
  { m: 72, c: 'C/E', b: 0.5, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 74, c: 'F', b: 0.5, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 72, c: 'C', b: 1.0, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 71, b: 0.5, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 69, c: 'G', b: 0.5, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 67, b: 0.5, l: 'My heart will be here, under the tree, just letting you know', chorus: true },
  { m: 72, c: 'Cmaj7', b: 3.0, l: 'My heart will be here, under the tree, just letting you know', chorus: true, climax: true },

  // ---- Bridge & Tender Outro ----
  { m: 76, c: 'Am7', b: 0.75, l: 'Lights are glowing softly in the quiet night', chorus: true },
  { m: 74, b: 0.75, l: 'Lights are glowing softly in the quiet night', chorus: true },
  { m: 72, c: 'Fmaj7', b: 0.5, l: 'Every wish I whisper rises to the sky', chorus: true },
  { m: 71, c: 'G', b: 2.0, l: 'Every wish I whisper rises to the sky', chorus: true },

  { m: 72, c: 'C/E', b: 0.75, l: 'My heart will be here, under the tree', chorus: true },
  { m: 74, c: 'F', b: 0.75, l: 'My heart will be here, under the tree', chorus: true },
  { m: 71, c: 'G', b: 1.0, l: 'Just letting you know', chorus: true },
  { m: 72, c: 'Cmaj7', b: 3.5, l: 'Under the tree, just letting you know', chorus: true, climax: true }
]);

export const SONG_LIBRARY = {
  'time-machine': {
    id: 'time-machine',
    title: 'Time Machine',
    artist: 'mj apanay',
    keyLabel: 'D♭ Major',
    bpm: 86,
    groove: 'lofi',
    padFreqs: [138.59, 207.65, 277.18, 349.23],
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
    bpm: 82,
    groove: 'ballad',
    padFreqs: [98.00, 146.83, 196.00, 246.94],
    scaleMidi: G_MAJOR_MIDI,
    arpeggioMidi: [62, 67, 71, 74, 79, 83],
    defaultChord: 'G',
    timbre: 'piano',
    chorusStartIdx: 57,
    score: IN_OTHER_WORDS_SCORE
  },
  'all-i-want': {
    id: 'all-i-want',
    title: 'All I Want for Christmas Is You',
    artist: 'Mariah Carey',
    keyLabel: 'G Major',
    bpm: 150,
    groove: 'festive',
    padFreqs: [98.00, 146.83, 196.00, 246.94],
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
    bpm: 156,
    groove: 'waltz',
    padFreqs: [138.59, 207.65, 277.18, 349.23],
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
    artist: 'OneRepublic',
    keyLabel: 'G Major',
    bpm: 207,
    groove: 'waltz',
    padFreqs: [98.00, 146.83, 196.00, 246.94],
    scaleMidi: G_MAJOR_MIDI,
    arpeggioMidi: [62, 67, 71, 74, 79, 83],
    defaultChord: 'G',
    timbre: 'piano',
    chorusStartIdx: 27,
    score: CHRISTMAS_WITHOUT_YOU_SCORE
  },
  'christmas-list': {
    id: 'christmas-list',
    title: 'Christmas List',
    artist: 'Anson Seabra',
    keyLabel: 'B♭ Major',
    bpm: 72,
    groove: 'ballad',
    padFreqs: [116.54, 174.61, 233.08, 293.66],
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
    bpm: 108,
    groove: 'synthpop',
    padFreqs: [146.83, 220.00, 293.66, 369.99],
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
    bpm: 76,
    groove: 'ballad',
    padFreqs: [130.81, 196.00, 261.63, 329.63],
    scaleMidi: C_MAJOR_MIDI,
    arpeggioMidi: [60, 64, 67, 72, 76, 79],
    defaultChord: 'C',
    timbre: 'piano',
    chorusStartIdx: 9,
    score: UNDER_THE_TREE_SCORE
  }
};
