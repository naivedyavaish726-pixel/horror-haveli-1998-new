import {
  CHHAYA_PATROL_WAYPOINTS,
  CHHAYA_SPAWN,
  GATE_RECT,
  HIDING_SPOTS,
  PLAYER_SPAWN,
  ROOM_ZONES,
  WALL_RECTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createInitialRelics,
} from './map';
import type { GameState, HudSnapshot, InputSnapshot, Rect, RelicItem, Vec2 } from './types';

export const PLAYER_RADIUS = 16;
export const CHHAYA_RADIUS = 18;
export const WALK_SPEED = 148;
export const SPRINT_SPEED = 238;
export const TORCH_DRAIN_PER_SEC = 1.65;
export const MATCH_DURATION = 5.5;
export const INITIAL_MATCHES = 5;
export const CATCH_DISTANCE = 28;
export const INTERACT_RADIUS = 64;

export function createInitialGameState(startPhase: 'title' | 'playing' = 'title'): GameState {
  return {
    phase: startPhase,
    elapsed: 0,
    player: {
      x: PLAYER_SPAWN.x,
      y: PLAYER_SPAWN.y,
      angle: -Math.PI / 2,
      radius: PLAYER_RADIUS,
      speed: WALK_SPEED,
      torchOn: true,
      torchBattery: 100,
      matches: INITIAL_MATCHES,
      matchTimer: 0,
      hidingSpotId: null,
      breath: 100,
      holdingBreath: false,
      gaspCooldown: 0,
      noiseLevel: 0,
      stepDist: 0,
      isSprinting: false,
    },
    chhaya: {
      x: CHHAYA_SPAWN.x,
      y: CHHAYA_SPAWN.y,
      angle: 0,
      radius: CHHAYA_RADIUS,
      state: 'patrol',
      patrolIndex: 1,
      target: { ...CHHAYA_PATROL_WAYPOINTS[1] },
      alertTimer: 0,
      ghungrooTimer: 1.4,
      flickerIntensity: 0,
      speed: 78,
    },
    relics: createInitialRelics(),
    kothriUnlocked: false,
    gateProgress: 0,
    gateOpen: false,
    lastMessage: 'Find 3 relics to unseal the North Gate.',
    messageTimer: 4.5,
    noiseEvents: [],
    endReason: '',
    closestDistance: Math.hypot(PLAYER_SPAWN.x - CHHAYA_SPAWN.x, PLAYER_SPAWN.y - CHHAYA_SPAWN.y),
    matchUsedCount: 0,
    hidesUsedCount: 0,
  };
}

export function getActiveObstacles(kothriUnlocked: boolean): Rect[] {
  if (!kothriUnlocked) return WALL_RECTS;
  return WALL_RECTS.filter((r) => r.id !== 'kothri_door');
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function resolveCircleRect(cx: number, cy: number, radius: number, r: Rect): Vec2 {
  const nearestX = clamp(cx, r.x, r.x + r.w);
  const nearestY = clamp(cy, r.y, r.y + r.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  const dSq = dx * dx + dy * dy;

  if (dSq >= radius * radius) return { x: cx, y: cy };

  if (dSq > 0.0001) {
    const d = Math.sqrt(dSq);
    const overlap = radius - d;
    return {
      x: cx + (dx / d) * overlap,
      y: cy + (dy / d) * overlap,
    };
  }

  // Circle center is inside the rectangle — push out along smallest axis
  const left = cx - r.x;
  const right = r.x + r.w - cx;
  const top = cy - r.y;
  const bottom = r.y + r.h - cy;
  const minPen = Math.min(left, right, top, bottom);
  if (minPen === left) return { x: r.x - radius, y: cy };
  if (minPen === right) return { x: r.x + r.w + radius, y: cy };
  if (minPen === top) return { x: cx, y: r.y - radius };
  return { x: cx, y: r.y + r.h + radius };
}

export function moveWithCollisions(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  obstacles: Rect[]
): Vec2 {
  const totalDist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(totalDist / 8));
  const stepX = dx / steps;
  const stepY = dy / steps;

  let nx = x;
  let ny = y;

  for (let s = 0; s < steps; s++) {
    nx = clamp(nx + stepX, radius + 44, WORLD_WIDTH - radius - 44);
    ny = clamp(ny + stepY, radius + 44, WORLD_HEIGHT - radius - 44);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < obstacles.length; i++) {
        const resolved = resolveCircleRect(nx, ny, radius, obstacles[i]);
        nx = resolved.x;
        ny = resolved.y;
      }
    }
  }
  return { x: nx, y: ny };
}

