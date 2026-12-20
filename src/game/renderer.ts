import {
  DIYAS,
  GATE_RECT,
  HIDING_SPOTS,
  ROOM_ZONES,
  WALL_RECTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './map';
import { dist } from './rules';
import type { GameState } from './types';

interface RainStreak {
  x: number;
  y: number;
  len: number;
  spd: number;
  alpha: number;
}

export class HaveliRenderer {
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private raindrops: RainStreak[] = [];
  private lightningFlash = 0;
  private nextLightning = 7.5;

  constructor() {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 640;
    this.lightCanvas.height = 360;
    this.lightCtx = this.lightCanvas.getContext('2d')!;

    for (let i = 0; i < 95; i++) {
      this.raindrops.push({
        x: Math.random() * 1440,
        y: Math.random() * 900,
        len: 14 + Math.random() * 22,
        spd: 460 + Math.random() * 340,
        alpha: 0.08 + Math.random() * 0.2,
      });
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    timeSec: number,
    dt: number,
    onThunder?: () => void
  ): void {
    // Periodic distant monsoon lightning
    this.nextLightning -= dt;
    if (this.nextLightning <= 0) {
      this.lightningFlash = 0.55;
      this.nextLightning = 9 + Math.random() * 12;
      onThunder?.();
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 1.8);

    // Camera centers smoothly on player while clamping inside courtyard
    const zoom = Math.max(1.0, Math.min(1.38, width / 980));
    const viewW = width / zoom;
    const viewH = height / zoom;
    const camX =
      viewW >= WORLD_WIDTH
        ? WORLD_WIDTH / 2 - viewW / 2
        : Math.max(0, Math.min(WORLD_WIDTH - viewW, state.player.x - viewW / 2));
    const camY =
      viewH >= WORLD_HEIGHT
        ? WORLD_HEIGHT / 2 - viewH / 2
        : Math.max(0, Math.min(WORLD_HEIGHT - viewH, state.player.y - viewH / 2));

    // Base obsidian fill
    ctx.fillStyle = '#06070c';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // 1. Rooms & floor textures
    for (const room of ROOM_ZONES) {
      ctx.fillStyle = room.floorTone;
      ctx.fillRect(room.x, room.y, room.w, room.h);

      // Subtle floor stone tiling lines
      ctx.strokeStyle = 'rgba(239, 226, 200, 0.04)';
      ctx.lineWidth = 1;
      for (let gx = room.x; gx <= room.x + room.w; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, room.y);
        ctx.lineTo(gx, room.y + room.h);
        ctx.stroke();
      }
      for (let gy = room.y; gy <= room.y + room.h; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(room.x, gy);
        ctx.lineTo(room.x + room.w, gy);
        ctx.stroke();
      }

      // Subtle etched room caption on floor
      ctx.fillStyle = 'rgba(217, 168, 78, 0.14)';
      ctx.font = '600 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(room.name.toUpperCase(), room.x + room.w / 2, room.y + room.h / 2 + (room.id === 'aangan' ? 116 : 0));
    }

    // Wet courtyard monsoon puddle reflections inside Aangan
    ctx.fillStyle = 'rgba(110, 145, 205, 0.08)';
    ctx.beginPath();
    ctx.ellipse(460, 310, 62, 26, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(720, 480, 52, 22, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(490, 510, 44, 18, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // 2. North Main Gate with 3 lock indicator bars
    const collectedCount = state.relics.filter((r) => r.collected).length;
    ctx.fillStyle = state.gateOpen ? '#1d2d22' : '#2d1c16';
    ctx.fillRect(GATE_RECT.x, GATE_RECT.y, GATE_RECT.w, GATE_RECT.h);
    ctx.strokeStyle = collectedCount === 3 ? '#f0ca7d' : '#8a5d32';
    ctx.lineWidth = 3;
    ctx.strokeRect(GATE_RECT.x + 2, GATE_RECT.y + 2, GATE_RECT.w - 4, GATE_RECT.h - 4);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < collectedCount ? '#f0ca7d' : '#3a221d';
      ctx.beginPath();
      ctx.arc(GATE_RECT.x + 36 + i * 34, GATE_RECT.y + GATE_RECT.h / 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = collectedCount === 3 ? '#f0ca7d' : 'rgba(239, 226, 200, 0.55)';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(collectedCount === 3 ? 'GATE UNLOCKED [E]' : `MAIN GATE (${collectedCount}/3)`, 600, GATE_RECT.y + 62);

    // 3. Hiding spots (carved teakwood almirahs & torn velvet curtains)
    for (const spot of HIDING_SPOTS) {
      const isOccupied = state.player.hidingSpotId === spot.id;
      ctx.save();
      ctx.translate(spot.x, spot.y);
      ctx.fillStyle = spot.kind === 'almirah' ? '#3a2419' : '#4a1b24';
      ctx.strokeStyle = isOccupied ? '#f0ca7d' : 'rgba(217, 168, 78, 0.52)';
      ctx.lineWidth = isOccupied ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(-24, -22, 48, 44, 5);
      ctx.fill();
      ctx.stroke();

      // Door seam or curtain folds
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(0, 20);
      ctx.stroke();

      ctx.fillStyle = 'rgba(240, 202, 125, 0.72)';
      ctx.font = '500 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(spot.kind === 'almirah' ? 'ALMIRAH' : 'CURTAIN', 0, -28);
      ctx.restore();
    }

    // 4. Walls, pillars, furniture, and locked Kothri door
    for (const r of WALL_RECTS) {
      if (r.id === 'kothri_door' && state.kothriUnlocked) {
        // Draw swung-open door frame mark
        ctx.fillStyle = 'rgba(217, 168, 78, 0.16)';
        ctx.fillRect(r.x + 8, r.y, 10, r.h);
        continue;
      }

      if (r.kind === 'wall') {
        ctx.fillStyle = '#18141a';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = 'rgba(217, 168, 78, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
      } else if (r.kind === 'pillar') {
        ctx.fillStyle = '#2d241f';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = 'rgba(217, 168, 78, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      } else if (r.kind === 'locked_door') {
        ctx.fillStyle = '#4e2323';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = '#c9404b';
        ctx.lineWidth = 2;
        ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        ctx.save();
        ctx.translate(r.x + 42, r.y + r.h / 2);
        ctx.fillStyle = '#f28d94';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('LOCKED KOTHRI', 0, 4);
        ctx.restore();
      } else {
        // Furniture & Tulsi Vrindavan
        ctx.fillStyle = r.id === 'tulsi' ? '#2c2520' : '#231b17';
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.strokeStyle = r.id === 'tulsi' ? 'rgba(255, 158, 56, 0.45)' : 'rgba(217, 168, 78, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
        if (r.id === 'tulsi') {
          ctx.fillStyle = '#253d29';
          ctx.beginPath();
          ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 5. Oil diyas
    for (const diya of DIYAS) {
      const flicker = 0.85 + Math.sin(timeSec * 8 + diya.phase) * 0.15;
      ctx.fillStyle = '#ff9836';
      ctx.beginPath();
      ctx.arc(diya.x, diya.y, 4.5 * flicker, 0, Math.PI * 2);
      ctx.fill();
      const grad = ctx.createRadialGradient(diya.x, diya.y, 2, diya.x, diya.y, diya.radius * 0.52 * flicker);
      grad.addColorStop(0, 'rgba(255, 156, 56, 0.36)');
      grad.addColorStop(1, 'rgba(255, 140, 58, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(diya.x, diya.y, diya.radius * 0.52 * flicker, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Collectible Relics
    for (const relic of state.relics) {
      if (relic.collected) continue;
      const pulse = 0.8 + Math.sin(timeSec * 4.2 + relic.x) * 0.2;
      const glow = ctx.createRadialGradient(relic.x, relic.y, 4, relic.x, relic.y, 34 * pulse);
      glow.addColorStop(0, relic.id === 'brass_key' ? 'rgba(240, 202, 125, 0.65)' : relic.id === 'kerosene' ? 'rgba(255, 126, 62, 0.6)' : 'rgba(130, 195, 255, 0.6)');
      glow.addColorStop(1, 'rgba(240, 202, 125, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(relic.x, relic.y, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = relic.id === 'brass_key' ? '#f0ca7d' : relic.id === 'kerosene' ? '#e87844' : '#96c8ff';
      ctx.strokeStyle = '#07080d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (relic.id === 'brass_key') {
        ctx.arc(relic.x - 4, relic.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(relic.x + 2, relic.y - 2, 12, 4);
      } else if (relic.id === 'kerosene') {
        ctx.roundRect(relic.x - 9, relic.y - 10, 18, 22, 3);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.roundRect(relic.x - 11, relic.y - 6, 22, 12, 4);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = '#efe2c8';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(relic.name.toUpperCase(), relic.x, relic.y + 26);
    }

    // 7. Chhaya Stalker Entity
    const c = state.chhaya;
    const chDist = dist(c, state.player);
    // Sound ripple rings around Chhaya (ghungroo cue)
    const ringR = ((timeSec * (c.state === 'hunt' ? 95 : 54)) % 68) + 16;
    ctx.strokeStyle =
      c.state === 'hunt'
        ? `rgba(209, 64, 75, ${Math.max(0, 0.72 - ringR / 95)})`
        : `rgba(239, 226, 200, ${Math.max(0, 0.35 - ringR / 100)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(c.x, c.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    // Flowing dark saree silhouette
    const sway = Math.sin(timeSec * 6.5) * 3;
    ctx.fillStyle = c.state === 'hunt' ? '#2d0c12' : '#140f19';
    ctx.strokeStyle = c.state === 'hunt' ? 'rgba(229, 78, 88, 0.85)' : 'rgba(239, 226, 200, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, sway * 0.25, 19, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pale veil & faint eye glints
    ctx.fillStyle = '#efe2c8';
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(5, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.state === 'hunt' ? '#ff4455' : '#ff9836';
    ctx.beginPath();
    ctx.arc(9, -2.5, 1.8, 0, Math.PI * 2);
    ctx.arc(9, 2.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 8. Player Character
    const p = state.player;
    if (!p.hidingSpotId) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      // Shoulders
      ctx.fillStyle = '#2d3748';
      ctx.strokeStyle = '#efe2c8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head & torch
      ctx.fillStyle = '#d9b592';
      ctx.beginPath();
      ctx.arc(3, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.torchOn ? '#f0ca7d' : '#555d6e';
      ctx.fillRect(10, 5, 9, 5);
      ctx.restore();
    }

    ctx.restore();

    // 9. Atmospheric Darkness & Lighting Cutout Mask (capped for silky Android/WebView speed)
    const scale = Math.min(0.45, 480 / Math.max(width, 1));
    const lw = Math.max(240, Math.round(width * scale));
    const lh = Math.max(135, Math.round(height * scale));
    if (this.lightCanvas.width !== lw || this.lightCanvas.height !== lh) {
      this.lightCanvas.width = lw;
      this.lightCanvas.height = lh;
    }
    const lc = this.lightCtx;
    const scaleX = lw / width;
    const scaleY = lh / height;

    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, lw, lh);
    const ambientDarkness = Math.max(0.28, 0.78 - this.lightningFlash * 0.52);
    lc.fillStyle = `rgba(4, 6, 12, ${ambientDarkness})`;
    lc.fillRect(0, 0, lw, lh);

    lc.globalCompositeOperation = 'destination-out';

    const worldToLight = (wx: number, wy: number) => ({
      x: (wx - camX) * zoom * scaleX,
      y: (wy - camY) * zoom * scaleY,
    });

    // Soft open-courtyard moonlight
    const moonCenter = worldToLight(600, 420);
    const moonGrad = lc.createRadialGradient(
      moonCenter.x,
      moonCenter.y,
      20,
      moonCenter.x,
      moonCenter.y,
      360 * zoom * scaleX
    );
    moonGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
    moonGrad.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = moonGrad;
    lc.beginPath();
    lc.arc(moonCenter.x, moonCenter.y, 360 * zoom * scaleX, 0, Math.PI * 2);
    lc.fill();

    // Diya pools
    for (const diya of DIYAS) {
      const dp = worldToLight(diya.x, diya.y);
      const r = diya.radius * zoom * scaleX * (0.9 + Math.sin(timeSec * 8 + diya.phase) * 0.1);
      const dg = lc.createRadialGradient(dp.x, dp.y, 2, dp.x, dp.y, r);
      dg.addColorStop(0, 'rgba(0,0,0,0.92)');
      dg.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = dg;
      lc.beginPath();
      lc.arc(dp.x, dp.y, r, 0, Math.PI * 2);
      lc.fill();
    }

    // Player personal visibility halo
    const pp = worldToLight(p.x, p.y);
    const baseHalo = (p.hidingSpotId ? 95 : 130) * zoom * scaleX;
    const hg = lc.createRadialGradient(pp.x, pp.y, 8, pp.x, pp.y, baseHalo);
    hg.addColorStop(0, 'rgba(0,0,0,0.92)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = hg;
    lc.beginPath();
    lc.arc(pp.x, pp.y, baseHalo, 0, Math.PI * 2);
    lc.fill();

    // Torch directional cone (flickers near Chhaya or low battery)
    const flickerCut =
      c.flickerIntensity > 0.35 && Math.sin(timeSec * 42) > 0.45 - c.flickerIntensity * 0.45
        ? 0.25
        : p.torchBattery < 20 && Math.sin(timeSec * 29) > 0.5
        ? 0.35
        : 1;

    if (p.torchOn && !p.hidingSpotId) {
      const coneLen = 330 * zoom * scaleX * flickerCut;
      lc.save();
      lc.translate(pp.x, pp.y);
      lc.rotate(p.angle);
      const cg = lc.createRadialGradient(0, 0, 8, 0, 0, coneLen);
      cg.addColorStop(0, 'rgba(0,0,0,0.98)');
      cg.addColorStop(0.7, 'rgba(0,0,0,0.82)');
      cg.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = cg;
      lc.beginPath();
      lc.moveTo(0, 0);
      lc.arc(0, 0, coneLen, -0.44, 0.44);
      lc.closePath();
      lc.fill();
      lc.restore();
    }

    // Matchstick warm flare cutout
    if (p.matchTimer > 0) {
      const mr = (240 + Math.sin(timeSec * 14) * 14) * Math.min(1, p.matchTimer / 0.8) * zoom * scaleX;
      const mg = lc.createRadialGradient(pp.x, pp.y, 6, pp.x, pp.y, mr);
      mg.addColorStop(0, 'rgba(0,0,0,1)');
      mg.addColorStop(0.6, 'rgba(0,0,0,0.82)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = mg;
      lc.beginPath();
      lc.arc(pp.x, pp.y, mr, 0, Math.PI * 2);
      lc.fill();
    }

    ctx.drawImage(this.lightCanvas, 0, 0, width, height);

    // Warm ember tint if match is lit
    if (p.matchTimer > 0) {
      const px = (p.x - camX) * zoom;
      const py = (p.y - camY) * zoom;
      const mr = 220 * Math.min(1, p.matchTimer / 0.9) * zoom;
      const warm = ctx.createRadialGradient(px, py, 6, px, py, mr);
      warm.addColorStop(0, 'rgba(255, 148, 52, 0.24)');
      warm.addColorStop(1, 'rgba(255, 148, 52, 0)');
      ctx.fillStyle = warm;
      ctx.beginPath();
      ctx.arc(px, py, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    // 10. Monsoon Rain Overlay (single batched stroke)
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(182, 206, 240, 0.2)';
    ctx.beginPath();
    for (let i = 0; i < this.raindrops.length; i++) {
      const d = this.raindrops[i];
      d.y += d.spd * dt;
      d.x -= 85 * dt;
      if (d.y > height + 24) {
        d.y = -24;
        d.x = Math.random() * (width + 120);
      }
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.len);
    }
    ctx.stroke();

    // 11. Danger proximity vignette (red pulse when Chhaya is near)
    const danger = Math.max(0, 1 - (chDist - 40) / 290);
    if (danger > 0.08 || p.hidingSpotId) {
      const vig = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.26,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.65
      );
      if (p.hidingSpotId) {
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(3,4,8,0.82)');
      } else {
        const pulse = 0.72 + Math.sin(timeSec * 8) * 0.28;
        vig.addColorStop(0, 'rgba(180,30,45,0)');
        vig.addColorStop(1, `rgba(165, 28, 38, ${danger * 0.48 * pulse})`);
      }
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
    }

    // Lightning sky flash tint
    if (this.lightningFlash > 0.02) {
      ctx.fillStyle = `rgba(186, 212, 255, ${this.lightningFlash * 0.26})`;
      ctx.fillRect(0, 0, width, height);
    }
  }
}

export function renderMinimap(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
  const sx = w / WORLD_WIDTH;
  const sy = h / WORLD_HEIGHT;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(8, 10, 16, 0.86)';
  ctx.fillRect(0, 0, w, h);

  // Walls
  ctx.fillStyle = 'rgba(217, 168, 78, 0.28)';
  for (const r of WALL_RECTS) {
    if (r.id === 'kothri_door' && state.kothriUnlocked) continue;
    ctx.fillStyle = r.kind === 'locked_door' ? '#c9404b' : r.kind === 'furniture' ? 'rgba(140,120,100,0.3)' : 'rgba(217, 168, 78, 0.34)';
    ctx.fillRect(r.x * sx, r.y * sy, Math.max(1.5, r.w * sx), Math.max(1.5, r.h * sy));
  }

  // Gate marker
  ctx.fillStyle = state.relics.every((r) => r.collected) ? '#55d98a' : '#d9a84e';
  ctx.fillRect(GATE_RECT.x * sx, GATE_RECT.y * sy, GATE_RECT.w * sx, Math.max(3, GATE_RECT.h * sy));

  // Uncollected relics
  for (const relic of state.relics) {
    if (relic.collected) continue;
    ctx.fillStyle = '#f0ca7d';
    ctx.beginPath();
    ctx.arc(relic.x * sx, relic.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  ctx.fillStyle = '#6ec3ff';
  ctx.beginPath();
  ctx.arc(state.player.x * sx, state.player.y * sy, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Subtle red ping only when Chhaya is hunting or close
  if (state.chhaya.state === 'hunt' || dist(state.chhaya, state.player) < 250) {
    ctx.fillStyle = '#e04e58';
    ctx.beginPath();
    ctx.arc(state.chhaya.x * sx, state.chhaya.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
