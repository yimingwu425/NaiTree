/* global THREE */

export const TREE_BASE_Y = 0.18;
export const TREE_HEIGHT = 7.15;
export const TREE_BASE_RADIUS = 3.28;
export const SPIRAL_TURNS = 6.5;
export const MAX_MOCHIS = 108;
export const STAR_HOME_Y = TREE_BASE_Y + TREE_HEIGHT + 0.38;

export const CELL_W = 450;
export const CELL_H = 460;
export const SCALE_RIG = 0.5;
export const MAX_EYE_OFFSET = 7.4 * SCALE_RIG;

export const TURN_SPRITE_URLS = [
  './assets/sprites/mochi-0.webp',
  './assets/sprites/mochi-1.webp',
  './assets/sprites/mochi-2.webp',
  './assets/sprites/mochi-3.webp',
  './assets/sprites/mochi-4.webp',
  './assets/sprites/mochi-5.webp',
  './assets/sprites/mochi-6.webp',
  './assets/sprites/mochi-7.webp',
  './assets/sprites/mochi-8.webp'
];
export const NOZZLE_SPRITE_URL = './assets/sprites/nozzle.webp';

// Exact 3D-foreshortened eye coordinates across 0° (Back) -> 90° (Side) -> 180° (Front)
export const TURN_EYE_TABLE = [
  { angle: 0.0,   re: [567.5, 120.8, 3.8,   14.2, 0.0],   le: [0.0,   0.0,   0.0,   0.0,  0.0] },
  { angle: 22.5,  re: [560.2, 120.8, 3.8,   14.2, 0.0],   le: [0.0,   0.0,   0.0,   0.0,  0.0] },
  { angle: 45.0,  re: [540.5, 120.8, 4.7,   14.2, 0.062], le: [0.0,   0.0,   0.0,   0.0,  0.0] },
  { angle: 67.5,  re: [518.1, 120.8, 10.62, 14.2, 0.531], le: [0.0,   0.0,   0.0,   0.0,  0.0] },
  { angle: 90.0,  re: [508.0, 120.8, 13.0,  14.2, 1.0],   le: [0.0,   0.0,   0.0,   0.0,  0.0] },
  { angle: 112.5, re: [481.0, 120.9, 13.18, 14.2, 1.0],   le: [563.9, 121.7, 5.93,  14.2, 0.177] },
  { angle: 135.0, re: [438.6, 121.3, 13.6,  14.2, 1.0],   le: [545.5, 122.3, 10.22, 14.2, 0.451] },
  { angle: 157.5, re: [400.5, 121.7, 14.02, 14.2, 1.0],   le: [528.7, 123.0, 13.16, 14.2, 0.726] },
  { angle: 180.0, re: [386.0, 121.8, 14.2,  14.2, 1.0],   le: [522.1, 123.2, 14.2,  14.2, 1.0] }
];

export const GLAZE_TINTS = {
  classic: null,
  matcha:  { color: '#65c47b', alpha: 0.30, lid: '#a5df86' },
  cocoa:   { color: '#b56e33', alpha: 0.28, lid: '#e0b356' },
  berry:   { color: '#e57b96', alpha: 0.30, lid: '#f6b4a0' }
};

export const SNOW_GLOBE_CENTER_Y = 4.18;
export const SNOW_GLOBE_RADIUS = 5.22;
export const GLOBE_COLLAR_Y = 0.48;

export const CAMERA_LENSES = [
  { dist: 18.6, camY: 4.55, lookY: 2.55 }, // Outside snow globe (full sphere + sculpted base + clear mirror lake reflection)
  { dist: 14.4, camY: 1.75, lookY: 2.95 }, // Low mirror-lake reflection angle
  { dist: 4.45, camY: 3.95, lookY: 3.90 }  // Inside the crystal snow globe!
];