export function segmentIntersectsRect(a: Vec2, b: Vec2, r: Rect): boolean {
  // Slab method for line segment vs AABB
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (a.x < r.x || a.x > r.x + r.w) return false;
  } else {
    const ood = 1 / dx;
    let t1 = (r.x - a.x) * ood;
    let t2 = (r.x + r.w - a.x) * ood;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-6) {
    if (a.y < r.y || a.y > r.y + r.h) return false;
  } else {
    const ood = 1 / dy;
    let t1 = (r.y - a.y) * ood;
    let t2 = (r.y + r.h - a.y) * ood;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  return true;
}

export function hasLineOfSight(a: Vec2, b: Vec2, kothriUnlocked: boolean): boolean {
  const obstacles = getActiveObstacles(kothriUnlocked);
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.kind === 'furniture') continue;
    if (segmentIntersectsRect(a, b, obs)) return false;
  }
  return true;
}

export function getRoomName(x: number, y: number): string {
  for (const room of ROOM_ZONES) {
    if (x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h) {
      return room.name;
    }
  }
  return 'Old Courtyard Haveli';
}

export function hasKey(relics: RelicItem[]): boolean {
  return relics.some((r) => r.id === 'brass_key' && r.collected);
}

export function allRelicsCollected(relics: RelicItem[]): boolean {
  return relics.every((r) => r.collected);
}

export function findNearbyInteractable(state: GameState): {
  type: 'relic' | 'hide' | 'exit_hide' | 'kothri_door' | 'gate';
  label: string;
  targetId?: string;
} | null {
  const p = state.player;
  if (p.hidingSpotId) {
    return { type: 'exit_hide', label: 'Step out [E]', targetId: p.hidingSpotId };
  }

  // Check uncollected relics
  for (const relic of state.relics) {
    if (relic.collected) continue;
    if (dist(p, relic) <= INTERACT_RADIUS) {
      return { type: 'relic', label: `Take ${relic.name} [E]`, targetId: relic.id };
    }
  }

  // Check locked Kothri door
  if (!state.kothriUnlocked) {
    const doorCenter = { x: 324, y: 606 };
    if (dist(p, doorCenter) <= 68) {
      return hasKey(state.relics)
        ? { type: 'kothri_door', label: 'Unlock Kothri Door [E]' }
        : { type: 'kothri_door', label: 'Rattle Locked Kothri [E]' };
    }
  }

  // Check North Main Gate
  if (dist(p, { x: GATE_RECT.interactX, y: GATE_RECT.interactY }) <= GATE_RECT.interactRadius) {
    const count = state.relics.filter((r) => r.collected).length;
    return count === state.relics.length
      ? { type: 'gate', label: 'Unseal North Gate & Escape [E]' }
      : { type: 'gate', label: `North Gate Sealed (${count}/3 relics) [E]` };
  }

  // Check hiding spots
  for (const spot of HIDING_SPOTS) {
    if (dist(p, spot) <= spot.radius + 16) {
      return { type: 'hide', label: `Hide in ${spot.name} [E]`, targetId: spot.id };
    }
  }

  return null;
}

export interface StepCallbacks {
  onNoise?: (strength: number) => void;
  onPickup?: (relicName: string) => void;
  onMatchStrike?: () => void;
  onGhungroo?: (volume: number) => void;
  onVictory?: () => void;
  onDefeat?: () => void;
  onStep?: (sprint: boolean) => void;
}

function setMessage(state: GameState, msg: string, duration = 3.2) {
  state.lastMessage = msg;
  state.messageTimer = duration;
}

function emitNoise(state: GameState, x: number, y: number, strength: number, label: string, cb?: StepCallbacks) {
  state.noiseEvents.push({ x, y, strength, label });
  state.player.noiseLevel = Math.max(state.player.noiseLevel, strength);
  cb?.onNoise?.(strength);
}

