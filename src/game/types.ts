export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type ChhayaState = 'patrol' | 'investigate' | 'hunt' | 'cooldown';

export type RelicId = 'brass_key' | 'kerosene' | 'latch_bolt';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'wall' | 'pillar' | 'furniture' | 'locked_door';
  label?: string;
}

export interface RoomZone {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorTone: string;
}

export interface RelicItem {
  id: RelicId;
  name: string;
  hindi: string;
  locationLabel: string;
  x: number;
  y: number;
  collected: boolean;
  requiresKey?: boolean;
}

export interface HidingSpot {
  id: string;
  name: string;
  kind: 'almirah' | 'curtain';
  x: number;
  y: number;
  exitX: number;
  exitY: number;
  radius: number;
}

export interface DiyaLight {
  x: number;
  y: number;
  radius: number;
  phase: number;
}

export interface NoiseEvent {
  x: number;
  y: number;
  strength: number;
  label: string;
}

export interface PlayerState {
  x: number;
  y: number;
  angle: number;
  radius: number;
  speed: number;
  torchOn: boolean;
  torchBattery: number; // 0..100
  matches: number;
  matchTimer: number; // > 0 when lit
  hidingSpotId: string | null;
  breath: number; // 0..100 while hiding
  holdingBreath: boolean;
  gaspCooldown: number;
  noiseLevel: number; // 0..100
  stepDist: number;
  isSprinting: boolean;
}

export interface ChhayaEntity {
  x: number;
  y: number;
  angle: number;
  radius: number;
  state: ChhayaState;
  patrolIndex: number;
  target: Vec2;
  alertTimer: number;
  ghungrooTimer: number;
  flickerIntensity: number; // 0..1
  speed: number;
}

export interface GameState {
  phase: GamePhase;
  elapsed: number;
  player: PlayerState;
  chhaya: ChhayaEntity;
  relics: RelicItem[];
  kothriUnlocked: boolean;
  gateProgress: number; // 0..1 while unlocking
  gateOpen: boolean;
  lastMessage: string;
  messageTimer: number;
  noiseEvents: NoiseEvent[];
  endReason: string;
  closestDistance: number;
  matchUsedCount: number;
  hidesUsedCount: number;
}

export interface InputSnapshot {
  moveX: number;
  moveY: number;
  sprint: boolean;
  aimAngle: number | null;
  holdBreath: boolean;
  justInteract: boolean;
  justMatch: boolean;
  justTorch: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  elapsed: number;
  torchOn: boolean;
  torchBattery: number;
  matches: number;
  matchActive: boolean;
  hiding: boolean;
  holdingBreath: boolean;
  breath: number;
  noiseLevel: number;
  relicsCollected: RelicId[];
  kothriUnlocked: boolean;
  gateReady: boolean;
  chhayaState: ChhayaState;
  chhayaProximity: number; // 0 far .. 1 danger
  roomName: string;
  promptText: string | null;
  message: string;
  endReason: string;
  matchUsedCount: number;
  hidesUsedCount: number;
}