// Chord-driven harmonic color grading (cohesive Indigo + Warm Gold family, zero muddy purple/orange)
export const CHORD_COLOR_MOODS = {
  'G♭maj7': { skyTint: '#0d1d3c', starTint: '#ffe394', fogTint: '#102246', warmth: 0.82 },
  'Fm7':    { skyTint: '#0a1834', starTint: '#ffe8b2', fogTint: '#0d1e3e', warmth: 0.56 },
  'E♭m7':   { skyTint: '#08142e', starTint: '#f5dc9c', fogTint: '#0b1938', warmth: 0.42 },
  'A♭7':    { skyTint: '#0f1e3e', starTint: '#ffd680', fogTint: '#132448', warmth: 0.78 },
  'D♭maj7': { skyTint: '#0b1b3a', starTint: '#ffebb0', fogTint: '#0f2246', warmth: 0.72 },
  'B♭7':    { skyTint: '#0e1b38', starTint: '#ffd88a', fogTint: '#122142', warmth: 0.68 },
  'G':      { skyTint: '#0d1e3e', starTint: '#ffe59c', fogTint: '#11254a', warmth: 0.80 },
  'Gmaj7':  { skyTint: '#0f2144', starTint: '#ffebad', fogTint: '#132850', warmth: 0.86 },
  'D':      { skyTint: '#0e1d3c', starTint: '#ffdc8e', fogTint: '#122346', warmth: 0.76 },
  'Em7':    { skyTint: '#081530', starTint: '#f2dea8', fogTint: '#0c1b3b', warmth: 0.44 },
  'Em':     { skyTint: '#07122a', starTint: '#ead8a6', fogTint: '#0a1834', warmth: 0.38 },
  'C':      { skyTint: '#0a1b38', starTint: '#ffe8ad', fogTint: '#0e2244', warmth: 0.60 },
  'Csus2':  { skyTint: '#0b1d3c', starTint: '#fff0c2', fogTint: '#0f254a', warmth: 0.62 },
  'Cmaj7':  { skyTint: '#0c1e3e', starTint: '#fff2cc', fogTint: '#10264c', warmth: 0.66 },
  'B/D#':   { skyTint: '#0c1936', starTint: '#ffdca0', fogTint: '#102042', warmth: 0.64 },
  'B7':     { skyTint: '#0e1c3a', starTint: '#ffd484', fogTint: '#122244', warmth: 0.74 },
  'Cm':     { skyTint: '#08132c', starTint: '#f0da9e', fogTint: '#0b1936', warmth: 0.40 },
  'G/B':    { skyTint: '#0e2042', starTint: '#ffe8a8', fogTint: '#12274e', warmth: 0.78 },
  'D♭':     { skyTint: '#0c1c3c', starTint: '#ffebb2', fogTint: '#102348', warmth: 0.76 },
  'B♭m7':   { skyTint: '#08142e', starTint: '#eed89c', fogTint: '#0b1a38', warmth: 0.42 },
  'F7':     { skyTint: '#101f3f', starTint: '#ffd278', fogTint: '#14264a', warmth: 0.80 },
  'G♭':     { skyTint: '#0e1e3e', starTint: '#ffe498', fogTint: '#12254a', warmth: 0.82 },
  'G♭m':    { skyTint: '#08132b', starTint: '#ead49a', fogTint: '#0b1936', warmth: 0.38 },
  'A♭':     { skyTint: '#0f1f40', starTint: '#ffd984', fogTint: '#13264c', warmth: 0.78 },
  'B♭':     { skyTint: '#0d1e3e', starTint: '#ffe6a0', fogTint: '#11254a', warmth: 0.76 },
  'Dm7':    { skyTint: '#091632', starTint: '#f2dea6', fogTint: '#0d1d3d', warmth: 0.48 },
  'Gm7':    { skyTint: '#08142f', starTint: '#efd89e', fogTint: '#0c1b3a', warmth: 0.44 },
  'E♭':     { skyTint: '#0c1d3d', starTint: '#ffe8ad', fogTint: '#102448', warmth: 0.72 },
  'Cm7':    { skyTint: '#091530', starTint: '#f0dc9e', fogTint: '#0c1b3b', warmth: 0.46 },
  'F':      { skyTint: '#0d1e3d', starTint: '#ffe296', fogTint: '#112548', warmth: 0.74 },
  'Fmaj7':  { skyTint: '#0e2040', starTint: '#ffebb0', fogTint: '#12274c', warmth: 0.78 },
  'Bm7':    { skyTint: '#081430', starTint: '#eedba4', fogTint: '#0c1b3c', warmth: 0.46 },
  'A7':     { skyTint: '#0f1f40', starTint: '#ffd680', fogTint: '#13264b', warmth: 0.80 },
  'A':      { skyTint: '#0e1e3e', starTint: '#ffdc8c', fogTint: '#122549', warmth: 0.76 },
  'C/E':    { skyTint: '#0b1c3b', starTint: '#ffe9b2', fogTint: '#0f2346', warmth: 0.66 },
  'Am':     { skyTint: '#08132d', starTint: '#eedaa2', fogTint: '#0b1938', warmth: 0.40 },
  'Am7':    { skyTint: '#091530', starTint: '#f2e0ac', fogTint: '#0c1c3c', warmth: 0.45 }
};