export function stepGameState(
  state: GameState,
  input: InputSnapshot,
  rawDt: number,
  callbacks?: StepCallbacks
): void {
  if (state.phase !== 'playing') return;

  const dt = clamp(rawDt, 0, 0.05);
  state.elapsed += dt;
  state.noiseEvents.length = 0;

  if (state.messageTimer > 0) {
    state.messageTimer = Math.max(0, state.messageTimer - dt);
  }

  const p = state.player;
  const c = state.chhaya;

  // Torch toggle
  if (input.justTorch) {
    if (p.torchBattery > 0) {
      p.torchOn = !p.torchOn;
      setMessage(state, p.torchOn ? 'Torch switched on.' : 'Torch off — staying hidden in dark.', 1.8);
    } else {
      p.torchOn = false;
      setMessage(state, 'Torch battery depleted. Strike a match [F].', 2.2);
    }
  }

  // Matchstick strike
  if (input.justMatch) {
    if (p.matches > 0 && p.matchTimer <= 0.2) {
      p.matches -= 1;
      p.matchTimer = MATCH_DURATION;
      state.matchUsedCount += 1;
      emitNoise(state, p.x, p.y, 24, 'match', callbacks);
      setMessage(state, `Matchstick lit (${p.matches} left).`, 2.0);
      callbacks?.onMatchStrike?.();
    } else if (p.matches === 0) {
      setMessage(state, 'No matchsticks left.', 1.8);
    }
  }

  if (p.matchTimer > 0) {
    p.matchTimer = Math.max(0, p.matchTimer - dt);
  }

  // Torch drain
  if (p.torchOn && !p.hidingSpotId) {
    p.torchBattery = Math.max(0, p.torchBattery - TORCH_DRAIN_PER_SEC * dt);
    if (p.torchBattery <= 0) {
      p.torchOn = false;
      setMessage(state, 'Your torch died! Strike a matchstick [F].', 3.0);
    }
  }

  // Decay player noise
  p.noiseLevel = Math.max(0, p.noiseLevel - 28 * dt);

  // Interactions (pickup / hide / exit hide / door / gate)
  if (input.justInteract) {
    const inter = findNearbyInteractable(state);
    if (inter) {
      if (inter.type === 'exit_hide') {
        const spot = HIDING_SPOTS.find((s) => s.id === p.hidingSpotId);
        if (spot) {
          p.x = spot.exitX;
          p.y = spot.exitY;
        }
        p.hidingSpotId = null;
        p.holdingBreath = false;
        setMessage(state, 'Stepped out into the shadows.', 1.6);
      } else if (inter.type === 'hide' && inter.targetId) {
        const spot = HIDING_SPOTS.find((s) => s.id === inter.targetId);
        if (spot) {
          p.hidingSpotId = spot.id;
          p.x = spot.x;
          p.y = spot.y;
          p.torchOn = false;
          p.holdingBreath = false;
          state.hidesUsedCount += 1;
          setMessage(state, 'Hidden. Hold [Space] to hold your breath.', 2.8);
        }
      } else if (inter.type === 'relic' && inter.targetId) {
        const relic = state.relics.find((r) => r.id === inter.targetId);
        if (relic && !relic.collected) {
          relic.collected = true;
          const remaining = state.relics.filter((r) => !r.collected).length;
          emitNoise(state, p.x, p.y, 38, 'pickup', callbacks);
          if (relic.id === 'brass_key') {
            setMessage(state, 'Found Brass Courtyard Key! Unlock the SW Kothri.', 3.8);
          } else if (remaining === 0) {
            setMessage(state, 'All 3 relics found! Unseal the North Gate!', 4.2);
          } else {
            setMessage(state, `Found ${relic.name}. ${remaining} relic${remaining === 1 ? '' : 's'} left.`, 3.2);
          }
          callbacks?.onPickup?.(relic.name);
        }
      } else if (inter.type === 'kothri_door') {
        if (hasKey(state.relics)) {
          state.kothriUnlocked = true;
          emitNoise(state, 310, 606, 72, 'unlock_kothri', callbacks);
          setMessage(state, 'Kothri unlocked! Grab the Latch Bolt inside.', 3.5);
        } else {
          emitNoise(state, 310, 606, 92, 'rattle_door', callbacks);
          setMessage(state, 'Locked! The noise echoed — find the Brass Key in Baithak.', 3.4);
        }
      } else if (inter.type === 'gate') {
        if (allRelicsCollected(state.relics)) {
          state.gateOpen = true;
          state.phase = 'victory';
          state.endReason = 'You oiled the chains, dropped the crossbar, and escaped into the monsoon night.';
          emitNoise(state, GATE_RECT.interactX, GATE_RECT.interactY, 100, 'gate_open', callbacks);
          callbacks?.onVictory?.();
          return;
        } else {
          const left = state.relics.filter((r) => !r.collected).length;
          emitNoise(state, GATE_RECT.interactX, GATE_RECT.interactY, 85, 'gate_rattle', callbacks);
          setMessage(state, `Gate chained shut! Need ${left} more relic${left === 1 ? '' : 's'}.`, 3.2);
        }
      }
    }
  }

  // Movement & breath mechanics
  const obstacles = getActiveObstacles(state.kothriUnlocked);

  if (p.hidingSpotId) {
    p.isSprinting = false;
    p.holdingBreath = input.holdBreath && p.gaspCooldown <= 0;
    if (p.gaspCooldown > 0) p.gaspCooldown = Math.max(0, p.gaspCooldown - dt);

    if (p.holdingBreath) {
      p.breath = Math.max(0, p.breath - 24 * dt);
      p.noiseLevel = Math.max(0, p.noiseLevel - 50 * dt);
      if (p.breath <= 0) {
        p.holdingBreath = false;
        p.gaspCooldown = 2.2;
        emitNoise(state, p.x, p.y, 90, 'gasp', callbacks);
        setMessage(state, 'You gasped for air! She heard you!', 2.6);
      }
    } else {
      p.breath = Math.min(100, p.breath + 20 * dt);
    }
  } else {
    p.breath = Math.min(100, p.breath + 30 * dt);
    p.holdingBreath = false;

    let mx = input.moveX;
    let my = input.moveY;
    const len = Math.hypot(mx, my);
    if (len > 0.001) {
      mx /= Math.max(1, len);
      my /= Math.max(1, len);
      const sprinting = input.sprint;
      p.isSprinting = sprinting;
      const spd = sprinting ? SPRINT_SPEED : WALK_SPEED;
      p.speed = spd;
      const nextPos = moveWithCollisions(p.x, p.y, mx * spd * dt, my * spd * dt, p.radius, obstacles);
      const moved = Math.hypot(nextPos.x - p.x, nextPos.y - p.y);
      p.x = nextPos.x;
      p.y = nextPos.y;
      p.stepDist += moved;

      if (p.stepDist >= (sprinting ? 44 : 52)) {
        p.stepDist = 0;
        callbacks?.onStep?.(sprinting);
      }

      if (sprinting) {
        p.noiseLevel = Math.min(100, p.noiseLevel + 75 * dt);
        emitNoise(state, p.x, p.y, 68, 'sprint', callbacks);
      } else {
        p.noiseLevel = Math.max(p.noiseLevel, 16);
      }

      if (input.aimAngle === null) {
        p.angle = Math.atan2(my, mx);
      }
    } else {
      p.isSprinting = false;
    }

    if (input.aimAngle !== null) {
      p.angle = input.aimAngle;
    }
  }

  // Update Chhaya stalker AI
  updateChhaya(state, dt, obstacles, callbacks);
}

