import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AppleType,
  ArrowType,
  BattleEnergyType,
  BossHudEntry,
  EnemyHealthTag,
  EnemyType,
  FloatingDamage,
  GamePhase,
  GameSnapshot,
  GraphicsQuality,
  LevelDef,
  MobileControlsMode,
  PlatformDef,
  PlayerSkinId,
  SaveData,
  UpgradeState,
} from './types';
import { SoundEngine } from './audio';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { ARROW_ORDER, ARROW_SPECS, buildArrowMesh } from './weapons';
import { GRAVITY } from './physics';
import { PlayerHero } from './player';
import { BossSpecialKind, EnemyAI } from './enemy';
import { LEVELS } from './levels';
import { buildArenaEnvironment, BuiltEnvironment } from './environment';
import { ParticleSystem } from './particles';
import { getSkinSpec, WORLDS } from './worlds';

const SAVE_KEY = 'ragdoll_archers_3d_save_v1';
const FIXED_DT = 1 / 60;
const AIM_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

interface Projectile {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  owner: 'player' | 'enemy';
  type: ArrowType;
  damage: number;
  knockback: number;
  age: number;
  stuck: boolean;
  stuckTimer: number;
  stuckPlatformIndex?: number;
  trailAccum: number;
  hitEnemyIds?: Set<number>;
}

interface FlyingApple {
  type: AppleType;
  mesh: THREE.Group;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  phase: number;
  age: number;
  radius: number;
}

interface FloatingEnergy {
  type: BattleEnergyType;
  mesh: THREE.Group;
  x: number;
  y: number;
  baseY: number;
  vx: number;
  phase: number;
  age: number;
  radius: number;
}

const RAINBOW_TRAIL_COLORS = [0xff3b30, 0xff9500, 0xffea00, 0x34d399, 0x38bdf8, 0xc084fc, 0xf472b6];
const STARTER_EXPANSION_WEAPONS: ArrowType[] = [
  ArrowType.RAINBOW,
  ArrowType.KNIFE,
  ArrowType.BULLET,
  ArrowType.SWORD,
  ArrowType.BOMB,
  ArrowType.DYNAMITE,
  ArrowType.AXE,
];

const DEFAULT_SAVE: SaveData = {
  unlockedLevel: 1,
  completedLevels: {},
  coins: 120,
  skulls: 2,
  upgrades: {
    healthLevel: 0,
    damageLevel: 0,
    powerLevel: 0,
    armorLevel: 0,
    staminaLevel: 0,
    drawSpeedLevel: 0,
    capacityLevel: 0,
  },
  unlockedArrows: [
    ArrowType.NORMAL,
    ArrowType.RAINBOW,
    ArrowType.KNIFE,
    ArrowType.BULLET,
    ArrowType.SWORD,
    ArrowType.BOMB,
    ArrowType.DYNAMITE,
    ArrowType.AXE,
    ArrowType.FIRE,
    ArrowType.ICE,
  ],
  unlockedTitles: [],
  selectedTitle: null,
  unlockedSkins: ['classic'],
  selectedSkin: 'classic',
  rewardedLevels: [],
  rewardedWorlds: [],
  ammo: {
    [ArrowType.NORMAL]: 999,
    [ArrowType.FIRE]: 6,
    [ArrowType.ICE]: 6,
    [ArrowType.ELECTRIC]: 0,
    [ArrowType.EXPLOSIVE]: 0,
    [ArrowType.POISON]: 0,
    [ArrowType.HEAVY]: 0,
    [ArrowType.DOUBLE]: 0,
    [ArrowType.TRIPLE]: 0,
    [ArrowType.FIVE_SPREAD]: 0,
    [ArrowType.RAPID]: 0,
    [ArrowType.PIERCING]: 0,
    [ArrowType.HOMING]: 0,
    [ArrowType.EMPEROR]: 0,
    [ArrowType.RAINBOW]: 999,
    [ArrowType.KNIFE]: 15,
    [ArrowType.BULLET]: 18,
    [ArrowType.SWORD]: 12,
    [ArrowType.BOMB]: 10,
    [ArrowType.DYNAMITE]: 10,
    [ArrowType.AXE]: 12,
    [ArrowType.DRAGON]: 0,
    [ArrowType.LASER]: 0,
    [ArrowType.SHADOW]: 0,
    [ArrowType.COSMIC]: 0,
    [ArrowType.GOD]: 0,
    [ArrowType.SNIPER]: 0,
    [ArrowType.ROCKET]: 0,
    [ArrowType.ACID]: 0,
    [ArrowType.THUNDER]: 0,
    [ArrowType.GOLDEN_DRAGON]: 0,
    [ArrowType.PLASMA]: 0,
    [ArrowType.HELLFIRE]: 0,
    [ArrowType.CURSED]: 0,
    [ArrowType.DIVINE_LASER]: 0,
    [ArrowType.ULTIMATE_DRAGON]: 0,
    [ArrowType.WIND_BLADE]: 0,
    [ArrowType.MAGMA]: 0,
    [ArrowType.GLACIER]: 0,
    [ArrowType.SOUL_REAPER]: 0,
    [ArrowType.SANDSTORM]: 0,
    [ArrowType.AQUA_TRIDENT]: 0,
    [ArrowType.BLACK_HOLE]: 0,
    [ArrowType.INFINITY_GOD]: 0,
  },
  muted: false,
  showTrajectory: true,
  sfxVolume: 0.85,
  musicVolume: 0.4,
  graphicsQuality: 'high',
  cameraSensitivity: 1.0,
  controlSensitivity: 1.0,
  mobileControlsMode: 'auto',
  showDamageNumbers: true,
  cameraShakeEnabled: true,
  mobileButtonScale: 1.0,
  uiScale: 1.0,
  playerName: 'Ironbow',
  xp: 0,
  lastDailyClaim: null,
  dailyStreak: 0,
};

export const DAILY_REWARDS: Array<{ day: number; coins: number; skulls: number; label: string }> = [
  { day: 1, coins: 80, skulls: 2, label: 'Scout Ration' },
  { day: 2, coins: 120, skulls: 3, label: 'Quiver Cache' },
  { day: 3, coins: 160, skulls: 4, label: 'Silver Pouch' },
  { day: 4, coins: 210, skulls: 5, label: 'Ranger Tribute' },
  { day: 5, coins: 260, skulls: 6, label: 'War Chest' },
  { day: 6, coins: 340, skulls: 8, label: 'Royal Bounty' },
  { day: 7, coins: 500, skulls: 14, label: 'Dragon Hoard' },
];

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeLevelFromXp(totalXp: number): { level: number; currentXp: number; nextXp: number } {
  let level = 1;
  let rem = Math.max(0, Math.floor(totalXp));
  let req = 120;
  while (rem >= req) {
    rem -= req;
    level++;
    req = Math.round(120 * Math.pow(1.28, level - 1));
  }
  return { level, currentXp: rem, nextXp: req };
}

function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const unlockedArrows = Array.isArray(parsed.unlockedArrows) && parsed.unlockedArrows.length > 0
      ? Array.from(new Set([ArrowType.NORMAL, ...STARTER_EXPANSION_WEAPONS, ...parsed.unlockedArrows]))
      : [...DEFAULT_SAVE.unlockedArrows];
    const completedLevels = parsed.completedLevels ?? {};
    let unlockedLevel = typeof parsed.unlockedLevel === 'number' ? parsed.unlockedLevel : 1;
    // Automatically preserve & advance sequential unlocks across expansion updates
    for (let lv = 10; lv < LEVELS.length; lv++) {
      if (completedLevels[lv] && unlockedLevel < lv + 1) unlockedLevel = lv + 1;
    }

    const mergedAmmo: Record<ArrowType, number> = { ...DEFAULT_SAVE.ammo, ...(parsed.ammo ?? {}) };
    for (const wt of STARTER_EXPANSION_WEAPONS) {
      if (typeof parsed.ammo?.[wt] !== 'number') {
        mergedAmmo[wt] = DEFAULT_SAVE.ammo[wt];
      }
    }

    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      unlockedLevel: Math.min(LEVELS.length, Math.max(1, unlockedLevel)),
      skulls: typeof parsed.skulls === 'number' ? parsed.skulls : DEFAULT_SAVE.skulls,
      showTrajectory: typeof parsed.showTrajectory === 'boolean' ? parsed.showTrajectory : true,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : DEFAULT_SAVE.sfxVolume,
      musicVolume: typeof parsed.musicVolume === 'number' ? parsed.musicVolume : DEFAULT_SAVE.musicVolume,
      graphicsQuality:
        parsed.graphicsQuality === 'low' || parsed.graphicsQuality === 'medium' || parsed.graphicsQuality === 'high'
          ? parsed.graphicsQuality
          : DEFAULT_SAVE.graphicsQuality,
      cameraSensitivity: typeof parsed.cameraSensitivity === 'number' ? parsed.cameraSensitivity : 1.0,
      controlSensitivity: typeof parsed.controlSensitivity === 'number' ? parsed.controlSensitivity : 1.0,
      mobileControlsMode:
        parsed.mobileControlsMode === 'auto' || parsed.mobileControlsMode === 'always' || parsed.mobileControlsMode === 'off'
          ? parsed.mobileControlsMode
          : 'auto',
      showDamageNumbers: typeof parsed.showDamageNumbers === 'boolean' ? parsed.showDamageNumbers : true,
      cameraShakeEnabled: typeof parsed.cameraShakeEnabled === 'boolean' ? parsed.cameraShakeEnabled : true,
      mobileButtonScale:
        typeof parsed.mobileButtonScale === 'number'
          ? Math.max(0.85, Math.min(1.25, parsed.mobileButtonScale))
          : 1.0,
      uiScale:
        typeof parsed.uiScale === 'number'
          ? Math.max(0.9, Math.min(1.15, parsed.uiScale))
          : 1.0,
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName.trim().slice(0, 18) : 'Ironbow',
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      lastDailyClaim: typeof parsed.lastDailyClaim === 'string' ? parsed.lastDailyClaim : null,
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      unlockedArrows,
      unlockedTitles: Array.isArray(parsed.unlockedTitles) ? parsed.unlockedTitles : [],
      selectedTitle: typeof parsed.selectedTitle === 'string' ? parsed.selectedTitle : null,
      unlockedSkins:
        Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
          ? Array.from(new Set<PlayerSkinId>(['classic', ...parsed.unlockedSkins]))
          : ['classic'],
      selectedSkin: typeof parsed.selectedSkin === 'string' ? parsed.selectedSkin : 'classic',
      rewardedLevels: Array.isArray(parsed.rewardedLevels)
        ? parsed.rewardedLevels
        : Object.keys(completedLevels).map((k) => Number(k)).filter((n) => Number.isFinite(n)),
      rewardedWorlds: Array.isArray(parsed.rewardedWorlds) ? parsed.rewardedWorlds : [],
      upgrades: { ...DEFAULT_SAVE.upgrades, ...(parsed.upgrades ?? {}) },
      ammo: mergedAmmo,
      completedLevels,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function getUpgradeCost(level: number): number {
  return Math.round(70 * Math.pow(1.65, level));
}

