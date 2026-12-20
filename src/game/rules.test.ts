import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialGameState,
  moveWithCollisions,
  getActiveObstacles,
  stepGameState,
  allRelicsCollected,
  buildHudSnapshot,
  INTERACT_RADIUS,
} from './rules';
import { GATE_RECT, PLAYER_SPAWN, CHHAYA_SPAWN } from './map';
import type { InputSnapshot } from './types';

function emptyInput(overrides: Partial<InputSnapshot> = {}): InputSnapshot {
  return {
    moveX: 0,
    moveY: 0,
    sprint: false,
    aimAngle: null,
    holdBreath: false,
    justInteract: false,
    justMatch: false,
    justTorch: false,
    ...overrides,
  };
}

test('initial state spawns player safely away from Chhaya with 5 matches and 3 relics', () => {
  const state = createInitialGameState('playing');
  assert.equal(state.player.x, PLAYER_SPAWN.x);
  assert.equal(state.player.y, PLAYER_SPAWN.y);
  assert.equal(state.player.matches, 5);
  assert.equal(state.relics.length, 3);
  assert.equal(allRelicsCollected(state.relics), false);
  const startGap = Math.hypot(state.player.x - CHHAYA_SPAWN.x, state.player.y - CHHAYA_SPAWN.y);
  assert.ok(startGap > 400, `Expected safe spawn separation, got ${startGap}`);
});

test('player survives first 5 seconds with zero input', () => {
  const state = createInitialGameState('playing');
  for (let i = 0; i < 120; i++) {
    stepGameState(state, emptyInput(), 0.05);
  }
  assert.equal(state.phase, 'playing');
  assert.ok(state.player.torchBattery < 100);
});

test('collisions block passage through locked Kothri door until Brass Key unlocks it', () => {
  const lockedObstacles = getActiveObstacles(false);
  const blocked = moveWithCollisions(345, 606, -90, 0, 16, lockedObstacles);
  assert.ok(blocked.x >= 324, `Expected blocked outside locked door, got x=${blocked.x}`);

  const unlockedObstacles = getActiveObstacles(true);
  const passed = moveWithCollisions(345, 606, -90, 0, 16, unlockedObstacles);
  assert.ok(passed.x < 300, `Expected passage through unlocked door, got x=${passed.x}`);
});

test('striking a match decrements matches and activates warm light timer', () => {
  const state = createInitialGameState('playing');
  stepGameState(state, emptyInput({ justMatch: true }), 0.04);
  assert.equal(state.player.matches, 4);
  assert.ok(state.player.matchTimer > 4.5);
  assert.equal(state.matchUsedCount, 1);
});

test('rattling locked Kothri without key emits loud noise and alerts Chhaya', () => {
  const state = createInitialGameState('playing');
  state.player.x = 342;
  state.player.y = 606;
  state.chhaya.x = 460;
  state.chhaya.y = 580;

  stepGameState(state, emptyInput({ justInteract: true }), 0.04);
  assert.equal(state.kothriUnlocked, false);
  assert.ok(state.chhaya.state === 'investigate' || state.chhaya.state === 'hunt');
});

test('collecting all 3 relics and interacting with North Gate triggers victory', () => {
  const state = createInitialGameState('playing');
  for (const relic of state.relics) {
    state.player.x = relic.x;
    state.player.y = relic.y + INTERACT_RADIUS * 0.4;
    stepGameState(state, emptyInput({ justInteract: true }), 0.04);
    assert.equal(relic.collected, true);
  }
  assert.equal(allRelicsCollected(state.relics), true);

  state.player.x = GATE_RECT.interactX;
  state.player.y = GATE_RECT.interactY;
  stepGameState(state, emptyInput({ justInteract: true }), 0.04);
  assert.equal(state.phase, 'victory');
  assert.equal(state.gateOpen, true);
});

test('hiding protects from sight and gasp triggers noise spike when breath hits zero', () => {
  const state = createInitialGameState('playing');
  state.player.x = 120;
  state.player.y = 264;
  stepGameState(state, emptyInput({ justInteract: true }), 0.04);
  assert.equal(state.player.hidingSpotId, 'hide_west_almirah');
  assert.equal(state.player.torchOn, false);

  state.player.breath = 0.5;
  stepGameState(state, emptyInput({ holdBreath: true }), 0.05);
  assert.ok(state.player.gaspCooldown > 0);
  assert.ok(state.player.noiseLevel >= 80);

  const hud = buildHudSnapshot(state);
  assert.equal(hud.hiding, true);
});

test('Chhaya catches exposed player when closing within catch distance', () => {
  const state = createInitialGameState('playing');
  state.chhaya.x = state.player.x + 12;
  state.chhaya.y = state.player.y;
  stepGameState(state, emptyInput(), 0.04);
  assert.equal(state.phase, 'defeat');
});