function updateChhaya(
  state: GameState,
  dt: number,
  obstacles: Rect[],
  callbacks?: StepCallbacks
): void {
  const p = state.player;
  const c = state.chhaya;

  const dToPlayer = dist(c, p);
  state.closestDistance = Math.min(state.closestDistance, dToPlayer);

  // Flicker interference grows when Chhaya draws close
  c.flickerIntensity = clamp(1 - (dToPlayer - 60) / 260, 0, 1);

  // Ghungroo chime audio cue
  c.ghungrooTimer -= dt;
  const chimeInterval = c.state === 'hunt' ? 0.42 : c.state === 'investigate' ? 0.78 : 1.45;
  if (c.ghungrooTimer <= 0) {
    c.ghungrooTimer = chimeInterval;
    const vol = clamp(1 - dToPlayer / 580, 0, 1);
    if (vol > 0.06) {
      callbacks?.onGhungroo?.(vol);
    }
  }

  // Detection logic
  const isExposed = !p.hidingSpotId;
  const visionRange = p.torchOn || p.matchTimer > 0 ? 310 : 165;
  const seesPlayer =
    isExposed && dToPlayer <= visionRange && hasLineOfSight(c, p, state.kothriUnlocked);

  // Hearing loud noise spikes
  let loudestNoise: { x: number; y: number; strength: number } | null = null;
  for (const ev of state.noiseEvents) {
    const heardRange = 140 + ev.strength * 4.4;
    if (dist(c, ev) <= heardRange) {
      if (!loudestNoise || ev.strength > loudestNoise.strength) {
        loudestNoise = ev;
      }
    }
  }

  if (seesPlayer) {
    c.state = 'hunt';
    c.target = { x: p.x, y: p.y };
    c.alertTimer = 4.2;
  } else if (loudestNoise && (!p.hidingSpotId || loudestNoise.strength >= 85)) {
    if (c.state !== 'hunt') c.state = 'investigate';
    c.target = { x: loudestNoise.x, y: loudestNoise.y };
    c.alertTimer = 4.8;
  }

  // State machine movement speed & target selection
  if (c.state === 'hunt') {
    c.speed = 136;
    c.alertTimer -= dt;
    if (p.hidingSpotId && !p.holdingBreath && dToPlayer < 130) {
      // She senses anxious breathing close by
      c.target = { x: p.x, y: p.y };
      c.alertTimer = 3.0;
    }
    if (c.alertTimer <= 0 || dist(c, c.target) < 22) {
      c.state = 'cooldown';
      c.alertTimer = 2.4;
    }
  } else if (c.state === 'investigate') {
    c.speed = 104;
    c.alertTimer -= dt;
    if (dist(c, c.target) < 24 || c.alertTimer <= 0) {
      c.state = 'cooldown';
      c.alertTimer = 2.0;
    }
  } else if (c.state === 'cooldown') {
    c.speed = 64;
    c.alertTimer -= dt;
    if (c.alertTimer <= 0) {
      c.state = 'patrol';
      c.patrolIndex = (c.patrolIndex + 1) % CHHAYA_PATROL_WAYPOINTS.length;
      c.target = { ...CHHAYA_PATROL_WAYPOINTS[c.patrolIndex] };
    }
  } else {
    c.speed = 82;
    if (dist(c, c.target) < 26) {
      c.patrolIndex = (c.patrolIndex + 1) % CHHAYA_PATROL_WAYPOINTS.length;
      c.target = { ...CHHAYA_PATROL_WAYPOINTS[c.patrolIndex] };
    }
  }

  // Move toward target
  const dx = c.target.x - c.x;
  const dy = c.target.y - c.y;
  const d = Math.hypot(dx, dy);
  if (d > 4) {
    c.angle = Math.atan2(dy, dx);
    const step = Math.min(d, c.speed * dt);
    const prevX = c.x;
    const prevY = c.y;
    const moved = moveWithCollisions(c.x, c.y, (dx / d) * step, (dy / d) * step, c.radius, obstacles);
    c.x = moved.x;
    c.y = moved.y;

    // Simple corner slide if stuck against a wall/pillar
    if (Math.hypot(c.x - prevX, c.y - prevY) < step * 0.25 && c.state !== 'hunt') {
      c.patrolIndex = (c.patrolIndex + 1) % CHHAYA_PATROL_WAYPOINTS.length;
      c.target = { ...CHHAYA_PATROL_WAYPOINTS[c.patrolIndex] };
    }
  }

  // Catch check (never catches player cleanly hidden & holding breath)
  const vulnerableWhileHidden = p.hidingSpotId !== null && !p.holdingBreath && p.gaspCooldown > 0;
  if ((!p.hidingSpotId || vulnerableWhileHidden) && dist(c, p) <= CATCH_DISTANCE) {
    state.phase = 'defeat';
    state.endReason = vulnerableWhileHidden
      ? 'You gasped inside the hiding spot and Chhaya pulled the door open.'
      : 'The chime of ghungroo stopped right behind you. Chhaya caught you in the dark.';
    callbacks?.onDefeat?.();
  }
}

