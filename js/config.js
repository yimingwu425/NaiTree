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

export const SNOW_GLOBE_CENTER_Y = 3.85;
export const SNOW_GLOBE_RADIUS = 5.48;

export const CAMERA_LENSES = [
  { dist: 15.4, camY: 4.35, lookY: 3.55 }, // Outside snow globe (full sphere + mirror lake reflection)
  { dist: 11.2, camY: 1.55, lookY: 4.05 }, // Low mirror-lake reflection angle
  { dist: 4.45, camY: 3.95, lookY: 3.90 }  // Inside the crystal snow globe!
];

// Chord-driven harmonic color grading (each chord breathes subtle atmospheric mood)
export const CHORD_COLOR_MOODS = {
  'G♭maj7': { skyTint: '#16284c', starTint: '#ffe394', fogTint: '#1a2f58', warmth: 0.85 },
  'Fm7':    { skyTint: '#0e233d', starTint: '#9cefd8', fogTint: '#122c48', warmth: 0.45 },
  'E♭m7':   { skyTint: '#161436', starTint: '#b8a8ff', fogTint: '#1d1946', warmth: 0.28 },
  'A♭7':    { skyTint: '#1d1f3a', starTint: '#ffc478', fogTint: '#262445', warmth: 0.78 },
  'D♭maj7': { skyTint: '#0c1c3a', starTint: '#ffebb0', fogTint: '#12264a', warmth: 0.68 },
  'B♭7':    { skyTint: '#1b1634', starTint: '#f7b296', fogTint: '#251d42', warmth: 0.62 },
  'G':      { skyTint: '#122446', starTint: '#ffe59c', fogTint: '#162c52', warmth: 0.80 },
  'Gmaj7':  { skyTint: '#14284c', starTint: '#ffebad', fogTint: '#1a325c', warmth: 0.88 },
  'D':      { skyTint: '#1a213d', starTint: '#ffd285', fogTint: '#222a4a', warmth: 0.76 },
  'Em7':    { skyTint: '#121536', starTint: '#a6b4ff', fogTint: '#191d46', warmth: 0.32 },
  'Em':     { skyTint: '#0f1330', starTint: '#9aa8f5', fogTint: '#151a3f', warmth: 0.25 },
  'C':      { skyTint: '#0d223c', starTint: '#b5f0e0', fogTint: '#122b49', warmth: 0.52 },
  'Csus2':  { skyTint: '#0f2542', starTint: '#c8f0ff', fogTint: '#142f52', warmth: 0.55 },
  'Cmaj7':  { skyTint: '#102444', starTint: '#e2ecff', fogTint: '#152d54', warmth: 0.60 },
  'B/D#':   { skyTint: '#1c1534', starTint: '#f5a8c8', fogTint: '#261c44', warmth: 0.58 },
  'B7':     { skyTint: '#1e1832', starTint: '#ffba82', fogTint: '#281f3e', warmth: 0.72 },
  'Cm':     { skyTint: '#14122e', starTint: '#c4b0ff', fogTint: '#1b183d', warmth: 0.22 }
};

