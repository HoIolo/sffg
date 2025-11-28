

export enum GameStatus {
  MENU = 'MENU',
  STAGE_SELECTION = 'STAGE_SELECTION',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  MULTIPLAYER_LOBBY = 'MULTIPLAYER_LOBBY'
}

export enum GameMode {
  SINGLE = 'SINGLE',
  MULTIPLAYER = 'MULTIPLAYER'
}

export interface NetworkGameState {
  p1: { x: number, y: number, state: string, frame: number, scaleX: number, health: number, energy: number, direction: number, chargeFrames: number };
  p2: { x: number, y: number, state: string, frame: number, scaleX: number, health: number, energy: number, direction: number, chargeFrames: number };
  projectiles: any[];
  particles: any[];
  camera: { x: number, y: number, zoom: number };
  clash: BeamClashState;
  cinematic: { active: boolean, phase: string, timer: number, text: string, owner: string };
  gameOver?: { winner: 'p1' | 'p2'; playerHealthRemaining: number; durationSeconds: number; maxCombo: number };
}

export enum GameStage {
  DOJO = 'DOJO',
  CYBER_CITY = 'CYBER_CITY'
}

export enum FighterState {
  IDLE = 'IDLE',
  RUN = 'RUN',
  JUMP = 'JUMP',
  FALL = 'FALL',
  ATTACK = 'ATTACK',
  SKILL_1_CHARGE = 'SKILL_1_CHARGE', // Charging the beam
  SKILL_1 = 'SKILL_1', // Firing the beam
  SKILL_2 = 'SKILL_2', // I key: Dash Strike
  ULTIMATE = 'ULTIMATE', // O key: World Breaker
  SUPER_ULTIMATE = 'SUPER_ULTIMATE', // U+O key: Super Kamehameha
  PHANTOM_ULTIMATE = 'PHANTOM_ULTIMATE', // I+O key: Phantom Barrage
  HIT = 'HIT',
  DEAD = 'DEAD',
  DODGE = 'DODGE', // L key: Evasion
  BLOCK = 'BLOCK'  // H key: Guard
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AttackBox extends Rect {
  damage: number;
  active: boolean;
}

export interface FighterStats {
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
}

export interface MatchResult {
  winner: 'PLAYER' | 'AI';
  playerHealthRemaining: number;
  durationSeconds: number;
  maxCombo: number;
}

export interface CityBuilding {
  x: number;
  w: number;
  h: number;
  color: string;
  layer: number; // 0 = far, 1 = mid, 2 = near
  lights: { x: number, y: number, w: number, h: number, on: boolean }[];
}

export interface BeamClashState {
  active: boolean;
  p1Power: number; // 0-100
  p2Power: number; // 0-100
  clashX: number;
  clashY: number;
  timer: number;
  p1ProjIndex: number;
  p2ProjIndex: number;
  p1BurstActive: boolean;
  p2BurstActive: boolean;
}