export function buildHudSnapshot(state: GameState): HudSnapshot {
  const p = state.player;
  const c = state.chhaya;
  const d = dist(c, p);
  const prox = clamp(1 - (d - 40) / 360, 0, 1);
  const nearby = state.phase === 'playing' ? findNearbyInteractable(state) : null;

  return {
    phase: state.phase,
    elapsed: state.elapsed,
    torchOn: p.torchOn,
    torchBattery: Math.round(p.torchBattery),
    matches: p.matches,
    matchActive: p.matchTimer > 0,
    hiding: p.hidingSpotId !== null,
    holdingBreath: p.holdingBreath,
    breath: Math.round(p.breath),
    noiseLevel: Math.round(p.noiseLevel),
    relicsCollected: state.relics.filter((r) => r.collected).map((r) => r.id),
    kothriUnlocked: state.kothriUnlocked,
    gateReady: allRelicsCollected(state.relics),
    chhayaState: c.state,
    chhayaProximity: prox,
    roomName: getRoomName(p.x, p.y),
    promptText: nearby ? nearby.label : null,
    message: state.messageTimer > 0 ? state.lastMessage : '',
    endReason: state.endReason,
    matchUsedCount: state.matchUsedCount,
    hidesUsedCount: state.hidesUsedCount,
  };
}
