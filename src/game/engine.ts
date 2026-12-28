import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AppleType,
  ArrowType,
  EnemyHealthTag,
  FloatingDamage,
  GamePhase,
  GameSnapshot,
  GraphicsQuality,
  LevelDef,
  MobileControlsMode,
  PlatformDef,
  SaveData,
  UpgradeState,
} from './types';
import { SoundEngine } from './audio';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { ARROW_SPECS, buildArrowMesh } from './weapons';
import { GRAVITY } from './physics';
import { PlayerHero } from './player';
import { EnemyAI } from './enemy';
import { LEVELS } from './levels';
import { buildArenaEnvironment, BuiltEnvironment } from './environment';
import { ParticleSystem } from './particles';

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
  unlockedArrows: [ArrowType.NORMAL, ArrowType.FIRE, ArrowType.ICE],
  ammo: {
    [ArrowType.NORMAL]: 999,
    [ArrowType.FIRE]: 6,
    [ArrowType.ICE]: 6,
    [ArrowType.ELECTRIC]: 0,
    [ArrowType.EXPLOSIVE]: 0,
    [ArrowType.POISON]: 0,
    [ArrowType.HEAVY]: 0,
    [ArrowType.TRIPLE]: 0,
  },
  muted: false,
  showTrajectory: true,
  sfxVolume: 0.85,
  musicVolume: 0.4,
  graphicsQuality: 'high',
  cameraSensitivity: 1.0,
  controlSensitivity: 1.0,
  mobileControlsMode: 'auto',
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
      ? Array.from(new Set([ArrowType.NORMAL, ...parsed.unlockedArrows]))
      : [...DEFAULT_SAVE.unlockedArrows];
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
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
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim() ? parsed.playerName.trim().slice(0, 18) : 'Ironbow',
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      lastDailyClaim: typeof parsed.lastDailyClaim === 'string' ? parsed.lastDailyClaim : null,
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      unlockedArrows,
      upgrades: { ...DEFAULT_SAVE.upgrades, ...(parsed.upgrades ?? {}) },
      ammo: { ...DEFAULT_SAVE.ammo, ...(parsed.ammo ?? {}) },
      completedLevels: parsed.completedLevels ?? {},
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
  private activeTraps: Array<{ x: number; y: number; baseX: number; baseY: number; axis: 'x' | 'y'; range: number; speed: number; radius: number; phase: number; mesh: THREE.Group }> = [];
  private activeVents: Array<{ platformIndex: number; mesh: THREE.Mesh; timer: number; warning: boolean }> = [];
  private fallingHazards: Array<{ x: number; y: number; vy: number; radius: number; mesh: THREE.Mesh }> = [];
  private flyingApples: FlyingApple[] = [];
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
  private victoryCelebrationTimer = 0;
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

  // Input state
  private keys: Record<string, boolean> = {};
  private mobileMove = 0;
  private mobileJumpPending = false;
  private pointerWorld = new THREE.Vector3(6, 2, 0);
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private activePointerId: number | null = null;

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

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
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
    } else if (e.code === 'Digit1') this.selectArrow(ArrowType.NORMAL);
    else if (e.code === 'Digit2') this.selectArrow(ArrowType.FIRE);
    else if (e.code === 'Digit3') this.selectArrow(ArrowType.ICE);
    else if (e.code === 'Digit4') this.selectArrow(ArrowType.ELECTRIC);
    else if (e.code === 'Digit5') this.selectArrow(ArrowType.EXPLOSIVE);
    else if (e.code === 'Digit6') this.selectArrow(ArrowType.POISON);
    else if (e.code === 'Digit7') this.selectArrow(ArrowType.HEAVY);
    else if (e.code === 'Digit8') this.selectArrow(ArrowType.TRIPLE);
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

  private handlePointerMove = (e: PointerEvent) => {
    if (this.phase !== GamePhase.PLAYING) return;
    if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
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

  public setPhase(phase: GamePhase): void {
    this.sound.unlock();
    this.sound.playSelect();
    this.phase = phase;
    if (phase !== GamePhase.PLAYING) {
      this.activePointerId = null;
      this.mobileMove = 0;
      this.mobileJumpPending = false;
      if (this.player) {
        this.player.isDrawing = false;
        this.player.drawCharge = 0;
      }
      this.trajectoryLine.visible = false;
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
      const dist = Math.abs(tc.x - bow.x);
      this.pointerWorld.set(tc.x, tc.y + dist * 0.14 + 0.4, 0);
      this.player.aimAngle = Math.atan2(this.pointerWorld.y - bow.y, this.pointerWorld.x - bow.x);
    }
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

  public setMobileMove(dir: number): void {
    this.mobileMove = dir;
  }

  public triggerMobileJump(): void {
    this.sound.unlock();
    this.mobileJumpPending = true;
  }

  public buyUpgrade(key: keyof UpgradeState): void {
    this.sound.unlock();
    const level = this.saveData.upgrades[key];
    if (level >= 6) return;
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

    // Register runtime destructible shields (Castle Defense)
    this.activeShields = (level.shields ?? []).map((s, idx) => ({
      ...s,
      maxHp: s.hp,
      alive: true,
      mesh: this.env!.shieldGroups[idx],
    }));

    // Register runtime moving traps (Ancient Temple)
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

    // Spawn or reset Player Hero
    if (!this.player) {
      this.player = new PlayerHero(
        level.playerSpawn.x,
        level.playerSpawn.y,
        this.textures.contactShadow,
        this.saveData.upgrades
      );
      this.scene.add(this.player.visual.group);
    } else {
      this.player.reset(level.playerSpawn.x, level.playerSpawn.y, this.saveData.upgrades);
    }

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
    this.mobileMove = 0;
    this.mobileJumpPending = false;

    // Spawn Enemies
    for (const eDef of level.enemies) {
      const en = new EnemyAI(eDef, this.textures.contactShadow);
      this.enemies.push(en);
      this.scene.add(en.visual.group);
    }

    // Reset match metrics
    this.score = 0;
    this.levelCoinsEarned = 0;
    this.levelSkullsEarned = 0;
    this.newlyUnlockedArrow = null;
    this.victoryCelebrationTimer = 0;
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
      if (level.enemies.some((e) => e.type === 'boss')) {
        this.sound.playBossRoar();
      }
      this.showNotice(`${level.name} — ${level.objective}`);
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

    const origin = this.player.body.getBowOrigin();
    const minSpeed = this.player.shootingPower * 0.42;
    const speed = (minSpeed + (this.player.shootingPower - minSpeed) * charge) * spec.speedMultiplier;
    const baseAngle = this.player.aimAngle;

    const dmg = this.player.baseDamage * spec.damageMultiplier * (0.55 + 0.55 * charge);
    const kb = 16 * spec.knockbackMultiplier * (0.55 + 0.6 * charge);

    const angles = type === ArrowType.TRIPLE ? [baseAngle - 0.085, baseAngle, baseAngle + 0.085] : [baseAngle];
    for (const ang of angles) {
      this.spawnProjectile(
        origin.x + Math.cos(ang) * 0.55,
        origin.y + Math.sin(ang) * 0.55,
        Math.cos(ang) * speed,
        Math.sin(ang) * speed,
        'player',
        type,
        dmg,
        kb
      );
      this.arrowsFired++;
    }

    // Small physical bow recoil on hero's torso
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
          this.spawnDamagePopup(c.x, c.y + 1.0, `${res.dmg}`, '#ff8c3b', false, 'BLAST');
          if (res.killed) {
            this.handleEnemyKilled(en, c.x - x, 1.2, 22, false);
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

    if (en.type === 'boss') {
      this.hitStopTimer = en.isDragonBoss ? 0.16 : 0.11;
      this.shakeIntensity = en.isDragonBoss ? 1.2 : 0.95;
      this.particles.spawnExplosion(c.x, c.y, 0, en.isDragonBoss ? 5.6 : 4.5);
      if (en.isDragonBoss) {
        this.sound.playBossRoar();
        this.particles.spawnFireworks(c.x, c.y + 1.5);
        this.particles.spawnExplosion(c.x - 2.2, c.y + 1.2, 0, 3.6);
        this.particles.spawnExplosion(c.x + 2.2, c.y + 1.0, 0, 3.6);
      }
    }
  }

  private spawnDamagePopup(x: number, y: number, text: string, color: string, isCrit: boolean, label?: string): void {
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

      a.vy += GRAVITY * spec.gravityMultiplier * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.mesh.position.set(a.x, a.y, a.z);
      a.mesh.rotation.z = Math.atan2(a.vy, a.vx);

      // Trail dots
      a.trailAccum += dt;
      if (a.trailAccum >= 0.024) {
        a.trailAccum = 0;
        this.particles.spawnTrailDot(a.x, a.y, 0, spec.trailColor, a.type === ArrowType.EXPLOSIVE ? 0.1 : 0.065);
      }

      // Check shooting flying collectible apples (player arrows only)
      if (a.owner === 'player') {
        for (let ai = this.flyingApples.length - 1; ai >= 0; ai--) {
          const ap = this.flyingApples[ai];
          if (Math.hypot(a.x - ap.x, a.y - ap.y) <= ap.radius + 0.35) {
            this.collectApple(ap, ai);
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
          const hit = en.body.checkSegmentHit(prevX, prevY, 0, a.x, a.y, 0, 0.1);
          if (hit) {
            hitSomething = true;
            this.arrowsHit++;

            if (a.type === ArrowType.EXPLOSIVE) {
              this.triggerExplosion(hit.hitX, hit.hitY, 3.8, a.damage, 24, 'player');
              a.mesh.parent?.remove(a.mesh);
              this.disposeObject3D(a.mesh);
              this.arrows.splice(i, 1);
            } else {
              const isHead = hit.zone === 'head';
              const isArmored = en.stats.armor >= 24;
              const isHeavy = a.type === ArrowType.HEAVY;
              const speedFactor = Math.hypot(a.vx, a.vy) / 30;
              const knockMult = isHeavy ? 1.85 : 1.0;
              en.body.applyImpulse(hit.nodeIndex, a.vx * speedFactor * 0.52 * knockMult, (a.vy * speedFactor * 0.38 + 3.5) * knockMult, (Math.random() - 0.5) * 4);

              if (en.alive) {
                const { dmg, killed } = en.takeDamage(a.damage, hit.multiplier, spec.armorPierce);
                this.comboCount++;
                this.comboTimer = 4.2;

                if (isHead) {
                  this.headshots++;
                  this.score += 50;
                  this.hitStopTimer = 0.055;
                  this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
                }

                // Elemental status effects
                if (a.type === ArrowType.FIRE) en.burnTimer = 4.5;
                if (a.type === ArrowType.ICE) {
                  en.freezeTimer = 4.0;
                  this.sound.playIceShatter();
                }
                if (a.type === ArrowType.POISON) en.poisonTimer = 5.5;
                if (a.type === ArrowType.ELECTRIC) {
                  en.shockTimer = 2.6;
                  this.sound.playElectric();
                  this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 3.8, hit.hitX, hit.hitY, 0x56f5ff);
                  // Chain lightning arcs to up to 2 nearby enemies!
                  let chains = 0;
                  for (const other of this.enemies) {
                    if (other === en || !other.alive || chains >= 2) continue;
                    const oc = other.body.getCenterPosition();
                    if (Math.hypot(oc.x - hit.hitX, oc.y - hit.hitY) <= 11.5) {
                      chains++;
                      this.particles.spawnLightningBolt(hit.hitX, hit.hitY, oc.x, oc.y, 0x7ef7ff);
                      const arcRes = other.takeDamage(a.damage * 0.65, 1.0, 12);
                      other.shockTimer = 1.8;
                      this.spawnDamagePopup(oc.x, oc.y + 0.9, `${arcRes.dmg}`, '#56f5ff', false, 'ZAP!');
                      if (arcRes.killed) {
                        this.handleEnemyKilled(other, oc.x - hit.hitX, 1.1, 16, false);
                      }
                    }
                  }
                }
                if (isHeavy) {
                  this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
                }

                const color = isHead
                  ? '#ffdf5e'
                  : a.type === ArrowType.ELECTRIC
                    ? '#56f5ff'
                    : a.type === ArrowType.ICE
                      ? '#7fe2ff'
                      : a.type === ArrowType.POISON
                        ? '#7ef05c'
                        : a.type === ArrowType.FIRE
                          ? '#ff7a2b'
                          : isHeavy
                            ? '#e6d8bd'
                            : '#ffffff';
                const label = isHead ? 'HEADSHOT' : a.type === ArrowType.ELECTRIC ? 'SHOCK!' : isHeavy ? 'CRUSH' : undefined;
                this.spawnDamagePopup(hit.hitX, hit.hitY + 0.55, `${dmg}`, color, isHead, label);
                this.sound.playHit(isHead, isArmored);
                this.particles.spawnBurst(hit.hitX, hit.hitY, 0, isHead ? 0xffd740 : a.type === ArrowType.ELECTRIC ? 0x45f3ff : isArmored ? 0xd9e3f0 : 0xd4382c, isHead ? 16 : 9, 6.5, 0.11);

                if (killed) {
                  this.handleEnemyKilled(en, a.vx, a.vy, a.knockback, isHead);
                }
              }

              // Physically stick the arrow into the hit bone!
              a.stuck = true;
              a.mesh.position.set(hit.hitX, hit.hitY, 0);
              en.visual.attachStuckArrow(a.mesh, hit.zone, a.mesh.position, a.mesh.quaternion);
              this.arrows.splice(i, 1);
            }
            break;
          }
        }
      } else if (this.player && !this.player.body.isRagdoll) {
        // 2. Check collision with Player (if enemy arrow)
        const hit = this.player.body.checkSegmentHit(prevX, prevY, 0, a.x, a.y, 0, 0.06);
        if (hit) {
          hitSomething = true;
          if (a.type === ArrowType.EXPLOSIVE) {
            this.triggerExplosion(hit.hitX, hit.hitY, 3.3, a.damage, 19, 'enemy');
            a.mesh.parent?.remove(a.mesh);
            this.disposeObject3D(a.mesh);
            this.arrows.splice(i, 1);
          } else {
            const dmg = this.player.takeDamage(a.damage, hit.zone === 'head' ? 1.45 : 1.0);
            this.player.body.applyImpulse(hit.nodeIndex, a.vx * 0.42, a.vy * 0.3 + 2.5, 0);
            if (a.type === ArrowType.FIRE) this.player.burnTimer = 3;
            if (a.type === ArrowType.ELECTRIC) {
              this.sound.playElectric();
              this.particles.spawnLightningBolt(hit.hitX, hit.hitY + 3.2, hit.hitX, hit.hitY, 0x56f5ff);
            }
            this.hitFlashKey++;
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.32);
            this.sound.playHit(false, true);
            this.spawnDamagePopup(hit.hitX, hit.hitY + 0.65, `-${dmg}`, a.type === ArrowType.ELECTRIC ? '#56f5ff' : '#ff5e4d', hit.zone === 'head');
            this.particles.spawnBurst(hit.hitX, hit.hitY, 0, a.type === ArrowType.ELECTRIC ? 0x45f3ff : 0xff4433, 10, 5.5, 0.11);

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
          const dmgMult = a.type === ArrowType.EXPLOSIVE ? 2.1 : 1.0;
          sh.hp -= a.damage * dmgMult;
          this.particles.spawnBurst(a.x, a.y, 0, 0x8f5b2e, 9, 5.2, 0.12);
          if (a.type === ArrowType.EXPLOSIVE) {
            this.triggerExplosion(a.x, a.y, 3.3, a.damage, 18, a.owner);
            a.mesh.parent?.remove(a.mesh);
            this.disposeObject3D(a.mesh);
            this.arrows.splice(i, 1);
          } else {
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
          if (a.type === ArrowType.EXPLOSIVE) {
            this.triggerExplosion(a.x, a.y, 3.6, a.damage, 22, a.owner);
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

    const origin = this.player.body.getBowOrigin();
    const { vx, vy } = this.player.getLaunchVelocity();
    const pos = this.trajectoryLine.geometry.getAttribute('position') as THREE.BufferAttribute;

    const spec = ARROW_SPECS[this.player.selectedArrow];
    (this.trajectoryLine.material as THREE.LineDashedMaterial).color.setHex(spec.trailColor);

    const timeStep = 0.048;
    const g = GRAVITY * spec.gravityMultiplier;
    for (let i = 0; i < this.trajectorySteps; i++) {
      const t = i * timeStep;
      const px = origin.x + vx * t;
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
      this.persistSave();
      this.pushSnapshot(true);
      return;
    }

    // All enemies defeated?
    const remaining = this.enemies.filter((e) => e.alive).length;
    if (remaining === 0 && this.enemies.length > 0) {
      this.phase = GamePhase.VICTORY;
      this.trajectoryLine.visible = false;
      this.sound.playVictory();

      const hpRatio = this.player.hp / Math.max(1, this.player.maxHp);
      this.starsEarned = hpRatio > 0.72 ? 3 : hpRatio > 0.35 ? 2 : 1;

      const reward = this.currentLevel.coinReward;
      this.levelCoinsEarned += reward;
      this.saveData.coins += reward;

      const skullReward = this.currentLevel.skullReward;
      this.levelSkullsEarned += skullReward;
      this.saveData.skulls += skullReward;
      this.saveData.xp += Math.round(reward * 0.45);

      const prev = this.saveData.completedLevels[this.currentLevel.id];
      this.saveData.completedLevels[this.currentLevel.id] = {
        bestScore: Math.max(prev?.bestScore ?? 0, this.score),
        stars: Math.max(prev?.stars ?? 0, this.starsEarned),
      };
      if (this.currentLevel.id >= this.saveData.unlockedLevel && this.currentLevel.id < LEVELS.length) {
        this.saveData.unlockedLevel = this.currentLevel.id + 1;
      }

      // Unlock new arrow types through gameplay rewards!
      const unlockType = this.currentLevel.unlockArrowReward;
      if (unlockType && !this.saveData.unlockedArrows.includes(unlockType)) {
        this.saveData.unlockedArrows.push(unlockType);
        this.newlyUnlockedArrow = unlockType;
        this.saveData.ammo[unlockType] = Math.min(this.player.maxArrowCapacity, (this.saveData.ammo[unlockType] ?? 0) + 5);
        this.sound.playArrowUnlock();
      } else if (this.currentLevel.id % 2 === 0) {
        for (const t of this.saveData.unlockedArrows) {
          if (!ARROW_SPECS[t].infinite) {
            this.saveData.ammo[t] = Math.min(this.player.maxArrowCapacity, (this.saveData.ammo[t] ?? 0) + 1);
          }
        }
      }

      const pc = this.player.body.getCenterPosition();
      this.particles.spawnConfetti(pc.x, pc.y + 2);
      if (this.currentLevel.id === LEVELS.length) {
        this.particles.spawnFireworks(pc.x, pc.y + 2.5);
        this.victoryCelebrationTimer = 1.4;
      }
      this.persistSave();
      this.pushSnapshot(true);
    }
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.noticeText = null;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Animate environment clouds, lava & flickering braziers
    if (this.env) {
      for (const cloud of this.env.clouds) {
        cloud.position.x += (cloud.userData.speed as number) * dt;
        if (cloud.position.x > 48) cloud.position.x = -48;
      }
      if (this.env.lavaMesh) {
        const m = this.env.lavaMesh.material as THREE.MeshStandardMaterial;
        if (m.map) {
          m.map.offset.x += dt * 0.04;
          m.map.offset.y += dt * 0.025;
        }
      }
      for (const f of this.env.flickerLights) {
        f.light.intensity = f.base + Math.sin(this.elapsed * 9 + f.phase) * 1.3;
      }
    }

    this.particles.update(dt, this.elapsed);

    // Repeating fireworks celebration after conquering Level 10 Final Dragon Warrior!
    if (this.phase === GamePhase.VICTORY && this.currentLevel.id === LEVELS.length) {
      this.victoryCelebrationTimer -= dt;
      if (this.victoryCelebrationTimer <= 0) {
        this.victoryCelebrationTimer = 2.1;
        const pc = this.player ? this.player.body.getCenterPosition() : { x: 0, y: 2 };
        this.particles.spawnFireworks(pc.x, pc.y + 2);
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

      // 1. Moving spiked temple traps (Ancient Temple)
      for (const tr of this.activeTraps) {
        const off = Math.sin(this.elapsed * tr.speed + tr.phase) * tr.range;
        tr.x = tr.axis === 'x' ? tr.baseX + off : tr.baseX;
        tr.y = tr.axis === 'y' ? tr.baseY + off : tr.baseY;
        tr.mesh.position.set(tr.x, tr.y, 0);
        tr.mesh.rotation.z += dt * 3.8;

        if (this.player && !this.player.body.isRagdoll && this.hazardHitCooldown <= 0) {
          const pc = this.player.body.getCenterPosition();
          if (Math.hypot(pc.x - tr.x, pc.y - tr.y) < tr.radius + 0.55) {
            const dmg = this.player.takeDamage(16, 1.0);
            this.player.body.applyImpulse(1, (pc.x >= tr.x ? 1 : -1) * 18, 9, 0);
            this.hitFlashKey++;
            this.hazardHitCooldown = 0.8;
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
            this.sound.playHit(false, true);
            this.spawnDamagePopup(pc.x, pc.y + 1.0, `-${dmg}`, '#ff7847', false, 'TRAP!');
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

      // 3. Falling sky boulder hazards (Sky Battle)
      if (this.currentLevel.hasFallingHazards) {
        this.fallingSpawnTimer -= dt;
        if (this.fallingSpawnTimer <= 0) {
          this.fallingSpawnTimer = 2.3 + Math.random() * 1.4;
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
          h.vy += GRAVITY * 0.55 * dt;
          h.y += h.vy * dt;
          h.mesh.position.set(h.x, h.y, 0);
          h.mesh.rotation.x += dt * 3;
          h.mesh.rotation.z += dt * 2.4;

          let remove = h.y < -20;

          if (!remove && this.player && !this.player.body.isRagdoll) {
            const pc = this.player.body.getCenterPosition();
            if (Math.hypot(pc.x - h.x, pc.y - h.y) < h.radius + 0.65) {
              const dmg = this.player.takeDamage(15, 1.0);
              this.player.body.applyImpulse(1, (pc.x >= h.x ? 1 : -1) * 14, -8, 0);
              this.hitFlashKey++;
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
              this.sound.playExplosion();
              this.spawnDamagePopup(pc.x, pc.y + 1.1, `-${dmg}`, '#ff9457', false, 'CRUSH!');
              this.particles.spawnBurst(h.x, h.y, 0, 0x8f877b, 12, 6, 0.16);
              remove = true;
            }
          }

          if (!remove) {
            for (const en of this.enemies) {
              if (!en.alive) continue;
              const ec = en.body.getCenterPosition();
              if (Math.hypot(ec.x - h.x, ec.y - h.y) < h.radius + 0.7) {
                const res = en.takeDamage(28, 1.0, 10);
                en.body.applyImpulse(1, (ec.x >= h.x ? 1 : -1) * 12, -9, 0);
                this.particles.spawnBurst(h.x, h.y, 0, 0x8f877b, 12, 6, 0.16);
                this.spawnDamagePopup(ec.x, ec.y + 1.1, `${res.dmg}`, '#e8c488', false);
                if (res.killed) this.handleEnemyKilled(en, 0, -1, 18, false);
                remove = true;
                break;
              }
            }
          }

          if (!remove) {
            for (const p of this.activePlatforms) {
              if (h.x >= p.x - p.width * 0.5 && h.x <= p.x + p.width * 0.5 && h.y <= p.y + p.height * 0.5 + h.radius * 0.6 && h.y >= p.y - 1.5) {
                this.particles.spawnBurst(h.x, h.y, 0, 0xa89f92, 10, 5.5, 0.14);
                this.sound.playSurfaceHit();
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

        const jumpReq = Boolean(this.keys['Space'] || this.keys['KeyW'] || this.keys['ArrowUp'] || this.mobileJumpPending);
        this.mobileJumpPending = false;

        const jumped = this.player.update(dt, this.activePlatforms, moveDir, jumpReq);
        if (jumped) this.sound.playJump();

        if (this.player.isDrawing) {
          this.sound.playBowDraw(this.player.drawCharge);
        }
      } else {
        // Menu/Victory/Defeat idle pose
        this.player.update(dt, this.activePlatforms, 0, false);
      }
    }

    // Update enemies
    const playerPos = this.player ? this.player.body.getCenterPosition() : { x: -7, y: 1.5 };
    const allowAttack = this.phase === GamePhase.PLAYING;
    for (const en of this.enemies) {
      const res = en.update(dt, this.activePlatforms, playerPos, allowAttack);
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
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.7);
        const bc = en.body.getCenterPosition();
        this.particles.spawnExplosion(bc.x, bc.y, 0, 3.2);
        this.showNotice(en.bossPhase === 3 ? `${en.name} unleashes FULL WRATH!` : `${en.name} enters Phase II!`);
      }
      for (const s of res.shots) {
        this.spawnProjectile(s.x, s.y, s.vx, s.vy, 'enemy', s.arrowType, s.damage, s.isBoss ? 18 : 13);
        this.sound.playBowShoot(0.75);
      }
    }

    this.updateArrows(dt);
    this.updateTrajectoryArc();
    this.checkMatchState();
    this.updateCamera(dt);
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
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.03, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);
  }

  private pushSnapshot(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastSnapPush < 55) return;
    this.lastSnapPush = now;

    // Project living enemy health tags to screen coordinates
    const enemyTags: EnemyHealthTag[] = [];
    let boss: EnemyAI | null = null;
    if (this.phase === GamePhase.PLAYING) {
      for (const en of this.enemies) {
        if (!en.alive) continue;
        if (en.type === 'boss') boss = en;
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
          });
        }
      }
    }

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
      enemiesRemaining: this.enemies.filter((e) => e.alive).length,
      totalEnemies: this.enemies.length,
      headshots: this.headshots,
      arrowsFired: this.arrowsFired,
      arrowsHit: this.arrowsHit,
      starsEarned: this.starsEarned,
      comboCount: this.comboCount,
      bossName: boss ? boss.name : null,
      bossHp: boss ? Math.ceil(boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossPhase: boss ? boss.bossPhase : 1,
      muted: this.sound.isMuted(),
      showTrajectory: this.saveData.showTrajectory,
      sfxVolume: this.saveData.sfxVolume,
      musicVolume: this.saveData.musicVolume,
      graphicsQuality: this.saveData.graphicsQuality,
      cameraSensitivity: this.saveData.cameraSensitivity,
      controlSensitivity: this.saveData.controlSensitivity,
      mobileControlsMode: this.saveData.mobileControlsMode,
      playerName: this.saveData.playerName,
      playerLevel: computeLevelFromXp(this.saveData.xp).level,
      playerXp: computeLevelFromXp(this.saveData.xp).currentXp,
      playerXpNext: computeLevelFromXp(this.saveData.xp).nextXp,
      canClaimDaily: this.saveData.lastDailyClaim !== todayKey(),
      dailyStreak: this.saveData.dailyStreak,
      hitFlashKey: this.hitFlashKey,
      floatingDamages: this.floatingDamages.map((fd) => fd.data),
      enemyTags,
      saveData: {
        ...this.saveData,
        unlockedArrows: [...this.saveData.unlockedArrows],
        upgrades: { ...this.saveData.upgrades },
        ammo: { ...this.saveData.ammo },
        completedLevels: { ...this.saveData.completedLevels },
      },
      noticeText: this.noticeText,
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
      this.stepSimulation(FIXED_DT);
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
