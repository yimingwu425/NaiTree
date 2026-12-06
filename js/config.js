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

export const CAMERA_LENSES = [
  { dist: 13.4, camY: 3.95, lookY: 3.55 },
  { dist: 9.8,  camY: 1.45, lookY: 4.55 },
  { dist: 6.4,  camY: 4.10, lookY: 4.00 }
];

export const HAUTE_PALETTES = [
  {
    name: '哈尔星湖 · Starlake Twilight',
    skyTop: '#071024', skyMid: '#13284a', auroraA: '#ffe599', auroraB: '#5de2c4', auroraC: '#f6a5b8',
    foliage: ['#0c4f42', '#1fa67a', '#8cf0cc', '#ffe699', '#f79cb0', '#fff9ee'],
    ribbons: ['#ffe699', '#8cf0cc', '#f9b49b'],
    jewels: ['#f48ca3', '#ffe599', '#4dd8a8', '#f8b48c', '#7ab8ff', '#fff9ee'],
    lakeGlow: '#ffe599', lakeSecondary: '#5de2c4', starCore: '#fff9dc', starEmissive: '#ffd978',
    uiAccent: '#ffe599', uiSecondary: '#8cf0cc', uiTertiary: '#f6a5b8',
    swatches: ['#0C4F42', '#1FA67A', '#FFE599', '#F6A5B8', '#FFF9EE']
  },
  {
    name: '千寻海原 · Sea Railway Dusk',
    skyTop: '#091128', skyMid: '#1c2a54', auroraA: '#8ce8ff', auroraB: '#c2a6ff', auroraC: '#ffb0c8',
    foliage: ['#193978', '#2eb8c4', '#8ce8ff', '#c9b0ff', '#ffa6c6', '#fff6d6'],
    ribbons: ['#8ce8ff', '#d4b8ff', '#ffb0c8'],
    jewels: ['#78d2ff', '#c9b0ff', '#ffa6c6', '#5eead4', '#ffe88c', '#f8fafc'],
    lakeGlow: '#8ce8ff', lakeSecondary: '#c2a6ff', starCore: '#f6fbff', starEmissive: '#a8c2ff',
    uiAccent: '#8ce8ff', uiSecondary: '#c9b0ff', uiTertiary: '#ffb0c8',
    swatches: ['#193978', '#8CE8FF', '#C2A6FF', '#FFB0C8', '#FFF6D6']
  },
  {
    name: '天空之城 · Laputa Moonlit Mist',
    skyTop: '#081726', skyMid: '#16354d', auroraA: '#7ef0d6', auroraB: '#8ccfff', auroraC: '#ffe9a6',
    foliage: ['#124c68', '#2296b5', '#7ef0d6', '#a8e4ff', '#ffeba6', '#f6fcff'],
    ribbons: ['#9be0ff', '#7ef0d6', '#ffeba6'],
    jewels: ['#6ec8ff', '#5eead4', '#e8f7ff', '#a5b4fc', '#ffeba6', '#2aa4cc'],
    lakeGlow: '#7ef0d6', lakeSecondary: '#8ccfff', starCore: '#f4fbff', starEmissive: '#7ef0d6',
    uiAccent: '#7ef0d6', uiSecondary: '#9be0ff', uiTertiary: '#ffeba6',
    swatches: ['#124C68', '#2296B5', '#7EF0D6', '#A8E4FF', '#FFEBA6']
  },
  {
    name: '龙猫萤森 · Totoro Firefly Night',
    skyTop: '#08141c', skyMid: '#152e34', auroraA: '#ffea94', auroraB: '#6ee09e', auroraC: '#9fd8ff',
    foliage: ['#114b34', '#289c62', '#82ebb0', '#ffea94', '#a8e0ff', '#fff9ea'],
    ribbons: ['#ffea94', '#82ebb0', '#a8e0ff'],
    jewels: ['#ffea94', '#5ee098', '#9fd8ff', '#f9c27a', '#fff9ea', '#2b9c6e'],
    lakeGlow: '#ffea94', lakeSecondary: '#6ee09e', starCore: '#fff9dc', starEmissive: '#ffd86e',
    uiAccent: '#ffea94', uiSecondary: '#82ebb0', uiTertiary: '#9fd8ff',
    swatches: ['#114B34', '#289C62', '#82EBB0', '#FFEA94', '#FFF9EA']
  },
  {
    name: '樱梦微光 · Sakura Starlight',
    skyTop: '#120d24', skyMid: '#281d42', auroraA: '#ffb8d4', auroraB: '#c4abff', auroraC: '#ffe6a6',
    foliage: ['#3f2961', '#c7628a', '#ffb8d4', '#c4abff', '#ffe6a6', '#fffaff'],
    ribbons: ['#ffcce0', '#d0bdff', '#ffeba8'],
    jewels: ['#f78bb8', '#c4abff', '#ffe699', '#fdb0bc', '#ffffff', '#7ee8c4'],
    lakeGlow: '#ffb8d4', lakeSecondary: '#c4abff', starCore: '#fff7fb', starEmissive: '#fab8d8',
    uiAccent: '#ffc2dc', uiSecondary: '#d0bdff', uiTertiary: '#ffe6a6',
    swatches: ['#3F2961', '#C7628A', '#FFB8D4', '#C4ABFF', '#FFFAFF']
  },
  {
    name: '魔女暖灯 · Kiki Amber Harbor',
    skyTop: '#120d1a', skyMid: '#2b1e2e', auroraA: '#ffe28c', auroraB: '#f59862', auroraC: '#78d4a0',
    foliage: ['#1e5238', '#60bd78', '#eb7c52', '#f8b454', '#ffe594', '#fff6e4'],
    ribbons: ['#ffe594', '#f8a862', '#82e6b8'],
    jewels: ['#f08046', '#facc50', '#66d98c', '#f5768e', '#fffbeb', '#d97638'],
    lakeGlow: '#ffcf6e', lakeSecondary: '#f59862', starCore: '#fff8de', starEmissive: '#f5b84c',
    uiAccent: '#ffe594', uiSecondary: '#f8a862', uiTertiary: '#78d4a0',
    swatches: ['#1E5238', '#60BD78', '#EB7C52', '#F8B454', '#FFE594']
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
  { to: '致此刻', body: '水晶穹顶映着湖面灯火，愿你今夜好梦如宫崎骏的夏夜。', from: '镜湖守灯人', paper: 'custard', seal: 'star' },
  { to: '致好友', body: 'In other words, give me all of you — 愿你接下来的每一日都从容明亮。', from: '安好', paper: 'mint', seal: 'clover' },
  { to: '致未来的我们', body: '如果夜晚有魔法，愿枝头每一盏灯火都替你照亮回家的路。', from: 'MochiTree', paper: 'blush', seal: 'heart' }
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
    introDuration: 6.8,

    yaw: -0.62,
    yawVel: 0.0016,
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
    auroraBoost: 0.78,
    shimmerIntensity: 0.86,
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
    nextMeteorAt: 4.2,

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