export class RagdollArchersEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: GameSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private textures: ProceduralTextureSet;
  private sound = new SoundEngine();
  private particles = new ParticleSystem();
  private isSoftwareGl: boolean;

  private env: BuiltEnvironment | null = null;
  private player: PlayerHero | null = null;
  private enemies: EnemyAI[] = [];
  private arrows: Projectile[] = [];
  private trajectoryLine: THREE.Line;
  private trajectoryPositions: Float32Array;
  private readonly trajectorySteps = 26;

  private saveData: SaveData;
  private currentLevel: LevelDef = LEVELS[0];
  private activePlatforms: PlatformDef[] = [];
  private platformBasePos: Array<{ x: number; y: number }> = [];
  private activeShields: Array<{ x: number; y: number; width: number; height: number; hp: number; maxHp: number; alive: boolean; mesh: THREE.Group }> = [];
  private activeTraps: Array<{ x: number; y: number; baseX: number; baseY: number; axis: 'x' | 'y'; range: number; speed: number; radius: number; phase: number; kind?: 'blade' | 'fire_orb' | 'spike' | 'electric' | 'laser' | 'dark_magic'; mesh: THREE.Group }> = [];
  private activeVents: Array<{ platformIndex: number; mesh: THREE.Mesh; timer: number; warning: boolean }> = [];
  private fallingHazards: Array<{ x: number; y: number; vy: number; radius: number; mesh: THREE.Mesh }> = [];
  private flyingApples: FlyingApple[] = [];
  private flyingEnergies: FloatingEnergy[] = [];
  private energySpawnTimer = 2.4;
  private rainStormTimer = 0;
  private rainFxAccum = 0;
  private pendingChainBlasts: Array<{ x: number; y: number; timer: number; radius: number; damage: number }> = [];
  private appleSpawnTimer = 6.5;
  private fallingSpawnTimer = 2.6;
  private hazardHitCooldown = 0;
  private boulderGeo = new THREE.DodecahedronGeometry(0.68, 0);
  private boulderMat = new THREE.MeshStandardMaterial({ color: 0x6f685f, roughness: 0.9, flatShading: true });
  private appleBodyGeo = new THREE.SphereGeometry(0.42, 12, 10);
  private appleStemGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.24, 5);
  private appleLeafGeo = new THREE.BoxGeometry(0.24, 0.05, 0.14);
  private appleHaloGeo = new THREE.RingGeometry(0.5, 0.64, 18);
  private phase: GamePhase = GamePhase.MENU;

  // Match telemetry
  private score = 0;
  private levelCoinsEarned = 0;
  private levelSkullsEarned = 0;
  private newlyUnlockedArrow: ArrowType | null = null;
  private newlyUnlockedArrows: ArrowType[] = [];
  private newlyUnlockedTitle: string | null = null;
  private newlyUnlockedSkin: PlayerSkinId | null = null;
  private newlyCompletedWorldName: string | null = null;
  private isFirstClear = true;
  private victoryDoubleClaimed = false;
  private reviveUsedThisLevel = false;
  private adPaused = false;
  private currentWaveIndex = 0;
  private waveTransitionTimer = 0;
  private activeWindForce = 0;
  private activeGravityScale = 1;
  private baseLavaY = -7.8;
  private lightningTimer = 3.8;
  private slowMoTimer = 0;
  private critFlashKey = 0;
  private lightningFlashKey = 0;
  private victoryCelebrationTimer = 0;
  private ultimateCharge = 0;
  private headshots = 0;
  private arrowsFired = 0;
  private arrowsHit = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private hitStopTimer = 0;
  private shakeIntensity = 0;
  private hitFlashKey = 0;
  private floatingDamages: Array<{ data: FloatingDamage; life: number }> = [];
  private nextDamageId = 1;
  private noticeText: string | null = null;
  private noticeTimer = 0;
  private starsEarned = 0;
  private poisonClouds: Array<{ x: number; y: number; life: number; tickTimer: number; owner?: 'player' | 'enemy' }> = [];
  private rapidFireTimer = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private mobileMove = 0;
  private mobileDown = false;
  private mobileJumpBuffer = 0;
  private pointerWorld = new THREE.Vector3(6, 2, 0);
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private activePointerId: number | null = null;
  private spawnGraceTimer = 0;

  // Camera smoothing
  private camPos = new THREE.Vector3(0, 5.2, 24);
  private camLook = new THREE.Vector3(0, 1.8, 0);
  private orbitAngle = 0;

  // Loop
  private frameId = 0;
  private clock = new THREE.Clock();
  private accumulator = 0;
  private elapsed = 0;
  private lastSnapPush = 0;
  private disposed = false;

  // Reusable math objects (zero GC in loop)
  private _vec3 = new THREE.Vector3();
  private _proj = new THREE.Vector3();

  constructor(container: HTMLElement, onSnapshot: (snap: GameSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.saveData = loadSaveData();
    this.sound.setMuted(this.saveData.muted);
    this.sound.setSfxVolume(this.saveData.sfxVolume);
    this.sound.setMusicVolume(this.saveData.musicVolume);

    // Software WebGL guard per Three.js skill directive
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.saveData.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.applyGraphicsQualityToRenderer();
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.5,
      260
    );
    this.camera.position.copy(this.camPos);

    // Studio RoomEnvironment reflections on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting rig (warm directional sun + cool hemisphere fill + subtle rim light)
    this.hemiLight = new THREE.HemisphereLight(0xa8d5ff, 0x5c4732, 1.0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d1, 2.3);
    this.sunLight.position.set(14, 24, 16);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 70;
    this.sunLight.shadow.camera.left = -22;
    this.sunLight.shadow.camera.right = 22;
    this.sunLight.shadow.camera.top = 18;
    this.sunLight.shadow.camera.bottom = -12;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);

    const rimLight = new THREE.DirectionalLight(0xbcd9ff, 0.55);
    rimLight.position.set(-16, 12, -14);
    this.scene.add(rimLight);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.scene.add(this.particles.group);

    // Trajectory prediction arc (dashed glowing line visible while drawing bow)
    this.trajectoryPositions = new Float32Array(this.trajectorySteps * 3);
    const trajGeo = new THREE.BufferGeometry();
    trajGeo.setAttribute('position', new THREE.BufferAttribute(this.trajectoryPositions, 3));
    const trajMat = new THREE.LineDashedMaterial({
      color: 0xffd76e,
      dashSize: 0.35,
      gapSize: 0.25,
      transparent: true,
      opacity: 0.9,
    });
    this.trajectoryLine = new THREE.Line(trajGeo, trajMat);
    this.trajectoryLine.visible = false;
    this.trajectoryLine.frustumCulled = false;
    this.scene.add(this.trajectoryLine);

    // Load Level 1 live behind the title menu!
    this.loadLevel(1, GamePhase.MENU);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private persistSave(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
    } catch {
      // ignore storage quota errors
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pagehide', this.handlePageHide);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  private handleWindowBlur = () => {
    this.keys = {};
    this.mobileMove = 0;
    this.mobileDown = false;
    this.mobileJumpBuffer = 0;
    this.activePointerId = null;
    if (this.player) {
      this.player.isDrawing = false;
      this.player.drawCharge = 0;
    }
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.handleWindowBlur();
      this.sound.setBackgroundPaused(true);
      if (this.phase === GamePhase.PLAYING) {
        this.setPhase(GamePhase.PAUSED);
      }
    } else {
      this.sound.setBackgroundPaused(false);
    }
  };

  private handlePageHide = () => {
    this.handleWindowBlur();
    this.sound.setBackgroundPaused(true);
    this.persistSave();
  };

  public handleBackAction(): boolean {
    if (this.phase === GamePhase.PLAYING) {
      this.setPhase(GamePhase.PAUSED);
      return true;
    }
    if (this.phase === GamePhase.PAUSED) {
      this.setPhase(GamePhase.PLAYING);
      return true;
    }
    if (
      this.phase === GamePhase.LEVEL_SELECT ||
      this.phase === GamePhase.ARMORY ||
      this.phase === GamePhase.UPGRADES ||
      this.phase === GamePhase.DAILY_REWARDS ||
      this.phase === GamePhase.SETTINGS
    ) {
      this.setPhase(GamePhase.MENU);
      return true;
    }
    return false;
  }

  private handleContextMenu = (e: MouseEvent) => e.preventDefault();
  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };
  private handleContextRestored = () => {
    if (!this.disposed) this.tick();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.sound.unlock();
    this.keys[e.code] = true;

    if (e.code === 'Escape') {
      if (this.phase === GamePhase.PLAYING || this.phase === GamePhase.PAUSED) {
        this.setPhase(this.phase === GamePhase.PLAYING ? GamePhase.PAUSED : GamePhase.PLAYING);
        return;
      }
      if (
        this.phase === GamePhase.LEVEL_SELECT ||
        this.phase === GamePhase.ARMORY ||
        this.phase === GamePhase.UPGRADES ||
        this.phase === GamePhase.DAILY_REWARDS ||
        this.phase === GamePhase.SETTINGS
      ) {
        this.setPhase(GamePhase.MENU);
        return;
      }
    }

    if (this.phase !== GamePhase.PLAYING || !this.player) return;

    if (e.code === 'KeyQ') {
      this.player.cycleArrow(-1, this.saveData.ammo, this.saveData.unlockedArrows);
      this.sound.playSelect();
      this.pushSnapshot(true);
    } else if (e.code === 'KeyE') {
      this.player.cycleArrow(1, this.saveData.ammo, this.saveData.unlockedArrows);
      this.sound.playSelect();
      this.pushSnapshot(true);
    } else if (e.code === 'KeyR') {
      // Cancel / reset bow draw
      this.player.isDrawing = false;
      this.player.drawCharge = 0;
      this.trajectoryLine.visible = false;
      this.showNotice('Bow reset');
    } else if (e.code === 'Digit1') this.selectArrow(ARROW_ORDER[0]);
    else if (e.code === 'Digit2') this.selectArrow(ARROW_ORDER[1]);
    else if (e.code === 'Digit3') this.selectArrow(ARROW_ORDER[2]);
    else if (e.code === 'Digit4') this.selectArrow(ARROW_ORDER[3]);
    else if (e.code === 'Digit5') this.selectArrow(ARROW_ORDER[4]);
    else if (e.code === 'Digit6') this.selectArrow(ARROW_ORDER[5]);
    else if (e.code === 'Digit7') this.selectArrow(ARROW_ORDER[6]);
    else if (e.code === 'Digit8') this.selectArrow(ARROW_ORDER[7]);
    else if (e.code === 'Digit9') this.selectArrow(ARROW_ORDER[8]);
    else if (e.code === 'Digit0') this.selectArrow(ARROW_ORDER[9]);
    else if (e.code === 'Minus') this.selectArrow(ARROW_ORDER[10]);
    else if (e.code === 'Equal') this.selectArrow(ARROW_ORDER[11]);
    else if (e.code === 'KeyB') this.selectArrow(ARROW_ORDER[12]);
    else if (e.code === 'KeyN' && ARROW_ORDER[13]) this.selectArrow(ARROW_ORDER[13]);
    else if (e.code === 'KeyU') this.triggerUltimateAttack();
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private updatePointerWorld(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.raycaster.ray.intersectPlane(AIM_PLANE, this.pointerWorld);
    if (this.player && this.saveData.controlSensitivity !== 1.0) {
      const bow = this.player.body.getBowOrigin();
      const s = this.saveData.controlSensitivity;
      this.pointerWorld.x = bow.x + (this.pointerWorld.x - bow.x) * s;
      this.pointerWorld.y = bow.y + (this.pointerWorld.y - bow.y) * s;
    }
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.sound.unlock();
    if (this.phase !== GamePhase.PLAYING || !this.player || this.player.body.isRagdoll) return;

    this.activePointerId = e.pointerId;
    this.updatePointerWorld(e.clientX, e.clientY);
    this.player.isDrawing = true;
    this.player.drawCharge = Math.max(this.player.drawCharge, 0.14);
    this.sound.playBowDraw(0.2);
  };

  private aimForwardAtNearestEnemy(): void {
    if (!this.player) return;
    const bow = this.player.body.getBowOrigin();
    const target = this.enemies.find((e) => e.alive);
    if (target) {
      const tc = target.body.getCenterPosition();
      const tx = Math.max(bow.x + 2.5, tc.x);
      const dist = Math.abs(tx - bow.x);
      this.pointerWorld.set(tx, tc.y + dist * 0.1 + 0.35, 0);
    } else {
      this.pointerWorld.set(bow.x + 10, bow.y + 1.4, 0);
    }
    this.player.aimAngle = Math.atan2(this.pointerWorld.y - bow.y, this.pointerWorld.x - bow.x);
    this.player.body.aimAngle = this.player.aimAngle;
    this.player.body.facing = 1;
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (this.phase !== GamePhase.PLAYING) return;
    // Ignore touch drags unless actively aiming on the 3D battle canvas
    if (e.pointerType === 'touch') {
      if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;
    } else {
      // On mouse, ignore UI buttons/controls unless actively dragging a drawn bow
      if (this.activePointerId !== null) {
        if (e.pointerId !== this.activePointerId) return;
      } else if (e.target !== this.renderer.domElement) {
        return;
      }
    }
    this.updatePointerWorld(e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    if (this.phase !== GamePhase.PLAYING || !this.player) return;

    if (this.player.isDrawing) {
      this.firePlayerArrow();
    }
  };

  // ================= PUBLIC API FOR UI =================

  public startLevel(levelId: number): void {
    this.sound.unlock();
    this.sound.playSelect();
    this.loadLevel(levelId, GamePhase.PLAYING);
  }

  public restartLevel(): void {
    this.sound.unlock();
    this.sound.playSelect();
    this.loadLevel(this.currentLevel.id, GamePhase.PLAYING);
  }

  public nextLevel(): void {
    const nextId = Math.min(LEVELS.length, this.currentLevel.id + 1);
    this.startLevel(nextId);
  }

  public setAdPaused(paused: boolean): void {
    this.adPaused = paused;
    this.sound.setAdPaused(paused);
    if (paused) {
      this.activePointerId = null;
      this.mobileMove = 0;
      this.mobileDown = false;
      this.mobileJumpBuffer = 0;
      if (this.player) {
        this.player.isDrawing = false;
        this.player.drawCharge = 0;
      }
      this.trajectoryLine.visible = false;
    }
  }

  public doubleVictoryReward(): void {
    if (this.phase !== GamePhase.VICTORY || this.victoryDoubleClaimed) return;
    const bonusCoins = Math.max(50, this.levelCoinsEarned);
    const bonusSkulls = Math.max(1, this.levelSkullsEarned);
    this.victoryDoubleClaimed = true;
    this.levelCoinsEarned += bonusCoins;
    this.levelSkullsEarned += bonusSkulls;
    this.saveData.coins += bonusCoins;
    this.saveData.skulls += bonusSkulls;
    this.sound.playArrowUnlock();
    this.showNotice(`2× Reward! +${bonusCoins}g · +${bonusSkulls} Skulls`);
    this.persistSave();
    this.pushSnapshot(true);
  }

  public revivePlayer(): void {
    if (this.phase !== GamePhase.DEFEAT || this.reviveUsedThisLevel || !this.player) return;
    this.reviveUsedThisLevel = true;
    const sx = this.currentLevel.playerSpawn.x;
    const sy = this.currentLevel.playerSpawn.y;
    const keepPos = !this.player.body.fellOutOfWorld;
    const rx = keepPos ? this.player.body.rootX : sx;
    const ry = keepPos ? Math.max(sy, this.player.body.rootY) : sy;
    this.player.body.reset(rx, ry, 1);
    this.player.hp = this.player.maxHp;
    this.player.stamina = this.player.maxStamina;
    this.player.burnTimer = 0;
    this.player.poisonTimer = 0;
    this.player.freezeTimer = 0;
    this.player.shieldTimer = 3.5;
    this.player.isDrawing = false;
    this.player.drawCharge = 0;
    this.player.visual.setBowArrowType(this.player.selectedArrow);
    this.aimForwardAtNearestEnemy();
    this.phase = GamePhase.PLAYING;
    this.sound.playArrowUnlock();
    this.showNotice('Revived! 3.5s Shield Active');
    this.pushSnapshot(true);
  }

  public grantBonusAdReward(coins: number, skulls: number, label: string): void {
    this.sound.unlock();
    this.saveData.coins += coins;
    this.saveData.skulls += skulls;
    this.sound.playArrowUnlock();
    this.showNotice(label);
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setPhase(phase: GamePhase): void {
    this.sound.unlock();
    this.sound.playSelect();
    this.phase = phase;
    if (phase !== GamePhase.PLAYING) {
      this.activePointerId = null;
      this.mobileMove = 0;
      this.mobileDown = false;
      this.mobileJumpBuffer = 0;
      if (this.player) {
        this.player.isDrawing = false;
        this.player.drawCharge = 0;
      }
      this.trajectoryLine.visible = false;
      this.sound.setBossMusicMode('normal');
    } else {
      this.syncBossMusicMode();
    }
    this.pushSnapshot(true);
  }

  public selectArrow(type: ArrowType): void {
    if (!this.player) return;
    const spec = ARROW_SPECS[type];
    if (!spec.infinite && !this.saveData.unlockedArrows.includes(type)) {
      this.showNotice(`Locked · Clear Stage ${spec.unlockLevel} or unlock with Skulls`);
      return;
    }
    if (!spec.infinite && (this.saveData.ammo[type] ?? 0) <= 0) {
      this.showNotice(`Out of ${spec.label}s`);
      return;
    }
    this.player.selectArrow(type);
    this.sound.playSelect();
    this.pushSnapshot(true);
  }

  public toggleMute(): void {
    this.saveData.muted = this.sound.toggleMute();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public toggleTrajectory(): void {
    this.sound.unlock();
    this.saveData.showTrajectory = !this.saveData.showTrajectory;
    if (!this.saveData.showTrajectory) this.trajectoryLine.visible = false;
    this.sound.playSelect();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public resetProgress(): void {
    this.sound.unlock();
    this.saveData = structuredClone(DEFAULT_SAVE);
    this.sound.setMuted(this.saveData.muted);
    this.sound.setSfxVolume(this.saveData.sfxVolume);
    this.sound.setMusicVolume(this.saveData.musicVolume);
    this.applyGraphicsQualityToRenderer();
    if (this.player) {
      this.player.selectArrow(ArrowType.NORMAL);
    }
    this.persistSave();
    this.loadLevel(1, GamePhase.MENU);
    this.showNotice('Progress reset');
    this.pushSnapshot(true);
  }

  private applyGraphicsQualityToRenderer(): void {
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const q = this.saveData.graphicsQuality;
    const dpr = q === 'low' ? 1 : q === 'medium' ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dpr);
    const shadows = q !== 'low';
    this.renderer.shadowMap.enabled = shadows;
    if (this.sunLight) this.sunLight.castShadow = shadows;
    this.particles.setQualityScale(q === 'low' ? 0.55 : q === 'medium' ? 0.8 : 1.0);
  }

  public setSfxVolume(v: number): void {
    this.sound.unlock();
    this.saveData.sfxVolume = Math.max(0, Math.min(1, v));
    this.sound.setSfxVolume(this.saveData.sfxVolume);
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setMusicVolume(v: number): void {
    this.sound.unlock();
    this.saveData.musicVolume = Math.max(0, Math.min(1, v));
    this.sound.setMusicVolume(this.saveData.musicVolume);
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setGraphicsQuality(q: GraphicsQuality): void {
    this.sound.unlock();
    this.saveData.graphicsQuality = q;
    this.applyGraphicsQualityToRenderer();
    this.sound.playSelect();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setCameraSensitivity(v: number): void {
    this.saveData.cameraSensitivity = Math.max(0.5, Math.min(1.8, v));
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setControlSensitivity(v: number): void {
    this.saveData.controlSensitivity = Math.max(0.6, Math.min(1.8, v));
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setMobileControlsMode(mode: MobileControlsMode): void {
    this.sound.unlock();
    this.saveData.mobileControlsMode = mode;
    this.sound.playSelect();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public toggleDamageNumbers(): void {
    this.sound.unlock();
    const current = this.saveData.showDamageNumbers ?? true;
    this.saveData.showDamageNumbers = !current;
    if (!this.saveData.showDamageNumbers) this.floatingDamages = [];
    this.sound.playSelect();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public toggleCameraShake(): void {
    this.sound.unlock();
    const current = this.saveData.cameraShakeEnabled ?? true;
    this.saveData.cameraShakeEnabled = !current;
    if (!this.saveData.cameraShakeEnabled) this.shakeIntensity = 0;
    this.sound.playSelect();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setMobileButtonScale(scale: number): void {
    this.saveData.mobileButtonScale = Math.max(0.85, Math.min(1.25, scale));
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setUiScale(scale: number): void {
    this.saveData.uiScale = Math.max(0.9, Math.min(1.15, scale));
    this.persistSave();
    this.pushSnapshot(true);
  }

  public restoreDefaultSettings(): void {
    this.sound.unlock();
    this.saveData.muted = false;
    this.saveData.sfxVolume = DEFAULT_SAVE.sfxVolume;
    this.saveData.musicVolume = DEFAULT_SAVE.musicVolume;
    this.saveData.graphicsQuality = DEFAULT_SAVE.graphicsQuality;
    this.saveData.cameraSensitivity = DEFAULT_SAVE.cameraSensitivity;
    this.saveData.controlSensitivity = DEFAULT_SAVE.controlSensitivity;
    this.saveData.mobileControlsMode = DEFAULT_SAVE.mobileControlsMode;
    this.saveData.showTrajectory = true;
    this.saveData.showDamageNumbers = true;
    this.saveData.cameraShakeEnabled = true;
    this.saveData.mobileButtonScale = 1.0;
    this.saveData.uiScale = 1.0;
    this.sound.setMuted(false);
    this.sound.setSfxVolume(DEFAULT_SAVE.sfxVolume);
    this.sound.setMusicVolume(DEFAULT_SAVE.musicVolume);
    this.applyGraphicsQualityToRenderer();
    this.sound.playSelect();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public setPlayerName(name: string): void {
    const clean = name.trim().slice(0, 18);
    if (!clean) return;
    this.saveData.playerName = clean;
    this.persistSave();
    this.pushSnapshot(true);
  }

  public claimDailyReward(): void {
    this.sound.unlock();
    const today = todayKey();
    if (this.saveData.lastDailyClaim === today) return;
    const nextStreak = this.saveData.dailyStreak >= DAILY_REWARDS.length ? 1 : this.saveData.dailyStreak + 1;
    const reward = DAILY_REWARDS[nextStreak - 1];
    this.saveData.lastDailyClaim = today;
    this.saveData.dailyStreak = nextStreak;
    this.saveData.coins += reward.coins;
    this.saveData.skulls += reward.skulls;
    this.saveData.xp += 45;
    this.sound.playArrowUnlock();
    this.showNotice(`Claimed Day ${nextStreak}: +${reward.coins}g · +${reward.skulls} Skulls`);
    this.persistSave();
    this.pushSnapshot(true);
  }

  public triggerQuickShoot(): void {
    this.sound.unlock();
    if (this.phase !== GamePhase.PLAYING || !this.player || this.player.body.isRagdoll) return;
    // Aim at the nearest living enemy if no manual drag is active
    const target = this.enemies.find((e) => e.alive);
    if (target) {
      const tc = target.body.getCenterPosition();
      const bow = this.player.body.getBowOrigin();
      const dx = tc.x - bow.x;
      const dy = tc.y + 0.25 - bow.y;
      const speed = this.player.shootingPower * 0.92 * ARROW_SPECS[this.player.selectedArrow].speedMultiplier;
      const g = Math.abs(GRAVITY * ARROW_SPECS[this.player.selectedArrow].gravityMultiplier);
      const absX = Math.max(0.5, Math.abs(dx));
      const v2 = speed * speed;
      const disc = v2 * v2 - g * (g * absX * absX + 2 * dy * v2);
      const elev = disc >= 0 ? Math.atan((v2 - Math.sqrt(disc)) / (g * absX)) : 0.65;
      const ang = dx >= 0 ? elev : Math.PI - elev;
      this.pointerWorld.set(tc.x, tc.y + Math.abs(dx) * 0.14 + 0.3, 0);
      this.player.aimAngle = ang;
    }
    this.player.body.aimAngle = this.player.aimAngle;
    this.player.body.facing = Math.cos(this.player.aimAngle) >= 0 ? 1 : -1;
    // Snap bow hand toward target aim immediately so quick-fire visibly shoots from the aimed bow
    const sh = this.player.body.nodes[1];
    const lh = this.player.body.nodes[5];
    const reach = 0.72 * this.player.body.scale;
    lh.x = sh.x + Math.cos(this.player.aimAngle) * reach;
    lh.y = sh.y + 0.08 * this.player.body.scale + Math.sin(this.player.aimAngle) * reach;
    lh.px = lh.x;
    lh.py = lh.y;
    this.player.isDrawing = true;
    this.player.drawCharge = Math.max(this.player.drawCharge, 0.85);
    this.firePlayerArrow();
  }

  public cycleSpecialArrow(): void {
    this.sound.unlock();
    if (!this.player) return;
    this.player.cycleArrow(1, this.saveData.ammo, this.saveData.unlockedArrows);
    this.sound.playSelect();
    this.pushSnapshot(true);
  }

  public triggerUltimateAttack(): void {
    this.sound.unlock();
    if (this.phase !== GamePhase.PLAYING || !this.player || this.player.body.isRagdoll) return;
    if (this.ultimateCharge < 100) return;

    this.ultimateCharge = 0;
    const living = this.enemies.filter((en) => en.alive);
    const origin = this.player.body.getBowTipOrigin(this.player.aimAngle);
    const ultType =
      this.saveData.unlockedArrows.includes(ArrowType.INFINITY_GOD)
        ? ArrowType.INFINITY_GOD
        : this.saveData.unlockedArrows.includes(ArrowType.ULTIMATE_DRAGON)
          ? ArrowType.ULTIMATE_DRAGON
          : ArrowType.GOD;
    const volleyCount = 7;

    this.sound.playBossRoar();
    this.sound.playElectric();
    this.slowMoTimer = Math.max(this.slowMoTimer, 0.55);
    this.critFlashKey++;
    this.lightningFlashKey++;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.85);
    this.particles.spawnShockwaveRing(origin.x, origin.y, 0, 5.5, 0xffd700, 0.45);
    this.particles.spawnBurst(origin.x, origin.y, 0, 0xffd700, 26, 9, 0.2, -3, 0.7);
    this.showNotice('★ ULTIMATE BARRAGE UNLEASHED! ★');

    for (let k = 0; k < volleyCount; k++) {
      let ang = -0.35 + (k / (volleyCount - 1)) * 0.9;
      let startX = origin.x + (k - 3) * 0.45;
      let startY = origin.y + 4.8 + Math.abs(k - 3) * 0.6;
      if (living.length > 0) {
        const target = living[k % living.length];
        const tc = target.body.getCenterPosition();
        const dx = tc.x - startX;
        const dy = tc.y - startY;
        ang = Math.atan2(dy, dx);
        this.particles.spawnLightningBolt(startX, startY + 2.4, startX, startY, 0xffd700);
      }
      const speed = 34 + (k % 2) * 3;
      const baseDmg = this.player.baseDamage * 2.1;
      this.spawnProjectile(
        startX,
        startY,
        Math.cos(ang) * speed,
        Math.sin(ang) * speed,
        'player',
        ultType,
        baseDmg,
        24
      );
    }
    this.pushSnapshot(true);
  }

  public setMobileMove(dir: number): void {
    this.mobileMove = Math.max(-1, Math.min(1, dir));
  }

  public setMobileDown(active: boolean): void {
    this.mobileDown = active;
  }

  public triggerMobileJump(): void {
    this.sound.unlock();
    this.mobileDown = false;
    this.mobileJumpBuffer = 0.24;
  }

  public buyUpgrade(key: keyof UpgradeState): void {
    this.sound.unlock();
    const level = this.saveData.upgrades[key];
    if (level >= 14) return;
    const cost = getUpgradeCost(level);
    if (this.saveData.coins < cost) return;
    this.saveData.coins -= cost;
    this.saveData.upgrades[key] = level + 1;
    this.player?.applyUpgrades(this.saveData.upgrades);
    if (key === 'capacityLevel') {
      // Bonus refill for unlocked special arrows when expanding quiver capacity
      for (const t of this.saveData.unlockedArrows) {
        if (!ARROW_SPECS[t].infinite) {
          this.saveData.ammo[t] = Math.min(this.player?.maxArrowCapacity ?? 40, (this.saveData.ammo[t] ?? 0) + 2);
        }
      }
    }
    this.sound.playCoin();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public buyArrowBundle(type: ArrowType): void {
    this.sound.unlock();
    const spec = ARROW_SPECS[type];
    if (spec.infinite || !this.saveData.unlockedArrows.includes(type) || this.saveData.coins < spec.costCoins) return;
    const maxCap = this.player?.maxArrowCapacity ?? (15 + this.saveData.upgrades.capacityLevel * 6);
    if ((this.saveData.ammo[type] ?? 0) >= maxCap) {
      this.showNotice(`Quiver full (${maxCap} max)`);
      this.pushSnapshot(true);
      return;
    }
    this.saveData.coins -= spec.costCoins;
    this.saveData.ammo[type] = Math.min(maxCap, (this.saveData.ammo[type] ?? 0) + 5);
    this.sound.playCoin();
    this.persistSave();
    this.pushSnapshot(true);
  }

  public buyArrowWithSkulls(type: ArrowType): void {
    this.sound.unlock();
    const spec = ARROW_SPECS[type];
    if (spec.infinite || this.saveData.skulls < (this.saveData.unlockedArrows.includes(type) ? spec.costSkulls : spec.unlockSkulls)) {
      return;
    }
    const maxCap = this.player?.maxArrowCapacity ?? (15 + this.saveData.upgrades.capacityLevel * 6);
    if (!this.saveData.unlockedArrows.includes(type)) {
      this.saveData.skulls -= spec.unlockSkulls;
      this.saveData.unlockedArrows.push(type);
      this.saveData.ammo[type] = Math.min(maxCap, (this.saveData.ammo[type] ?? 0) + 5);
      this.sound.playArrowUnlock();
      this.showNotice(`${spec.label} unlocked!`);
    } else {
      if ((this.saveData.ammo[type] ?? 0) >= maxCap) {
        this.showNotice(`Quiver full (${maxCap} max)`);
        this.pushSnapshot(true);
        return;
      }
      this.saveData.skulls -= spec.costSkulls;
      this.saveData.ammo[type] = Math.min(maxCap, (this.saveData.ammo[type] ?? 0) + 8);
      this.sound.playCoin();
    }
    this.persistSave();
    this.pushSnapshot(true);
  }

  public selectSkin(skinId: PlayerSkinId): void {
    const owned = this.saveData.unlockedSkins ?? ['classic'];
    if (!owned.includes(skinId)) return;
    this.saveData.selectedSkin = skinId;
    if (this.player) {
      this.player.applySkin(getSkinSpec(skinId));
    }
    this.sound.playCoin();
    this.persistSave();
    this.pushSnapshot(true);
  }

  // ================= LEVEL LOADING =================

  private disposeObject3D(root: THREE.Object3D): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) geos.add(mesh.geometry);
        const m = mesh.material;
        if (Array.isArray(m)) m.forEach((mm) => mats.add(mm));
        else if (m) mats.add(m);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }

  private clearArrows(): void {
    for (const a of this.arrows) {
      a.mesh.parent?.remove(a.mesh);
      this.disposeObject3D(a.mesh);
    }
    this.arrows = [];
  }

  private loadLevel(levelId: number, targetPhase: GamePhase): void {
    const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
    this.currentLevel = level;
    this.phase = targetPhase;

    // Dispose old environment
    if (this.env) {
      this.scene.remove(this.env.group);
      this.env.dispose();
    }
    this.clearArrows();
    this.particles.clearBursts();

    for (const en of this.enemies) {
      this.scene.remove(en.visual.group);
      en.dispose();
    }
    this.enemies = [];

    // Lighting & Fog matching biome
    this.scene.fog = new THREE.Fog(level.fogColor, level.fogNear, level.fogFar);
    this.scene.background = new THREE.Color(level.fogColor);
    this.sunLight.color.set(level.sunColor);
    this.sunLight.intensity = level.sunIntensity;
    this.sunLight.position.set(...level.sunPos);
    this.hemiLight.color.set(level.hemiSky);
    this.hemiLight.groundColor.set(level.hemiGround);
    this.hemiLight.intensity = level.hemiIntensity;

    // Clear previous falling hazards & flying apples
    for (const h of this.fallingHazards) this.scene.remove(h.mesh);
    this.fallingHazards = [];
    this.clearApples();
    this.clearEnergies();
    this.pendingChainBlasts = [];
    this.rainStormTimer = 0;
    this.energySpawnTimer = 2.2;
    this.appleSpawnTimer = 5.5;
    this.fallingSpawnTimer = 2.6;
    this.hazardHitCooldown = 0;

    // Clone platforms so moving platforms never mutate static level definitions
    this.activePlatforms = level.platforms.map((p) => ({
      ...p,
      move: p.move ? { ...p.move } : undefined,
    }));
    this.platformBasePos = this.activePlatforms.map((p) => ({ x: p.x, y: p.y }));

    // Build 3D arena
    this.env = buildArenaEnvironment(level, this.textures);
    this.scene.add(this.env.group);
    this.particles.setupAmbient(level.ambientParticles ?? null);
    this.activeWindForce = level.windForce ?? 0;
    this.activeGravityScale = level.gravityScale ?? 1;
    this.baseLavaY = this.env.lavaMesh ? this.env.lavaMesh.position.y : -7.8;

    // Register runtime destructible shields (Castle Defense)
    this.activeShields = (level.shields ?? []).map((s, idx) => ({
      ...s,
      maxHp: s.hp,
      alive: true,
      mesh: this.env!.shieldGroups[idx],
    }));

    // Register runtime moving traps (blades, fire orbs, spikes)
    this.activeTraps = (level.traps ?? []).map((t, idx) => ({
      x: t.x,
      y: t.y,
      baseX: t.x,
      baseY: t.y,
      axis: t.axis,
      range: t.range,
      speed: t.speed,
      radius: t.radius,
      phase: t.phase ?? 0,
      kind: t.kind ?? 'blade',
      mesh: this.env!.trapGroups[idx],
    }));

    // Register volcanic lava vents (Lava Arena)
    this.activeVents = [];
    let ventIdx = 0;
    for (let pi = 0; pi < this.activePlatforms.length; pi++) {
      if (this.activePlatforms[pi].lavaVent && this.env.ventMeshes[ventIdx]) {
        this.activeVents.push({
          platformIndex: pi,
          mesh: this.env.ventMeshes[ventIdx],
          timer: 2.2 + ventIdx * 1.4,
          warning: false,
        });
        ventIdx++;
      }
    }

    // Spawn or reset Player Hero with currently equipped 3D skin
    const skinSpec = getSkinSpec(this.saveData.selectedSkin);
    if (!this.player) {
      this.player = new PlayerHero(
        level.playerSpawn.x,
        level.playerSpawn.y,
        this.textures.contactShadow,
        this.saveData.upgrades,
        skinSpec
      );
      this.scene.add(this.player.visual.group);
    } else {
      this.player.reset(level.playerSpawn.x, level.playerSpawn.y, this.saveData.upgrades);
      this.player.applySkin(skinSpec);
    }
    this.player.body.gravityScale = this.activeGravityScale;

    // Ensure selected arrow is valid, unlocked, and has ammo
    const selSpec = ARROW_SPECS[this.player.selectedArrow];
    if (
      !selSpec.infinite &&
      (!this.saveData.unlockedArrows.includes(this.player.selectedArrow) ||
        (this.saveData.ammo[this.player.selectedArrow] ?? 0) <= 0)
    ) {
      this.player.selectArrow(ArrowType.NORMAL);
    }
    this.activePointerId = null;
    this.keys = {};
    this.mobileMove = 0;
    this.mobileDown = false;
    this.mobileJumpBuffer = 0;
    this.spawnGraceTimer = targetPhase === GamePhase.PLAYING ? 0.55 : 0;

    // Spawn Wave 1 (multi-wave levels) or classic level.enemies (Levels 1-10)
    this.currentWaveIndex = 0;
    this.waveTransitionTimer = 0;
    this.poisonClouds = [];
    this.lightningTimer = 4.2;
    this.slowMoTimer = 0;
    const initialSpawns = level.waves && level.waves.length > 0 ? level.waves[0].enemies : level.enemies;
    for (const eDef of initialSpawns) {
      const en = new EnemyAI(eDef, this.textures.contactShadow);
      en.body.gravityScale = this.activeGravityScale;
      this.enemies.push(en);
      this.scene.add(en.visual.group);
    }

    // Always face right and aim forward toward enemies when battle begins
    this.aimForwardAtNearestEnemy();

    // Reset match metrics
    this.score = 0;
    this.levelCoinsEarned = 0;
    this.levelSkullsEarned = 0;
    this.newlyUnlockedArrow = null;
    this.newlyUnlockedArrows = [];
    this.newlyUnlockedTitle = null;
    this.newlyUnlockedSkin = null;
    this.newlyCompletedWorldName = null;
    this.isFirstClear = true;
    this.victoryDoubleClaimed = false;
    this.reviveUsedThisLevel = false;
    this.victoryCelebrationTimer = 0;
    this.ultimateCharge = 0;
    this.headshots = 0;
    this.arrowsFired = 0;
    this.arrowsHit = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.starsEarned = 0;
    this.floatingDamages = [];
    this.trajectoryLine.visible = false;
    this.shakeIntensity = 0;
    this.hitStopTimer = 0;
    this.orbitAngle = 0;
    this.camPos.set(0, 5.2, 24.5);
    this.camLook.set(0, 1.8, 0);

    if (targetPhase === GamePhase.PLAYING) {
      if (initialSpawns.some((e) => e.type === 'boss')) {
        this.sound.playBossRoar();
      }
      if (level.waves && level.waves.length > 0) {
        this.showNotice(`${level.name} — ${level.waves[0].name}`);
      } else {
        this.showNotice(`${level.name} — ${level.objective}`);
      }
      this.syncBossMusicMode();
    } else {
      this.sound.setBossMusicMode('normal');
    }
    this.pushSnapshot(true);
  }

  private clearApples(): void {
    for (const ap of this.flyingApples) {
      this.scene.remove(ap.mesh);
      ap.mesh.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
          else mat.dispose();
        }
      });
    }
    this.flyingApples = [];
  }

  private spawnFlyingApple(): void {
    const roll = Math.random();
    const type: AppleType = roll < 0.16 ? 'golden' : roll < 0.58 ? 'red' : 'green';
    const bodyColor = type === 'golden' ? 0xffcb3d : type === 'red' ? 0xdc2f2f : 0x56c746;
    const emissive = type === 'golden' ? 0xc27b00 : type === 'red' ? 0x5a0909 : 0x164a0d;

    const group = new THREE.Group();
    const appleMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      emissive,
      emissiveIntensity: type === 'golden' ? 0.85 : 0.35,
      roughness: 0.25,
      metalness: type === 'golden' ? 0.72 : 0.1,
    });
    const body = new THREE.Mesh(this.appleBodyGeo, appleMat);
    body.scale.set(1.06, 0.94, 1.06);
    group.add(body);

    const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c381a, roughness: 0.85 });
    const stem = new THREE.Mesh(this.appleStemGeo, stemMat);
    stem.position.y = 0.42;
    stem.rotation.z = 0.18;
    group.add(stem);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4fb842, roughness: 0.65 });
    const leaf = new THREE.Mesh(this.appleLeafGeo, leafMat);
    leaf.position.set(0.14, 0.48, 0);
    leaf.rotation.z = 0.45;
    group.add(leaf);

    const haloMat = new THREE.MeshBasicMaterial({
      color: bodyColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: type === 'golden' ? 0.68 : 0.38,
    });
    const halo = new THREE.Mesh(this.appleHaloGeo, haloMat);
    group.add(halo);

    const fromLeft = Math.random() > 0.5;
    const x = fromLeft ? -19 : 19;
    const baseY = 3.2 + Math.random() * 4.5;
    const vx = (fromLeft ? 1 : -1) * (2.6 + Math.random() * 1.4);
    group.position.set(x, baseY, 0);
    this.scene.add(group);

    this.flyingApples.push({
      type,
      mesh: group,
      x,
      y: baseY,
      baseY,
      vx,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      radius: 0.72,
    });
  }

  private collectApple(ap: FlyingApple, idx: number): void {
    if (!this.player) return;
    if (ap.type === 'red') {
      const healed = Math.min(this.player.maxHp - this.player.hp, 30);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 30);
      this.spawnDamagePopup(ap.x, ap.y + 0.6, `+${Math.round(Math.max(10, healed))} HP`, '#ff6b6b', false, 'RED APPLE');
      this.particles.spawnBurst(ap.x, ap.y, 0, 0xff4242, 12, 6, 0.14);
      this.sound.playApplePickup(false);
    } else if (ap.type === 'green') {
      const restored = Math.min(this.player.maxStamina - this.player.stamina, 48);
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 48);
      this.spawnDamagePopup(ap.x, ap.y + 0.6, `+${Math.round(Math.max(15, restored))} STAM`, '#6ee76a', false, 'GREEN APPLE');
      this.particles.spawnBurst(ap.x, ap.y, 0, 0x56d956, 12, 6, 0.14);
      this.sound.playApplePickup(false);
    } else {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
      this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 65);
      this.saveData.coins += 25;
      this.levelCoinsEarned += 25;
      this.spawnDamagePopup(ap.x, ap.y + 0.7, '+45 HP / +25g', '#ffd95a', true, 'GOLDEN APPLE!');
      this.particles.spawnBurst(ap.x, ap.y, 0, 0xffd24c, 18, 7.5, 0.16);
      this.sound.playApplePickup(true);
    }

    this.scene.remove(ap.mesh);
    ap.mesh.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
        else mat.dispose();
      }
    });
    this.flyingApples.splice(idx, 1);
    this.pushSnapshot(true);
  }

  private clearEnergies(): void {
    for (const en of this.flyingEnergies) {
      this.scene.remove(en.mesh);
      this.disposeObject3D(en.mesh);
    }
    this.flyingEnergies = [];
  }

  private spawnBattleEnergy(): void {
    const types: BattleEnergyType[] = ['diamond', 'fire_bomb', 'stone', 'rain'];
    const type = types[Math.floor(Math.random() * types.length)];
    const group = new THREE.Group();

    const colorMap: Record<BattleEnergyType, number> = {
      diamond: 0x38bdf8,
      fire_bomb: 0xff5a1f,
      stone: 0xd6b37f,
      rain: 0x0ea5e9,
    };
    const col = colorMap[type];

    if (type === 'diamond') {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.56, 0),
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          emissive: 0x38bdf8,
          emissiveIntensity: 1.55,
          roughness: 0.08,
          metalness: 0.85,
        })
      );
      gem.scale.set(0.88, 1.28, 0.88);
      group.add(gem);
    } else if (type === 'fire_bomb') {
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 14, 12),
        new THREE.MeshStandardMaterial({
          color: 0x261a16,
          emissive: 0xff3b00,
          emissiveIntensity: 1.6,
          roughness: 0.25,
          metalness: 0.72,
        })
      );
      group.add(core);
      const flare = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.06, 8, 18),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      group.add(flare);
    } else if (type === 'stone') {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.5, 0),
        new THREE.MeshStandardMaterial({
          color: 0xa89f92,
          emissive: 0xd97706,
          emissiveIntensity: 0.55,
          roughness: 0.82,
          flatShading: true,
        })
      );
      group.add(rock);
    } else {
      const drop = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.86, 12),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.4,
          roughness: 0.1,
          metalness: 0.35,
          transparent: true,
          opacity: 0.92,
        })
      );
      drop.position.y = 0.08;
      group.add(drop);
      const wave = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.05, 8, 18),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
      );
      wave.rotation.x = Math.PI / 2;
      group.add(wave);
    }

    const halo = new THREE.Mesh(
      this.appleHaloGeo,
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
    );
    halo.scale.setScalar(1.38);
    group.add(halo);

    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? -14.5 : 14.5;
    const baseY = 2.6 + Math.random() * 4.4;
    group.position.set(startX, baseY, 0);
    this.scene.add(group);

    this.flyingEnergies.push({
      type,
      mesh: group,
      x: startX,
      y: baseY,
      baseY,
      vx: fromLeft ? 2.4 + Math.random() * 0.8 : -(2.4 + Math.random() * 0.8),
      phase: Math.random() * Math.PI * 2,
      age: 0,
      radius: 0.78,
    });
  }

  private activateBattleEnergy(e: FloatingEnergy, idx: number): void {
    this.scene.remove(e.mesh);
    this.disposeObject3D(e.mesh);
    this.flyingEnergies.splice(idx, 1);

    const pc = this.player ? this.player.body.getCenterPosition() : { x: 0, y: 2 };
    if (e.type === 'diamond') {
      if (this.player) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 50);
        this.player.stamina = this.player.maxStamina;
        this.player.shieldTimer = Math.max(this.player.shieldTimer, 6.0);
      }
      this.saveData.coins += 120;
      this.levelCoinsEarned += 120;
      this.saveData.skulls += 2;
      this.levelSkullsEarned += 2;
      for (const wt of STARTER_EXPANSION_WEAPONS) {
        if (!ARROW_SPECS[wt].infinite) {
          const cap = this.player?.maxArrowCapacity ?? 25;
          this.saveData.ammo[wt] = Math.min(cap, (this.saveData.ammo[wt] ?? 0) + 3);
        }
      }
      this.particles.spawnBurst(e.x, e.y, 0, 0x7dd3fc, 22, 8.5, 0.18, -4, 0.65);
      this.sound.playArrowUnlock();
      this.showNotice('💎 Diamond Energy! +50 HP · Shield 6s · +120g · +2S');
      this.spawnDamagePopup(pc.x, pc.y + 1.5, 'DIAMOND SHIELD!', '#7dd3fc', true);
    } else if (e.type === 'fire_bomb') {
      this.sound.playExplosion();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
      const targets = this.enemies.filter((en) => en.alive);
      if (targets.length > 0) {
        targets.forEach((en, ti) => {
          const ec = en.body.getCenterPosition();
          this.pendingChainBlasts.push({
            x: ec.x,
            y: ec.y,
            timer: ti * 0.14,
            radius: 4.5,
            damage: 54,
          });
        });
      } else {
        this.triggerExplosion(e.x, e.y, 4.5, 50, 22, 'player');
      }
      this.particles.spawnBurst(e.x, e.y, 0, 0xff5a1f, 22, 9.5, 0.2, -5, 0.65);
      this.showNotice('💥 Fire Bomb Energy! Explosive barrage unleashed!');
    } else if (e.type === 'stone') {
      this.sound.playBossRoar();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
      const targets = this.enemies.filter((en) => en.alive);
      for (const en of targets) {
        const ec = en.body.getCenterPosition();
        const mesh = new THREE.Mesh(this.boulderGeo, this.boulderMat);
        mesh.scale.setScalar(1.35);
        mesh.position.set(ec.x, 14.5 + Math.random() * 2.5, 0);
        this.scene.add(mesh);
        this.fallingHazards.push({ x: ec.x, y: mesh.position.y, vy: -9, radius: 0.92, mesh });
      }
      this.particles.spawnBurst(e.x, e.y, 0, 0xd6b37f, 18, 7.5, 0.2, -8, 0.55);
      this.showNotice('🪨 Stone Energy! Meteor boulders crashing down!');
    } else {
      this.rainStormTimer = 6.0;
      if (this.player) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
        this.player.burnTimer = 0;
        this.player.poisonTimer = 0;
      }
      for (const en of this.enemies) {
        if (!en.alive) continue;
        en.freezeTimer = Math.max(en.freezeTimer, 3.8);
        const ec = en.body.getCenterPosition();
        this.particles.spawnLightningBolt(ec.x, 15, ec.x, ec.y, 0x38bdf8);
        const res = en.takeDamage(26, 1.0, 12);
        if (!res.blocked) {
          this.spawnDamagePopup(ec.x, ec.y + 1.0, `${res.dmg}`, '#38bdf8', false, 'RAIN!');
          if (res.killed) this.handleEnemyKilled(en, 0, 0.8, 12, false);
        }
      }
      this.sound.playIceShatter();
      this.showNotice('💦 Rain Energy! +40 HP · Healing storm slows enemies!');
    }
    this.persistSave();
    this.pushSnapshot(true);
  }

  private showNotice(text: string): void {
    this.noticeText = text;
    this.noticeTimer = 3.2;
  }

  // ================= COMBAT & ARROWS =================

  private firePlayerArrow(): void {
    if (!this.player || this.player.body.isRagdoll) return;
    const type = this.player.selectedArrow;
    const spec = ARROW_SPECS[type];
    const charge = this.player.drawCharge;

    this.player.isDrawing = false;
    this.player.drawCharge = 0;
    this.trajectoryLine.visible = false;

    if (charge < 0.08) return;

    if (!spec.infinite) {
      const left = this.saveData.ammo[type] ?? 0;
      if (left <= 0) {
        this.player.selectArrow(ArrowType.NORMAL);
        return;
      }
      this.saveData.ammo[type] = left - 1;
    }

    const minSpeed = this.player.shootingPower * 0.42;
    const speed = (minSpeed + (this.player.shootingPower - minSpeed) * charge) * spec.speedMultiplier;
    const baseAngle = this.player.aimAngle;
    this.player.body.aimAngle = baseAngle;
    this.player.body.facing = Math.cos(baseAngle) >= 0 ? 1 : -1;

    const dmg = this.player.baseDamage * spec.damageMultiplier * (0.55 + 0.55 * charge);
    const kb = 16 * spec.knockbackMultiplier * (0.55 + 0.6 * charge);

    // Multi-shot spread patterns (Double, Triple, Five Spread) with distinct non-overlapping origins
    const shotCount = spec.shotCount ?? 1;
    const spreadStep = spec.spreadStep ?? 0.085;
    const angles: number[] = [];
    for (let k = 0; k < shotCount; k++) {
      angles.push(baseAngle + (k - (shotCount - 1) / 2) * spreadStep);
    }
    for (let k = 0; k < angles.length; k++) {
      const ang = angles[k];
      const lateral = (k - (shotCount - 1) / 2) * 0.14;
      const tip = this.player.body.getBowTipOrigin(ang);
      const ox = tip.x - Math.sin(ang) * lateral;
      const oy = tip.y + Math.cos(ang) * lateral;
      const speedJitter = shotCount > 1 ? 1 + (k % 2 === 0 ? 0.015 : -0.015) : 1;
      this.spawnProjectile(
        ox,
        oy,
        Math.cos(ang) * speed * speedJitter,
        Math.sin(ang) * speed * speedJitter,
        'player',
        type,
        dmg,
        kb
      );
      this.arrowsFired++;
    }

    // Crisp bowstring release recoil & muzzle spark burst right at the bow tip
    const releaseTip = this.player.body.getBowTipOrigin(baseAngle);
    this.particles.spawnBurst(releaseTip.x, releaseTip.y, 0.08, spec.trailColor, shotCount > 1 ? 8 : 5, 4.8, 0.09, -2, 0.22);
    this.player.body.bowRecoil = 1.0;
    this.player.body.applyImpulse(1, -Math.cos(baseAngle) * 4, -Math.sin(baseAngle) * 2, 0, 0.25);
    this.sound.playBowShoot(charge);

    // Auto-fallback to normal arrow if special ammo ran dry
    if (!spec.infinite && (this.saveData.ammo[type] ?? 0) <= 0) {
      this.player.selectArrow(ArrowType.NORMAL);
    }
    this.persistSave();
    this.pushSnapshot(true);
  }

  private spawnProjectile(
    x: number,
    y: number,
    vx: number,
    vy: number,
    owner: 'player' | 'enemy',
    type: ArrowType,
    damage: number,
    knockback: number
  ): void {
    // Adaptive performance cap for mobile & desktop during intense boss volleys
    const maxProjectiles =
      this.saveData.graphicsQuality === 'low' ? 36 : this.saveData.graphicsQuality === 'medium' ? 44 : 56;
    if (this.arrows.length >= maxProjectiles) {
      const stuckIdx = this.arrows.findIndex((ar) => ar.stuck);
      const dropIdx = stuckIdx >= 0 ? stuckIdx : 0;
      const old = this.arrows[dropIdx];
      old.mesh.parent?.remove(old.mesh);
      this.disposeObject3D(old.mesh);
      this.arrows.splice(dropIdx, 1);
    }

    const mesh = buildArrowMesh(type, owner === 'enemy' && damage >= 22 ? 1.35 : 1.0);
    mesh.position.set(x, y, 0);
    mesh.rotation.z = Math.atan2(vy, vx);
    this.scene.add(mesh);

    this.arrows.push({
      mesh,
      x,
      y,
      z: 0,
      vx,
      vy,
      owner,
      type,
      damage,
      knockback,
      age: 0,
      stuck: false,
      stuckTimer: 0,
      trailAccum: 0,
    });
  }

  private triggerExplosion(x: number, y: number, radius: number, damage: number, strength: number, owner: 'player' | 'enemy'): void {
    this.sound.playExplosion();
    this.particles.spawnExplosion(x, y, 0, radius);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.72);
    this.hitStopTimer = 0.045;

    // Hurt and blast enemies
    for (const en of this.enemies) {
      const c = en.body.getCenterPosition();
      const dist = Math.hypot(c.x - x, c.y - y);
      if (dist <= radius) {
        const falloff = 1 - dist / radius;
        en.body.applyRadialExplosion(x, y, 0, radius, strength);
        if (en.alive && owner === 'player') {
          const res = en.takeDamage(damage * (0.45 + 0.55 * falloff), 1.0, 20);
          if (res.blocked) {
            this.spawnDamagePopup(c.x, c.y + 1.0, 'IMMUNE!', '#fde047', false, 'SHIELD');
          } else {
            this.spawnDamagePopup(c.x, c.y + 1.0, `${res.dmg}`, '#ff8c3b', false, 'BLAST');
            if (res.killed) {
              this.handleEnemyKilled(en, c.x - x, 1.2, 22, false);
            }
          }
        } else if (en.alive && owner === 'enemy') {
          en.body.applyRadialExplosion(x, y, 0, radius, strength * 0.4);
        }
      }
    }

    // Hurt and blast player if caught in radius
    if (this.player && owner === 'enemy') {
      const pc = this.player.body.getCenterPosition();
      const dist = Math.hypot(pc.x - x, pc.y - y);
      if (dist <= radius) {
        const falloff = 1 - dist / radius;
        const dmg = this.player.takeDamage(damage * falloff, 1.0);
        this.player.body.applyRadialExplosion(x, y, 0, radius, strength * 0.75);
        this.hitFlashKey++;
        this.spawnDamagePopup(pc.x, pc.y + 1.1, `-${dmg}`, '#ff5c4a', false);
      }
    } else if (this.player && owner === 'player') {
      // Fun tiny knockback impulse if shooting right at your own feet
      const pc = this.player.body.getCenterPosition();
      if (Math.hypot(pc.x - x, pc.y - y) < radius * 0.75) {
        this.player.body.applyRadialExplosion(x, y, 0, radius, strength * 0.35);
      }
    }
  }

  private handleEnemyKilled(en: EnemyAI, dirX: number, dirY: number, force: number, isHeadshot: boolean): void {
    if (en.countedDead) return;
    en.countedDead = true;
    en.alive = false;
    en.body.triggerDeathRagdoll(dirX, dirY, force);

    const pts = Math.round(en.stats.scoreValue * (isHeadshot ? 1.5 : 1) * (1 + Math.min(3, this.comboCount) * 0.15));
    this.score += pts;
    this.levelCoinsEarned += en.stats.coinValue;
    this.saveData.coins += en.stats.coinValue;

    const skullGain =
      en.type === 'boss'
        ? en.isDragonBoss
          ? 12
          : 6
        : en.type === 'elite' || en.type === 'heavy' || en.type === 'armored' || en.type === 'explosive'
          ? 2
          : 1;
    const totalSkulls = skullGain + (isHeadshot ? 1 : 0);
    this.levelSkullsEarned += totalSkulls;
    this.saveData.skulls += totalSkulls;
    this.saveData.xp += en.type === 'boss' ? (en.isDragonBoss ? 140 : 85) : isHeadshot ? 30 : 20;

    this.sound.playEnemyFall();
    this.sound.playCoin();

    const c = en.body.getCenterPosition();
    this.particles.spawnBurst(c.x, c.y, 0, 0xf2c94c, 10, 6.5, 0.12, -14, 0.6);
    this.ultimateCharge = Math.min(100, this.ultimateCharge + 20);

    if (en.type === 'boss') {
      const isFinalDragon = en.bossVariant === 'immortal_dark_dragon_god';
      this.hitStopTimer = isFinalDragon ? 0.22 : en.isDragonBoss ? 0.16 : 0.11;
      this.slowMoTimer =
        isFinalDragon ? 1.25 : en.bossVariant === 'apocalypse' ? 0.95 : 0.45;
      this.critFlashKey++;
      this.shakeIntensity = isFinalDragon ? 1.65 : en.isDragonBoss ? 1.35 : 0.95;
      this.particles.spawnExplosion(c.x, c.y, 0, isFinalDragon ? 6.8 : en.isDragonBoss ? 5.8 : 4.5);
      if (en.isDragonBoss || isFinalDragon) {
        this.sound.playBossRoar();
        this.particles.spawnFireworks(c.x, c.y + 1.5);
        this.particles.spawnExplosion(c.x - 2.2, c.y + 1.2, 0, 3.8);
        this.particles.spawnExplosion(c.x + 2.2, c.y + 1.0, 0, 3.8);
        if (en.bossVariant === 'apocalypse' || isFinalDragon) {
          this.particles.spawnLightningBolt(c.x - 3, c.y + 10, c.x, c.y, isFinalDragon ? 0xffd700 : 0xe879f9);
          this.particles.spawnLightningBolt(c.x + 3, c.y + 10, c.x, c.y, isFinalDragon ? 0xef4444 : 0xfde047);
          this.lightningFlashKey++;
        }
      }
      this.syncBossMusicMode();
    }
  }

  private spawnDamagePopup(x: number, y: number, text: string, color: string, isCrit: boolean, label?: string): void {
    if (this.saveData.showDamageNumbers === false) return;
    this._proj.set(x, y, 0).project(this.camera);
    const sx = (this._proj.x * 0.5 + 0.5) * 100;
    const sy = (-this._proj.y * 0.5 + 0.5) * 100;
    const id = this.nextDamageId++;
    this.floatingDamages.push({
      data: { id, text, x: sx, y: sy, color, isCrit, label },
      life: 0.95,
    });
    if (this.floatingDamages.length > 14) {
      this.floatingDamages.shift();
    }
  }

  private updateArrows(dt: number): void {
    const platforms = this.activePlatforms;
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      if (a.stuck) {
        a.stuckTimer += dt;
        if (a.stuckTimer > 12) {
          a.mesh.parent?.remove(a.mesh);
          this.disposeObject3D(a.mesh);
          this.arrows.splice(i, 1);
        }
        continue;
      }

      a.age += dt;
      const prevX = a.x;
      const prevY = a.y;
      const spec = ARROW_SPECS[a.type];

      // Homing arrow curves smoothly toward the nearest living enemy!
      if (a.owner === 'player' && spec.homing) {
        let bestDist = Infinity;
        let targetX = a.x;
        let targetY = a.y;
        let found = false;
        for (const en of this.enemies) {
          if (!en.alive) continue;
          const ec = en.body.getCenterPosition();
          const d = Math.hypot(ec.x - a.x, ec.y - a.y);
          if (d < bestDist) {
            bestDist = d;
            targetX = ec.x;
            targetY = ec.y + 0.35;
            found = true;
          }
        }
        if (found) {
          const curSpeed = Math.hypot(a.vx, a.vy);
          const curAng = Math.atan2(a.vy, a.vx);
          const desiredAng = Math.atan2(targetY - a.y, targetX - a.x);
          let diff = desiredAng - curAng;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = Math.max(-5.2 * dt, Math.min(5.2 * dt, diff));
          const nextAng = curAng + turn;
          a.vx = Math.cos(nextAng) * curSpeed;
          a.vy = Math.sin(nextAng) * curSpeed;
        }
      }

      const windMult =
        a.type === ArrowType.WIND_BLADE || a.type === ArrowType.INFINITY_GOD ? 0.45 : 1.0;
      a.vx += this.activeWindForce * windMult * dt;
      a.vy += GRAVITY * spec.gravityMultiplier * this.activeGravityScale * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.mesh.position.set(a.x, a.y, a.z);
      if (spec.spin) {
        a.mesh.rotation.z += dt * (a.vx >= 0 ? -16 : 16);
      } else {
        a.mesh.rotation.z = Math.atan2(a.vy, a.vx);
      }

      // Trail dots (multi-color rainbow cycle for Rainbow Prism arrows!)
      a.trailAccum += dt;
      if (a.trailAccum >= 0.022) {
        a.trailAccum = 0;
        const trailColor = spec.rainbow
          ? RAINBOW_TRAIL_COLORS[Math.floor((a.age * 18) % RAINBOW_TRAIL_COLORS.length)]
          : spec.trailColor;
        this.particles.spawnTrailDot(
          a.x,
          a.y,
          0,
          trailColor,
          a.type === ArrowType.EXPLOSIVE || a.type === ArrowType.BOMB || a.type === ArrowType.DYNAMITE || spec.rainbow || spec.homing
            ? 0.115
            : 0.065
        );
      }

      // Check shooting flying collectible apples & Battle Energy orbs (player projectiles only)
      if (a.owner === 'player') {
        for (let ai = this.flyingApples.length - 1; ai >= 0; ai--) {
          const ap = this.flyingApples[ai];
          if (Math.hypot(a.x - ap.x, a.y - ap.y) <= ap.radius + 0.35) {
            this.collectApple(ap, ai);
            break;
          }
        }
        for (let ei = this.flyingEnergies.length - 1; ei >= 0; ei--) {
          const eng = this.flyingEnergies[ei];
          if (Math.hypot(a.x - eng.x, a.y - eng.y) <= eng.radius + 0.42) {
            this.activateBattleEnergy(eng, ei);
            break;
          }
        }
      }

      // Alert enemies to jump/dodge incoming player arrows!
      if (a.owner === 'player') {
        for (const en of this.enemies) {
          if (en.alive) en.alertIncomingArrow(a.x, a.y, a.vx);
        }
      }

      let hitSomething = false;

      // 1. Check collision with enemies (if player arrow)
      if (a.owner === 'player') {
        for (const en of this.enemies) {
          if (spec.pierces && a.hitEnemyIds?.has(en.id)) continue;
          const hit = en.body.checkSegmentHit(prevX, prevY, 0, a.x, a.y, 0, 0.1);
          if (hit) {
            if (!spec.pierces) hitSomething = true;
            this.arrowsHit++;

            if (a.type === ArrowType.EXPLOSIVE || a.type === ArrowType.BOMB || a.type === ArrowType.DYNAMITE) {
              const rad = spec.blastRadius ?? 3.8;
              this.triggerExplosion(hit.hitX, hit.hitY, rad, a.damage, 26, 'player');
              if (spec.chainBlasts && spec.chainBlasts > 1) {
                for (let cb = 1; cb < spec.chainBlasts; cb++) {
                  this.pendingChainBlasts.push({
                    x: hit.hitX + (Math.random() - 0.5) * 3.0,
                    y: hit.hitY + (Math.random() - 0.5) * 1.4,
                    timer: cb * 0.22,
                    radius: rad * 0.85,
                    damage: a.damage * 0.72,
                  });
                }
              }
              a.mesh.parent?.remove(a.mesh);
              this.disposeObject3D(a.mesh);
              this.arrows.splice(i, 1);
              break;
            } else {
              if (spec.pierces) {
                if (!a.hitEnemyIds) a.hitEnemyIds = new Set();
                a.hitEnemyIds.add(en.id);
              }
              const isHead = hit.zone === 'head';
              const isArmored = en.stats.armor >= 24;
              const isHeavy =
                a.type === ArrowType.HEAVY ||
                a.type === ArrowType.AXE ||
                a.type === ArrowType.SWORD ||
                a.type === ArrowType.GOD ||
                a.type === ArrowType.ROCKET ||
                a.type === ArrowType.GOLDEN_DRAGON ||
                a.type === ArrowType.HELLFIRE ||
                a.type === ArrowType.ULTIMATE_DRAGON ||
                a.type === ArrowType.MAGMA ||
                a.type === ArrowType.GLACIER ||
                a.type === ArrowType.BLACK_HOLE ||
                a.type === ArrowType.INFINITY_GOD;
              const speedFactor = Math.hypot(a.vx, a.vy) / 30;
              const knockMult = isHeavy
                ? 1.9
                : a.type === ArrowType.DRAGON ||
                    a.type === ArrowType.COSMIC ||
                    a.type === ArrowType.EMPEROR ||
                    a.type === ArrowType.THUNDER ||
                    a.type === ArrowType.PLASMA ||
                    a.type === ArrowType.CURSED ||
                    a.type === ArrowType.DIVINE_LASER ||
                    a.type === ArrowType.WIND_BLADE ||
                    a.type === ArrowType.SOUL_REAPER ||
                    a.type === ArrowType.SANDSTORM ||
                    a.type === ArrowType.AQUA_TRIDENT
                  ? 1.55
                  : a.type === ArrowType.BULLET || a.type === ArrowType.SNIPER
                    ? 1.3
                    : 1.0;
              en.body.applyImpulse(
                hit.nodeIndex,
                a.vx * speedFactor * 0.56 * knockMult,
                (a.vy * speedFactor * 0.4 + 3.8) * knockMult,
                (Math.random() - 0.5) * 5.2
              );

              if (en.alive) {
                const { dmg, killed, blocked } = en.takeDamage(a.damage, hit.multiplier, spec.armorPierce);
                if (blocked) {
                  this.sound.playHit(false, true);
                  this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xfde047, 10, 6, 0.1);
                  this.spawnDamagePopup(hit.hitX, hit.hitY + 0.65, 'IMMUNE!', '#fde047', false, 'SHIELD');
                } else {
                  this.comboCount++;
                  this.comboTimer = 4.2;
                  this.ultimateCharge = Math.min(100, this.ultimateCharge + 12);

                  if (isHead) {
                    this.headshots++;
                    this.score += 50;
                    this.hitStopTimer = 0.055;
                    this.slowMoTimer = Math.max(this.slowMoTimer, 0.24);
                    this.critFlashKey++;
                    this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
                  }

                  // Elemental status effects
                  if (a.type === ArrowType.FIRE || a.type === ArrowType.DRAGON) en.burnTimer = 4.8;
                  if (a.type === ArrowType.ICE) {
                    en.freezeTimer = 4.0;
                    this.sound.playIceShatter();
                  }
                  if (a.type === ArrowType.POISON) {
                    en.poisonTimer = 5.5;
                    this.poisonClouds.push({ x: hit.hitX, y: hit.hitY, life: 4.0, tickTimer: 0.5 });
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0x70e052, 14, 4.2, 0.22, 1.5, 0.9);
                  }
                  if (a.type === ArrowType.DRAGON) {
                    this.triggerExplosion(hit.hitX, hit.hitY, 3.0, a.damage * 0.45, 16, 'player');
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xff5a1f, 16, 6.2, 0.16, 2.0, 0.7);
                  }
                  if (a.type === ArrowType.SHADOW) {
                    en.poisonTimer = Math.max(en.poisonTimer, 4.5);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xa855f7, 16, 5.5, 0.18, 1.2, 0.75);
                  }
                  if (a.type === ArrowType.COSMIC) {
                    this.triggerExplosion(hit.hitX, hit.hitY, 3.4, a.damage * 0.52, 19, 'player');
                    this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 5.2, hit.hitX, hit.hitY, 0x38bdf8);
                    en.shockTimer = 2.4;
                  }
                  if (a.type === ArrowType.GOD) {
                    en.burnTimer = 5.0;
                    en.shockTimer = 3.0;
                    this.sound.playElectric();
                    this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 6.2, hit.hitX, hit.hitY, 0xffd700);
                    this.triggerExplosion(hit.hitX, hit.hitY, 4.0, a.damage * 0.62, 22, 'player');
                  }
                  if (a.type === ArrowType.SNIPER) {
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xfda4af, 14, 7.2, 0.14);
                    this.spawnDamagePopup(hit.hitX, hit.hitY + 0.9, 'PIERCE!', '#fda4af', isHead);
                  }
                  if (a.type === ArrowType.ROCKET) {
                    this.triggerExplosion(hit.hitX, hit.hitY, 4.2, a.damage * 0.65, 22, 'player');
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xff6b22, 22, 7.8, 0.18, 2.2, 0.8);
                    this.pendingChainBlasts.push({ x: hit.hitX + 1.2, y: hit.hitY + 0.3, timer: 0.18, radius: 2.8, damage: a.damage * 0.35 });
                    this.pendingChainBlasts.push({ x: hit.hitX - 1.2, y: hit.hitY + 0.3, timer: 0.3, radius: 2.8, damage: a.damage * 0.35 });
                  }
                  if (a.type === ArrowType.ACID) {
                    en.poisonTimer = Math.max(en.poisonTimer, 6.5);
                    this.poisonClouds.push({ x: hit.hitX, y: hit.hitY, life: 5.0, tickTimer: 0.4 });
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xa3e635, 18, 5.2, 0.24, 1.5, 0.9);
                  }
                  if (a.type === ArrowType.GOLDEN_DRAGON) {
                    en.burnTimer = 6.0;
                    en.shockTimer = 3.2;
                    this.sound.playElectric();
                    this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 6.8, hit.hitX, hit.hitY, 0xffd700);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xffd700, 24, 8.2, 0.2, 1.8, 0.85);
                    this.triggerExplosion(hit.hitX, hit.hitY, 4.5, a.damage * 0.72, 24, 'player');
                  }
                  if (a.type === ArrowType.PLASMA) {
                    en.shockTimer = Math.max(en.shockTimer, 2.8);
                    this.sound.playElectric();
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 2.4, 0x38bdf8, 0.32);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0x06b6d4, 18, 7.2, 0.16, 0.8, 0.7);
                  }
                  if (a.type === ArrowType.HELLFIRE) {
                    en.burnTimer = Math.max(en.burnTimer, 6.5);
                    this.triggerExplosion(hit.hitX, hit.hitY, 4.4, a.damage * 0.68, 22, 'player');
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xff4500, 24, 8.0, 0.2, 2.5, 0.85);
                    this.pendingChainBlasts.push({ x: hit.hitX + 1.4, y: hit.hitY + 0.2, timer: 0.16, radius: 2.8, damage: a.damage * 0.35 });
                    this.pendingChainBlasts.push({ x: hit.hitX - 1.4, y: hit.hitY + 0.2, timer: 0.28, radius: 2.8, damage: a.damage * 0.35 });
                  }
                  if (a.type === ArrowType.CURSED) {
                    en.poisonTimer = Math.max(en.poisonTimer, 6.5);
                    en.shieldActive = false;
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 3.0, 0xc026d3, 0.38);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xa855f7, 20, 6.4, 0.22, 1.4, 0.8);
                    this.spawnDamagePopup(hit.hitX, hit.hitY + 0.9, 'CURSED!', '#e879f9', isHead);
                  }
                  if (a.type === ArrowType.ULTIMATE_DRAGON) {
                    en.burnTimer = 7.0;
                    en.shockTimer = 4.0;
                    en.shieldActive = false;
                    this.sound.playElectric();
                    this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 8.0, hit.hitX, hit.hitY, 0xffd700);
                    this.particles.spawnLightningBolt(hit.hitX + 0.6, hit.hitY + 7.5, hit.hitX, hit.hitY, 0xff2a00);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xffd700, 28, 9.2, 0.22, 2.0, 0.9);
                    this.triggerExplosion(hit.hitX, hit.hitY, 5.2, a.damage * 0.82, 26, 'player');
                    this.pendingChainBlasts.push({ x: hit.hitX + 1.8, y: hit.hitY + 0.4, timer: 0.16, radius: 3.2, damage: a.damage * 0.42 });
                    this.pendingChainBlasts.push({ x: hit.hitX - 1.8, y: hit.hitY + 0.4, timer: 0.28, radius: 3.2, damage: a.damage * 0.42 });
                  }
                  if (a.type === ArrowType.WIND_BLADE) {
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 3.2, 0xbae6fd, 0.34);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xe0f2fe, 18, 8.8, 0.14, 0.8, 0.6);
                    en.body.applyImpulse(hit.nodeIndex, (a.vx >= 0 ? 1 : -1) * 16, 6.5, 0);
                  }
                  if (a.type === ArrowType.MAGMA) {
                    en.burnTimer = Math.max(en.burnTimer, 7.0);
                    this.triggerExplosion(hit.hitX, hit.hitY, 4.6, a.damage * 0.72, 24, 'player');
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xf97316, 26, 8.4, 0.22, 2.6, 0.9);
                    this.pendingChainBlasts.push({ x: hit.hitX + 1.5, y: hit.hitY + 0.2, timer: 0.18, radius: 3.0, damage: a.damage * 0.38 });
                  }
                  if (a.type === ArrowType.GLACIER) {
                    en.freezeTimer = Math.max(en.freezeTimer, 5.2);
                    this.sound.playIceShatter();
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 3.8, 0x7dd3fc, 0.4);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xe0f2fe, 22, 7.4, 0.18, -3, 0.75);
                  }
                  if (a.type === ArrowType.SOUL_REAPER) {
                    en.poisonTimer = Math.max(en.poisonTimer, 7.0);
                    en.shieldActive = false;
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 3.4, 0x8b5cf6, 0.4);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0x6d28d9, 22, 6.8, 0.22, 1.8, 0.85);
                    if (this.player) {
                      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10);
                    }
                  }
                  if (a.type === ArrowType.SANDSTORM) {
                    en.shockTimer = Math.max(en.shockTimer, 2.5);
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 4.0, 0xf59e0b, 0.42);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xfbbf24, 24, 7.5, 0.24, 1.4, 0.85);
                  }
                  if (a.type === ArrowType.AQUA_TRIDENT) {
                    en.shockTimer = Math.max(en.shockTimer, 2.8);
                    this.sound.playElectric();
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 3.6, 0x06b6d4, 0.36);
                    this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 6.0, hit.hitX, hit.hitY, 0x22d3ee);
                  }
                  if (a.type === ArrowType.BLACK_HOLE) {
                    this.sound.playBossRoar();
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 6.5, 0x7e22ce, 0.55);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0x3b0764, 30, 6.5, 0.26, 0, 0.95);
                    // Pull living enemies inward toward singularity before imploding!
                    for (const other of this.enemies) {
                      if (!other.alive) continue;
                      const oc = other.body.getCenterPosition();
                      const dx = hit.hitX - oc.x;
                      const dy = hit.hitY - oc.y;
                      const d = Math.hypot(dx, dy);
                      if (d > 0.2 && d <= 10.5) {
                        other.body.applyImpulse(1, (dx / d) * 26, (dy / d) * 18 + 4, 0);
                      }
                    }
                    this.triggerExplosion(hit.hitX, hit.hitY, 5.6, a.damage * 0.85, 18, 'player');
                    this.pendingChainBlasts.push({ x: hit.hitX, y: hit.hitY, timer: 0.24, radius: 4.2, damage: a.damage * 0.5 });
                  }
                  if (a.type === ArrowType.INFINITY_GOD) {
                    en.burnTimer = 8.0;
                    en.shockTimer = 4.5;
                    en.shieldActive = false;
                    this.sound.playElectric();
                    this.lightningFlashKey++;
                    this.particles.spawnLightningBolt(hit.hitX - 0.8, hit.hitY + 9.0, hit.hitX, hit.hitY, 0xfef08a);
                    this.particles.spawnLightningBolt(hit.hitX + 0.8, hit.hitY + 9.0, hit.hitX, hit.hitY, 0x38bdf8);
                    this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, 6.8, 0xfde047, 0.52);
                    this.particles.spawnBurst(hit.hitX, hit.hitY, 0, 0xfef08a, 34, 10.5, 0.24, 2.2, 0.95);
                    this.triggerExplosion(hit.hitX, hit.hitY, 6.0, a.damage * 0.95, 28, 'player');
                    this.pendingChainBlasts.push({ x: hit.hitX + 2.2, y: hit.hitY + 0.4, timer: 0.14, radius: 3.6, damage: a.damage * 0.48 });
                    this.pendingChainBlasts.push({ x: hit.hitX - 2.2, y: hit.hitY + 0.4, timer: 0.26, radius: 3.6, damage: a.damage * 0.48 });
                  }
                  if (
                    a.type === ArrowType.ELECTRIC ||
                    a.type === ArrowType.EMPEROR ||
                    a.type === ArrowType.LASER ||
                    a.type === ArrowType.THUNDER ||
                    a.type === ArrowType.DIVINE_LASER
                  ) {
                    en.shockTimer = a.type === ArrowType.THUNDER || a.type === ArrowType.DIVINE_LASER ? 3.4 : 2.6;
                    this.sound.playElectric();
                    this.particles.spawnLightningBolt(
                      hit.hitX,
                      hit.hitY + (a.type === ArrowType.DIVINE_LASER ? 6.8 : 3.8),
                      hit.hitX,
                      hit.hitY,
                      a.type === ArrowType.EMPEROR || a.type === ArrowType.DIVINE_LASER
                        ? 0xffd700
                        : a.type === ArrowType.LASER
                          ? 0x22d3ee
                          : a.type === ArrowType.THUNDER
                            ? 0xfef08a
                            : 0x56f5ff
                    );
                    if (a.type === ArrowType.EMPEROR || a.type === ArrowType.THUNDER || a.type === ArrowType.DIVINE_LASER) {
                      this.triggerExplosion(
                        hit.hitX,
                        hit.hitY,
                        a.type === ArrowType.DIVINE_LASER ? 4.0 : a.type === ArrowType.THUNDER ? 3.6 : 3.2,
                        a.damage * (a.type === ArrowType.DIVINE_LASER ? 0.62 : 0.52),
                        20,
                        'player'
                      );
                    }
                    // Chain lightning arcs to up to 2 nearby enemies (3 for DIVINE_LASER)!
                    let chains = 0;
                    const maxChains = a.type === ArrowType.DIVINE_LASER ? 3 : 2;
                    for (const other of this.enemies) {
                      if (other === en || !other.alive || chains >= maxChains) continue;
                      const oc = other.body.getCenterPosition();
                      if (Math.hypot(oc.x - hit.hitX, oc.y - hit.hitY) <= 12.5) {
                        chains++;
                        this.particles.spawnLightningBolt(
                          hit.hitX,
                          hit.hitY,
                          oc.x,
                          oc.y,
                          a.type === ArrowType.DIVINE_LASER
                            ? 0xfef08a
                            : a.type === ArrowType.EMPEROR
                              ? 0xff5a26
                              : a.type === ArrowType.LASER
                                ? 0x22d3ee
                                : a.type === ArrowType.THUNDER
                                  ? 0xfef08a
                                  : 0x7ef7ff
                        );
                        const arcRes = other.takeDamage(a.damage * 0.65, 1.0, 12);
                        other.shockTimer = 1.8;
                        if (!arcRes.blocked) {
                          this.spawnDamagePopup(oc.x, oc.y + 0.9, `${arcRes.dmg}`, '#56f5ff', false, 'ZAP!');
                          if (arcRes.killed) {
                            this.handleEnemyKilled(other, oc.x - hit.hitX, 1.1, 16, false);
                          }
                        }
                      }
                    }
                  }
                  if (isHeavy) {
                    this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
                  }

                  const color = isHead
                    ? '#ffdf5e'
                    : spec.homing
                      ? '#e879f9'
                      : spec.pierces
                        ? '#93c5fd'
                        : a.type === ArrowType.ELECTRIC || a.type === ArrowType.PLASMA
                          ? '#56f5ff'
                          : a.type === ArrowType.ICE
                            ? '#7fe2ff'
                            : a.type === ArrowType.POISON || a.type === ArrowType.ACID
                              ? '#7ef05c'
                              : a.type === ArrowType.CURSED
                                ? '#e879f9'
                                : a.type === ArrowType.FIRE || a.type === ArrowType.HELLFIRE
                                  ? '#ff7a2b'
                                  : a.type === ArrowType.DIVINE_LASER || a.type === ArrowType.ULTIMATE_DRAGON || a.type === ArrowType.INFINITY_GOD
                                    ? '#fde047'
                                    : a.type === ArrowType.BLACK_HOLE || a.type === ArrowType.SOUL_REAPER
                                      ? '#c084fc'
                                      : a.type === ArrowType.GLACIER || a.type === ArrowType.AQUA_TRIDENT || a.type === ArrowType.WIND_BLADE
                                        ? '#7dd3fc'
                                        : a.type === ArrowType.MAGMA || a.type === ArrowType.SANDSTORM
                                          ? '#fb923c'
                                          : isHeavy
                                            ? '#e6d8bd'
                                            : '#ffffff';
                  const label = isHead
                    ? 'HEADSHOT'
                    : spec.pierces
                      ? 'PIERCE!'
                      : spec.homing
                        ? 'SEEK!'
                        : a.type === ArrowType.INFINITY_GOD
                          ? 'INFINITY!'
                          : a.type === ArrowType.BLACK_HOLE
                            ? 'SINGULARITY!'
                            : a.type === ArrowType.ELECTRIC || a.type === ArrowType.PLASMA
                              ? 'SHOCK!'
                              : a.type === ArrowType.HELLFIRE || a.type === ArrowType.MAGMA
                                ? 'INFERNO!'
                                : a.type === ArrowType.ULTIMATE_DRAGON
                                  ? 'ULTIMATE!'
                                  : isHeavy
                                    ? 'CRUSH'
                                    : undefined;
                  this.spawnDamagePopup(hit.hitX, hit.hitY + 0.55, `${dmg}`, color, isHead, label);
                  this.sound.playHit(isHead, isArmored);
                  this.particles.spawnBurst(
                    hit.hitX,
                    hit.hitY,
                    0,
                    isHead ? 0xffd740 : a.type === ArrowType.ELECTRIC || a.type === ArrowType.PLASMA ? 0x45f3ff : spec.pierces ? 0x60a5fa : isArmored ? 0xd9e3f0 : 0xd4382c,
                    isHead ? 16 : 9,
                    6.5,
                    0.11
                  );

                  if (killed) {
                    this.handleEnemyKilled(en, a.vx, a.vy, a.knockback, isHead);
                  } else if (this.currentLevel.id >= 61 && Math.random() < 0.28) {
                    en.triggerCounterattack();
                  }
                }
              }

              if (!spec.pierces) {
                // Physically stick non-piercing arrow into the hit bone!
                a.stuck = true;
                a.mesh.position.set(hit.hitX, hit.hitY, 0);
                en.visual.attachStuckArrow(a.mesh, hit.zone, a.mesh.position, a.mesh.quaternion);
                this.arrows.splice(i, 1);
                break;
              }
            }
          }
        }
      } else if (this.player && !this.player.body.isRagdoll) {
        // 2. Check collision with Player (if enemy arrow)
        const hit = this.player.body.checkSegmentHit(prevX, prevY, 0, a.x, a.y, 0, 0.06);
        if (hit) {
          hitSomething = true;
          const isBlastArrow =
            a.type === ArrowType.EXPLOSIVE ||
            a.type === ArrowType.BOMB ||
            a.type === ArrowType.DYNAMITE ||
            a.type === ArrowType.ROCKET ||
            a.type === ArrowType.COSMIC ||
            a.type === ArrowType.GOD ||
            a.type === ArrowType.GOLDEN_DRAGON ||
            a.type === ArrowType.HELLFIRE ||
            a.type === ArrowType.ULTIMATE_DRAGON ||
            a.type === ArrowType.MAGMA ||
            a.type === ArrowType.BLACK_HOLE ||
            a.type === ArrowType.INFINITY_GOD;
          if (isBlastArrow) {
            const rad =
              a.type === ArrowType.INFINITY_GOD
                ? 5.0
                : a.type === ArrowType.ULTIMATE_DRAGON || a.type === ArrowType.BLACK_HOLE
                  ? 4.6
                  : a.type === ArrowType.GOLDEN_DRAGON || a.type === ArrowType.HELLFIRE || a.type === ArrowType.MAGMA
                    ? 4.2
                    : a.type === ArrowType.GOD || a.type === ArrowType.ROCKET
                      ? 3.9
                      : a.type === ArrowType.COSMIC
                        ? 3.5
                        : spec.blastRadius ?? 3.3;
            this.triggerExplosion(hit.hitX, hit.hitY, rad, a.damage, 19, 'enemy');
            if (a.type === ArrowType.GOD || a.type === ArrowType.GOLDEN_DRAGON || a.type === ArrowType.ULTIMATE_DRAGON || a.type === ArrowType.INFINITY_GOD) {
              this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 7, hit.hitX, hit.hitY, a.type === ArrowType.ULTIMATE_DRAGON ? 0xff2a00 : 0xffd700);
            } else if (a.type === ArrowType.COSMIC || a.type === ArrowType.BLACK_HOLE) {
              this.particles.spawnShockwaveRing(hit.hitX, hit.hitY, 0, rad, a.type === ArrowType.BLACK_HOLE ? 0x9333ea : 0x38bdf8, 0.45);
            }
            a.mesh.parent?.remove(a.mesh);
            this.disposeObject3D(a.mesh);
            this.arrows.splice(i, 1);
          } else {
            const dmg = this.player.takeDamage(a.damage, hit.zone === 'head' ? 1.4 : 1.0);
            const kbScale = a.type === ArrowType.DRAGON || a.type === ArrowType.HEAVY || a.type === ArrowType.DIVINE_LASER || a.type === ArrowType.WIND_BLADE ? 0.62 : 0.44;
            this.player.body.applyImpulse(hit.nodeIndex, a.vx * kbScale, a.vy * 0.32 + 2.8, 0);
            if (a.type === ArrowType.FIRE || a.type === ArrowType.DRAGON) this.player.burnTimer = 3.2;
            if (a.type === ArrowType.ICE || a.type === ArrowType.GLACIER) {
              this.player.freezeTimer = Math.max(this.player.freezeTimer, a.type === ArrowType.GLACIER ? 2.8 : 2.2);
              this.sound.playIceShatter();
            }
            if (a.type === ArrowType.POISON || a.type === ArrowType.SHADOW || a.type === ArrowType.ACID || a.type === ArrowType.CURSED || a.type === ArrowType.SOUL_REAPER) {
              this.player.poisonTimer = Math.max(this.player.poisonTimer, a.type === ArrowType.ACID || a.type === ArrowType.CURSED || a.type === ArrowType.SOUL_REAPER ? 3.8 : 3.0);
            }
            if (
              a.type === ArrowType.ELECTRIC ||
              a.type === ArrowType.LASER ||
              a.type === ArrowType.EMPEROR ||
              a.type === ArrowType.THUNDER ||
              a.type === ArrowType.PLASMA ||
              a.type === ArrowType.DIVINE_LASER
            ) {
              this.sound.playElectric();
              this.particles.spawnLightningBolt(
                hit.hitX,
                hit.hitY + (a.type === ArrowType.DIVINE_LASER ? 5.2 : 3.2),
                hit.hitX,
                hit.hitY,
                a.type === ArrowType.EMPEROR || a.type === ArrowType.DIVINE_LASER
                  ? 0xffd700
                  : a.type === ArrowType.LASER || a.type === ArrowType.PLASMA
                    ? 0x22d3ee
                    : a.type === ArrowType.THUNDER
                      ? 0xfef08a
                      : 0x56f5ff
              );
            }
            this.hitFlashKey++;
            this.shakeIntensity = Math.max(this.shakeIntensity, a.type === ArrowType.DRAGON || a.type === ArrowType.DIVINE_LASER ? 0.44 : 0.32);
            this.sound.playHit(false, true);
            const hitColor =
              a.type === ArrowType.ICE
                ? '#7dd3fc'
                : a.type === ArrowType.POISON || a.type === ArrowType.ACID
                  ? '#a3e635'
                  : a.type === ArrowType.SHADOW || a.type === ArrowType.CURSED
                    ? '#c084fc'
                    : a.type === ArrowType.ELECTRIC || a.type === ArrowType.LASER || a.type === ArrowType.THUNDER || a.type === ArrowType.PLASMA
                      ? '#56f5ff'
                      : a.type === ArrowType.DIVINE_LASER
                        ? '#fde047'
                        : '#ff5e4d';
            this.spawnDamagePopup(hit.hitX, hit.hitY + 0.65, `-${dmg}`, hitColor, hit.zone === 'head');
            this.particles.spawnBurst(hit.hitX, hit.hitY, 0, a.type === ArrowType.ICE ? 0x7dd3fc : a.type === ArrowType.ACID ? 0xa3e635 : a.type === ArrowType.CURSED ? 0xc084fc : a.type === ArrowType.ELECTRIC || a.type === ArrowType.THUNDER || a.type === ArrowType.PLASMA ? 0x45f3ff : 0xff4433, 10, 5.5, 0.11);

            a.stuck = true;
            this.player.visual.attachStuckArrow(a.mesh, hit.zone, a.mesh.position, a.mesh.quaternion);
            this.arrows.splice(i, 1);
          }
        }
      }

      if (hitSomething) continue;

      // 2b. Check collision with destructible wooden shields (Castle Defense)
      for (const sh of this.activeShields) {
        if (!sh.alive) continue;
        if (
          a.x >= sh.x - sh.width * 0.65 &&
          a.x <= sh.x + sh.width * 0.65 &&
          a.y >= sh.y - sh.height * 0.5 &&
          a.y <= sh.y + sh.height * 0.5
        ) {
          hitSomething = true;
          const dmgMult = a.type === ArrowType.EXPLOSIVE || a.type === ArrowType.BOMB || a.type === ArrowType.DYNAMITE ? 2.4 : 1.0;
          sh.hp -= a.damage * dmgMult;
          this.particles.spawnBurst(a.x, a.y, 0, 0x8f5b2e, 9, 5.2, 0.12);
          if (a.type === ArrowType.EXPLOSIVE || a.type === ArrowType.BOMB || a.type === ArrowType.DYNAMITE) {
            hitSomething = true;
            this.triggerExplosion(a.x, a.y, spec.blastRadius ?? 3.3, a.damage, 20, a.owner);
            a.mesh.parent?.remove(a.mesh);
            this.disposeObject3D(a.mesh);
            this.arrows.splice(i, 1);
          } else if (spec.pierces) {
            this.sound.playSurfaceHit();
            sh.mesh.rotation.z = (Math.random() - 0.5) * 0.2;
          } else {
            hitSomething = true;
            this.sound.playSurfaceHit();
            sh.mesh.rotation.z = (Math.random() - 0.5) * 0.16;
            a.stuck = true;
            a.vx = 0;
            a.vy = 0;
            sh.mesh.attach(a.mesh);
            this.arrows.splice(i, 1);
          }
          if (sh.hp <= 0) {
            sh.alive = false;
            sh.mesh.visible = false;
            this.particles.spawnBurst(sh.x, sh.y, 0, 0x7c4a21, 18, 7.5, 0.18, -15, 0.85);
            this.sound.playExplosion();
            this.spawnDamagePopup(sh.x, sh.y + 1.0, 'SHATTERED!', '#e6b85c', false);
          }
          break;
        }
      }

      if (hitSomething) continue;

      // 2c. Check collision with spinning temple traps (arrows bounce/spark off)
      for (const tr of this.activeTraps) {
        if (Math.hypot(a.x - tr.x, a.y - tr.y) <= tr.radius) {
          hitSomething = true;
          this.sound.playHit(false, true);
          this.particles.spawnBurst(a.x, a.y, 0, 0xffd07a, 8, 6, 0.09);
          a.mesh.parent?.remove(a.mesh);
          this.disposeObject3D(a.mesh);
          this.arrows.splice(i, 1);
          break;
        }
      }

      if (hitSomething) continue;

      // 3. Check collision with arena platforms
      for (let pi = 0; pi < platforms.length; pi++) {
        const p = platforms[pi];
        if (
          a.x >= p.x - p.width * 0.5 &&
          a.x <= p.x + p.width * 0.5 &&
          a.y >= p.y - p.height * 0.5 &&
          a.y <= p.y + p.height * 0.5
        ) {
          if (a.type === ArrowType.EXPLOSIVE || a.type === ArrowType.BOMB || a.type === ArrowType.DYNAMITE) {
            const rad = spec.blastRadius ?? 3.6;
            this.triggerExplosion(a.x, a.y, rad, a.damage, 24, a.owner);
            if (spec.chainBlasts && spec.chainBlasts > 1) {
              for (let cb = 1; cb < spec.chainBlasts; cb++) {
                this.pendingChainBlasts.push({
                  x: a.x + (Math.random() - 0.5) * 3.0,
                  y: a.y + Math.random() * 1.1,
                  timer: cb * 0.22,
                  radius: rad * 0.85,
                  damage: a.damage * 0.72,
                });
              }
            }
            a.mesh.parent?.remove(a.mesh);
            this.disposeObject3D(a.mesh);
            this.arrows.splice(i, 1);
          } else {
            a.stuck = true;
            a.stuckPlatformIndex = pi;
            a.vx = 0;
            a.vy = 0;
            this.sound.playSurfaceHit();
            this.particles.spawnBurst(a.x, a.y, 0, 0xd9c29c, 6, 4.2, 0.09);
          }
          hitSomething = true;
          break;
        }
      }

      if (!hitSomething && (a.y < -25 || Math.abs(a.x) > 45 || a.age > 8)) {
        a.mesh.parent?.remove(a.mesh);
        this.disposeObject3D(a.mesh);
        this.arrows.splice(i, 1);
      }
    }
  }

  private updateTrajectoryArc(): void {
    if (!this.saveData.showTrajectory || !this.player || !this.player.isDrawing || this.phase !== GamePhase.PLAYING) {
      this.trajectoryLine.visible = false;
      return;
    }

    const origin = this.player.body.getBowTipOrigin(this.player.aimAngle);
    const { vx, vy } = this.player.getLaunchVelocity();
    const pos = this.trajectoryLine.geometry.getAttribute('position') as THREE.BufferAttribute;

    const spec = ARROW_SPECS[this.player.selectedArrow];
    (this.trajectoryLine.material as THREE.LineDashedMaterial).color.setHex(spec.trailColor);

    const timeStep = 0.048;
    const g = GRAVITY * spec.gravityMultiplier * this.activeGravityScale;
    const windMult =
      this.player.selectedArrow === ArrowType.WIND_BLADE || this.player.selectedArrow === ArrowType.INFINITY_GOD
        ? 0.45
        : 1.0;
    const windAx = this.activeWindForce * windMult;
    for (let i = 0; i < this.trajectorySteps; i++) {
      const t = i * timeStep;
      const px = origin.x + vx * t + 0.5 * windAx * t * t;
      const py = origin.y + vy * t + 0.5 * g * t * t;
      pos.setXYZ(i, px, py, 0.12);
    }
    pos.needsUpdate = true;
    this.trajectoryLine.computeLineDistances();
    this.trajectoryLine.visible = true;
  }

  private checkMatchState(): void {
    if (this.phase !== GamePhase.PLAYING || !this.player) return;

    // Player defeated?
    if (this.player.hp <= 0 || this.player.body.fellOutOfWorld) {
      this.player.hp = 0;
      this.player.body.triggerDeathRagdoll(-1, 0.8, 16);
      this.phase = GamePhase.DEFEAT;
      this.trajectoryLine.visible = false;
      this.sound.playDefeat();
      this.sound.setBossMusicMode('normal');
      this.persistSave();
      this.pushSnapshot(true);
      return;
    }

    // All enemies in current wave defeated?
    const remaining = this.enemies.filter((e) => e.alive).length;
    const totalWaves = this.currentLevel.waves?.length ?? 1;
    if (remaining === 0 && this.enemies.length > 0 && this.waveTransitionTimer <= 0) {
      if (this.currentLevel.waves && this.currentWaveIndex < totalWaves - 1) {
        // Trigger next wave transition!
        this.currentWaveIndex++;
        this.waveTransitionTimer = 2.0;
        const nextWave = this.currentLevel.waves[this.currentWaveIndex];
        this.sound.playArrowUnlock();
        this.showNotice(`Wave Cleared! ${nextWave.name} incoming...`);
        // Grant a fair small heal + stamina refill + Ultimate charge between intense waves
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + Math.round(this.player.maxHp * 0.25));
        this.player.stamina = this.player.maxStamina;
        this.ultimateCharge = 100;
        this.pushSnapshot(true);
        return;
      }

      this.phase = GamePhase.VICTORY;
      this.trajectoryLine.visible = false;
      this.sound.playVictory();
      this.sound.setBossMusicMode('normal');

      const hpRatio = this.player.hp / Math.max(1, this.player.maxHp);
      this.starsEarned = hpRatio > 0.72 ? 3 : hpRatio > 0.35 ? 2 : 1;

      if (!this.saveData.rewardedLevels) this.saveData.rewardedLevels = [];
      if (!this.saveData.rewardedWorlds) this.saveData.rewardedWorlds = [];
      if (!this.saveData.unlockedSkins) this.saveData.unlockedSkins = ['classic'];

      const firstClear = !this.saveData.rewardedLevels.includes(this.currentLevel.id);
      this.isFirstClear = firstClear;

      // Full reward on first completion; 25% replay gold + 1 skull on repeat clears
      const reward = firstClear
        ? this.currentLevel.coinReward
        : Math.max(25, Math.round(this.currentLevel.coinReward * 0.25));
      this.levelCoinsEarned += reward;
      this.saveData.coins += reward;

      const skullReward = firstClear ? this.currentLevel.skullReward : Math.max(1, Math.round(this.currentLevel.skullReward * 0.2));
      this.levelSkullsEarned += skullReward;
      this.saveData.skulls += skullReward;
      this.saveData.xp += Math.round(reward * 0.45);

      if (firstClear) {
        this.saveData.rewardedLevels.push(this.currentLevel.id);
      }

      const prev = this.saveData.completedLevels[this.currentLevel.id];
      this.saveData.completedLevels[this.currentLevel.id] = {
        bestScore: Math.max(prev?.bestScore ?? 0, this.score),
        stars: Math.max(prev?.stars ?? 0, this.starsEarned),
      };
      if (this.currentLevel.id >= this.saveData.unlockedLevel && this.currentLevel.id < LEVELS.length) {
        this.saveData.unlockedLevel = this.currentLevel.id + 1;
      }

      // Unlock new arrow types (single or legendary multi-weapon bundles)
      const rewardList: ArrowType[] = [
        ...(this.currentLevel.unlockArrowReward ? [this.currentLevel.unlockArrowReward] : []),
        ...(this.currentLevel.unlockArrowRewards ?? []),
      ];
      let unlockedAny = false;
      for (const unlockType of rewardList) {
        if (!this.saveData.unlockedArrows.includes(unlockType)) {
          this.saveData.unlockedArrows.push(unlockType);
          if (!this.newlyUnlockedArrow) this.newlyUnlockedArrow = unlockType;
          this.newlyUnlockedArrows.push(unlockType);
          this.saveData.ammo[unlockType] = Math.min(this.player.maxArrowCapacity, (this.saveData.ammo[unlockType] ?? 0) + 6);
          unlockedAny = true;
        }
      }
      if (unlockedAny) {
        this.sound.playArrowUnlock();
      } else if (this.currentLevel.id % 2 === 0) {
        for (const t of this.saveData.unlockedArrows) {
          if (!ARROW_SPECS[t].infinite) {
            this.saveData.ammo[t] = Math.min(this.player.maxArrowCapacity, (this.saveData.ammo[t] ?? 0) + 1);
          }
        }
      }

      // Level-specific 3D player skin reward
      if (this.currentLevel.skinReward && !this.saveData.unlockedSkins.includes(this.currentLevel.skinReward)) {
        this.saveData.unlockedSkins.push(this.currentLevel.skinReward);
        this.newlyUnlockedSkin = this.currentLevel.skinReward;
      }

      // Grant Champion Title
      if (this.currentLevel.championTitle) {
        if (!this.saveData.unlockedTitles) this.saveData.unlockedTitles = [];
        if (!this.saveData.unlockedTitles.includes(this.currentLevel.championTitle)) {
          this.saveData.unlockedTitles.push(this.currentLevel.championTitle);
        }
        this.newlyUnlockedTitle = this.currentLevel.championTitle;
      }

      // Check World completion bonus (deduplicated via rewardedWorlds)
      for (const w of WORLDS) {
        if (this.saveData.rewardedWorlds.includes(w.id)) continue;
        let allCleared = true;
        for (let lv = w.levelStart; lv <= w.levelEnd; lv++) {
          if (!this.saveData.completedLevels[lv]) {
            allCleared = false;
            break;
          }
        }
        if (allCleared) {
          this.saveData.rewardedWorlds.push(w.id);
          this.newlyCompletedWorldName = w.name;
          this.saveData.coins += w.completionCoins;
          this.saveData.skulls += w.completionSkulls;
          this.levelCoinsEarned += w.completionCoins;
          this.levelSkullsEarned += w.completionSkulls;
          if (w.completionSkin && !this.saveData.unlockedSkins.includes(w.completionSkin)) {
            this.saveData.unlockedSkins.push(w.completionSkin);
            this.newlyUnlockedSkin = w.completionSkin;
          }
          if (w.completionTitle) {
            if (!this.saveData.unlockedTitles) this.saveData.unlockedTitles = [];
            if (!this.saveData.unlockedTitles.includes(w.completionTitle)) {
              this.saveData.unlockedTitles.push(w.completionTitle);
            }
            this.newlyUnlockedTitle = w.completionTitle;
          }
          if (w.completionWeapon && !this.saveData.unlockedArrows.includes(w.completionWeapon)) {
            this.saveData.unlockedArrows.push(w.completionWeapon);
            this.newlyUnlockedArrows.push(w.completionWeapon);
            if (!this.newlyUnlockedArrow) this.newlyUnlockedArrow = w.completionWeapon;
            this.saveData.ammo[w.completionWeapon] = Math.min(
              this.player.maxArrowCapacity,
              (this.saveData.ammo[w.completionWeapon] ?? 0) + 8
            );
          }
          break;
        }
      }

      // Grant extra ammo for Ultimate Legendary Weapons on Level 60 / Level 70 Grand Victory
      if (this.currentLevel.id >= 60) {
        const legendaries: ArrowType[] = [
          ArrowType.GOLDEN_DRAGON,
          ArrowType.THUNDER,
          ArrowType.ROCKET,
          ArrowType.SNIPER,
          ArrowType.ACID,
        ];
        if (this.currentLevel.id >= 70) {
          legendaries.push(
            ArrowType.PLASMA,
            ArrowType.HELLFIRE,
            ArrowType.CURSED,
            ArrowType.DIVINE_LASER,
            ArrowType.ULTIMATE_DRAGON
          );
        }
        if (this.currentLevel.id >= 80) {
          const l80Weapons: ArrowType[] = [
            ArrowType.WIND_BLADE,
            ArrowType.MAGMA,
            ArrowType.GLACIER,
            ArrowType.SOUL_REAPER,
            ArrowType.SANDSTORM,
            ArrowType.AQUA_TRIDENT,
            ArrowType.BLACK_HOLE,
            ArrowType.INFINITY_GOD,
          ];
          for (const wt of l80Weapons) {
            if (!this.saveData.unlockedArrows.includes(wt)) {
              this.saveData.unlockedArrows.push(wt);
              this.newlyUnlockedArrows.push(wt);
            }
            legendaries.push(wt);
          }
          if (!this.saveData.unlockedSkins.includes('god_emperor')) {
            this.saveData.unlockedSkins.push('god_emperor');
            this.newlyUnlockedSkin = 'god_emperor';
          }
          this.newlyUnlockedArrow = ArrowType.INFINITY_GOD;
        }
        const minAmmo = this.currentLevel.id >= 80 ? 25 : this.currentLevel.id >= 70 ? 20 : 15;
        for (const lt of legendaries) {
          this.saveData.ammo[lt] = Math.min(
            Math.max(this.player.maxArrowCapacity, minAmmo),
            Math.max(minAmmo, this.saveData.ammo[lt] ?? 0)
          );
        }
      }

      const pc = this.player.body.getCenterPosition();
      this.particles.spawnConfetti(pc.x, pc.y + 2);
      if (this.currentLevel.id >= 10) {
        this.particles.spawnFireworks(pc.x, pc.y + 2.5);
        this.victoryCelebrationTimer =
          this.currentLevel.id >= 80
            ? 0.4
            : this.currentLevel.id >= 70
              ? 0.5
              : this.currentLevel.id >= 60
                ? 0.65
                : 1.2;
      }
      this.persistSave();
      this.pushSnapshot(true);
    }
  }

  private stepSimulation(dt: number): void {
    // Slow-motion scaling for dramatic headshots & boss kills
    let simDt = dt;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      simDt = dt * 0.34;
    }

    this.elapsed += simDt;

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeText = null;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Animate environment clouds, lava, floating rocks & flickering braziers
    if (this.env) {
      for (const cloud of this.env.clouds) {
        cloud.position.x += (cloud.userData.speed as number) * simDt;
        if (cloud.position.x > 48) cloud.position.x = -48;
      }
      if (this.env.lavaMesh) {
        const m = this.env.lavaMesh.material as THREE.MeshStandardMaterial;
        if (m.map) {
          m.map.offset.x += simDt * 0.04;
          m.map.offset.y += simDt * 0.025;
        }
        if (this.currentLevel.risingLava && this.phase === GamePhase.PLAYING) {
          const rise = (Math.sin(this.elapsed * 0.52) * 0.5 + 0.5) * 4.8;
          const lavaTopY = this.baseLavaY + rise;
          this.env.lavaMesh.position.y = lavaTopY;
          if (this.player && !this.player.body.isRagdoll && this.hazardHitCooldown <= 0 && this.player.body.rootY < lavaTopY + 0.7) {
            const dmg = this.player.takeDamage(18, 1.0);
            this.player.burnTimer = Math.max(this.player.burnTimer, 3.0);
            this.player.body.applyImpulse(1, 0, 22, 0);
            this.hazardHitCooldown = 0.75;
            this.hitFlashKey++;
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
            this.sound.playExplosion();
            this.particles.spawnBurst(this.player.body.rootX, lavaTopY + 0.4, 0, 0xff5a1f, 16, 7, 0.18, 2.0, 0.65);
            this.spawnDamagePopup(this.player.body.rootX, this.player.body.rootY + 1.2, `-${dmg}`, '#ff6b22', false, 'LAVA!');
          }
        }
      }
      // Subtle shifting sky/fog tint for Multiverse (L79) and Ultimate God Apocalypse (L80)
      if (this.phase === GamePhase.PLAYING && (this.currentLevel.id === 79 || this.currentLevel.id === 80)) {
        const hue = (this.elapsed * 0.035 + (this.currentLevel.id === 80 ? 0.92 : 0.72)) % 1;
        const shiftColor = new THREE.Color().setHSL(hue, this.currentLevel.id === 80 ? 0.42 : 0.52, this.currentLevel.id === 80 ? 0.11 : 0.14);
        if (this.scene.fog instanceof THREE.Fog) {
          this.scene.fog.color.lerp(shiftColor, simDt * 0.8);
          this.scene.background = this.scene.fog.color;
        }
      }
      for (const fr of this.env.floatingRocks) {
        fr.mesh.position.y = fr.baseY + Math.sin(this.elapsed * fr.speed + fr.phase) * 0.65;
        fr.mesh.rotation.y += simDt * 0.28;
      }
      for (const f of this.env.flickerLights) {
        f.light.intensity = f.base + Math.sin(this.elapsed * 9 + f.phase) * 1.3;
      }
    }

    this.particles.update(simDt, this.elapsed);

    // Repeating fireworks celebration after conquering Level 10+ boss realms!
    if (this.phase === GamePhase.VICTORY && this.currentLevel.id >= 10) {
      this.victoryCelebrationTimer -= dt;
      if (this.victoryCelebrationTimer <= 0) {
        this.victoryCelebrationTimer = this.currentLevel.id === LEVELS.length ? 1.4 : 2.1;
        const pc = this.player ? this.player.body.getCenterPosition() : { x: 0, y: 2 };
        this.particles.spawnFireworks(pc.x + (Math.random() - 0.5) * 8, pc.y + 2 + Math.random() * 2);
      }
    }

    // Pause keeps camera gentle and freezes floating popups
    if (this.phase === GamePhase.PAUSED) {
      return;
    }

    // Decay dt-driven floating damage popups cleanly (no unmanaged setTimeout)
    for (let i = this.floatingDamages.length - 1; i >= 0; i--) {
      this.floatingDamages[i].life -= dt;
      if (this.floatingDamages[i].life <= 0) {
        this.floatingDamages.splice(i, 1);
      }
    }

    // Hit-stop micro-freeze for crunchy headshot/explosion feel
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    // Animate moving platforms and smoothly carry grounded characters & stuck arrows
    if (this.env) {
      for (let i = 0; i < this.activePlatforms.length; i++) {
        const p = this.activePlatforms[i];
        if (!p.move) continue;
        const base = this.platformBasePos[i];
        const prevX = p.x;
        const prevY = p.y;
        const offset = Math.sin(this.elapsed * p.move.speed + (p.move.phase ?? 0)) * p.move.range;
        if (p.move.axis === 'x') p.x = base.x + offset;
        else p.y = base.y + offset;
        const dx = p.x - prevX;
        const dy = p.y - prevY;

        const grp = this.env.platformGroups[i];
        if (grp) grp.position.set(p.x, p.y, p.z);

        // Carry player seamlessly when standing on this moving platform
        if (this.player && !this.player.body.isRagdoll && this.player.body.grounded && this.player.body.platformIndex === i) {
          this.player.body.rootX += dx;
          this.player.body.rootY += dy;
          for (const n of this.player.body.nodes) {
            n.x += dx;
            n.px += dx;
            n.y += dy;
            n.py += dy;
          }
        }

        // Carry enemies seamlessly when standing on this moving platform
        for (const en of this.enemies) {
          if (!en.body.isRagdoll && en.body.grounded && en.body.platformIndex === i) {
            en.body.rootX += dx;
            en.body.rootY += dy;
            for (const n of en.body.nodes) {
              n.x += dx;
              n.px += dx;
              n.y += dy;
              n.py += dy;
            }
          }
        }

        // Move any arrows stuck directly in this platform
        for (const a of this.arrows) {
          if (a.stuck && a.stuckPlatformIndex === i) {
            a.x += dx;
            a.y += dy;
            a.mesh.position.set(a.x, a.y, a.z);
          }
        }
      }
    }

    // Special mechanics tick (only during active combat)
    if (this.phase === GamePhase.PLAYING) {
      if (this.hazardHitCooldown > 0) this.hazardHitCooldown = Math.max(0, this.hazardHitCooldown - dt);

      // Gentle shield wobble recovery
      for (const sh of this.activeShields) {
        if (sh.alive) sh.mesh.rotation.z *= Math.pow(0.05, dt);
      }

      // 1. Moving arena traps (rotating blades, fire orbs, and spikes)
      for (const tr of this.activeTraps) {
        const off = Math.sin(this.elapsed * tr.speed + tr.phase) * tr.range;
        tr.x = tr.axis === 'x' ? tr.baseX + off : tr.baseX;
        tr.y = tr.axis === 'y' ? tr.baseY + off : tr.baseY;
        tr.mesh.position.set(tr.x, tr.y, 0);
        tr.mesh.rotation.z += dt * (tr.kind === 'blade' ? 6.2 : tr.kind === 'fire_orb' ? 2.8 : tr.kind === 'electric' ? 5.0 : 4.2);

        if (this.player && !this.player.body.isRagdoll && this.hazardHitCooldown <= 0) {
          const pc = this.player.body.getCenterPosition();
          if (Math.hypot(pc.x - tr.x, pc.y - tr.y) < tr.radius + 0.55) {
            const baseDmg =
              tr.kind === 'laser'
                ? 25
                : tr.kind === 'dark_magic'
                  ? 24
                  : tr.kind === 'fire_orb'
                    ? 20
                    : tr.kind === 'electric'
                      ? 22
                      : tr.kind === 'spike'
                        ? 18
                        : 16;
            const dmg = this.player.takeDamage(baseDmg, 1.0);
            const knockY = tr.kind === 'spike' ? 13 : 9;
            this.player.body.applyImpulse(1, (pc.x >= tr.x ? 1 : -1) * 18, knockY, 0);
            if (tr.kind === 'fire_orb') {
              this.player.burnTimer = Math.max(this.player.burnTimer, 3.0);
              this.particles.spawnBurst(pc.x, pc.y, 0, 0xff5a1f, 14, 6.0, 0.16, 1.5, 0.65);
            } else if (tr.kind === 'electric') {
              this.sound.playElectric();
              this.particles.spawnLightningBolt(tr.x, tr.y + 4.5, pc.x, pc.y, 0x38bdf8);
              this.particles.spawnBurst(pc.x, pc.y, 0, 0x38bdf8, 16, 7.2, 0.18, 0.6, 0.55);
              this.lightningFlashKey++;
            } else if (tr.kind === 'laser') {
              this.sound.playElectric();
              this.particles.spawnShockwaveRing(pc.x, pc.y, 0, 2.2, 0xf43f5e, 0.3);
              this.particles.spawnBurst(pc.x, pc.y, 0, 0xf43f5e, 16, 7.5, 0.16, 0.4, 0.55);
            } else if (tr.kind === 'dark_magic') {
              this.player.poisonTimer = Math.max(this.player.poisonTimer, 3.2);
              this.particles.spawnShockwaveRing(pc.x, pc.y, 0, 2.5, 0xa855f7, 0.35);
              this.particles.spawnBurst(pc.x, pc.y, 0, 0xa855f7, 16, 6.8, 0.2, 1.2, 0.65);
            } else {
              this.particles.spawnBurst(pc.x, pc.y, 0, 0xe2e8f0, 10, 5.5, 0.12);
            }
            this.hitFlashKey++;
            this.hazardHitCooldown = 0.8;
            this.shakeIntensity = Math.max(this.shakeIntensity, tr.kind === 'electric' || tr.kind === 'laser' ? 0.48 : 0.35);
            this.sound.playHit(false, true);
            this.spawnDamagePopup(
              pc.x,
              pc.y + 1.0,
              `-${dmg}`,
              tr.kind === 'fire_orb'
                ? '#ff6b22'
                : tr.kind === 'electric'
                  ? '#38bdf8'
                  : tr.kind === 'laser'
                    ? '#f43f5e'
                    : tr.kind === 'dark_magic'
                      ? '#c084fc'
                      : '#ff7847',
              false,
              tr.kind === 'fire_orb'
                ? 'BURN!'
                : tr.kind === 'electric'
                  ? 'SHOCK!'
                  : tr.kind === 'laser'
                    ? 'LASER!'
                    : tr.kind === 'dark_magic'
                      ? 'CURSE!'
                      : tr.kind === 'spike'
                        ? 'SPIKE!'
                        : 'BLADE!'
            );
          }
        }
      }

      // 2. Erupting volcanic lava vents (Lava Arena)
      for (const vent of this.activeVents) {
        vent.timer -= dt;
        const mat = vent.mesh.material as THREE.MeshStandardMaterial;
        const p = this.activePlatforms[vent.platformIndex];
        if (!p) continue;
        const topY = p.y + p.height * 0.5;
        if (vent.timer <= 1.1 && vent.timer > 0) {
          vent.warning = true;
          mat.emissiveIntensity = 1.3 + Math.sin(this.elapsed * 22) * 0.9;
        } else if (vent.timer <= 0) {
          vent.warning = false;
          vent.timer = 4.6 + Math.random() * 1.8;
          mat.emissiveIntensity = 0.65;
          this.particles.spawnBurst(p.x, topY + 0.3, 0, 0xff5a1f, 16, 9, 0.24, -10, 0.65);
          this.particles.spawnBurst(p.x, topY + 0.6, 0, 0xffd24c, 10, 11, 0.18, -8, 0.55);
          this.sound.playExplosion();
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);

          // Damage & launch player or enemies standing on the erupting vent
          if (this.player && !this.player.body.isRagdoll) {
            const pc = this.player.body.getCenterPosition();
            if (Math.abs(pc.x - p.x) < 1.6 && Math.abs(pc.y - topY) < 2.2) {
              const dmg = this.player.takeDamage(14, 1.0);
              this.player.body.applyRadialExplosion(p.x, topY, 0, 2.8, 18);
              this.player.burnTimer = 2.5;
              this.hitFlashKey++;
              this.spawnDamagePopup(pc.x, pc.y + 1.0, `-${dmg}`, '#ff6a2b', false, 'ERUPTION!');
            }
          }
          for (const en of this.enemies) {
            if (!en.alive) continue;
            const ec = en.body.getCenterPosition();
            if (Math.abs(ec.x - p.x) < 1.6 && Math.abs(ec.y - topY) < 2.2) {
              const res = en.takeDamage(22, 1.0, 15);
              en.body.applyRadialExplosion(p.x, topY, 0, 2.8, 19);
              en.burnTimer = 2.5;
              this.spawnDamagePopup(ec.x, ec.y + 1.0, `${res.dmg}`, '#ff8c3b', false, 'LAVA');
              if (res.killed) this.handleEnemyKilled(en, 0, 1.4, 20, false);
            }
          }
        } else {
          mat.emissiveIntensity = 0.55 + Math.sin(this.elapsed * 3) * 0.12;
        }
      }

      // 3. Falling sky boulder hazards (Sky Battle & Explosive Boulders in Levels 11-12)
      if (this.currentLevel.hasFallingHazards) {
        this.fallingSpawnTimer -= simDt;
        if (this.fallingSpawnTimer <= 0) {
          this.fallingSpawnTimer = this.currentLevel.explosiveBoulders
            ? 1.9 + Math.random() * 1.3
            : 2.3 + Math.random() * 1.4;
          const plat = this.activePlatforms[Math.floor(Math.random() * this.activePlatforms.length)];
          const sx = (plat ? plat.x : 0) + (Math.random() - 0.5) * 3.0;
          const mesh = new THREE.Mesh(this.boulderGeo, this.boulderMat);
          mesh.position.set(sx, 14.5, 0);
          mesh.castShadow = true;
          this.scene.add(mesh);
          this.fallingHazards.push({ x: sx, y: 14.5, vy: -3.5, radius: 0.72, mesh });
        }

        for (let hi = this.fallingHazards.length - 1; hi >= 0; hi--) {
          const h = this.fallingHazards[hi];
          h.vy += GRAVITY * 0.55 * simDt;
          h.y += h.vy * simDt;
          h.mesh.position.set(h.x, h.y, 0);
          h.mesh.rotation.x += simDt * 3;
          h.mesh.rotation.z += simDt * 2.4;

          let remove = h.y < -20;

          if (!remove && this.player && !this.player.body.isRagdoll) {
            const pc = this.player.body.getCenterPosition();
            if (Math.hypot(pc.x - h.x, pc.y - h.y) < h.radius + 0.65) {
              if (this.currentLevel.explosiveBoulders) {
                this.triggerExplosion(h.x, h.y, 2.8, 16, 16, 'enemy');
              } else {
                const dmg = this.player.takeDamage(15, 1.0);
                this.player.body.applyImpulse(1, (pc.x >= h.x ? 1 : -1) * 14, -8, 0);
                this.hitFlashKey++;
                this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
                this.sound.playExplosion();
                this.spawnDamagePopup(pc.x, pc.y + 1.1, `-${dmg}`, '#ff9457', false, 'CRUSH!');
                this.particles.spawnBurst(h.x, h.y, 0, 0x8f877b, 12, 6, 0.16);
              }
              remove = true;
            }
          }

          if (!remove) {
            for (const en of this.enemies) {
              if (!en.alive) continue;
              const ec = en.body.getCenterPosition();
              if (Math.hypot(ec.x - h.x, ec.y - h.y) < h.radius + 0.7) {
                if (this.currentLevel.explosiveBoulders) {
                  this.triggerExplosion(h.x, h.y, 2.8, 22, 14, 'enemy');
                } else {
                  const res = en.takeDamage(28, 1.0, 10);
                  en.body.applyImpulse(1, (ec.x >= h.x ? 1 : -1) * 12, -9, 0);
                  this.particles.spawnBurst(h.x, h.y, 0, 0x8f877b, 12, 6, 0.16);
                  this.spawnDamagePopup(ec.x, ec.y + 1.1, `${res.dmg}`, '#e8c488', false);
                  if (res.killed) this.handleEnemyKilled(en, 0, -1, 18, false);
                }
                remove = true;
                break;
              }
            }
          }

          if (!remove) {
            for (const p of this.activePlatforms) {
              if (h.x >= p.x - p.width * 0.5 && h.x <= p.x + p.width * 0.5 && h.y <= p.y + p.height * 0.5 + h.radius * 0.6 && h.y >= p.y - 1.5) {
                if (this.currentLevel.explosiveBoulders) {
                  this.triggerExplosion(h.x, h.y, 2.8, 16, 16, 'enemy');
                } else {
                  this.particles.spawnBurst(h.x, h.y, 0, 0xa89f92, 10, 5.5, 0.14);
                  this.sound.playSurfaceHit();
                }
                remove = true;
                break;
              }
            }
          }

          if (remove) {
            this.scene.remove(h.mesh);
            this.fallingHazards.splice(hi, 1);
          }
        }
      }

      // 3b. Wave transition spawner (Levels 11 & 12 multi-wave encounters)
      if (this.waveTransitionTimer > 0 && this.currentLevel.waves) {
        this.waveTransitionTimer -= dt;
        if (this.waveTransitionTimer <= 0) {
          this.waveTransitionTimer = 0;
          const nextWave = this.currentLevel.waves[this.currentWaveIndex];
          if (nextWave) {
            for (const old of this.enemies) {
              this.scene.remove(old.visual.group);
              old.dispose();
            }
            this.enemies = [];
            for (const eDef of nextWave.enemies) {
              const en = new EnemyAI(eDef, this.textures.contactShadow);
              en.body.gravityScale = this.activeGravityScale;
              this.enemies.push(en);
              this.scene.add(en.visual.group);
              const c = en.body.getCenterPosition();
              this.particles.spawnBurst(c.x, c.y, 0, eDef.type === EnemyType.BOSS ? 0xf59e0b : 0xa855f7, 16, 8, 0.2, -5, 0.65);
            }
            if (nextWave.enemies.some((e) => e.type === EnemyType.BOSS)) {
              this.sound.playBossRoar();
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
              this.lightningFlashKey++;
            }
            this.syncBossMusicMode();
            this.showNotice(nextWave.name);
            this.pushSnapshot(true);
          }
        }
      }

      // 3c. Lingering poison clouds (AoE DoT ticks)
      for (let pi = this.poisonClouds.length - 1; pi >= 0; pi--) {
        const cloud = this.poisonClouds[pi];
        cloud.life -= simDt;
        cloud.tickTimer -= simDt;
        if (Math.random() < 0.35) {
          this.particles.spawnBurst(
            cloud.x + (Math.random() - 0.5) * 2.4,
            cloud.y + (Math.random() - 0.5) * 1.1,
            0,
            0x84cc16,
            1,
            1.6,
            0.26,
            1.2,
            0.7
          );
        }
        if (cloud.tickTimer <= 0) {
          cloud.tickTimer = 0.6;
          if (cloud.owner === 'enemy') {
            if (this.player && !this.player.body.isRagdoll) {
              const pc = this.player.body.getCenterPosition();
              if (Math.hypot(pc.x - cloud.x, pc.y - cloud.y) <= 2.8) {
                const dmg = this.player.takeDamage(7, 1.0);
                this.player.poisonTimer = Math.max(this.player.poisonTimer, 2.2);
                if (dmg > 0) {
                  this.hitFlashKey++;
                  this.spawnDamagePopup(pc.x, pc.y + 0.9, `-${dmg}`, '#a3e635', false, 'VENOM');
                }
              }
            }
          } else {
            for (const en of this.enemies) {
              if (!en.alive) continue;
              const ec = en.body.getCenterPosition();
              if (Math.hypot(ec.x - cloud.x, ec.y - cloud.y) <= 2.9) {
                const res = en.takeDamage(9, 1.0, 2);
                en.poisonTimer = Math.max(en.poisonTimer, 2.5);
                if (res.dmg > 0) {
                  this.spawnDamagePopup(ec.x, ec.y + 0.9, `${res.dmg}`, '#a3e635', false, 'TOXIN');
                }
                if (res.killed) this.handleEnemyKilled(en, 0, 0.4, 8, false);
              }
            }
          }
        }
        if (cloud.life <= 0) {
          this.poisonClouds.splice(pi, 1);
        }
      }

      // 3d. Apocalypse lightning storm bolts (Level 12)
      if (this.currentLevel.hasLightningStorm) {
        this.lightningTimer -= simDt;
        if (this.lightningTimer <= 0) {
          this.lightningTimer = 3.2 + Math.random() * 2.8;
          const strikeX = (Math.random() - 0.5) * 20;
          const topY = 17;
          const endY = -2;
          this.particles.spawnLightningBolt(strikeX + (Math.random() - 0.5) * 2.2, topY, strikeX, endY, Math.random() < 0.45 ? 0xe879f9 : 0x7ef7ff);
          this.particles.spawnBurst(strikeX, endY + 2, 0, 0xc4b5fd, 10, 6, 0.16, -8, 0.45);
          this.lightningFlashKey++;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
          this.sound.playElectric();
        }
      }

      // 4. Flying collectible apples (Red = HP, Green = Stamina, Golden = Both + Coins)
      this.appleSpawnTimer -= dt;
      if (this.appleSpawnTimer <= 0 && this.flyingApples.length < 2) {
        this.appleSpawnTimer = 8.0 + Math.random() * 4.5;
        this.spawnFlyingApple();
      }

      for (let ai = this.flyingApples.length - 1; ai >= 0; ai--) {
        const ap = this.flyingApples[ai];
        ap.age += dt;
        ap.x += ap.vx * dt;
        ap.y = ap.baseY + Math.sin(this.elapsed * 2.8 + ap.phase) * 0.72;
        ap.mesh.position.set(ap.x, ap.y, 0);
        ap.mesh.rotation.y += dt * 1.9;

        // Touch pickup if player jumps or runs into it
        if (this.player && !this.player.body.isRagdoll) {
          const pc = this.player.body.getCenterPosition();
          if (Math.hypot(pc.x - ap.x, pc.y - ap.y) <= ap.radius + 0.78) {
            this.collectApple(ap, ai);
            continue;
          }
        }

        if (Math.abs(ap.x) > 25 || ap.age > 20) {
          this.scene.remove(ap.mesh);
          ap.mesh.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mat = (obj as THREE.Mesh).material;
              if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
              else mat.dispose();
            }
          });
          this.flyingApples.splice(ai, 1);
        }
      }

      // 5. Floating Battle Energies (Diamond, Fire Bomb, Stone, Rain)
      this.energySpawnTimer -= dt;
      if (this.energySpawnTimer <= 0 && this.flyingEnergies.length < 3) {
        this.energySpawnTimer = 5.4 + Math.random() * 2.2;
        this.spawnBattleEnergy();
      }
      for (let ei = this.flyingEnergies.length - 1; ei >= 0; ei--) {
        const eng = this.flyingEnergies[ei];
        eng.age += dt;
        eng.x += eng.vx * dt;
        eng.y = eng.baseY + Math.sin(this.elapsed * 3.1 + eng.phase) * 0.8;
        eng.mesh.position.set(eng.x, eng.y, 0);
        eng.mesh.rotation.y += dt * 2.4;

        if (this.player && !this.player.body.isRagdoll) {
          const pc = this.player.body.getCenterPosition();
          if (Math.hypot(pc.x - eng.x, pc.y - eng.y) <= eng.radius + 0.9) {
            this.activateBattleEnergy(eng, ei);
            continue;
          }
        }
        if (Math.abs(eng.x) > 25 || eng.age > 20) {
          this.scene.remove(eng.mesh);
          this.disposeObject3D(eng.mesh);
          this.flyingEnergies.splice(ei, 1);
        }
      }

      // 6. Pending TNT / Fire Bomb chain explosions
      for (let bi = this.pendingChainBlasts.length - 1; bi >= 0; bi--) {
        const blast = this.pendingChainBlasts[bi];
        blast.timer -= simDt;
        if (blast.timer <= 0) {
          this.triggerExplosion(blast.x, blast.y, blast.radius, blast.damage, 24, 'player');
          this.pendingChainBlasts.splice(bi, 1);
        }
      }

      // 7. Active Rain Energy monsoon streaks
      if (this.rainStormTimer > 0) {
        this.rainStormTimer = Math.max(0, this.rainStormTimer - dt);
        this.rainFxAccum += dt;
        if (this.rainFxAccum >= 0.045) {
          this.rainFxAccum = 0;
          for (let r = 0; r < 5; r++) {
            const rx = (Math.random() - 0.5) * 32;
            const ry = 13 + Math.random() * 4;
            this.particles.spawnBurst(rx, ry, (Math.random() - 0.5) * 2, 0x38bdf8, 1, 0.8, 0.12, -24, 0.72);
          }
        }
      }
    }

    // Update player
    if (this.player) {
      if (this.phase === GamePhase.PLAYING) {
        // Compute aim angle from bow hand -> pointerWorld
        const bow = this.player.body.getBowOrigin();
        const dx = this.pointerWorld.x - bow.x;
        const dy = this.pointerWorld.y - bow.y;
        this.player.aimAngle = Math.atan2(dy, dx);

        const moveDir =
          this.mobileMove !== 0
            ? this.mobileMove
            : (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
              (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);

        if (this.mobileJumpBuffer > 0) {
          this.mobileJumpBuffer = Math.max(0, this.mobileJumpBuffer - dt);
        }
        const jumpReq = Boolean(
          this.keys['Space'] || this.keys['KeyW'] || this.keys['ArrowUp'] || this.mobileJumpBuffer > 0
        );
        const downReq = Boolean(
          this.keys['KeyS'] || this.keys['ArrowDown'] || this.mobileDown
        );

        const jumped = this.player.update(simDt, this.activePlatforms, moveDir, jumpReq, downReq);
        if (jumped) {
          this.mobileJumpBuffer = 0;
          this.sound.playJump();
          this.particles.spawnBurst(this.player.body.rootX, this.player.body.rootY + 0.15, 0, 0xfde68a, 8, 4.2, 0.14, -3, 0.35);
        }

        // Keep player safely inside outer arena X walls so steering back to dodge never drops off-screen
        if (this.activePlatforms.length > 0 && !this.player.body.isRagdoll) {
          let minArenaX = Infinity;
          let maxArenaX = -Infinity;
          for (const p of this.activePlatforms) {
            minArenaX = Math.min(minArenaX, p.x - p.width * 0.5);
            maxArenaX = Math.max(maxArenaX, p.x + p.width * 0.5);
          }
          const leftWall = minArenaX + 0.45;
          const rightWall = maxArenaX - 0.45;
          if (this.player.body.rootX < leftWall) {
            this.player.body.rootX = leftWall;
            if (this.player.body.rootVx < 0) this.player.body.rootVx = 0;
          } else if (this.player.body.rootX > rightWall) {
            this.player.body.rootX = rightWall;
            if (this.player.body.rootVx > 0) this.player.body.rootVx = 0;
          }
        }

        if (this.player.isDrawing) {
          this.sound.playBowDraw(this.player.drawCharge);
          const sel = this.player.selectedArrow;
          const selSpec = ARROW_SPECS[sel];
          // Hold-to-rapid-fire support for Rapid Bow, Blaster Gun, and Cyber Laser
          if (selSpec.rapid || sel === ArrowType.BULLET || sel === ArrowType.LASER) {
            this.rapidFireTimer -= dt;
            if (this.rapidFireTimer <= 0 && this.player.drawCharge >= 0.45) {
              const canKeep = selSpec.infinite || (this.saveData.ammo[sel] ?? 0) > 1;
              this.rapidFireTimer = sel === ArrowType.BULLET ? 0.16 : 0.22;
              this.firePlayerArrow();
              if (canKeep && this.activePointerId !== null && this.player) {
                this.player.isDrawing = true;
                this.player.drawCharge = 0.46;
              }
            }
          } else {
            this.rapidFireTimer = 0.14;
          }
        } else {
          this.rapidFireTimer = 0.14;
        }
      } else {
        // Menu/Victory/Defeat idle pose
        this.player.update(simDt, this.activePlatforms, 0, false);
      }
    }

    // Update enemies (hold enemy attacks during brief battle-start grace window)
    if (this.spawnGraceTimer > 0 && this.phase === GamePhase.PLAYING) {
      this.spawnGraceTimer = Math.max(0, this.spawnGraceTimer - dt);
    }
    const playerPos = this.player ? this.player.body.getCenterPosition() : { x: -7, y: 1.5 };
    const allowAttack = this.phase === GamePhase.PLAYING && this.spawnGraceTimer <= 0;
    const spawnedMinions: EnemyAI[] = [];
    for (const en of this.enemies) {
      const res = en.update(simDt, this.activePlatforms, playerPos, allowAttack);
      if (res.fellOff && !en.countedDead) {
        this.handleEnemyKilled(en, 0, -1, 10, false);
        this.spawnDamagePopup(en.body.rootX, -6, 'RING OUT!', '#ffcf5c', true);
      }
      if (res.dotDamage > 0) {
        const c = en.body.getCenterPosition();
        this.spawnDamagePopup(c.x, c.y + 0.9, `${res.dotDamage}`, en.burnTimer > 0 ? '#ff7d26' : '#7ae85d', false);
        if (!en.alive && !en.countedDead) {
          this.handleEnemyKilled(en, 0, 1, 12, false);
        }
      }
      if (res.phaseChanged) {
        this.sound.playBossRoar();
        this.shakeIntensity = Math.max(this.shakeIntensity, en.bossPhase >= 5 ? 1.15 : 0.7);
        const bc = en.body.getCenterPosition();
        this.particles.spawnExplosion(bc.x, bc.y, 0, en.bossPhase >= 5 ? 4.8 : 3.2);
        this.showNotice(
          en.bossPhase >= 5
            ? `${en.name} enters FINAL STAGE V!`
            : en.bossPhase === 4
              ? `${en.name} enters FINAL PHASE IV!`
              : en.bossPhase === 3
                ? `${en.name} unleashes FULL WRATH!`
                : `${en.name} enters Phase II!`
        );
        this.syncBossMusicMode();
      }
      if (res.healPulse && en.alive) {
        const hc = en.body.getCenterPosition();
        this.particles.spawnShockwaveRing(hc.x, hc.y, 0, 5.2, 0x4ade80, 0.45);
        for (const ally of this.enemies) {
          if (!ally.alive) continue;
          const ac = ally.body.getCenterPosition();
          if (Math.hypot(ac.x - hc.x, ac.y - hc.y) <= 10.5) {
            const healAmt = Math.max(12, Math.round(ally.maxHp * 0.1));
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            this.particles.spawnBurst(ac.x, ac.y, 0, 0x4ade80, 8, 4.2, 0.15, 2.2, 0.5);
            this.spawnDamagePopup(ac.x, ac.y + 0.9, `+${healAmt}`, '#4ade80', false, 'HEAL');
          }
        }
      }
      if (res.protectPulse && en.alive) {
        const pc2 = en.body.getCenterPosition();
        this.particles.spawnShockwaveRing(pc2.x, pc2.y, 0, 6.0, 0x38bdf8, 0.45);
        let shieldedCount = 0;
        for (const ally of this.enemies) {
          if (!ally.alive || shieldedCount >= 2) continue;
          const ac = ally.body.getCenterPosition();
          if (Math.hypot(ac.x - pc2.x, ac.y - pc2.y) <= 12.0 && !ally.shieldActive) {
            ally.shieldActive = true;
            shieldedCount++;
            this.particles.spawnBurst(ac.x, ac.y, 0, 0x38bdf8, 10, 5.0, 0.16, 1.0, 0.45);
            this.spawnDamagePopup(ac.x, ac.y + 0.95, 'SHIELD', '#38bdf8', false);
          }
        }
      }
      if (res.summonTriggered) {
        const pIdx1 = Math.min(1, Math.max(0, this.activePlatforms.length - 1));
        const pIdx2 = Math.min(2, Math.max(0, this.activePlatforms.length - 1));
        const p1 = this.activePlatforms[pIdx1];
        const p2 = this.activePlatforms[pIdx2];
        const kind = res.summonKind ?? 'apocalypse';
        const burstColor =
          kind === 'undead' ? 0x4ade80 : kind === 'imperial' ? 0xffd700 : kind === 'demon' ? 0xff5a26 : 0xc084fc;
        const summonDefs =
          kind === 'undead'
            ? [
                { type: EnemyType.ARMORED, name: 'Risen Warrior', x: p1 ? p1.x : 4, y: p1 ? p1.y + p1.height * 0.5 + 1.0 : 2, platformIndex: pIdx1, aggression: 1.32, armorColorOverride: 0x3f4e48, accentColorOverride: 0x86efac },
                { type: EnemyType.BASIC, name: 'Plague Archer', x: p2 ? p2.x : 7, y: p2 ? p2.y + p2.height * 0.5 + 1.0 : 3, platformIndex: pIdx2, arrowOverride: ArrowType.POISON, aggression: 1.35, armorColorOverride: 0x365314, accentColorOverride: 0xa3e635 },
              ]
            : kind === 'demon'
              ? [
                  { type: EnemyType.ARMORED, name: 'Hellspawn Guard', x: p1 ? p1.x : 4, y: p1 ? p1.y + p1.height * 0.5 + 1.0 : 2, platformIndex: pIdx1, arrowOverride: ArrowType.FIRE, aggression: 1.44, armorColorOverride: 0x7f1d1d, accentColorOverride: 0xff5a26 },
                  { type: EnemyType.EXPLOSIVE, name: 'Infernal Imp', x: p2 ? p2.x : 7, y: p2 ? p2.y + p2.height * 0.5 + 1.0 : 3, platformIndex: pIdx2, aggression: 1.45, armorColorOverride: 0x450a0a, accentColorOverride: 0xfb923c },
                ]
              : kind === 'imperial'
                ? [
                    { type: EnemyType.ELITE, name: 'Royal Guard', x: p1 ? p1.x : 4, y: p1 ? p1.y + p1.height * 0.5 + 1.0 : 2, platformIndex: pIdx1, arrowOverride: ArrowType.ELECTRIC, aggression: 1.52, armorColorOverride: 0x14110f, accentColorOverride: 0xffd700 },
                    { type: EnemyType.EXPLOSIVE, name: 'Imperial Bomber', x: p2 ? p2.x : 7, y: p2 ? p2.y + p2.height * 0.5 + 1.0 : 3, platformIndex: pIdx2, aggression: 1.5, armorColorOverride: 0x450a0a, accentColorOverride: 0xffd700 },
                  ]
                : [
                    { type: EnemyType.FAST, name: 'Ash Striker', x: p1 ? p1.x : 4, y: p1 ? p1.y + p1.height * 0.5 + 1.0 : 2, platformIndex: pIdx1, aggression: 1.4 },
                    { type: EnemyType.EXPLOSIVE, name: 'Cinder Bomber', x: p2 ? p2.x : 7, y: p2 ? p2.y + p2.height * 0.5 + 1.0 : 3, platformIndex: pIdx2, aggression: 1.4 },
                  ];
        for (const sd of summonDefs) {
          const minion = new EnemyAI(sd, this.textures.contactShadow);
          minion.body.gravityScale = this.activeGravityScale;
          spawnedMinions.push(minion);
          this.scene.add(minion.visual.group);
          this.particles.spawnBurst(sd.x, sd.y, 0, burstColor, 16, 7.5, 0.22, -4, 0.6);
        }
        this.sound.playBossRoar();
        this.lightningFlashKey++;
        this.showNotice(`${en.name} summons reinforcements!`);
      }
      if (res.groundSlamTriggered) {
        const bc = en.body.getCenterPosition();
        this.particles.spawnExplosion(bc.x, bc.y - 0.8, 0, 4.2);
        this.particles.spawnLightningBolt(bc.x, bc.y + 10, bc.x, bc.y - 0.8, 0xf97316);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.85);
        this.sound.playExplosion();
        this.sound.playBossRoar();
        if (this.player && !this.player.body.isRagdoll) {
          const pc = this.player.body.getCenterPosition();
          const dist = Math.hypot(pc.x - bc.x, pc.y - bc.y);
          if (dist < 10.5 || this.player.body.grounded) {
            const dmg = this.player.takeDamage(dist < 7 ? 20 : 11, 1.0);
            const pushDir = pc.x < bc.x ? -1 : 1;
            this.player.body.applyImpulse(1, pushDir * 22, 11, 0);
            this.hitFlashKey++;
            this.spawnDamagePopup(pc.x, pc.y + 1.2, `-${dmg}`, '#f97316', true, 'SHOCKWAVE!');
          }
        }
      }
      if (res.teleportBurst && en.alive) {
        this.particles.spawnShockwaveRing(res.teleportBurst.x, res.teleportBurst.y, 0, 2.8, 0x38bdf8, 0.32);
        this.particles.spawnBurst(res.teleportBurst.x, res.teleportBurst.y, 0, 0xc084fc, 14, 7.2, 0.16, 0.8, 0.55);
      }
      if (res.bossSpecial && en.alive) {
        this.executeBossSpecial(en, res.bossSpecial.kind, res.bossSpecial.x, res.bossSpecial.y, res.bossSpecial.phase);
      }
      for (const s of res.shots) {
        this.spawnProjectile(s.x, s.y, s.vx, s.vy, 'enemy', s.arrowType, s.damage, s.isBoss ? 18 : 13);
        const sSpec = ARROW_SPECS[s.arrowType];
        this.particles.spawnBurst(s.x, s.y, 0.08, sSpec.trailColor, s.isBoss ? 6 : 4, 4.0, 0.08, -2, 0.2);
        this.sound.playBowShoot(0.75);
      }
    }
    if (spawnedMinions.length > 0) {
      this.enemies.push(...spawnedMinions);
    }

    this.updateArrows(simDt);
    this.updateTrajectoryArc();
    this.checkMatchState();
    this.updateCamera(dt);
  }

  private executeBossSpecial(en: EnemyAI, kind: BossSpecialKind, bx: number, by: number, phase: number): void {
    const pc = this.player ? this.player.body.getCenterPosition() : { x: -8, y: 1.5 };
    const dist = Math.hypot(pc.x - bx, pc.y - by);
    const pushDir = pc.x < bx ? -1 : 1;

    switch (kind) {
      case 'frost_nova': {
        this.sound.playIceShatter();
        this.particles.spawnShockwaveRing(bx, by, 0, 6.2, 0x38bdf8, 0.55);
        this.particles.spawnBurst(bx, by, 0, 0xbae6fd, 18, 9, 0.2, -5, 0.65);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
        if (this.player && !this.player.body.isRagdoll && dist < 13.5) {
          this.player.freezeTimer = Math.max(this.player.freezeTimer, 2.8);
          const dmg = this.player.takeDamage(phase >= 3 ? 16 : 11, 1.0);
          this.player.body.applyImpulse(1, pushDir * 14, 8, 0);
          this.hitFlashKey++;
          this.spawnDamagePopup(pc.x, pc.y + 1.2, `-${dmg}`, '#7dd3fc', true, 'FROST NOVA!');
        }
        break;
      }
      case 'dragon_breath': {
        this.sound.playBossRoar();
        const count = phase >= 3 ? 5 : 4;
        const aim = Math.atan2(pc.y - by, pc.x - bx);
        for (let k = 0; k < count; k++) {
          const ang = aim + (k - (count - 1) / 2) * 0.11;
          this.spawnProjectile(bx, by + 0.5, Math.cos(ang) * 28, Math.sin(ang) * 28, 'enemy', ArrowType.DRAGON, 18 + phase * 3, 20);
        }
        this.particles.spawnBurst(bx + pushDir * 1.4, by + 0.5, 0, 0xff5a1f, 20, 10, 0.26, -3, 0.6);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.5);
        break;
      }
      case 'poison_mist': {
        this.sound.playExplosion();
        this.poisonClouds.push({ x: pc.x, y: pc.y + 0.2, life: 4.5, tickTimer: 0.45, owner: 'enemy' });
        this.particles.spawnShockwaveRing(pc.x, pc.y, 0, 3.6, 0x84cc16, 0.5);
        this.particles.spawnBurst(pc.x, pc.y + 0.2, 0, 0xa3e635, 16, 5.5, 0.25, 1.5, 0.8);
        this.showNotice(`${en.name} spreads Poison Mist!`);
        break;
      }
      case 'laser_sweep': {
        this.sound.playElectric();
        const aim = Math.atan2(pc.y - by, pc.x - bx);
        for (let k = 0; k < 3; k++) {
          const ang = aim + (k - 1) * 0.055;
          this.spawnProjectile(bx, by + 0.4, Math.cos(ang) * (36 + k * 2), Math.sin(ang) * (36 + k * 2), 'enemy', ArrowType.LASER, 16 + phase * 3, 15);
        }
        this.particles.spawnLightningBolt(bx, by + 0.4, pc.x, pc.y, 0x22d3ee);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
        break;
      }
      case 'lightning_barrage': {
        this.sound.playElectric();
        this.lightningFlashKey++;
        const strikes = phase >= 3 ? 3 : 2;
        for (let s = 0; s < strikes; s++) {
          const sx = pc.x + (s - (strikes - 1) / 2) * 3.2;
          this.particles.spawnLightningBolt(sx, 16, sx, pc.y - 1, 0x7ef7ff);
          this.particles.spawnShockwaveRing(sx, pc.y, 0, 2.5, 0x38bdf8, 0.4);
          if (this.player && !this.player.body.isRagdoll && Math.abs(pc.x - sx) < 2.2) {
            const dmg = this.player.takeDamage(14 + phase * 2, 1.0);
            this.player.body.applyImpulse(1, pushDir * 12, 10, 0);
            this.hitFlashKey++;
            this.spawnDamagePopup(pc.x, pc.y + 1.2, `-${dmg}`, '#67e8f9', true, 'LIGHTNING!');
          }
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.52);
        break;
      }
      case 'shadow_blink': {
        this.particles.spawnBurst(bx, by, 0, 0xa855f7, 18, 7, 0.22, -2, 0.55);
        const home = this.activePlatforms[en.homePlatformIndex];
        if (home) {
          const offset = (en.body.rootX > home.x ? -1 : 1) * Math.min(2.2, home.width * 0.28);
          const nx = home.x + offset;
          const dx = nx - en.body.rootX;
          en.body.rootX = nx;
          for (const n of en.body.nodes) {
            n.x += dx;
            n.px += dx;
          }
          const nbx = nx;
          this.particles.spawnBurst(nbx, by, 0, 0xe879f9, 16, 7, 0.22, -2, 0.55);
          const aim = Math.atan2(pc.y - by, pc.x - nbx);
          this.spawnProjectile(nbx, by + 0.4, Math.cos(aim - 0.08) * 30, Math.sin(aim - 0.08) * 30, 'enemy', ArrowType.SHADOW, 18 + phase * 2, 18);
          this.spawnProjectile(nbx, by + 0.4, Math.cos(aim + 0.08) * 30, Math.sin(aim + 0.08) * 30, 'enemy', ArrowType.SHADOW, 18 + phase * 2, 18);
        }
        this.sound.playBossRoar();
        break;
      }
      case 'meteor_rain': {
        this.sound.playBossRoar();
        const drops = Math.min(3, 1 + phase);
        for (let m = 0; m < drops; m++) {
          const mx = pc.x + (m - (drops - 1) / 2) * 3.4 + (Math.random() - 0.5) * 1.2;
          const mesh = new THREE.Mesh(this.boulderGeo, this.boulderMat);
          mesh.scale.setScalar(1.25);
          mesh.position.set(mx, 14.5 + m * 1.6, 0);
          this.scene.add(mesh);
          this.fallingHazards.push({ x: mx, y: mesh.position.y, vy: -8, radius: 0.85, mesh });
        }
        this.showNotice(`${en.name} calls a Meteor Rain!`);
        break;
      }
      case 'cosmic_nova': {
        this.sound.playElectric();
        this.particles.spawnShockwaveRing(bx, by, 0, 7.2, 0x38bdf8, 0.65);
        this.particles.spawnBurst(bx, by, 0, 0xc084fc, 20, 8, 0.24, 0, 0.65);
        if (this.player && !this.player.body.isRagdoll) {
          // Gravity vortex pull followed by star energy projectile
          this.player.body.applyImpulse(1, -pushDir * 13, 7, 0);
          const aim = Math.atan2(pc.y - by, pc.x - bx);
          this.spawnProjectile(bx, by + 0.5, Math.cos(aim) * 29, Math.sin(aim) * 29, 'enemy', ArrowType.COSMIC, 22 + phase * 3, 22);
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.58);
        break;
      }
      case 'divine_judgment': {
        this.sound.playBossRoar();
        this.lightningFlashKey++;
        this.particles.spawnLightningBolt(pc.x, 17, pc.x, pc.y - 1, 0xffd700);
        this.particles.spawnShockwaveRing(pc.x, pc.y, 0, 4.8, 0xffd700, 0.55);
        const aim = Math.atan2(pc.y - by, pc.x - bx);
        this.spawnProjectile(bx, by + 0.8, Math.cos(aim) * 32, Math.sin(aim) * 32, 'enemy', ArrowType.GOD, 24 + phase * 3, 24);
        if (this.player && !this.player.body.isRagdoll) {
          const dmg = this.player.takeDamage(14 + phase * 2, 1.0);
          this.hitFlashKey++;
          this.spawnDamagePopup(pc.x, pc.y + 1.3, `-${dmg}`, '#fde047', true, 'JUDGMENT!');
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
        break;
      }
      case 'shockwave_slam': {
        this.particles.spawnShockwaveRing(bx, by - 0.6, 0, 6.8, 0xf97316, 0.5);
        this.particles.spawnBurst(bx, by - 0.6, 0, 0xd6b37f, 16, 9, 0.22, -12, 0.6);
        this.sound.playExplosion();
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.58);
        if (this.player && !this.player.body.isRagdoll && (dist < 11.5 || this.player.body.grounded)) {
          const dmg = this.player.takeDamage(dist < 7 ? 17 : 10, 1.0);
          this.player.body.applyImpulse(1, pushDir * 19, 10, 0);
          this.hitFlashKey++;
          this.spawnDamagePopup(pc.x, pc.y + 1.2, `-${dmg}`, '#fb923c', true, 'SHOCKWAVE!');
        }
        break;
      }
    }
  }

  private updateCamera(dt: number): void {
    const camSens = this.saveData.cameraSensitivity;
    const damp = 1 - Math.exp(-(4.5 * camSens) * dt);

    if (
      this.phase === GamePhase.MENU ||
      this.phase === GamePhase.LEVEL_SELECT ||
      this.phase === GamePhase.ARMORY ||
      this.phase === GamePhase.UPGRADES ||
      this.phase === GamePhase.DAILY_REWARDS ||
      this.phase === GamePhase.SETTINGS
    ) {
      this.orbitAngle += dt * 0.24 * camSens;
      const focus = this.player ? this.player.body.getCenterPosition() : { x: -7, y: 1.5 };
      // Frame the actual 3D hero archer prominently in the Main Menu scene
      const targetX = focus.x + Math.sin(this.orbitAngle) * 5.6 + 2.2;
      const targetY = focus.y + 2.2 + Math.cos(this.orbitAngle * 0.75) * 0.65;
      const targetZ = 14.5;
      this.camPos.x += (targetX - this.camPos.x) * damp;
      this.camPos.y += (targetY - this.camPos.y) * damp;
      this.camPos.z += (targetZ - this.camPos.z) * damp;
      this.camLook.x += ((focus.x + 1.2) - this.camLook.x) * damp;
      this.camLook.y += ((focus.y + 0.6) - this.camLook.y) * damp;
      this.camLook.z += (0 - this.camLook.z) * damp;
    } else if (this.phase === GamePhase.VICTORY || this.phase === GamePhase.DEFEAT) {
      this.orbitAngle += dt * 0.48 * camSens;
      const focus = this.player ? this.player.body.getCenterPosition() : { x: 0, y: 1.5 };
      const tx = focus.x + Math.sin(this.orbitAngle) * 10.5;
      const ty = Math.max(2.3, focus.y + (this.phase === GamePhase.DEFEAT ? 4.8 : 3.6));
      const tz = Math.cos(this.orbitAngle) * 10.5 + 7;
      this.camPos.x += (tx - this.camPos.x) * damp;
      this.camPos.y += (ty - this.camPos.y) * damp;
      this.camPos.z += (tz - this.camPos.z) * damp;
      this.camLook.x += (focus.x - this.camLook.x) * damp;
      this.camLook.y += ((focus.y + 0.8) - this.camLook.y) * damp;
      this.camLook.z += (0 - this.camLook.z) * damp;
    } else {
      // Dynamic battle camera framing player + nearest living enemies + slight zoom for distant arrows
      const pPos = this.player ? this.player.body.getCenterPosition() : { x: -7, y: 1.5 };
      let minX = pPos.x;
      let maxX = pPos.x;
      let maxY = pPos.y;
      for (const en of this.enemies) {
        if (!en.alive) continue;
        const c = en.body.getCenterPosition();
        minX = Math.min(minX, c.x);
        maxX = Math.max(maxX, c.x);
        maxY = Math.max(maxY, c.y);
      }

      const spanX = Math.max(12, maxX - minX + 10);
      const centerX = (minX + maxX) * 0.5;
      const centerY = Math.max(1.2, Math.min(4.8, (pPos.y + maxY) * 0.35 + 1.0));
      // Slight aspect-aware zoom so arena always fits comfortably in 16:9 or mobile landscape
      const aspectFactor = this.camera.aspect < 1.5 ? 1.25 : 1.0;
      const targetZ = Math.min(34, Math.max(21, spanX * 0.92 * aspectFactor));

      this.camPos.x += (centerX - this.camPos.x) * damp;
      this.camPos.y += ((centerY + 4.2) - this.camPos.y) * damp;
      this.camPos.z += (targetZ - this.camPos.z) * damp;

      this.camLook.x += (centerX - this.camLook.x) * damp;
      this.camLook.y += (centerY - this.camLook.y) * damp;
      this.camLook.z += (0 - this.camLook.z) * damp;
    }

    // Apply decaying screen shake
    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.005) {
      if (this.saveData.cameraShakeEnabled !== false) {
        sx = (Math.random() - 0.5) * this.shakeIntensity;
        sy = (Math.random() - 0.5) * this.shakeIntensity;
      }
      this.shakeIntensity *= Math.pow(0.03, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }

  private syncBossMusicMode(): void {
    if (this.phase !== GamePhase.PLAYING) {
      this.sound.setBossMusicMode('normal');
      return;
    }
    const livingBoss = this.enemies.find((en) => en.alive && en.type === 'boss');
    if (livingBoss) {
      if (livingBoss.bossVariant === 'immortal_dark_dragon_god' || livingBoss.bossVariant === 'apocalypse') {
        this.sound.setBossMusicMode('final');
      } else {
        this.sound.setBossMusicMode('boss');
      }
    } else {
      this.sound.setBossMusicMode('normal');
    }
  }

  private pushSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastSnapPush < 55) return;
    this.lastSnapPush = now;

    // Project living enemy health tags to screen coordinates
    const enemyTags: EnemyHealthTag[] = [];
    const bosses: BossHudEntry[] = [];
    let boss: EnemyAI | null = null;
    if (this.phase === GamePhase.PLAYING) {
      for (const en of this.enemies) {
        if (!en.alive) continue;
        if (en.type === 'boss') {
          boss = en;
          bosses.push({
            id: en.id,
            name: en.name,
            hp: Math.ceil(en.hp),
            maxHp: en.maxHp,
            phase: en.bossPhase,
            shieldActive: en.shieldActive,
            invulnerable: en.invulnerable,
            variant: en.bossVariant,
          });
        }
        const h = en.body.getHeadPosition();
        this._vec3.set(h.x, h.y + 0.65 * en.body.scale, h.z).project(this.camera);
        if (this._vec3.z < 1) {
          enemyTags.push({
            id: en.id,
            x: (this._vec3.x * 0.5 + 0.5) * 100,
            y: (-this._vec3.y * 0.5 + 0.5) * 100,
            hp: Math.ceil(en.hp),
            maxHp: en.maxHp,
            name: en.name,
            isBoss: en.type === 'boss',
            frozen: en.freezeTimer > 0,
            burning: en.burnTimer > 0,
            poisoned: en.poisonTimer > 0,
            shocked: en.shockTimer > 0,
            shielded: en.shieldActive || en.invulnerable,
            stealthed: en.stealthed,
            role: en.role !== 'standard' ? en.role : undefined,
          });
        }
      }
    }

    const activeWave = this.currentLevel.waves?.[this.currentWaveIndex];
    const totalWaves = this.currentLevel.waves?.length ?? 1;
    const unlockedTitles = this.saveData.unlockedTitles ?? [];

    this.onSnapshot({
      phase: this.phase,
      levelId: this.currentLevel.id,
      levelName: this.currentLevel.name,
      levelSubtitle: this.currentLevel.subtitle,
      levelObjective: this.currentLevel.objective,
      levelDifficulty: this.currentLevel.difficulty,
      biome: this.currentLevel.biome,
      playerHp: Math.ceil(this.player?.hp ?? 100),
      playerMaxHp: this.player?.maxHp ?? 100,
      playerStamina: Math.round(this.player?.stamina ?? 100),
      playerMaxStamina: this.player?.maxStamina ?? 100,
      playerArmor: this.player?.armor ?? 0,
      maxArrowCapacity: this.player?.maxArrowCapacity ?? (15 + this.saveData.upgrades.capacityLevel * 6),
      drawCharge: this.player?.drawCharge ?? 0,
      isDrawing: Boolean(this.player?.isDrawing),
      selectedArrow: this.player?.selectedArrow ?? ArrowType.NORMAL,
      unlockedArrows: [...this.saveData.unlockedArrows],
      ammo: { ...this.saveData.ammo },
      score: this.score,
      coins: this.saveData.coins,
      skulls: this.saveData.skulls,
      levelCoinsEarned: this.levelCoinsEarned,
      levelSkullsEarned: this.levelSkullsEarned,
      newlyUnlockedArrow: this.newlyUnlockedArrow,
      newlyUnlockedArrows: [...this.newlyUnlockedArrows],
      newlyUnlockedTitle: this.newlyUnlockedTitle,
      newlyUnlockedSkin: this.newlyUnlockedSkin,
      newlyCompletedWorldName: this.newlyCompletedWorldName,
      isFirstClear: this.isFirstClear,
      victoryDoubleClaimed: this.victoryDoubleClaimed,
      reviveUsedThisLevel: this.reviveUsedThisLevel,
      unlockedSkins: [...(this.saveData.unlockedSkins ?? ['classic'])],
      selectedSkin: this.saveData.selectedSkin ?? 'classic',
      enemiesRemaining: this.enemies.filter((e) => e.alive).length,
      totalEnemies: this.enemies.length,
      currentWave: this.currentWaveIndex + 1,
      totalWaves,
      waveLabel: activeWave ? activeWave.name : null,
      headshots: this.headshots,
      arrowsFired: this.arrowsFired,
      arrowsHit: this.arrowsHit,
      starsEarned: this.starsEarned,
      comboCount: this.comboCount,
      bossName: boss ? boss.name : null,
      bossHp: boss ? Math.ceil(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossPhase: boss ? boss.bossPhase : 1,
      bossShieldActive: boss ? boss.shieldActive : false,
      bossInvulnerable: boss ? boss.invulnerable : false,
      bossVariant: boss ? boss.bossVariant : null,
      bosses,
      muted: this.sound.isMuted(),
      showTrajectory: this.saveData.showTrajectory,
      sfxVolume: this.saveData.sfxVolume,
      musicVolume: this.saveData.musicVolume,
      graphicsQuality: this.saveData.graphicsQuality,
      cameraSensitivity: this.saveData.cameraSensitivity,
      controlSensitivity: this.saveData.controlSensitivity,
      mobileControlsMode: this.saveData.mobileControlsMode,
      showDamageNumbers: this.saveData.showDamageNumbers ?? true,
      cameraShakeEnabled: this.saveData.cameraShakeEnabled ?? true,
      mobileButtonScale: this.saveData.mobileButtonScale ?? 1.0,
      uiScale: this.saveData.uiScale ?? 1.0,
      playerName: this.saveData.playerName,
      playerTitle: unlockedTitles.length > 0 ? unlockedTitles[unlockedTitles.length - 1] : null,
      playerLevel: computeLevelFromXp(this.saveData.xp).level,
      playerXp: computeLevelFromXp(this.saveData.xp).currentXp,
      playerXpNext: computeLevelFromXp(this.saveData.xp).nextXp,
      canClaimDaily: this.saveData.lastDailyClaim !== todayKey(),
      dailyStreak: this.saveData.dailyStreak,
      hitFlashKey: this.hitFlashKey,
      critFlashKey: this.critFlashKey,
      lightningFlashKey: this.lightningFlashKey,
      slowMoActive: this.slowMoTimer > 0,
      diamondShieldTimer: this.player?.shieldTimer ?? 0,
      rainStormTimer: this.rainStormTimer,
      ultimateCharge: Math.round(this.ultimateCharge),
      floatingDamages: this.floatingDamages.map((fd) => fd.data),
      enemyTags,
      saveData: {
        ...this.saveData,
        unlockedArrows: [...this.saveData.unlockedArrows],
        unlockedTitles: [...unlockedTitles],
        unlockedSkins: [...(this.saveData.unlockedSkins ?? ['classic'])],
        rewardedLevels: [...(this.saveData.rewardedLevels ?? [])],
        rewardedWorlds: [...(this.saveData.rewardedWorlds ?? [])],
        upgrades: { ...this.saveData.upgrades },
        ammo: { ...this.saveData.ammo },
        completedLevels: { ...this.saveData.completedLevels },
      },
      noticeText: this.noticeText,
      windForce: this.activeWindForce,
      gravityScale: this.activeGravityScale,
      weatherOverlay: this.currentLevel.weatherOverlay,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = Math.min(0.05, this.clock.getDelta());
    this.accumulator += rawDt;
    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < 4) {
      if (!this.adPaused) {
        this.stepSimulation(FIXED_DT);
      }
      this.accumulator -= FIXED_DT;
      steps++;
    }

    this.renderer.render(this.scene, this.camera);
    this.pushSnapshot(false);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pagehide', this.handlePageHide);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearArrows();
    this.clearApples();
    this.clearEnergies();
    this.boulderGeo.dispose();
    this.boulderMat.dispose();
    this.appleBodyGeo.dispose();
    this.appleStemGeo.dispose();
    this.appleLeafGeo.dispose();
    this.appleHaloGeo.dispose();
    this.env?.dispose();
    this.player?.dispose();
    this.enemies.forEach((e) => e.dispose());
    this.particles.dispose();
    this.textures.dispose();
    this.trajectoryLine.geometry.dispose();
    (this.trajectoryLine.material as THREE.Material).dispose();
    this.sound.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
