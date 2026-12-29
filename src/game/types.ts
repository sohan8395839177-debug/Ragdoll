export enum ArrowType {
  NORMAL = 'normal',
  FIRE = 'fire',
  ICE = 'ice',
  ELECTRIC = 'electric',
  EXPLOSIVE = 'explosive',
  POISON = 'poison',
  HEAVY = 'heavy',
  DOUBLE = 'double',
  TRIPLE = 'triple',
  FIVE_SPREAD = 'five_spread',
  RAPID = 'rapid',
  PIERCING = 'piercing',
  HOMING = 'homing',
  EMPEROR = 'emperor',
}

export type AppleType = 'red' | 'green' | 'golden';

export enum EnemyType {
  BASIC = 'basic',
  FAST = 'fast',
  ARMORED = 'armored',
  HEAVY = 'heavy',
  EXPLOSIVE = 'explosive',
  ELITE = 'elite',
  BOSS = 'boss',
}

export enum GamePhase {
  MENU = 'menu',
  LEVEL_SELECT = 'level_select',
  ARMORY = 'armory',
  UPGRADES = 'upgrades',
  DAILY_REWARDS = 'daily_rewards',
  SETTINGS = 'settings',
  PLAYING = 'playing',
  PAUSED = 'paused',
  VICTORY = 'victory',
  DEFEAT = 'defeat',
}

export type BiomeType =
  | 'training'
  | 'forest'
  | 'towers'
  | 'castle'
  | 'dark_castle'
  | 'desert'
  | 'snow'
  | 'temple'
  | 'sky'
  | 'lava'
  | 'titan'
  | 'hellfire'
  | 'apocalypse'
  | 'cursed_forest'
  | 'lost_kingdom'
  | 'ice_dragon'
  | 'robot'
  | 'demon'
  | 'titan_war'
  | 'sky_apocalypse'
  | 'emperor';

export type BossVariant =
  | 'dark_knight'
  | 'dragon'
  | 'hellfire'
  | 'apocalypse'
  | 'undead_king'
  | 'guardian_king'
  | 'ice_dragon'
  | 'combat_robot'
  | 'demon_king'
  | 'twin_titan'
  | 'sky_emperor'
  | 'ultimate_emperor';

export interface PlatformDef {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  style?: 'wood' | 'stone' | 'grass' | 'sand' | 'ice' | 'temple' | 'obsidian' | 'marble';
  move?: {
    axis: 'x' | 'y';
    range: number;
    speed: number;
    phase?: number;
  };
  slippery?: boolean;
  lavaVent?: boolean;
}

export interface ShieldDef {
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
}

export interface TrapDef {
  x: number;
  y: number;
  axis: 'x' | 'y';
  range: number;
  speed: number;
  radius: number;
  phase?: number;
}

export interface EnemySpawnDef {
  type: EnemyType;
  x: number;
  y: number;
  platformIndex: number;
  delay?: number;
  name?: string;
  hpOverride?: number;
  isDragonBoss?: boolean;
  bossVariant?: BossVariant;
  aggression?: number;
  multiShot?: number;
  arrowOverride?: ArrowType;
  scaleOverride?: number;
  armorColorOverride?: number;
  accentColorOverride?: number;
  capeColorOverride?: number;
  eyeColorOverride?: number;
}

export interface WaveDef {
  name: string;
  enemies: EnemySpawnDef[];
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  difficulty:
    | 'Easy'
    | 'Medium'
    | 'Hard'
    | 'Expert'
    | 'Boss'
    | 'Extreme'
    | 'Apocalypse'
    | 'Nightmare'
    | 'Ultimate';
  biome: BiomeType;
  objective: string;
  playerSpawn: { x: number; y: number };
  platforms: PlatformDef[];
  enemies: EnemySpawnDef[];
  waves?: WaveDef[];
  shields?: ShieldDef[];
  traps?: TrapDef[];
  coinReward: number;
  skullReward: number;
  unlockArrowReward?: ArrowType;
  unlockArrowRewards?: ArrowType[];
  championTitle?: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  hasHazards?: 'lava' | 'abyss';
  hasFallingHazards?: boolean;
  hasLightningStorm?: boolean;
  explosiveBoulders?: boolean;
  ambientParticles?: 'leaves' | 'snow' | 'embers' | 'dust' | 'sparks';
}