// Restrained Deep Prussian Indigo + Warm Candlelit Gold palettes (cyan kept strictly for glass dispersion!)
export const HAUTE_PALETTES = [
  {
    name: '蓝调星湖 · Blue Hour Starlake',
    skyTop: '#020612', skyMid: '#0a1936', auroraA: '#ffe08a', auroraB: '#5278b8', auroraC: '#2b4780',
    foliage: ['#061b1c', '#0d3632', '#1f5a50', '#ffd87a', '#f2be68', '#fff4d4'],
    ribbons: ['#ffd97d', '#f2c872', '#ffe8aa'],
    jewels: ['#ffcf70', '#ffe7a0', '#e8b658', '#f5d284', '#c8daf8', '#fff5dc'],
    lakeGlow: '#ffd87a', lakeSecondary: '#4a72b0', starCore: '#fff9e4', starEmissive: '#ffd56e',
    uiAccent: '#ffe294', uiSecondary: '#7ea4dc', uiTertiary: '#f2d088',
    swatches: ['#020612', '#0A1936', '#0D3632', '#FFD87A', '#FFF4D4']
  },
  {
    name: '深蓝金辉 · Midnight Indigo Gold',
    skyTop: '#030716', skyMid: '#0c1d3e', auroraA: '#ffe59c', auroraB: '#5c84c8', auroraC: '#32528e',
    foliage: ['#071d22', '#0f3a3a', '#24645a', '#ffe08a', '#f0c272', '#fff6dc'],
    ribbons: ['#ffe08a', '#e8be6c', '#fff0c0'],
    jewels: ['#ffd878', '#ffeca8', '#e6b85c', '#f5d68c', '#d0e2ff', '#fff7e2'],
    lakeGlow: '#ffe08c', lakeSecondary: '#547ec0', starCore: '#fffaf0', starEmissive: '#ffda78',
    uiAccent: '#ffe59c', uiSecondary: '#86aee6', uiTertiary: '#f5d68c',
    swatches: ['#030716', '#0C1D3E', '#0F3A3A', '#FFE08A', '#FFF6DC']
  },
  {
    name: '静雪松灯 · Frosted Pine Lantern',
    skyTop: '#020714', skyMid: '#091834', auroraA: '#ffd878', auroraB: '#4c74b4', auroraC: '#28447a',
    foliage: ['#061c1a', '#0c352e', '#1e584a', '#ffd470', '#ecc06c', '#fff3d0'],
    ribbons: ['#ffd878', '#eac270', '#ffe8a8'],
    jewels: ['#ffcf68', '#ffe498', '#dfa84e', '#f2cf80', '#c4d8f6', '#fff4d8'],
    lakeGlow: '#ffd878', lakeSecondary: '#486ea8', starCore: '#fff8e0', starEmissive: '#ffd268',
    uiAccent: '#ffd878', uiSecondary: '#789ed4', uiTertiary: '#ecc06c',
    swatches: ['#020714', '#091834', '#0C352E', '#FFD470', '#FFF3D0']
  }
];

export const MOCHI_TIERS = [
  { hNorm: 0.080, count: 15, scale: 1.24 },
  { hNorm: 0.205, count: 13, scale: 1.18 },
  { hNorm: 0.335, count: 11, scale: 1.12 },
  { hNorm: 0.465, count: 9,  scale: 1.06 },
  { hNorm: 0.595, count: 7,  scale: 1.00 },
  { hNorm: 0.720, count: 5,  scale: 0.94 },
  { hNorm: 0.835, count: 4,  scale: 0.88 }
];

export const CARD_TEMPLATES = [
  { to: '致星夜里的你', body: 'Staring at stars, watching the moon — 愿所有温柔的心愿，终会乘着晚风回到你身边。', from: '远方旅人', paper: 'velvet', seal: 'moon' },
  { to: '致此刻', body: '水晶雪景球映着湖面灯火，愿你今夜好梦如宫崎骏的夏夜。', from: '镜湖守灯人', paper: 'custard', seal: 'star' },
  { to: '致好友', body: 'In other words, give me all of you — 愿你接下来的每一日都从容明亮。', from: '安好', paper: 'mint', seal: 'clover' },
  { to: '致未来的我们', body: '如果夜晚有魔法，愿升空的每一盏天灯都化作照亮归途的星。', from: '奶树', paper: 'blush', seal: 'heart' }
];

export function getSpiralPoint(hNorm, phaseOffset = 0) {
  const y = TREE_BASE_Y + hNorm * TREE_HEIGHT;
  const r = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.88);
  const theta = hNorm * SPIRAL_TURNS * Math.PI * 2 + phaseOffset;
  return new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);
}

