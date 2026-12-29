/**
 * Obsidian Pantograph — Game Engine & Kinematic Simulator
 */

(() => {
  'use strict';

  // --- DOM Elements ---
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const hudMode = document.getElementById('hud-mode');
  const hudLevel = document.getElementById('hud-level');
  const hudAccuracy = document.getElementById('hud-accuracy');
  const hudProgress = document.getElementById('hud-progress');
  const hudTimer = document.getElementById('hud-timer');
  const hudScore = document.getElementById('hud-score');
  const hudCombo = document.getElementById('hud-combo');

  const miniBlueprint = document.getElementById('mini-blueprint');
  const miniCtx = miniBlueprint.getContext('2d');
  const infoLevelName = document.getElementById('info-level-name');
  const infoBestScore = document.getElementById('info-best-score');
  const infoTolerance = document.getElementById('info-tolerance');
  const btnKeyShift = document.getElementById('btn-key-shift');
  const btnKeyJump = document.getElementById('btn-key-jump');

  const bannerTitle = document.getElementById('banner-title');
  const bannerHint = document.getElementById('banner-hint');
  const precisionBadge = document.getElementById('precision-badge');

  const selectScale = document.getElementById('select-scale');
  const selectSymmetry = document.getElementById('select-symmetry');
  const toggleMirror = document.getElementById('toggle-mirror');
  const togglePrecision = document.getElementById('toggle-precision');
  const selectInkColor = document.getElementById('select-ink-color');
  const freehandTools = document.getElementById('freehand-tools');

  const btnModeToggle = document.getElementById('btn-mode-toggle');
  const btnLevels = document.getElementById('btn-levels');
  const btnSound = document.getElementById('btn-sound');
  const btnHelp = document.getElementById('btn-help');
  const btnUndo = document.getElementById('btn-undo');
  const btnClear = document.getElementById('btn-clear');
  const btnRestart = document.getElementById('btn-restart');
  const btnExport = document.getElementById('btn-export');

  const modalResult = document.getElementById('modal-result');
  const resultStars = document.getElementById('result-stars');
  const resultTitle = document.getElementById('result-title');
  const resultSubtitle = document.getElementById('result-subtitle');
  const resultAccuracy = document.getElementById('result-accuracy');
  const resultScore = document.getElementById('result-score');
  const resultTime = document.getElementById('result-time');
  const btnRetryLevel = document.getElementById('btn-retry-level');
  const btnResultDashboard = document.getElementById('btn-result-dashboard');
  const btnNextLevel = document.getElementById('btn-next-level');

  const modalLevels = document.getElementById('modal-levels');
  const levelGrid = document.getElementById('level-grid');
  const btnCloseLevels = document.getElementById('btn-close-levels');

  const modalHelp = document.getElementById('modal-help');
  const btnCloseHelp = document.getElementById('btn-close-help');
  const btnStartPlaying = document.getElementById('btn-start-playing');

  const dashboardScreen = document.getElementById('dashboard-screen');
  const dashPlay = document.getElementById('dash-play');
  const dashLevels = document.getElementById('dash-levels');
  const dashControls = document.getElementById('dash-controls');
  const dashRules = document.getElementById('dash-rules');
  const dashSound = document.getElementById('dash-sound');
  const dashAchievements = document.getElementById('dash-achievements');
  const dashExit = document.getElementById('dash-exit');
  const btnMenu = document.getElementById('btn-menu');

  const modalControls = document.getElementById('modal-controls');
  const btnCloseControls = document.getElementById('btn-close-controls');
  const btnOkControls = document.getElementById('btn-ok-controls');

  const modalSound = document.getElementById('modal-sound');
  const btnCloseSound = document.getElementById('btn-close-sound');
  const btnOkSound = document.getElementById('btn-ok-sound');
  const btnTestSound = document.getElementById('btn-test-sound');
  const settingMute = document.getElementById('setting-mute');
  const settingMusic = document.getElementById('setting-music');
  const settingVolume = document.getElementById('setting-volume');
  const settingVolumeVal = document.getElementById('setting-volume-val');

  const modalAchievements = document.getElementById('modal-achievements');
  const btnCloseAchievements = document.getElementById('btn-close-achievements');
  const achievementsList = document.getElementById('achievements-list');

  // --- Audio Synthesizer (Web Audio API) ---
  class SoundEngine {
    constructor() {
      this.enabled = true;
      this.musicEnabled = true;
      this.volume = 1.0;
      this.ctx = null;
      this.lastTick = 0;
      this.bgmOsc = null;
      this.bgmGain = null;
    }

    startMusic() {
      if (!this.enabled || !this.musicEnabled) return;
      this.init();
      if (!this.ctx || this.bgmOsc) return;
      this.bgmOsc = this.ctx.createOscillator();
      this.bgmGain = this.ctx.createGain();
      this.bgmOsc.type = 'sine';
      this.bgmOsc.frequency.setValueAtTime(110, this.ctx.currentTime);
      this.bgmGain.gain.setValueAtTime(0.015 * this.volume, this.ctx.currentTime);
      this.bgmOsc.connect(this.bgmGain);
      this.bgmGain.connect(this.ctx.destination);
      this.bgmOsc.start();
    }

    stopMusic() {
      if (this.bgmOsc) {
        try { this.bgmOsc.stop(); } catch (_) {}
        this.bgmOsc.disconnect();
        this.bgmOsc = null;
        this.bgmGain = null;
      }
    }

    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    playTone(freq, duration = 0.08, type = 'sine', gainVal = 0.06) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal * this.volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    playNodeHit(combo = 1) {
      const now = performance.now();
      if (now - this.lastTick < 45) return;
      this.lastTick = now;
      const baseFreq = 320 + Math.min(combo, 8) * 55;
      this.playTone(baseFreq, 0.09, 'triangle', 0.07);
    }

    playComplete() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 0.25, 'sine', 0.08), i * 90);
      });
    }
  }

  const sound = new SoundEngine();

  // --- Level Blueprints (normalized around [-1, 1] in slate space) ---
  function generatePolygon(sides, radius = 0.65, rotation = -Math.PI / 2, samplesPerEdge = 16) {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a1 = rotation + (i / sides) * Math.PI * 2;
      const a2 = rotation + ((i + 1) / sides) * Math.PI * 2;
      const x1 = Math.cos(a1) * radius;
      const y1 = Math.sin(a1) * radius;
      const x2 = Math.cos(a2) * radius;
      const y2 = Math.sin(a2) * radius;
      for (let s = 0; s < samplesPerEdge; s++) {
        const t = s / samplesPerEdge;
        pts.push({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t });
      }
    }
    return pts;
  }

  function generateStar(points = 5, outerR = 0.72, innerR = 0.32, samplesPerEdge = 10) {
    const vertices = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i / (points * 2)) * Math.PI * 2;
      vertices.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    const pts = [];
    for (let i = 0; i < vertices.length; i++) {
      const v1 = vertices[i];
      const v2 = vertices[(i + 1) % vertices.length];
      for (let s = 0; s < samplesPerEdge; s++) {
        const t = s / samplesPerEdge;
        pts.push({ x: v1.x + (v2.x - v1.x) * t, y: v1.y + (v2.y - v1.y) * t });
      }
    }
    return pts;
  }

  function generateLissajous(a = 2, b = 3, delta = Math.PI / 2, count = 90) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      pts.push({
        x: Math.sin(a * t + delta) * 0.68,
        y: Math.sin(b * t) * 0.68,
      });
    }
    return pts;
  }

  function generateRose(k = 3, count = 100) {
    const pts = [];
    const maxT = k % 2 === 0 ? Math.PI * 2 : Math.PI;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * maxT;
      const r = Math.cos(k * t) * 0.72;
      pts.push({
        x: Math.cos(t) * r,
        y: Math.sin(t) * r,
      });
    }
    return pts;
  }

  const LEVELS = [
    {
      id: 1,
      name: 'I. Volcanic Quarry',
      difficulty: 'Easy',
      desc: 'Trace the molten obsidian triangle.',
      hint: 'Drag the lava Driver Stylus to trace the cyan triangle.',
      points: generatePolygon(3, 0.65, -Math.PI / 2, 16),
      tolerance: 28,
    },
    {
      id: 2,
      name: 'II. Crystal Canvers',
      difficulty: 'Medium',
      desc: 'Carve the 5-pointed crystal seal.',
      hint: 'Hold Shift for Precision Mode on sharp crystal vertices.',
      points: generateStar(5, 0.72, 0.31, 9),
      tolerance: 22,
    },
    {
      id: 3,
      name: 'III. Astral Vault',
      difficulty: 'Hard',
      desc: 'Master the 2:3 harmonic weave.',
      hint: 'Navigate the astral Lissajous harmonic with steady control.',
      points: generateLissajous(2, 3, Math.PI / 4, 110),
      tolerance: 18,
    },
  ];

  // --- Game State ---
  const STORAGE_KEY = 'obsidian_pantograph_save_v1';
  let saveData = {
    unlockedLevel: 1,
    stars: {}, // { levelId: 1..3 }
    bestScores: {},
    bestTimes: {},
    ranks: {}, // { levelId: 'S' | 'A' | 'B' }
    settings: { soundEnabled: true, musicEnabled: true, volume: 1.0 },
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) saveData = { ...saveData, ...JSON.parse(raw) };
  } catch (_) {
    // Ignore storage errors
  }
  if (saveData.settings) {
    sound.enabled = saveData.settings.soundEnabled ?? true;
    sound.musicEnabled = saveData.settings.musicEnabled ?? true;
    sound.volume = saveData.settings.volume ?? 1.0;
    btnSound.textContent = sound.enabled ? '🔊' : '🔇';
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (_) {}
  }

  const state = {
    mode: 'campaign', // 'campaign' | 'freehand'
    currentLevelIdx: 0,
    scale: 1.5,
    symmetry: 1,
    mirrorX: false,
    precisionMode: false,
    inkColor: '#38bdf8',

    // Layout geometry (computed on resize)
    width: 0,
    height: 0,
    driverCenter: { x: 0, y: 0 },
    slateCenter: { x: 0, y: 0 },
    padRadius: 120,
    slateRadius: 180,
    pivotAnchor: { x: 0, y: 0 },

    // Stylus & Scribe positions
    driverPos: { x: 0, y: 0 }, // relative to driverCenter
    scribePos: { x: 0, y: 0 }, // absolute canvas coords
    isDragging: false,
    keys: new Set(),

    // Drawing strokes
    strokes: [], // array of { color, points: [{x, y}] }
    currentStroke: null,
    shadowEcho: [], // trailing {x, y, alpha} points for Shadow Echo effect
    echoHistory: [], // {x, y, t} for exact 3-second delayed Shadow Echo
    echoPos: null,
    stability: 100,

    // Glowing Player Character (Physics, Jumping, Climbing, Collisions)
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 10,
      grounded: false,
      climbing: false,
    },
    platforms: [],
    ladders: [],
    edgeParticles: [], // Cyan edge particles for floating obsidian platforms
    shards: [], // Collectible shards
    checkpoint: null, // { x, y, active }
    hazards: [], // Dangerous moving obstacles
    exitPortal: null, // { x, y, active }
    confetti: [], // Sparkling confetti particles on level completion

    // Level progress
    targetNodes: [], // [{ x, y, hit: false }]
    hitCount: 0,
    totalSamples: 0,
    onPathSamples: 0,
    score: 0,
    combo: 1,
    startTime: 0,
    levelCompleted: false,
  };

  // --- Initialization & Resize ---
  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    state.width = rect.width;
    state.height = rect.height;

    const minDim = Math.min(rect.width * 0.45, rect.height * 0.78);
    state.padRadius = Math.max(80, minDim * 0.36);
    state.slateRadius = Math.max(120, minDim * 0.56);

    state.driverCenter = {
      x: rect.width * 0.27,
      y: rect.height * 0.54,
    };
    state.slateCenter = {
      x: rect.width * 0.71,
      y: rect.height * 0.54,
    };
    state.pivotAnchor = {
      x: rect.width * 0.48,
      y: rect.height * 0.22,
    };

    if (state.mode === 'campaign') {
      buildLevelTargets();
    }
    buildPhysicsWorld();
    updateScribePosition();
  }

  window.addEventListener('resize', resize);

  function buildPhysicsWorld() {
    const cx = state.slateCenter.x;
    const cy = state.slateCenter.y;
    const r = state.slateRadius;
    if (state.currentLevelIdx === 1) {
      // Level 2: Fragile glass platforms & crystal shelves
      state.platforms = [
        { x: cx - r * 0.85, y: cy + r * 0.72, w: r * 1.7, h: 10, fragile: false, broken: false, timer: 0 },
        { x: cx - r * 0.65, y: cy + r * 0.32, w: r * 0.48, h: 8, fragile: true, glass: true, broken: false, timer: 0 },
        { x: cx + r * 0.15, y: cy + r * 0.12, w: r * 0.48, h: 8, fragile: true, glass: true, broken: false, timer: 0 },
        { x: cx - r * 0.25, y: cy - r * 0.25, w: r * 0.5, h: 8, crystal: true, broken: false, timer: 0 },
      ];
      state.shards = [
        { x: cx - r * 0.4, y: cy + r * 0.2, collected: false },
        { x: cx + r * 0.38, y: cy, collected: false },
        { x: cx, y: cy - r * 0.38, collected: false },
      ];
    } else if (state.currentLevelIdx === 2) {
      // Level 3: Astral Vault (Hard) — narrower floating platforms with orange highlights
      state.platforms = [
        { x: cx - r * 0.8, y: cy + r * 0.72, w: r * 1.6, h: 10, fragile: false, broken: false, timer: 0 },
        { x: cx - r * 0.55, y: cy + r * 0.35, w: r * 0.38, h: 8, fragile: true, broken: false, timer: 0 },
        { x: cx + r * 0.2, y: cy + r * 0.05, w: r * 0.38, h: 8, fragile: true, broken: false, timer: 0 },
        { x: cx - r * 0.2, y: cy - r * 0.32, w: r * 0.4, h: 8, crystal: true, broken: false, timer: 0 },
      ];
      state.shards = [
        { x: cx - r * 0.36, y: cy + r * 0.22, collected: false },
        { x: cx + r * 0.38, y: cy - r * 0.08, collected: false },
        { x: cx, y: cy - r * 0.45, collected: false },
      ];
      state.hazards = [
        { x: cx, y: cy + r * 0.18, baseX: cx, range: r * 0.45, speed: 0.03, phase: 0, radius: 9 },
        { x: cx, y: cy - r * 0.15, baseX: cx, range: r * 0.4, speed: 0.04, phase: Math.PI, radius: 9 },
      ];
      state.exitPortal = { x: cx, y: cy - r * 0.48, active: false };
    } else {
      state.hazards = [];
      state.exitPortal = null;
      state.platforms = [
        { x: cx - r * 0.85, y: cy + r * 0.72, w: r * 1.7, h: 10, fragile: false, broken: false, timer: 0 },
        { x: cx - r * 0.6, y: cy + r * 0.25, w: r * 0.55, h: 8, fragile: true, broken: false, timer: 0 },
        { x: cx + r * 0.08, y: cy - r * 0.15, w: r * 0.55, h: 8, crystal: true, broken: false, timer: 0 },
      ];
      state.shards = [
        { x: cx - r * 0.35, y: cy + r * 0.15, collected: false },
        { x: cx + r * 0.35, y: cy - r * 0.25, collected: false },
      ];
    }
    state.ladders = [
      { x: cx - r * 0.15, y: cy - r * 0.15, w: 18, h: r * 0.87 },
    ];
    state.checkpoint = { x: cx - r * 0.32, y: cy + r * 0.25 - 12, active: false };
    state.player.x = cx;
    state.player.y = cy + r * 0.6;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.grounded = false;
    state.player.climbing = false;
  }

  function buildLevelTargets() {
    const lvl = LEVELS[state.currentLevelIdx];
    state.targetNodes = lvl.points.map((p) => ({
      x: state.slateCenter.x + p.x * state.slateRadius,
      y: state.slateCenter.y + p.y * state.slateRadius,
      hit: false,
    }));
  }

  function loadLevel(idx) {
    state.currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const lvl = LEVELS[state.currentLevelIdx];
    state.strokes = [];
    state.currentStroke = null;
    state.hitCount = 0;
    state.totalSamples = 0;
    state.onPathSamples = 0;
    state.score = 0;
    state.combo = 1;
    state.startTime = performance.now();
    state.levelCompleted = false;
    state.driverPos = { x: 0, y: 0 };

    bannerTitle.textContent = lvl.name;
    bannerHint.textContent = lvl.hint;
    infoLevelName.textContent = lvl.name;
    const bestStars = saveData.stars[lvl.id] || 0;
    const bestScore = saveData.bestScores[lvl.id] || 0;
    const bestTime = saveData.bestTimes[lvl.id] ? `${saveData.bestTimes[lvl.id].toFixed(1)}s` : '—';
    const rank = saveData.ranks[lvl.id] || '—';
    infoBestScore.textContent = `Best: ${bestScore} (${rank}) · ${bestTime} ${'★'.repeat(bestStars)}${'☆'.repeat(3 - bestStars)}`;
    infoTolerance.textContent = `Tolerance: ${lvl.tolerance}px`;
    buildLevelTargets();
    drawMiniBlueprint();
    updateScribePosition();
    updateHUD();
    modalResult.classList.add('hidden');
  }

  function updateScribePosition() {
    const dx = state.driverPos.x * (state.mirrorX ? -1 : 1) * state.scale;
    const dy = state.driverPos.y * state.scale;
    state.scribePos = {
      x: state.slateCenter.x + dx,
      y: state.slateCenter.y + dy,
    };
  }

  // --- Inverse Kinematics for 2-Link Arm ---
  function solveTwoLinkIK(origin, target, len1, len2, flip = 1) {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.max(Math.abs(len1 - len2) + 1, Math.min(len1 + len2 - 1, dist));
    const angleToTarget = Math.atan2(dy, dx);
    const cosA = (len1 * len1 + clamped * clamped - len2 * len2) / (2 * len1 * clamped);
    const angleA = Math.acos(Math.max(-1, Math.min(1, cosA)));
    const jointAngle = angleToTarget + flip * angleA;
    return {
      x: origin.x + Math.cos(jointAngle) * len1,
      y: origin.y + Math.sin(jointAngle) * len1,
    };
  }

  // --- Input Handling ---
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function moveDriverTo(canvasPt) {
    let dx = canvasPt.x - state.driverCenter.x;
    let dy = canvasPt.y - state.driverCenter.y;

    if (state.precisionMode) {
      dx = state.driverPos.x + (dx - state.driverPos.x) * 0.35;
      dy = state.driverPos.y + (dy - state.driverPos.y) * 0.35;
    }

    const maxR = state.padRadius * 1.15;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    state.driverPos = { x: dx, y: dy };
    updateScribePosition();
    const now = performance.now();
    state.echoHistory.push({ x: state.scribePos.x, y: state.scribePos.y, t: now });
    if (state.echoHistory.length > 400) state.echoHistory.shift();
    state.shadowEcho.push({ x: state.scribePos.x, y: state.scribePos.y, alpha: 0.7 });
    if (state.shadowEcho.length > 24) state.shadowEcho.shift();
    recordScribePoint();
  }

  function startStroke() {
    if (state.levelCompleted && state.mode === 'campaign') return;
    state.isDragging = true;
    state.currentStroke = {
      color: state.mode === 'freehand' ? state.inkColor : '#38bdf8',
      points: [{ ...state.scribePos }],
    };
    state.strokes.push(state.currentStroke);
  }

  function endStroke() {
    state.isDragging = false;
    state.currentStroke = null;
  }

  canvas.addEventListener('mousedown', (e) => {
    const pt = getCanvasPos(e);
    startStroke();
    moveDriverTo(pt);
  });

  window.addEventListener('mousemove', (e) => {
    if (!state.isDragging) return;
    moveDriverTo(getCanvasPos(e));
  });

  window.addEventListener('mouseup', endStroke);

  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    startStroke();
    moveDriverTo(getCanvasPos(e));
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!state.isDragging) return;
    moveDriverTo(getCanvasPos(e));
  }, { passive: false });

  window.addEventListener('touchend', endStroke);

  // Keyboard controls
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') {
      state.precisionMode = true;
      togglePrecision.checked = true;
      precisionBadge.classList.remove('hidden');
    }
    if (e.key === ' ') {
      e.preventDefault();
      if (state.player.grounded || state.player.climbing) {
        state.player.vy = -8.5;
        state.player.grounded = false;
        state.player.climbing = false;
        sound.playTone(440, 0.08, 'sine', 0.05);
      }
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
      state.keys.add(e.key.toLowerCase());
      if (!state.currentStroke) startStroke();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'Shift') {
      state.precisionMode = false;
      togglePrecision.checked = false;
      precisionBadge.classList.add('hidden');
    }
    state.keys.delete(e.key.toLowerCase());
    if (state.keys.size === 0 && !state.isDragging) {
      endStroke();
    }
  });

  // --- Gameplay & Scoring ---
  function recordScribePoint() {
    if (!state.currentStroke) return;
    const pts = state.currentStroke.points;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(state.scribePos.x - last.x, state.scribePos.y - last.y) >= 2.5) {
      pts.push({ ...state.scribePos });
    }

    if (state.mode !== 'campaign' || state.levelCompleted) return;

    const lvl = LEVELS[state.currentLevelIdx];
    let minDist = Infinity;
    let hitNew = false;

    for (const node of state.targetNodes) {
      const d = Math.hypot(state.scribePos.x - node.x, state.scribePos.y - node.y);
      if (d < minDist) minDist = d;
      if (!node.hit && d <= lvl.tolerance) {
        node.hit = true;
        state.hitCount++;
        hitNew = true;
      }
    }

    state.totalSamples++;
    if (minDist <= lvl.tolerance * 1.25) {
      state.onPathSamples++;
      if (hitNew) {
        state.combo = Math.min(5, state.combo + 0.2);
        state.score += Math.round(25 * state.combo);
        sound.playNodeHit(state.combo);
      }
    } else {
      state.combo = Math.max(1, state.combo - 0.1);
    }

    updateHUD();

    if (state.hitCount >= state.targetNodes.length && state.targetNodes.length > 0) {
      completeLevel();
    }
  }

  function completeLevel() {
    state.levelCompleted = true;
    endStroke();
    sound.playComplete();

    const elapsedNum = (performance.now() - state.startTime) / 1000;
    const elapsed = elapsedNum.toFixed(1);
    const acc = state.totalSamples > 0
      ? Math.round((state.onPathSamples / state.totalSamples) * 100)
      : 100;

    let stars = 1;
    let rank = 'B';
    if (acc >= 85) { stars = 2; rank = 'A'; }
    if (acc >= 94) { stars = 3; rank = 'S'; }

    const lvl = LEVELS[state.currentLevelIdx];
    saveData.stars[lvl.id] = Math.max(saveData.stars[lvl.id] || 0, stars);
    saveData.bestScores[lvl.id] = Math.max(saveData.bestScores[lvl.id] || 0, state.score);
    if (!saveData.bestTimes[lvl.id] || elapsedNum < saveData.bestTimes[lvl.id]) {
      saveData.bestTimes[lvl.id] = elapsedNum;
    }
    const rankOrder = { S: 3, A: 2, B: 1 };
    if (!saveData.ranks[lvl.id] || rankOrder[rank] > rankOrder[saveData.ranks[lvl.id]]) {
      saveData.ranks[lvl.id] = rank;
    }
    if (lvl.id >= saveData.unlockedLevel && lvl.id < LEVELS.length) {
      saveData.unlockedLevel = lvl.id + 1;
    }
    persistSave();

    const isFinal = state.currentLevelIdx === LEVELS.length - 1;
    resultStars.textContent = `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · RANK ${rank}`;
    resultTitle.textContent = isFinal ? 'GRAND OBSIDIAN VICTORY!' : `${lvl.name} Complete!`;
    resultSubtitle.textContent = isFinal
      ? 'You have conquered all 3 realms of the Obsidian Pantograph!'
      : (stars === 3
        ? 'Masterwork precision! The obsidian slate resonates.'
        : 'Blueprint traced. Replay for a 3-star masterwork.');
    resultAccuracy.textContent = `${acc}%`;
    resultScore.textContent = state.score.toLocaleString();
    resultTime.textContent = `${elapsed}s`;

    // Spawn sparkling confetti
    const colors = ['#22d3ee', '#ff5a1f', '#a855f7', '#34d399', '#fbbf24'];
    state.confetti = Array.from({ length: 80 }, () => ({
      x: Math.random() * state.width,
      y: -10 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 3.5,
      size: 3 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    btnRetryLevel.textContent = 'PLAY AGAIN';
    btnNextLevel.textContent = 'NEXT LEVEL →';
    btnNextLevel.style.display = !isFinal ? 'inline-block' : 'none';
    modalResult.classList.remove('hidden');
  }

  function updateHUD() {
    hudMode.textContent = state.mode === 'campaign' ? 'CAMPAIGN' : 'STUDIO';
    hudLevel.textContent = state.mode === 'campaign'
      ? `${state.currentLevelIdx + 1} / ${LEVELS.length}`
      : 'FREE';

    const acc = state.totalSamples > 0
      ? Math.round((state.onPathSamples / state.totalSamples) * 100)
      : 100;
    const prog = state.targetNodes.length > 0
      ? Math.round((state.hitCount / state.targetNodes.length) * 100)
      : 0;

    hudAccuracy.textContent = `${acc}%`;
    hudProgress.textContent = state.mode === 'campaign' ? `${prog}%` : '—';
    hudScore.textContent = state.score.toLocaleString();
    hudCombo.textContent = `${state.combo.toFixed(1)}x`;
  }

  // --- UI Event Listeners ---
  selectScale.addEventListener('change', (e) => {
    state.scale = parseFloat(e.target.value);
    updateScribePosition();
  });

  selectSymmetry.addEventListener('change', (e) => {
    state.symmetry = parseInt(e.target.value, 10);
  });

  toggleMirror.addEventListener('change', (e) => {
    state.mirrorX = e.target.checked;
    updateScribePosition();
  });

  togglePrecision.addEventListener('change', (e) => {
    state.precisionMode = e.target.checked;
    precisionBadge.classList.toggle('hidden', !state.precisionMode);
  });

  selectInkColor.addEventListener('change', (e) => {
    state.inkColor = e.target.value;
  });

  btnModeToggle.addEventListener('click', () => {
    state.mode = state.mode === 'campaign' ? 'freehand' : 'campaign';
    btnModeToggle.textContent = state.mode === 'campaign' ? 'Freehand Studio' : 'Campaign Mode';
    freehandTools.style.display = state.mode === 'freehand' ? 'flex' : 'none';
    state.strokes = [];
    state.currentStroke = null;
    if (state.mode === 'campaign') {
      loadLevel(state.currentLevelIdx);
    } else {
      bannerTitle.textContent = 'Freehand Obsidian Studio';
      bannerHint.textContent = 'Experiment with symmetry, scale, and export your artwork.';
      updateHUD();
    }
  });

  btnUndo.addEventListener('click', () => {
    state.strokes.pop();
  });

  btnClear.addEventListener('click', () => {
    state.strokes = [];
    if (state.mode === 'campaign') {
      loadLevel(state.currentLevelIdx);
    }
  });

  btnRestart.addEventListener('click', () => {
    loadLevel(state.currentLevelIdx);
  });

  btnRetryLevel.addEventListener('click', () => {
    loadLevel(state.currentLevelIdx);
  });

  btnResultDashboard.addEventListener('click', () => {
    modalResult.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
  });

  btnNextLevel.addEventListener('click', () => {
    if (state.currentLevelIdx < LEVELS.length - 1) {
      loadLevel(state.currentLevelIdx + 1);
    }
  });

  btnSound.addEventListener('click', () => {
    sound.enabled = !sound.enabled;
    btnSound.textContent = sound.enabled ? '🔊' : '🔇';
  });

  btnExport.addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `obsidian-pantograph-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  // Level Select Modal
  btnLevels.addEventListener('click', () => {
    levelGrid.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.id <= saveData.unlockedLevel;
      const card = document.createElement('div');
      card.className = `level-card ${!unlocked ? 'locked' : ''} ${idx === state.currentLevelIdx ? 'active' : ''}`;
      const stars = saveData.stars[lvl.id] || 0;
      const rank = saveData.ranks[lvl.id] || '—';
      const bestTime = saveData.bestTimes[lvl.id] ? `${saveData.bestTimes[lvl.id].toFixed(1)}s` : '—';
      const badgeClass = lvl.difficulty.toLowerCase();
      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-badge ${badgeClass}">${lvl.difficulty}</span>
          <span class="level-lock">${unlocked ? `RANK ${rank}` : 'LOCKED'}</span>
        </div>
        <div class="level-card-title">${lvl.name}</div>
        <div class="level-card-desc">${lvl.desc}</div>
        <div class="level-card-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${bestTime}</div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => {
          state.mode = 'campaign';
          btnModeToggle.textContent = 'Freehand Studio';
          freehandTools.style.display = 'none';
          loadLevel(idx);
          modalLevels.classList.add('hidden');
        });
      }
      levelGrid.appendChild(card);
    });
    modalLevels.classList.remove('hidden');
  });

  btnCloseLevels.addEventListener('click', () => modalLevels.classList.add('hidden'));
  btnHelp.addEventListener('click', () => modalHelp.classList.remove('hidden'));
  btnCloseHelp.addEventListener('click', () => modalHelp.classList.add('hidden'));
  btnStartPlaying.addEventListener('click', () => modalHelp.classList.add('hidden'));

  // Dashboard & New Modals
  dashPlay.addEventListener('click', () => {
    dashboardScreen.classList.add('hidden');
    sound.init();
    sound.startMusic();
  });

  btnMenu.addEventListener('click', () => {
    dashboardScreen.classList.remove('hidden');
  });

  dashLevels.addEventListener('click', () => {
    btnLevels.click();
  });

  dashControls.addEventListener('click', () => {
    modalControls.classList.remove('hidden');
  });
  btnCloseControls.addEventListener('click', () => modalControls.classList.add('hidden'));
  btnOkControls.addEventListener('click', () => modalControls.classList.add('hidden'));

  dashRules.addEventListener('click', () => {
    modalHelp.classList.remove('hidden');
  });

  dashSound.addEventListener('click', () => {
    settingMute.checked = sound.enabled;
    settingMusic.checked = sound.musicEnabled;
    settingVolume.value = Math.round(sound.volume * 100);
    settingVolumeVal.textContent = `${settingVolume.value}%`;
    modalSound.classList.remove('hidden');
  });

  settingMute.addEventListener('change', (e) => {
    sound.enabled = e.target.checked;
    btnSound.textContent = sound.enabled ? '🔊' : '🔇';
    if (!sound.enabled) sound.stopMusic();
    else sound.startMusic();
    saveData.settings.soundEnabled = sound.enabled;
    persistSave();
  });

  settingMusic.addEventListener('change', (e) => {
    sound.musicEnabled = e.target.checked;
    if (sound.musicEnabled) sound.startMusic();
    else sound.stopMusic();
    saveData.settings.musicEnabled = sound.musicEnabled;
    persistSave();
  });

  settingVolume.addEventListener('input', (e) => {
    sound.volume = parseInt(e.target.value, 10) / 100;
    settingVolumeVal.textContent = `${e.target.value}%`;
    if (sound.bgmGain && sound.ctx) {
      sound.bgmGain.gain.setValueAtTime(0.015 * sound.volume, sound.ctx.currentTime);
    }
    saveData.settings.volume = sound.volume;
    persistSave();
  });

  btnTestSound.addEventListener('click', () => sound.playComplete());
  btnCloseSound.addEventListener('click', () => modalSound.classList.add('hidden'));
  btnOkSound.addEventListener('click', () => modalSound.classList.add('hidden'));

  dashAchievements.addEventListener('click', () => {
    const totalStars = Object.values(saveData.stars).reduce((a, b) => a + b, 0);
    const completedCount = Object.keys(saveData.stars).length;
    const achievements = [
      { title: 'First Spark', desc: 'Complete your first blueprint.', unlocked: completedCount >= 1 },
      { title: 'Precision Master', desc: 'Earn 3 stars on any blueprint.', unlocked: Object.values(saveData.stars).some((s) => s === 3) },
      { title: 'Sacred Architect', desc: 'Collect 12 total stars.', unlocked: totalStars >= 12 },
      { title: 'Grand Pantheon', desc: 'Complete all 8 campaign blueprints.', unlocked: completedCount >= LEVELS.length },
    ];
    achievementsList.innerHTML = achievements
      .map((a) => `
        <div class="achievement-item ${a.unlocked ? 'unlocked' : ''}">
          <div class="achievement-title">${a.unlocked ? '★ ' : '☆ '}${a.title}</div>
          <div class="achievement-desc">${a.desc}</div>
        </div>
      `)
      .join('');
    modalAchievements.classList.remove('hidden');
  });
  btnCloseAchievements.addEventListener('click', () => modalAchievements.classList.add('hidden'));

  // On-screen Button Key Controls
  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const key = btn.dataset.key;
    const press = (e) => {
      e.preventDefault();
      state.keys.add(key);
      if (!state.currentStroke) startStroke();
    };
    const release = () => {
      state.keys.delete(key);
      if (state.keys.size === 0 && !state.isDragging) endStroke();
    };
    btn.addEventListener('mousedown', press);
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
    btn.addEventListener('touchend', release);
  });

  btnKeyShift.addEventListener('click', () => {
    state.precisionMode = !state.precisionMode;
    togglePrecision.checked = state.precisionMode;
    precisionBadge.classList.toggle('hidden', !state.precisionMode);
  });

  btnKeyJump.addEventListener('click', () => {
    if (state.player.grounded || state.player.climbing) {
      state.player.vy = -8.5;
      state.player.grounded = false;
      state.player.climbing = false;
      sound.playTone(440, 0.08, 'sine', 0.05);
    }
  });

  dashExit.addEventListener('click', () => {
    window.close();
    // Fallback if browser blocks window.close()
    document.querySelector('.dashboard-subtitle').textContent = 'SESSION PAUSED — CLICK PLAY GAME TO RESUME';
  });

  // --- Rendering ---
  function drawGrid() {
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.06)';
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x < state.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, state.height);
      ctx.stroke();
    }
    for (let y = 0; y < state.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(state.width, y);
      ctx.stroke();
    }

    // Subtle volcanic lava fissures in background
    ctx.save();
    const lavaGrad = ctx.createRadialGradient(
      state.driverCenter.x, state.driverCenter.y, 10,
      state.driverCenter.x, state.driverCenter.y, state.padRadius * 1.9
    );
    lavaGrad.addColorStop(0, 'rgba(255, 90, 31, 0.14)');
    lavaGrad.addColorStop(0.55, 'rgba(168, 85, 247, 0.07)');
    lavaGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = lavaGrad;
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.restore();
  }

  function drawPlates() {
    // Left Driver Pad (Volcanic Lava + Purple Rim)
    ctx.save();
    ctx.beginPath();
    ctx.arc(state.driverCenter.x, state.driverCenter.y, state.padRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(22, 10, 18, 0.88)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 90, 31, 0.65)';
    ctx.shadowColor = 'rgba(255, 90, 31, 0.45)';
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Futuristic outer reticle ring
    ctx.beginPath();
    ctx.arc(state.driverCenter.x, state.driverCenter.y, state.padRadius + 8, 0, Math.PI * 2);
    ctx.setLineDash([8, 12]);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // Crosshair on Driver Pad
    ctx.strokeStyle = 'rgba(255, 90, 31, 0.22)';
    ctx.beginPath();
    ctx.moveTo(state.driverCenter.x - state.padRadius, state.driverCenter.y);
    ctx.lineTo(state.driverCenter.x + state.padRadius, state.driverCenter.y);
    ctx.moveTo(state.driverCenter.x, state.driverCenter.y - state.padRadius);
    ctx.lineTo(state.driverCenter.x, state.driverCenter.y + state.padRadius);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 138, 76, 0.85)';
    ctx.font = '700 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRIVER PAD', state.driverCenter.x, state.driverCenter.y + state.padRadius + 24);

    // Right Obsidian Slate (Glowing Cyan + Purple Highlights)
    ctx.beginPath();
    ctx.arc(state.slateCenter.x, state.slateCenter.y, state.slateRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 13, 26, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
    ctx.shadowColor = 'rgba(34, 211, 238, 0.4)';
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.arc(state.slateCenter.x, state.slateCenter.y, state.slateRadius + 8, 0, Math.PI * 2);
    ctx.setLineDash([10, 14]);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(34, 211, 238, 0.85)';
    ctx.fillText('OBSIDIAN SLATE', state.slateCenter.x, state.slateCenter.y + state.slateRadius + 24);
    ctx.restore();
  }

  function drawBlueprint() {
    if (state.mode !== 'campaign' || state.targetNodes.length === 0) return;
    ctx.save();
    ctx.beginPath();
    state.targetNodes.forEach((n, i) => {
      if (i === 0) ctx.moveTo(n.x, n.y);
      else ctx.lineTo(n.x, n.y);
    });
    ctx.closePath();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw target nodes & highlight next active node
    let nextNode = null;
    for (const n of state.targetNodes) {
      if (!n.hit && !nextNode) nextNode = n;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.hit ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fillStyle = n.hit ? '#34d399' : 'rgba(56, 189, 248, 0.45)';
      ctx.fill();
    }

    if (nextNode) {
      // Blueprint projection beam from pivot anchor to next node
      ctx.beginPath();
      ctx.moveTo(state.pivotAnchor.x, state.pivotAnchor.y);
      ctx.lineTo(nextNode.x, nextNode.y);
      ctx.strokeStyle = 'rgba(255, 90, 31, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(nextNode.x, nextNode.y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff5a1f';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStrokes() {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const sym = state.mode === 'freehand' ? state.symmetry : 1;

    for (const stroke of state.strokes) {
      if (stroke.points.length < 2) continue;
      for (let s = 0; s < sym; s++) {
        const angle = (s / sym) * Math.PI * 2;
        ctx.save();
        ctx.translate(state.slateCenter.x, state.slateCenter.y);
        ctx.rotate(angle);
        ctx.translate(-state.slateCenter.x, -state.slateCenter.y);

        ctx.beginPath();
        stroke.points.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = 3;
        ctx.shadowColor = stroke.color;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawPantographLinkage() {
    const driverAbs = {
      x: state.driverCenter.x + state.driverPos.x,
      y: state.driverCenter.y + state.driverPos.y,
    };
    const scribeAbs = state.scribePos;
    const anchor = state.pivotAnchor;

    const armLen = Math.max(220, state.width * 0.28);
    const elbowDriver = solveTwoLinkIK(anchor, driverAbs, armLen, armLen, -1);
    const elbowScribe = solveTwoLinkIK(anchor, scribeAbs, armLen, armLen, 1);

    ctx.save();
    // Draw mechanical arms
    const drawRod = (p1, p2, color = '#334155', width = 6) => {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    drawRod(anchor, elbowDriver, '#1e293b', 7);
    drawRod(elbowDriver, driverAbs, '#334155', 5);
    drawRod(anchor, elbowScribe, '#1e293b', 7);
    drawRod(elbowScribe, scribeAbs, '#334155', 5);
    drawRod(elbowDriver, elbowScribe, 'rgba(245, 158, 11, 0.35)', 2.5);

    // Draw pivot joints
    const drawPin = (p, r, fill) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    drawPin(anchor, 7, '#94a3b8');
    drawPin(elbowDriver, 5, '#cbd5e1');
    drawPin(elbowScribe, 5, '#cbd5e1');

    // Driver Stylus (Orange Lava)
    ctx.beginPath();
    ctx.arc(driverAbs.x, driverAbs.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5a1f';
    ctx.shadowColor = '#ff5a1f';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Scribe Nib (Glowing Cyan)
    ctx.beginPath();
    ctx.arc(scribeAbs.x, scribeAbs.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.restore();
  }

  function drawMiniBlueprint() {
    const w = miniBlueprint.width;
    const h = miniBlueprint.height;
    miniCtx.clearRect(0, 0, w, h);
    if (state.mode !== 'campaign') return;
    const lvl = LEVELS[state.currentLevelIdx];
    miniCtx.save();
    miniCtx.beginPath();
    lvl.points.forEach((p, i) => {
      const x = w / 2 + p.x * (w * 0.38);
      const y = h / 2 + p.y * (h * 0.38);
      if (i === 0) miniCtx.moveTo(x, y);
      else miniCtx.lineTo(x, y);
    });
    miniCtx.closePath();
    miniCtx.strokeStyle = '#22d3ee';
    miniCtx.lineWidth = 1.5;
    miniCtx.shadowColor = '#22d3ee';
    miniCtx.shadowBlur = 6;
    miniCtx.stroke();
    miniCtx.restore();
  }

  function drawShadowEcho() {
    const now = performance.now();
    const delayMs = 3000;
    const targetTime = now - delayMs;

    // Find exact 3-second delayed position
    let delayed = null;
    for (let i = state.echoHistory.length - 1; i >= 0; i--) {
      if (state.echoHistory[i].t <= targetTime) {
        delayed = state.echoHistory[i];
        break;
      }
    }

    if (delayed) {
      state.echoPos = { x: delayed.x, y: delayed.y };
      // Stability tracking based on distance between scribe and 3s echo
      const dist = Math.hypot(state.scribePos.x - delayed.x, state.scribePos.y - delayed.y);
      state.stability = Math.max(0, Math.min(100, Math.round(100 - dist * 0.25)));

      // Puzzle interaction: 3s Shadow Echo can also activate unhit target nodes & collect shards
      if (state.mode === 'campaign' && !state.levelCompleted) {
        const lvl = LEVELS[state.currentLevelIdx];
        for (const node of state.targetNodes) {
          if (!node.hit && Math.hypot(delayed.x - node.x, delayed.y - node.y) <= lvl.tolerance) {
            node.hit = true;
            state.hitCount++;
            state.score += 15;
            if (state.hitCount >= state.targetNodes.length) completeLevel();
          }
        }
        for (const s of state.shards) {
          if (!s.collected && Math.hypot(delayed.x - s.x, delayed.y - s.y) < 16) {
            s.collected = true;
            state.score += 100;
            sound.playTone(880, 0.12, 'triangle', 0.08);
            updateHUD();
          }
        }
      }

      // Draw 3-second delayed Shadow Echo orb
      ctx.save();
      ctx.beginPath();
      ctx.arc(delayed.x, delayed.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#a855f7';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.restore();
    }

    if (state.shadowEcho.length === 0) return;
    ctx.save();
    for (let i = state.shadowEcho.length - 1; i >= 0; i--) {
      const e = state.shadowEcho[i];
      e.alpha -= 0.025;
      if (e.alpha <= 0) {
        state.shadowEcho.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(e.x, e.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(168, 85, 247, ${e.alpha})`;
      ctx.fill();
    }
    ctx.restore();
  }

  function updatePlayerPhysics() {
    const p = state.player;
    const moveSpeed = state.precisionMode ? 1.8 : 3.6;

    // Horizontal input
    let targetVx = 0;
    if (state.keys.has('arrowleft') || state.keys.has('a')) targetVx -= moveSpeed;
    if (state.keys.has('arrowright') || state.keys.has('d')) targetVx += moveSpeed;
    p.vx += (targetVx - p.vx) * 0.25;

    // Check ladder overlap for climbing
    const onLadder = state.ladders.some(
      (l) => p.x >= l.x - 6 && p.x <= l.x + l.w + 6 && p.y >= l.y - 6 && p.y <= l.y + l.h + 6
    );
    const up = state.keys.has('arrowup') || state.keys.has('w');
    const down = state.keys.has('arrowdown') || state.keys.has('s');

    if (onLadder && (up || down)) {
      p.climbing = true;
      p.vy = up ? -2.8 : 2.8;
    } else if (p.climbing && !onLadder) {
      p.climbing = false;
    } else if (p.climbing) {
      p.vy = 0;
    } else {
      p.vy += 0.42; // gravity
    }

    p.x += p.vx;
    p.y += p.vy;
    p.grounded = false;

    // Platform collisions (top-down landing)
    if (!p.climbing && p.vy >= 0) {
      for (const plat of state.platforms) {
        if (plat.broken) continue;
        if (
          p.x + p.radius * 0.6 >= plat.x &&
          p.x - p.radius * 0.6 <= plat.x + plat.w &&
          p.y + p.radius >= plat.y &&
          p.y + p.radius - p.vy <= plat.y + 8
        ) {
          p.y = plat.y - p.radius;
          p.vy = plat.crystal ? -3.2 : 0; // Crystal shelves give a gentle bounce
          p.grounded = !plat.crystal;
          if (plat.fragile && plat.timer === 0) {
            plat.timer = 45; // Crumble after ~0.75s
          }
        }
      }
    }

    // Update fragile platforms
    for (const plat of state.platforms) {
      if (plat.fragile && plat.timer > 0) {
        plat.timer--;
        if (plat.timer === 0) {
          plat.broken = !plat.broken;
          if (plat.broken) plat.timer = 120; // Respawn after 2s
        }
      }
    }

    // Shard collection
    for (const s of state.shards) {
      if (!s.collected && Math.hypot(p.x - s.x, p.y - s.y) < p.radius + 10) {
        s.collected = true;
        state.score += 100;
        sound.playTone(880, 0.12, 'triangle', 0.08);
        updateHUD();
      }
    }

    // Checkpoint activation
    if (state.checkpoint && !state.checkpoint.active) {
      if (Math.hypot(p.x - state.checkpoint.x, p.y - state.checkpoint.y) < 22) {
        state.checkpoint.active = true;
        sound.playTone(660, 0.15, 'sine', 0.07);
      }
    }

    // Lava hazard & respawning on Level 1
    const lavaY = state.slateCenter.y + state.slateRadius * 0.78;
    if (state.currentLevelIdx === 0 && p.y + p.radius >= lavaY) {
      respawnPlayer();
    }

    // Dangerous moving obstacles (Level 3)
    const now = performance.now() * 0.001;
    for (const h of state.hazards) {
      h.x = h.baseX + Math.sin(now * 2.2 + h.phase) * h.range;
      if (Math.hypot(p.x - h.x, p.y - h.y) < p.radius + h.radius) {
        respawnPlayer();
      }
    }

    // Functional Exit Portal
    if (state.exitPortal) {
      state.exitPortal.active = state.hitCount >= state.targetNodes.length * 0.5;
      if (state.exitPortal.active && !state.levelCompleted && Math.hypot(p.x - state.exitPortal.x, p.y - state.exitPortal.y) < 22) {
        completeLevel();
      }
    }

    // Clamp to slate bounds
    const minX = state.slateCenter.x - state.slateRadius + p.radius;
    const maxX = state.slateCenter.x + state.slateRadius - p.radius;
    const maxY = state.slateCenter.y + state.slateRadius - p.radius;
    if (p.x < minX) { p.x = minX; p.vx = 0; }
    if (p.x > maxX) { p.x = maxX; p.vx = 0; }
    if (p.y > maxY) { p.y = maxY; p.vy = 0; p.grounded = true; }
  }

  function respawnPlayer() {
    const p = state.player;
    sound.playTone(160, 0.2, 'sawtooth', 0.08);
    if (state.checkpoint && state.checkpoint.active) {
      p.x = state.checkpoint.x;
      p.y = state.checkpoint.y - 10;
    } else {
      p.x = state.slateCenter.x;
      p.y = state.slateCenter.y + state.slateRadius * 0.55;
    }
    p.vx = 0;
    p.vy = 0;
  }

  function drawPlayerAndWorld() {
    ctx.save();
    // Draw ladders
    for (const l of state.ladders) {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(l.x, l.y, l.w, l.h);
      for (let ry = l.y + 10; ry < l.y + l.h; ry += 14) {
        ctx.beginPath();
        ctx.moveTo(l.x, ry);
        ctx.lineTo(l.x + l.w, ry);
        ctx.stroke();
      }
    }

    // Draw platforms (Floating Obsidian, Fragile, and Crystal Shelves)
    for (const plat of state.platforms) {
      if (plat.broken) continue;
      ctx.fillStyle = plat.crystal
        ? 'rgba(168, 85, 247, 0.35)'
        : plat.fragile
          ? 'rgba(255, 90, 31, 0.25)'
          : (state.currentLevelIdx === 0 ? '#0b0812' : 'rgba(34, 211, 238, 0.22)');
      ctx.strokeStyle = plat.crystal
        ? '#a855f7'
        : plat.fragile
          ? '#ff5a1f'
          : 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 2;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 10;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      ctx.shadowBlur = 0;

      // Spawn cyan edge particles on Level 1
      if (state.currentLevelIdx === 0 && Math.random() < 0.22) {
        state.edgeParticles.push({
          x: plat.x + Math.random() * plat.w,
          y: plat.y,
          vy: -0.4 - Math.random() * 0.7,
          alpha: 0.9,
        });
      }
    }

    // Draw collectible shards
    for (const s of state.shards) {
      if (s.collected) continue;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#34d399';
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Draw checkpoint beacon
    if (state.checkpoint) {
      ctx.beginPath();
      ctx.arc(state.checkpoint.x, state.checkpoint.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = state.checkpoint.active ? '#34d399' : '#94a3b8';
      ctx.fill();
    }

    // Draw dangerous moving obstacles
    for (const h of state.hazards) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#fb7185';
      ctx.shadowColor = '#ff5a1f';
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Draw functional Exit Portal
    if (state.exitPortal) {
      const ep = state.exitPortal;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 14, 0, Math.PI * 2);
      ctx.strokeStyle = ep.active ? '#22d3ee' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 3;
      ctx.shadowColor = ep.active ? '#22d3ee' : 'transparent';
      ctx.shadowBlur = ep.active ? 16 : 0;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Volcanic Quarry (Level 1) dark volcanic scenery & orange lava
    if (state.currentLevelIdx === 0) {
      const cx = state.slateCenter.x;
      const cy = state.slateCenter.y;
      const r = state.slateRadius;
      const lavaY = cy + r * 0.78;
      const lavaGrad = ctx.createLinearGradient(0, lavaY, 0, cy + r);
      lavaGrad.addColorStop(0, 'rgba(255, 90, 31, 0.75)');
      lavaGrad.addColorStop(1, 'rgba(180, 30, 10, 0.95)');
      ctx.fillStyle = lavaGrad;
      ctx.fillRect(cx - r * 0.85, lavaY, r * 1.7, r * 0.18);

      // Update & draw cyan edge particles
      for (let i = state.edgeParticles.length - 1; i >= 0; i--) {
        const pt = state.edgeParticles[i];
        pt.y += pt.vy;
        pt.alpha -= 0.02;
        if (pt.alpha <= 0) {
          state.edgeParticles.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(34, 211, 238, ${pt.alpha})`;
        ctx.fill();
      }
    }

    // Crystal Caverns (Level 2) glowing crystals, reflective surface & cyan/purple lighting
    if (state.currentLevelIdx === 1) {
      const cx = state.slateCenter.x;
      const cy = state.slateCenter.y;
      const r = state.slateRadius;

      // Ambient cyan & purple lighting
      const cGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
      cGrad.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
      cGrad.addColorStop(0.6, 'rgba(168, 85, 247, 0.12)');
      cGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Reflective crystal floor
      const floorY = cy + r * 0.78;
      const refGrad = ctx.createLinearGradient(0, floorY, 0, cy + r);
      refGrad.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
      refGrad.addColorStop(1, 'rgba(168, 85, 247, 0.2)');
      ctx.fillStyle = refGrad;
      ctx.fillRect(cx - r * 0.85, floorY, r * 1.7, r * 0.16);

      // Glowing crystal spires
      const spires = [
        { x: cx - r * 0.55, h: 36, color: '#22d3ee' },
        { x: cx - r * 0.25, h: 24, color: '#a855f7' },
        { x: cx + r * 0.45, h: 40, color: '#a855f7' },
        { x: cx + r * 0.65, h: 26, color: '#22d3ee' },
      ];
      for (const sp of spires) {
        ctx.beginPath();
        ctx.moveTo(sp.x - 10, floorY);
        ctx.lineTo(sp.x, floorY - sp.h);
        ctx.lineTo(sp.x + 10, floorY);
        ctx.closePath();
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 14;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Astral Vault (Level 3) futuristic dark environment, glowing structure & orange highlights
    if (state.currentLevelIdx === 2) {
      const cx = state.slateCenter.x;
      const cy = state.slateCenter.y;
      const r = state.slateRadius;

      // Concentric glowing astral rings
      ctx.save();
      [0.45, 0.72, 0.92].forEach((scale, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 1 ? 'rgba(255, 90, 31, 0.32)' : 'rgba(168, 85, 247, 0.22)';
        ctx.lineWidth = idx === 1 ? 2 : 1;
        ctx.stroke();
      });
      ctx.restore();
    }

    // Draw glowing player character
    const p = state.player;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.climbing ? '#a855f7' : '#22d3ee';
    ctx.shadowColor = p.climbing ? '#a855f7' : '#22d3ee';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }

  // --- Main Loop ---
  function tick() {
    updatePlayerPhysics();
    if (state.mode === 'campaign' && !state.levelCompleted && state.startTime > 0) {
      const secs = (performance.now() - state.startTime) / 1000;
      const mins = Math.floor(secs / 60);
      const rem = (secs % 60).toFixed(1).padStart(4, '0');
      hudTimer.textContent = `${String(mins).padStart(2, '0')}:${rem}`;
    }

    // Handle keyboard steering
    if (state.keys.size > 0) {
      const speed = state.precisionMode ? 1.4 : 3.4;
      let vx = 0;
      let vy = 0;
      if (state.keys.has('arrowleft') || state.keys.has('a')) vx -= speed;
      if (state.keys.has('arrowright') || state.keys.has('d')) vx += speed;
      if (state.keys.has('arrowup') || state.keys.has('w')) vy -= speed;
      if (state.keys.has('arrowdown') || state.keys.has('s')) vy += speed;

      if (vx !== 0 || vy !== 0) {
        const nextCanvasPt = {
          x: state.driverCenter.x + state.driverPos.x + vx,
          y: state.driverCenter.y + state.driverPos.y + vy,
        };
        moveDriverTo(nextCanvasPt);
      }
    }

    ctx.clearRect(0, 0, state.width, state.height);
    drawGrid();
    drawPlates();
    drawBlueprint();
    drawStrokes();
    drawShadowEcho();
    drawPlayerAndWorld();
    drawPantographLinkage();

    // Draw sparkling confetti
    if (state.confetti.length > 0) {
      ctx.save();
      for (let i = state.confetti.length - 1; i >= 0; i--) {
        const c = state.confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x, c.y, c.size, c.size);
        if (c.y > state.height + 20) state.confetti.splice(i, 1);
      }
      ctx.restore();
    }

    requestAnimationFrame(tick);
  }

  // Boot
  resize();
  loadLevel(0);
  requestAnimationFrame(tick);
})();
