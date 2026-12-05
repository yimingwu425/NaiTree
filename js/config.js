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
  { dist: 12.9, camY: 3.92, lookY: 3.95 },
  { dist: 9.8,  camY: 1.45, lookY: 4.55 },
  { dist: 6.4,  camY: 4.10, lookY: 4.00 }
];

export const HAUTE_PALETTES = [
  {
    name: 'Imperial Emerald & Champagne',
    skyTop: '#040712', skyMid: '#0a1824', auroraA: '#ffdf7d', auroraB: '#2ce09b', auroraC: '#f46d85',
    foliage: ['#074733', '#159e6c', '#72ebba', '#ffe082', '#f2647d', '#fff7eb'],
    ribbons: ['#ffe082', '#6ee7b7', '#f4937a'],
    jewels: ['#e63958', '#ffdf7d', '#18b87a', '#f59b82', '#5294ff', '#fff7eb'],
    lakeGlow: '#ffdf7d', lakeSecondary: '#2ce09b', starCore: '#fff6c4', starEmissive: '#ffcf54',
    uiAccent: '#ffdf7d', uiSecondary: '#6ee7b7', uiTertiary: '#f46d85',
    swatches: ['#0B5D42', '#18A873', '#FFDF7D', '#E63958', '#FFF6EA']
  },
  {
    name: 'VisionOS Prismatic Aurora',
    skyTop: '#05061a', skyMid: '#121538', auroraA: '#29f0d4', auroraB: '#a366ff', auroraC: '#ff63a5',
    foliage: ['#162c70', '#1cc9b8', '#6ee2ff', '#b37aff', '#ff6ea8', '#fff0b3'],
    ribbons: ['#6ee2ff', '#c084fc', '#ff7ab6'],
    jewels: ['#38bdf8', '#c084fc', '#ff6ea8', '#2dd4bf', '#fde047', '#f8fafc'],
    lakeGlow: '#5eead4', lakeSecondary: '#c084fc', starCore: '#f0f9ff', starEmissive: '#818cf8',
    uiAccent: '#6ee2ff', uiSecondary: '#c084fc', uiTertiary: '#ff6ea8',
    swatches: ['#162C70', '#29F0D4', '#A366FF', '#FF63A5', '#FFF0B3']
  },
  {
    name: 'Cartier Rouge & Antique Gold',
    skyTop: '#10050b', skyMid: '#230c18', auroraA: '#fbd271', auroraB: '#e63956', auroraC: '#f08c4b',
    foliage: ['#0f4733', '#8c1836', '#e63958', '#fbd271', '#f49368', '#fff3df'],
    ribbons: ['#fbd271', '#ff5c77', '#f4a261'],
    jewels: ['#d91e41', '#fbd271', '#f49368', '#9e1938', '#fff3df', '#19875c'],
    lakeGlow: '#fbd271', lakeSecondary: '#e63958', starCore: '#fff3cc', starEmissive: '#f5b841',
    uiAccent: '#fbd271', uiSecondary: '#ff6b85', uiTertiary: '#f49368',
    swatches: ['#611126', '#E63958', '#FBD271', '#F49368', '#0F4733']
  },
  {
    name: 'Sakura Rosé & Frosted Diamond',
    skyTop: '#0f091a', skyMid: '#211532', auroraA: '#ffa8cb', auroraB: '#b598ff', auroraC: '#ffe299',
    foliage: ['#3b2357', '#c7527e', '#ffa8cb', '#b598ff', '#ffe299', '#ffffff'],
    ribbons: ['#ffc2dc', '#c4b5fd', '#ffe8a3'],
    jewels: ['#f472b6', '#c084fc', '#fde68a', '#fda4af', '#ffffff', '#6ee7b7'],
    lakeGlow: '#ffa8cb', lakeSecondary: '#b598ff', starCore: '#fff5fa', starEmissive: '#f9a8d4',
    uiAccent: '#ffb3d1', uiSecondary: '#c4b5fd', uiTertiary: '#ffe299',
    swatches: ['#3B2357', '#C7527E', '#FFA8CB', '#B598FF', '#FFFFFF']
  },
  {
    name: 'Nordic Glacier & Celadon',
    skyTop: '#030c1a', skyMid: '#0b213b', auroraA: '#52e5c7', auroraB: '#5ec8ff', auroraC: '#ffe89e',
    foliage: ['#0c3b66', '#168aad', '#52e5c7', '#8ce0ff', '#ffe699', '#f2fbff'],
    ribbons: ['#7dd3fc', '#5eead4', '#fde68a'],
    jewels: ['#38bdf8', '#2dd4bf', '#e0f2fe', '#818cf8', '#fde68a', '#0284c7'],
    lakeGlow: '#52e5c7', lakeSecondary: '#5ec8ff', starCore: '#f0f9ff', starEmissive: '#5eead4',
    uiAccent: '#5eead4', uiSecondary: '#7dd3fc', uiTertiary: '#ffe699',
    swatches: ['#0C3B66', '#168AAD', '#52E5C7', '#8CE0FF', '#FFE699']
  },
  {
    name: 'Kyoto Sunset & Kinpaku',
    skyTop: '#100906', skyMid: '#24150e', auroraA: '#ffe57f', auroraB: '#e65c35', auroraC: '#56b86c',
    foliage: ['#1b4d30', '#56b86c', '#e65c35', '#f7a738', '#ffe57f', '#fff5e0'],
    ribbons: ['#ffe57f', '#fb923c', '#6ee7b7'],
    jewels: ['#ea580c', '#facc15', '#4ade80', '#f43f5e', '#fffbeb', '#c2410c'],
    lakeGlow: '#fbbf24', lakeSecondary: '#e65c35', starCore: '#fff7d6', starEmissive: '#f59e0b',
    uiAccent: '#ffe57f', uiSecondary: '#fb923c', uiTertiary: '#56b86c',
    swatches: ['#1B4D30', '#56B86C', '#E65C35', '#F7A738', '#FFE57F']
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
  { to: 'To You', body: 'Staring at stars, watching the moon — may every wish find its way back to you.', from: '✦', paper: 'velvet' },
  { to: '♡', body: 'Starlight on the boughs, warmth on the mirror lake.', from: 'Yours', paper: 'blush' },
  { to: 'Dear Friend', body: 'Wishing you gentle days and luminous nights ahead.', from: 'With Warmth', paper: 'mint' },
  { to: 'Time Machine', body: 'Every small light gathered in the dark shines for you.', from: '✦', paper: 'custard' }
];

export function getSpiralPoint(hNorm, phaseOffset = 0) {
  const y = TREE_BASE_Y + hNorm * TREE_HEIGHT;
  const r = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.88);
  const theta = hNorm * SPIRAL_TURNS * Math.PI * 2 + phaseOffset;
  return new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);
}

export function createInitialState() {
  const isLight = document.documentElement.dataset.theme === 'light';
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
    camDistCur: 16.4,
    camYCur: 0.78,
    lookYCur: 4.95,
    introProgress: 0,
    introActive: true,
    introElapsed: 0,
    introDuration: 3.6,

    yaw: -1.12,
    yawVel: 0.0042,
    pitchOffset: 0.0,
    targetPitchOffset: 0.0,

    // Starlight Harp Guide, Macro Jelly SSS & Recording/Replay
    guideMode: true,
    macroJellyFactor: 0,
    isRecording: false,
    isReplaying: false,
    recordedEvents: [],
    recordStartMs: 0,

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
    snowGlobeEnabled: false,
    globeAlpha: 0,
    auroraIdx: 0,
    auroraBoost: 0.78,
    shimmerIntensity: 0.86,
    autoSymphony: false,
    symphonyClock: 0,

    bloomEnabled: true,
    lightModeTarget: isLight ? 1 : 0,
    lightModeBlend: isLight ? 1 : 0,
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
    breathEnabled: false,
    gestureEnabled: false,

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