export function createInitialState() {
  return {
    spatialMode: 'tree',
    nailongPose: 'hang',
    mood: 'smirk',
    glazeEdition: 'classic',
    bounciness: 0.82,
    wiggleTempo: 0.72,

    heartBlend: 0,
    scatterBlend: 0,
    nebulaBlend: 0,
    vortexBlend: 0,
    helixBlend: 0,

    gatherActive: false,
    gatherBlend: 0,
    sitPovActive: false,
    sitPovBlend: 0,
    sitLookYaw: 0,
    sitLookPitch: 0.14,

    lensIdx: 0,
    lensDists: CAMERA_LENSES.map((l) => l.dist),
    camDistCur: 9.2,
    camYCur: 4.15,
    lookYCur: 4.05,
    introProgress: 0,
    introActive: true,
    introElapsed: 0,
    introDuration: 6.4,
    titleCardVisible: true,

    // Progressive Song-Driven Tree Illumination (0 = dark starlit tree -> 1 = fully lit warm lantern tree)
    litCount: 0,
    treeLitProgress: 0.0,
    treeLitTarget: 0.0,

    // Dynamic Rack-Focus Depth of Field (follows plucked Nailong, relaxes to full crisp tree)
    rackFocusMochi: null,
    rackFocusHold: 0,
    rackFocusBlend: 0,
    rackFocusDist: 18.6,

    // Breath-Fog Glass Writing Mode (wipe frosted glass -> rise into constellation stars!)
    breathWriteActive: false,
    breathStrokeCount: 0,

    // Windowsill Outro Reveal ("Inception" snow globe on a moonlit windowsill)
    outroActive: false,
    outroBlend: 0,

    // Real Snow Globe physics & audio inside/outside blend
    globeShakeEnergy: 0,
    insideGlobeFactor: 0,

    // Lake Mirror World ("Another Season" Crossing + Time-Rewind Flip)
    mirrorWorldActive: false,
    mirrorFlipProgress: 0, // 0 = Winter Night Snow, 1 = Inverted Summer Sakura & Fireflies
    mirrorCrossingPulse: 0,
    seasonBlend: 0,

    // Chord-driven harmonic color mood
    activeChord: 'G♭maj7',

    // Hidden Golden Nailong discovery state
    goldenMochiFound: false,

    yaw: -0.62,
    yawVel: 0.0014,
    pitchOffset: 0.0,
    targetPitchOffset: 0.0,

    // Starlight Harp Guide & Macro Jelly SSS
    guideMode: true,
    macroJellyFactor: 0,

    pointerNormX: 0,
    pointerNormY: 0,
    smoothLookX: 0,
    smoothLookY: 0,
    pointerWorld3D: new THREE.Vector3(0, 3.8, 4.5),
    pointerSpeed: 0,
    blinkAmount: 0,
    nextBlinkAt: 2.0,

    leverPull: 0,
    isDraggingLever: false,
    nozzleVis: 0,

    weatherMode: 0,
    snowGlobeEnabled: true,
    globeAlpha: 1.0,
    auroraIdx: 0,
    paletteFlow: 0,
    paletteFlowTarget: 0,
    auroraBoost: 0.35,
    shimmerIntensity: 0.72,
    songId: 'time-machine',

    bloomEnabled: true,
    lightModeTarget: 0,
    lightModeBlend: 0,
    cinemaTour: false,
    cinemaClock: 0,
    pureZen: false,
    audioPulse: 0,
    energyWaveY: -2.0,
    energyWaveActive: true,
    nextMeteorAt: 4.8,

    // Time Machine Resonance & Time-Rewind Warp State
    timeWarpActive: false,
    timeWarpBlend: 0,
    timeWarpPulse: 0,
    resonance: 0,
    comboCount: 0,
    lastBrushMs: 0,

    autoConcert: false,
    concertTimer: null,

    isDraggingScene: false,
    draggedMochi: null,
    lastDragX: 0,
    lastDragY: 0,
    movedDist: 0,
    lastClickTime: 0,

    activeReadingCardIdx: 0,
    focusedPhotoCard: null
  };
}

export function createPaletteTargets(pal) {
  return {
    skyTop: new THREE.Color(pal.skyTop),
    skyMid: new THREE.Color(pal.skyMid),
    auroraA: new THREE.Color(pal.auroraA),
    auroraB: new THREE.Color(pal.auroraB),
    auroraC: new THREE.Color(pal.auroraC),
    foliage: pal.foliage.map((c) => new THREE.Color(c)),
    ribbons: pal.ribbons.map((c) => new THREE.Color(c)),
    jewels: pal.jewels.map((c) => new THREE.Color(c)),
    lakeGlow: new THREE.Color(pal.lakeGlow),
    lakeSecondary: new THREE.Color(pal.lakeSecondary),
    starCore: new THREE.Color(pal.starCore),
    starEmissive: new THREE.Color(pal.starEmissive)
  };
}
