import type { DiyaLight, HidingSpot, Rect, RelicItem, RoomZone, Vec2 } from './types';

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 840;

export const GATE_RECT = {
  x: 530,
  y: 18,
  w: 140,
  h: 44,
  interactX: 600,
  interactY: 86,
  interactRadius: 84,
};

export const PLAYER_SPAWN: Vec2 = { x: 600, y: 690 };
export const CHHAYA_SPAWN: Vec2 = { x: 250, y: 180 };

export const ROOM_ZONES: RoomZone[] = [
  { id: 'aangan', name: 'Aangan (Courtyard)', subtitle: 'Open Monsoon Sky', x: 320, y: 180, w: 560, h: 480, floorTone: '#111622' },
  { id: 'north_gate', name: 'North Gate Dalan', subtitle: 'Chained Main Exit', x: 320, y: 40, w: 560, h: 140, floorTone: '#171315' },
  { id: 'baithak', name: 'Baithak (East Parlor)', subtitle: 'Abandoned Gathering Room', x: 880, y: 110, w: 280, h: 330, floorTone: '#1b1512' },
  { id: 'rasoi', name: 'Rasoi (SE Kitchen)', subtitle: 'Cold Hearth & Spices', x: 880, y: 440, w: 280, h: 360, floorTone: '#181312' },
  { id: 'kothri', name: 'Kothri (SW Storehouse)', subtitle: 'Locked Timber Room', x: 40, y: 480, w: 280, h: 320, floorTone: '#151215' },
  { id: 'west_dalan', name: 'West Dalan', subtitle: 'Pillared Verandah', x: 40, y: 110, w: 280, h: 370, floorTone: '#13161f' },
  { id: 'south_dalan', name: 'South Entry', subtitle: 'Sealed South Arch', x: 320, y: 660, w: 560, h: 140, floorTone: '#14151e' },
];

export const WALL_RECTS: Rect[] = [
  // Outer perimeter walls
  { id: 'w_north_l', x: 0, y: 0, w: 530, h: 44, kind: 'wall' },
  { id: 'w_north_r', x: 670, y: 0, w: 530, h: 44, kind: 'wall' },
  { id: 'w_south', x: 0, y: 796, w: 1200, h: 44, kind: 'wall' },
  { id: 'w_west', x: 0, y: 0, w: 44, h: 840, kind: 'wall' },
  { id: 'w_east', x: 1156, y: 0, w: 44, h: 840, kind: 'wall' },

  // East rooms divider (Baithak & Rasoi) with wide doorway openings
  { id: 'w_e_top', x: 874, y: 44, w: 26, h: 186, kind: 'wall' },
  { id: 'w_e_mid', x: 874, y: 330, w: 26, h: 210, kind: 'wall' },
  { id: 'w_e_bot', x: 874, y: 640, w: 26, h: 156, kind: 'wall' },
  // Divider between Baithak and Rasoi with interior arch
  { id: 'w_br_l', x: 900, y: 432, w: 120, h: 22, kind: 'wall' },
  { id: 'w_br_r', x: 1106, y: 432, w: 50, h: 22, kind: 'wall' },

  // West room (Locked Kothri) walls
  { id: 'w_kothri_top', x: 44, y: 472, w: 256, h: 24, kind: 'wall' },
  { id: 'w_kothri_e_top', x: 298, y: 472, w: 26, h: 84, kind: 'wall' },
  { id: 'w_kothri_e_bot', x: 298, y: 656, w: 26, h: 140, kind: 'wall' },
  { id: 'kothri_door', x: 298, y: 556, w: 26, h: 100, kind: 'locked_door', label: 'Kothri Door' },

  // Carved Aangan courtyard pillars (provide stealth cover)
  { id: 'p_nw', x: 356, y: 216, w: 32, h: 32, kind: 'pillar' },
  { id: 'p_ne', x: 812, y: 216, w: 32, h: 32, kind: 'pillar' },
  { id: 'p_sw', x: 356, y: 584, w: 32, h: 32, kind: 'pillar' },
  { id: 'p_se', x: 812, y: 584, w: 32, h: 32, kind: 'pillar' },
  { id: 'p_n_mid', x: 584, y: 216, w: 32, h: 32, kind: 'pillar' },
  { id: 'p_s_mid', x: 584, y: 584, w: 32, h: 32, kind: 'pillar' },

  // Central Tulsi Vrindavan / Stone courtyard well
  { id: 'tulsi', x: 556, y: 374, w: 88, h: 88, kind: 'furniture', label: 'Tulsi Altar' },

  // Furniture props
  { id: 'baithak_divan', x: 960, y: 120, w: 120, h: 46, kind: 'furniture' },
  { id: 'rasoi_counter', x: 1072, y: 560, w: 60, h: 160, kind: 'furniture' },
  { id: 'kothri_crates', x: 74, y: 690, w: 110, h: 74, kind: 'furniture' },
];

export const HIDING_SPOTS: HidingSpot[] = [
  {
    id: 'hide_west_almirah',
    name: 'Carved Teakwood Almirah',
    kind: 'almirah',
    x: 82,
    y: 264,
    exitX: 132,
    exitY: 264,
    radius: 48,
  },
  {
    id: 'hide_baithak_curtain',
    name: 'Torn Velvet Curtain',
    kind: 'curtain',
    x: 1110,
    y: 274,
    exitX: 1052,
    exitY: 274,
    radius: 48,
  },
  {
    id: 'hide_rasoi_almirah',
    name: 'Pantry Almirah',
    kind: 'almirah',
    x: 944,
    y: 744,
    exitX: 944,
    exitY: 688,
    radius: 48,
  },
];

export const DIYAS: DiyaLight[] = [
  { x: 600, y: 418, radius: 130, phase: 0.4 },
  { x: 512, y: 68, radius: 98, phase: 1.9 },
  { x: 688, y: 68, radius: 98, phase: 3.1 },
  { x: 922, y: 186, radius: 92, phase: 4.5 },
  { x: 986, y: 608, radius: 96, phase: 2.3 },
  { x: 164, y: 540, radius: 82, phase: 5.2 },
];

export const CHHAYA_PATROL_WAYPOINTS: Vec2[] = [
  { x: 240, y: 170 },
  { x: 510, y: 150 },
  { x: 760, y: 160 },
  { x: 780, y: 410 },
  { x: 990, y: 280 },
  { x: 760, y: 520 },
  { x: 450, y: 490 },
  { x: 230, y: 390 },
];

export function createInitialRelics(): RelicItem[] {
  return [
    {
      id: 'brass_key',
      name: 'Brass Courtyard Key',
      hindi: 'पीतल की चाबी',
      locationLabel: 'Baithak (East Parlor)',
      x: 1036,
      y: 204,
      collected: false,
    },
    {
      id: 'kerosene',
      name: 'Kerosene Can',
      hindi: 'मिट्टी का तेल',
      locationLabel: 'Rasoi (SE Kitchen)',
      x: 1020,
      y: 670,
      collected: false,
    },
    {
      id: 'latch_bolt',
      name: 'Fuse / Latch Bolt',
      hindi: 'लोहे की कुंडी',
      locationLabel: 'Locked Kothri (SW)',
      x: 146,
      y: 608,
      collected: false,
      requiresKey: true,
    },
  ];
}
