
import { Fighter } from '../classes/Fighter';
import { Projectile } from '../classes/Projectile';
import { Particle } from '../classes/Particle';

export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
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
  p1BurstActive: boolean; // Tracks if P1 has triggered the surge
  p2BurstActive: boolean; // Tracks if P2 has triggered the surge
}

export interface UpdateContext {
  player: Fighter;
  enemy: Fighter;
  projectiles: Projectile[];
  particles: Particle[];
  camera: { x: number; y: number; shake: number; zoom: number; glitch: number };
  clash: BeamClashState;
  cinematic: {
    active: boolean;
    phase: string;
    timer: number;
    text: string;
    cracks: { x: number; y: number; length: number; angle: number }[];
    owner: 'player' | 'enemy';
  };
  inputBuffer: { type: 'none' | 'buffer_i' | 'buffer_o' | 'buffer_u'; timer: number };
  p2InputBuffer: { type: 'none' | 'buffer_4' | 'buffer_5' | 'buffer_6'; timer: number };
  keys: { [key: string]: boolean };
  p2Keys?: { [key: string]: boolean };
  frameCount: number;
  aiEnabled: boolean;
  isMultiplayer?: boolean;
  setPlayerStats: any;
  setEnemyStats: any;
}