export interface UpgradeState {
  healthLevel: number;
  damageLevel: number;
  powerLevel: number;
  armorLevel: number;
  staminaLevel: number;
  drawSpeedLevel: number;
  capacityLevel: number;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type MobileControlsMode = 'auto' | 'always' | 'off';

export interface SaveData {
  unlockedLevel: number;
  completedLevels: Record<number, { bestScore: number; stars: number }>;
  coins: number;
  skulls: number;
  upgrades: UpgradeState;
  unlockedArrows: ArrowType[];
  unlockedTitles?: string[];
  ammo: Record<ArrowType, number>;
  muted: boolean;
  showTrajectory: boolean;
  sfxVolume: number;
  musicVolume: number;
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  controlSensitivity: number;
  mobileControlsMode: MobileControlsMode;
  playerName: string;
  xp: number;
  lastDailyClaim: string | null;
  dailyStreak: number;
}

export interface FloatingDamage {
  id: number;
  text: string;
  x: number; // screen %
  y: number; // screen %
  color: string;
  isCrit: boolean;
  label?: string;
}

export interface EnemyHealthTag {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  name: string;
  isBoss: boolean;
  frozen: boolean;
  burning: boolean;
  poisoned: boolean;
  shocked: boolean;
  shielded?: boolean;
}

export interface BossHudEntry {
  id: number;
  name: string;
  hp: number;
  maxHp: number;
  phase: number;
  shieldActive: boolean;
  invulnerable: boolean;
  variant: BossVariant;
}

export interface GameSnapshot {
  phase: GamePhase;
  levelId: number;
  levelName: string;
  levelSubtitle: string;
  levelObjective: string;
  levelDifficulty: string;
  biome: BiomeType;
  playerHp: number;
  playerMaxHp: number;
  playerStamina: number;
  playerMaxStamina: number;
  playerArmor: number;
  maxArrowCapacity: number;
  drawCharge: number; // 0..1
  isDrawing: boolean;
  selectedArrow: ArrowType;
  unlockedArrows: ArrowType[];
  ammo: Record<ArrowType, number>;
  score: number;
  coins: number;
  skulls: number;
  levelCoinsEarned: number;
  levelSkullsEarned: number;
  newlyUnlockedArrow: ArrowType | null;
  newlyUnlockedArrows: ArrowType[];
  newlyUnlockedTitle: string | null;
  enemiesRemaining: number;
  totalEnemies: number;
  currentWave: number;
  totalWaves: number;
  waveLabel: string | null;
  headshots: number;
  arrowsFired: number;
  arrowsHit: number;
  starsEarned: number;
  comboCount: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  bossShieldActive: boolean;
  bossInvulnerable: boolean;
  bossVariant: BossVariant | null;
  bosses: BossHudEntry[];
  muted: boolean;
  showTrajectory: boolean;
  sfxVolume: number;
  musicVolume: number;
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  controlSensitivity: number;
  mobileControlsMode: MobileControlsMode;
  playerName: string;
  playerTitle: string | null;
  playerLevel: number;
  playerXp: number;
  playerXpNext: number;
  canClaimDaily: boolean;
  dailyStreak: number;
  hitFlashKey: number;
  critFlashKey: number;
  lightningFlashKey: number;
  slowMoActive: boolean;
  floatingDamages: FloatingDamage[];
  enemyTags: EnemyHealthTag[];
  saveData: SaveData;
  noticeText: string | null;
}

export interface BoneSegment {
  a: number;
  b: number;
  restLength: number;
}