export const HAUTE_PALETTES = [
  {
    name: '蓝调星湖 · Blue Hour Starlake',
    skyTop: '#030816', skyMid: '#0b1b3a', auroraA: '#ffe08a', auroraB: '#48c8b0', auroraC: '#7b8cde',
    foliage: ['#072624', '#0f4c42', '#2f8272', '#ffd87a', '#e8967c', '#fff4d4'],
    ribbons: ['#ffd97d', '#68c8b2', '#e8a08a'],
    jewels: ['#ffcf70', '#ffe7a0', '#4eb89a', '#f29e78', '#8ab4f8', '#fff5dc'],
    lakeGlow: '#ffd87a', lakeSecondary: '#3b82b8', starCore: '#fff9e2', starEmissive: '#ffd56e',
    uiAccent: '#ffe294', uiSecondary: '#7dd4c0', uiTertiary: '#e8a8be',
    swatches: ['#072624', '#0F4C42', '#FFD87A', '#7B8CDE', '#FFF4D4']
  },
  {
    name: '千寻海原 · Sea Railway Dusk',
    skyTop: '#04091a', skyMid: '#101f42', auroraA: '#94caff', auroraB: '#9e8ee6', auroraC: '#f09eb8',
    foliage: ['#0a1d42', '#173e6e', '#4c88b8', '#b8a2f0', '#e898b8', '#f6f0de'],
    ribbons: ['#8ec4f5', '#baa6f2', '#e89cb8'],
    jewels: ['#78beff', '#b8a2f0', '#f098b8', '#5cc8be', '#ffe08a', '#f2f6fc'],
    lakeGlow: '#8cc4ff', lakeSecondary: '#9e8ee6', starCore: '#f6fbff', starEmissive: '#a6c4ff',
    uiAccent: '#94caff', uiSecondary: '#b8a2f0', uiTertiary: '#f09eb8',
    swatches: ['#0A1D42', '#8CC4FF', '#9E8EE6', '#F09EB8', '#F6F0DE']
  },
  {
    name: '天空之城 · Laputa Moonlit Mist',
    skyTop: '#030b18', skyMid: '#0b2238', auroraA: '#6ed4c0', auroraB: '#7ab8f0', auroraC: '#ffe094',
    foliage: ['#072838', '#114d64', '#3d8fa8', '#84c6de', '#f5d98c', '#eef8ff'],
    ribbons: ['#8ec8ee', '#6ed4c0', '#f5d98c'],
    jewels: ['#6ec2f0', '#58cbb8', '#dceeff', '#9ca8f0', '#f5d98c', '#2a84a8'],
    lakeGlow: '#6ed4c0', lakeSecondary: '#7ab8f0', starCore: '#f4fbff', starEmissive: '#7edec8',
    uiAccent: '#6ed4c0', uiSecondary: '#8ec8ee', uiTertiary: '#f5d98c',
    swatches: ['#072838', '#114D64', '#6ED4C0', '#84C6DE', '#F5D98C']
  },
  {
    name: '龙猫萤森 · Totoro Firefly Night',
    skyTop: '#030a14', skyMid: '#0b1e2a', auroraA: '#ffdf82', auroraB: '#58c48c', auroraC: '#80b8e8',
    foliage: ['#07261c', '#124c34', '#3c8c62', '#ffd878', '#84bce0', '#fff4dc'],
    ribbons: ['#ffdf82', '#64c290', '#84bce0'],
    jewels: ['#ffdf82', '#52c288', '#84bce0', '#eba868', '#fff4dc', '#247854'],
    lakeGlow: '#ffdf82', lakeSecondary: '#58c48c', starCore: '#fff9de', starEmissive: '#ffd264',
    uiAccent: '#ffdf82', uiSecondary: '#64c290', uiTertiary: '#84bce0',
    swatches: ['#07261C', '#124C34', '#64C290', '#FFDF82', '#FFF4DC']
  },
  {
    name: '樱梦微光 · Sakura Starlight',
    skyTop: '#090718', skyMid: '#1a1332', auroraA: '#f5a6c6', auroraB: '#a894e8', auroraC: '#ffe098',
    foliage: ['#1d1234', '#522848', '#b8688c', '#a894e8', '#f5d68a', '#fff4f8'],
    ribbons: ['#f5b6d0', '#b8a6f0', '#f5da96'],
    jewels: ['#eb82ae', '#b29cf0', '#f5d68a', '#f0a0b0', '#fff6fa', '#68cfb0'],
    lakeGlow: '#f5a6c6', lakeSecondary: '#a894e8', starCore: '#fff6fa', starEmissive: '#f0aac8',
    uiAccent: '#f5b2ce', uiSecondary: '#b8a6f0', uiTertiary: '#f5da96',
    swatches: ['#1D1234', '#522848', '#F5A6C6', '#A894E8', '#FFF4F8']
  },
  {
    name: '魔女暖灯 · Kiki Amber Harbor',
    skyTop: '#090714', skyMid: '#1a1428', auroraA: '#ffd87c', auroraB: '#e08652', auroraC: '#64b890',
    foliage: ['#0e2a20', '#2b5e42', '#9e5438', '#e8a24a', '#ffd982', '#fff0d8'],
    ribbons: ['#ffd982', '#e89658', '#68c89c'],
    jewels: ['#e27640', '#f2be48', '#52be7c', '#e66c82', '#fff6e0', '#c26832'],
    lakeGlow: '#ffc464', lakeSecondary: '#e08652', starCore: '#fff6dc', starEmissive: '#f0ae44',
    uiAccent: '#ffd982', uiSecondary: '#e89658', uiTertiary: '#68c89c',
    swatches: ['#0E2A20', '#2B5E42', '#E08652', '#E8A24A', '#FFD982']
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
  { to: '致未来的我们', body: '如果夜晚有魔法，愿升空的每一盏天灯都化作照亮归途的星。', from: 'MochiTree', paper: 'blush', seal: 'heart' }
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
    auroraBoost: 0.45,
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
