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
  RAINBOW = 'rainbow',
  KNIFE = 'knife',
  BULLET = 'bullet',
  SWORD = 'sword',
  BOMB = 'bomb',
  DYNAMITE = 'dynamite',
  AXE = 'axe',
  DRAGON = 'dragon',
  LASER = 'laser',
  SHADOW = 'shadow',
  COSMIC = 'cosmic',
  GOD = 'god',
  SNIPER = 'sniper',
  ROCKET = 'rocket',
  ACID = 'acid',
  THUNDER = 'thunder',
  GOLDEN_DRAGON = 'golden_dragon',
  PLASMA = 'plasma',
  HELLFIRE = 'hellfire',
  CURSED = 'cursed',
  DIVINE_LASER = 'divine_laser',
  ULTIMATE_DRAGON = 'ultimate_dragon',
  WIND_BLADE = 'wind_blade',
  MAGMA = 'magma',
  GLACIER = 'glacier',
  SOUL_REAPER = 'soul_reaper',
  SANDSTORM = 'sandstorm',
  AQUA_TRIDENT = 'aqua_trident',
  BLACK_HOLE = 'black_hole',
  INFINITY_GOD = 'infinity_god',
}

export type PlayerSkinId =
  | 'classic'
  | 'monster_slayer'
  | 'dragon_knight'
  | 'cyber_sentinel'
  | 'dark_god'
  | 'cosmic_ranger'
  | 'supreme_gold'
  | 'god_emperor';

export type AppleType = 'red' | 'green' | 'golden';
export type BattleEnergyType = 'diamond' | 'fire_bomb' | 'stone' | 'rain';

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
  ACHIEVEMENTS = 'achievements',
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
  | 'emperor'
  | 'monster_forest'
  | 'skeleton_empire'
  | 'venom_valley'
  | 'blood_castle'
  | 'monster_apocalypse'
  | 'dragon_mountain'
  | 'shadow_realm'
  | 'dragon_kingdom'
  | 'dragon_apocalypse'
  | 'robot_city'
  | 'cyber_battlefield'
  | 'machine_empire'
  | 'alien_invasion'
  | 'cyber_apocalypse'
  | 'fallen_heaven'
  | 'chaos_realm'
  | 'apocalypse_realm'
  | 'sky_kingdom'
  | 'space_battlefield'
  | 'infinite_dragons'
  | 'shadow_apocalypse'
  | 'world_destroyer'
  | 'legendary_arena'
  | 'immortal_kingdom'
  | 'dragon_god_realm'
  | 'infinite_darkness'
  | 'final_apocalypse'
  | 'sky_kingdom_war'
  | 'volcano_doom'
  | 'frozen_death'
  | 'cyberpunk_city'
  | 'haunted_shadow'
  | 'desert_apocalypse'
  | 'underwater_atlantis'
  | 'space_invasion'
  | 'multiverse_chaos'
  | 'ultimate_god_apocalypse';

export type BossVariant =
  | 'frost_warlord'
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
  | 'ultimate_emperor'
  | 'spider_king'
  | 'bone_emperor'
  | 'poison_hydra'
  | 'vampire_lord'
  | 'mega_monster'
  | 'fire_dragon'
  | 'shadow_dragon'
  | 'dragon_lord'
  | 'ancient_dragon_god'
  | 'metal_warrior'
  | 'laser_titan'
  | 'mega_mech'
  | 'alien_commander'
  | 'ultimate_robot'
  | 'stone_titan'
  | 'dark_angel'
  | 'chaos_god'
  | 'destroyer_god'
  | 'cosmic_titan'
  | 'three_headed_dragon'
  | 'shadow_emperor'
  | 'world_eater'
  | 'war_god'
  | 'immortal_king'
  | 'dragon_god'
  | 'dark_god_emperor'
  | 'supreme_god'
  | 'shadow_captain'
  | 'fire_dragon_archer'
  | 'ice_warrior_king'
  | 'sniper_commander'
  | 'giant_robot_archer'
  | 'dark_knight_commander'
  | 'three_headed_monster'
  | 'arena_destroyer'
  | 'ultimate_war_commander'
  | 'dark_dragon_king'
  | 'ultra_shadow_commander'
  | 'thunder_god_warrior'
  | 'inferno_demon_king'
  | 'cyber_titan'
  | 'immortal_warrior_king'
  | 'colossal_titan_monster'
  | 'invisible_death_assassin'
  | 'five_kingdoms_supreme_king'
  | 'destroyer_god_ultra'
  | 'immortal_dark_dragon_god'
  | 'sky_king_emperor'
  | 'inferno_volcano_titan'
  | 'frost_dragon_king'
  | 'mecha_destruction_overlord'
  | 'immortal_shadow_demon'
  | 'ancient_desert_god'
  | 'atlantis_sea_destroyer'
  | 'galaxy_invasion_commander'
  | 'multiverse_destroyer_god'
  | 'infinity_dark_god_emperor';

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
  kind?: 'blade' | 'fire_orb' | 'spike' | 'electric' | 'laser' | 'dark_magic';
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
  isFlying?: boolean;
  hasShield?: boolean;
  fireStyle?: 'standard' | 'sniper' | 'burst' | 'heavy_lob';
  role?: 'standard' | 'healer' | 'protector' | 'sniper' | 'rusher' | 'assassin';
  fireResist?: boolean;
  canRegen?: boolean;
  canBlock?: boolean;
  canStealth?: boolean;
  canTeleport?: boolean;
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
    | 'Ultimate'
    | 'Mythic'
    | 'Cosmic'
    | 'Godlike'
    | 'Supreme';
  worldId?: number;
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
  skinReward?: PlayerSkinId;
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
  windForce?: number;
  gravityScale?: number;
  risingLava?: boolean;
  weatherOverlay?: 'snowstorm' | 'sandstorm' | 'underwater' | 'multiverse';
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
  selectedTitle?: string | null;
  unlockedSkins?: PlayerSkinId[];
  selectedSkin?: PlayerSkinId;
  rewardedLevels?: number[];
  rewardedWorlds?: number[];
  ammo: Record<ArrowType, number>;
  muted: boolean;
  showTrajectory: boolean;
  sfxVolume: number;
  musicVolume: number;
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  controlSensitivity: number;
  mobileControlsMode: MobileControlsMode;
  showDamageNumbers?: boolean;
  cameraShakeEnabled?: boolean;
  mobileButtonScale?: number;
  uiScale?: number;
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
  stealthed?: boolean;
  role?: 'standard' | 'healer' | 'protector' | 'sniper' | 'rusher' | 'assassin';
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
  newlyUnlockedSkin: PlayerSkinId | null;
  newlyCompletedWorldName: string | null;
  isFirstClear: boolean;
  victoryDoubleClaimed: boolean;
  reviveUsedThisLevel: boolean;
  unlockedSkins: PlayerSkinId[];
  selectedSkin: PlayerSkinId;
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
  showDamageNumbers: boolean;
  cameraShakeEnabled: boolean;
  mobileButtonScale: number;
  uiScale: number;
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
  diamondShieldTimer: number;
  rainStormTimer: number;
  ultimateCharge: number;
  windForce?: number;
  gravityScale?: number;
  weatherOverlay?: 'snowstorm' | 'sandstorm' | 'underwater' | 'multiverse';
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
