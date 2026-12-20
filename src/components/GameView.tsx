import { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Flashlight,
  Hand,
  Home,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { HaveliAudio } from '../game/audio';
import { HaveliRenderer, renderMinimap } from '../game/renderer';
import { buildHudSnapshot, createInitialGameState, stepGameState } from '../game/rules';
import type { GameState, HudSnapshot, InputSnapshot } from '../game/types';

interface GameViewProps {
  autostart: boolean;
  initialAudioOn: boolean;
  onExitToPortal: () => void;
}

const RELIC_META: Array<{ id: 'brass_key' | 'kerosene' | 'latch_bolt'; label: string }> = [
  { id: 'brass_key', label: 'Brass Key' },
  { id: 'kerosene', label: 'Kerosene' },
  { id: 'latch_bolt', label: 'Latch Bolt' },
];

export function GameView({ autostart, initialAudioOn, onExitToPortal }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<GameState>(createInitialGameState(autostart ? 'playing' : 'title'));
  const audioRef = useRef<HaveliAudio | null>(null);
  const rendererRef = useRef<HaveliRenderer | null>(null);

  const keysRef = useRef<Set<string>>(new Set());
  const aimAngleRef = useRef<number | null>(null);
  const touchMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchHoldBreathRef = useRef(false);
  const edgeRef = useRef({ interact: false, match: false, torch: false });

  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(gameStateRef.current));
  const [soundOn, setSoundOn] = useState(initialAudioOn);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  // Sync game state machine to body dataset
  useEffect(() => {
    const bodyState =
      hud.phase === 'victory' || hud.phase === 'defeat' ? 'gameover' : hud.phase;
    document.body.dataset.state = bodyState;
    return () => {
      document.body.dataset.state = 'portal';
    };
  }, [hud.phase]);

  const startGame = () => {
    const fresh = createInitialGameState('playing');
    gameStateRef.current = fresh;
    keysRef.current.clear();
    edgeRef.current = { interact: false, match: false, torch: false };
    setHud(buildHudSnapshot(fresh));
    if (audioRef.current && soundOn) {
      audioRef.current.setMuted(false);
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const togglePause = () => {
    const st = gameStateRef.current;
    if (st.phase === 'playing') {
      st.phase = 'paused';
      keysRef.current.clear();
      setHud(buildHudSnapshot(st));
    } else if (st.phase === 'paused') {
      st.phase = 'playing';
      setHud(buildHudSnapshot(st));
    }
  };

  const toggleAudio = () => {
    if (!audioRef.current) return;
    const isNowOn = audioRef.current.toggle();
    setSoundOn(isNowOn);
  };

  // Mount canvas & 60Hz loop once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const audio = new HaveliAudio();
    audioRef.current = audio;
    if (initialAudioOn) {
      audio.setMuted(false);
    }

    const renderer = new HaveliRenderer();
    rendererRef.current = renderer;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      const st = gameStateRef.current;

      if (st.phase === 'title' && (code === 'Enter' || code === 'Space')) {
        startGame();
        return;
      }

      if ((code === 'Escape' || code === 'KeyP') && (st.phase === 'playing' || st.phase === 'paused')) {
        togglePause();
        return;
      }

      if (code === 'KeyM') {
        toggleAudio();
        return;
      }

      if (code === 'KeyR' && st.phase !== 'title') {
        startGame();
        return;
      }

      if (!e.repeat) {
        if (code === 'KeyE') edgeRef.current.interact = true;
        if (code === 'KeyF') edgeRef.current.match = true;
        if (code === 'KeyT') edgeRef.current.torch = true;
      }
      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const clearKeys = () => {
      keysRef.current.clear();
      touchMoveRef.current = { x: 0, y: 0 };
      touchHoldBreathRef.current = false;
      setJoyKnob({ x: 0, y: 0 });
    };

    const onMouseMove = (e: MouseEvent) => {
      const st = gameStateRef.current;
      if (st.phase !== 'playing') return;
      const dx = e.clientX - window.innerWidth / 2;
      const dy = e.clientY - window.innerHeight / 2;
      if (Math.hypot(dx, dy) > 24) {
        aimAngleRef.current = Math.atan2(dy, dx);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('visibilitychange', clearKeys);

    let raf = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = gameStateRef.current;

      if (st.phase === 'playing') {
        const k = keysRef.current;
        let moveX = touchMoveRef.current.x;
        let moveY = touchMoveRef.current.y;
        if (k.has('KeyA') || k.has('ArrowLeft')) moveX -= 1;
        if (k.has('KeyD') || k.has('ArrowRight')) moveX += 1;
        if (k.has('KeyW') || k.has('ArrowUp')) moveY -= 1;
        if (k.has('KeyS') || k.has('ArrowDown')) moveY += 1;

        const input: InputSnapshot = {
          moveX,
          moveY,
          sprint: k.has('ShiftLeft') || k.has('ShiftRight'),
          aimAngle: aimAngleRef.current,
          holdBreath: k.has('Space') || touchHoldBreathRef.current,
          justInteract: edgeRef.current.interact,
          justMatch: edgeRef.current.match,
          justTorch: edgeRef.current.torch,
        };
        edgeRef.current.interact = false;
        edgeRef.current.match = false;
        edgeRef.current.torch = false;

        stepGameState(st, input, dt, {
          onStep: (sprint) => audio.playStep(sprint),
          onMatchStrike: () => audio.playMatchStrike(),
          onPickup: () => audio.playPickup(),
          onGhungroo: (vol) => audio.playGhungroo(vol),
          onVictory: () => {
            audio.playEndSting(true);
            setHud(buildHudSnapshot(st));
          },
          onDefeat: () => {
            audio.playEndSting(false);
            setHud(buildHudSnapshot(st));
          },
        });

        const prox = buildHudSnapshot(st).chhayaProximity;
        audio.tickHeartbeat(dt, prox);
      }

      renderer.render(ctx, window.innerWidth, window.innerHeight, st, now / 1000, dt, () => {
        audio.playThunder();
      });

      hudTimer += dt;
      if (hudTimer >= 0.1) {
        hudTimer = 0;
        const mm = minimapRef.current;
        if (mm) {
          const mmCtx = mm.getContext('2d');
          if (mmCtx) renderMinimap(mmCtx, mm.width, mm.height, st);
        }
        setHud(buildHudSnapshot(st));
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', clearKeys);
      audio.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Touch joystick handlers for mobile/Android APK
  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoy(t.clientX, t.clientY);
  };
  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (joyOriginRef.current) updateJoy(t.clientX, t.clientY);
  };
  const handleJoyEnd = () => {
    joyOriginRef.current = null;
    touchMoveRef.current = { x: 0, y: 0 };
    setJoyKnob({ x: 0, y: 0 });
  };
  const updateJoy = (cx: number, cy: number) => {
    const origin = joyOriginRef.current;
    if (!origin) return;
    const dx = cx - origin.x;
    const dy = cy - origin.y;
    const maxR = 38;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, d);
    const angle = Math.atan2(dy, dx);
    const nx = d > 4 ? (Math.cos(angle) * clamped) / maxR : 0;
    const ny = d > 4 ? (Math.sin(angle) * clamped) / maxR : 0;
    touchMoveRef.current = { x: nx, y: ny };
    aimAngleRef.current = d > 8 ? angle : aimAngleRef.current;
    setJoyKnob({ x: nx * maxR, y: ny * maxR });
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#06070c] select-none">
      {/* Live full-viewport canvas */}
      <canvas ref={canvasRef} data-testid="haveli-canvas" className="block h-full w-full" />

      {/* Title Screen Overlay */}
      {hud.phase === 'title' && (
        <div className="pointer-events-auto fixed inset-0 flex flex-col items-center justify-center bg-[#06070c]/60 px-6 text-center">
          <p className="font-mono-tech mb-2 text-xs tracking-[0.28em] text-[#d9a84e]">
            17 AUGUST 1998 · OLD COURTYARD HAVELI
          </p>
          <h1 className="font-display mb-2 text-5xl font-bold tracking-[0.14em] text-[#efe2c8] sm:text-7xl">
            HAVELI <span className="text-[#d9a84e]">1998</span>
          </h1>
          <p className="font-hindi mb-6 text-lg text-[#f4d6a3]">
            पायल की आवाज़ सुनो... पर पीछे मत मुड़ना।
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#d9a84e] px-7 py-3.5 text-sm font-bold tracking-[0.14em] text-[#150e05] transition-colors hover:bg-[#f0ca7d]"
            >
              <Play className="h-4 w-4 fill-current" />
              ENTER HAVELI
            </button>
            <button
              type="button"
              onClick={onExitToPortal}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#d9a84e]/40 bg-[#0d1018]/85 px-5 py-3.5 text-sm font-medium text-[#efe2c8] transition-colors hover:border-[#f0ca7d]"
            >
              <Home className="h-4 w-4" />
              APK Portal
            </button>
          </div>
          <p className="font-mono-tech mt-8 text-xs text-[#efe2c8]/60">
            WASD Move · Shift Sprint · E Interact / Hide · F Match · T Torch · Space Hold Breath
          </p>
        </div>
      )}

      {/* Active Gameplay HUD (compact perimeter clusters, zero backdrop-blur) */}
      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <div className="pointer-events-none fixed inset-0">
          {/* Top-Left: Location + 3 Relics */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 sm:top-4 sm:left-4">
            <div className="flex items-center gap-3 rounded-lg border border-[#d9a84e]/25 bg-[#080a12]/88 px-3 py-2">
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.16em] text-[#d9a84e]">
                  {hud.roomName}
                </p>
                <div className="mt-1 flex items-center gap-2.5 text-xs">
                  {RELIC_META.map((item) => {
                    const got = hud.relicsCollected.includes(item.id);
                    return (
                      <span
                        key={item.id}
                        className={`font-medium ${
                          got ? 'text-[#f0ca7d]' : 'text-[#efe2c8]/40'
                        }`}
                      >
                        {got ? '●' : '○'} {item.label}
                      </span>
                    );
                  })}
                </div>
                <div className="font-mono-tech mt-1 flex items-center gap-3 text-[10px] text-[#efe2c8]/70 sm:hidden">
                  <span>TORCH {hud.torchBattery}%</span>
                  <span>MATCH {hud.matches}/5</span>
                </div>
              </div>
              <div className="font-mono-tech border-l border-white/10 pl-3 text-right">
                <p className="text-[10px] tracking-[0.14em] text-[#efe2c8]/50">TIME</p>
                <p className="text-sm font-semibold text-[#efe2c8]">{formatTime(hud.elapsed)}</p>
              </div>
            </div>
            {hud.chhayaState === 'hunt' && (
              <p className="font-mono-tech px-1 text-xs font-semibold tracking-[0.14em] text-[#f26b75]">
                CHHAYA IS HUNTING — HIDE!
              </p>
            )}
          </div>

          {/* Top-Right: Utility Icon Controls + Minimap */}
          <div className="absolute top-3 right-3 flex flex-col items-end gap-2 sm:top-4 sm:right-4">
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  toggleAudio();
                }}
                aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#080a12]/88 text-[#efe2c8] transition-colors hover:border-[#d9a84e]/60 hover:text-[#f0ca7d]"
              >
                {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  togglePause();
                }}
                aria-label="Pause game"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#080a12]/88 text-[#efe2c8] transition-colors hover:border-[#d9a84e]/60 hover:text-[#f0ca7d]"
              >
                <Pause className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  startGame();
                }}
                aria-label="Restart game"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#080a12]/88 text-[#efe2c8] transition-colors hover:border-[#d9a84e]/60 hover:text-[#f0ca7d]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onExitToPortal();
                }}
                aria-label="Back to APK portal"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#080a12]/88 text-[#efe2c8] transition-colors hover:border-[#d9a84e]/60 hover:text-[#f0ca7d]"
              >
                <Home className="h-4 w-4" />
              </button>
            </div>
            <div className="hidden overflow-hidden rounded-lg border border-[#d9a84e]/25 bg-[#080a12]/90 sm:block">
              <canvas ref={minimapRef} width={150} height={105} className="block" />
            </div>
          </div>

          {/* Center-bottom status / interaction prompt */}
          <div className="absolute right-4 bottom-24 left-4 flex flex-col items-center gap-1.5 text-center sm:bottom-5">
            {hud.promptText && (
              <div className="font-mono-tech rounded-lg border border-[#d9a84e]/55 bg-[#080a12]/92 px-4 py-1.5 text-xs font-semibold tracking-[0.06em] text-[#f0ca7d]">
                {hud.promptText}
              </div>
            )}
            {hud.message && (
              <p className="rounded bg-[#080a12]/80 px-3 py-1 text-xs text-[#efe2c8]/90">
                {hud.message}
              </p>
            )}
          </div>

          {/* Bottom-Left: Torch Battery, Matches, Breath/Noise */}
          <div className="absolute bottom-3 left-3 hidden flex-col gap-2 rounded-lg border border-white/12 bg-[#080a12]/88 px-3.5 py-2.5 sm:bottom-4 sm:left-4 sm:flex">
            <div className="flex items-center gap-3">
              <Flashlight className={`h-4 w-4 ${hud.torchOn ? 'text-[#f0ca7d]' : 'text-[#efe2c8]/40'}`} />
              <div className="w-28">
                <div className="mb-1 flex justify-between font-mono-tech text-[10px] text-[#efe2c8]/65">
                  <span>TORCH [T]</span>
                  <span>{hud.torchBattery}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.torchBattery < 20 ? 'bg-[#c9404b]' : 'bg-[#f0ca7d]'
                    }`}
                    style={{ width: `${hud.torchBattery}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Flame className={`h-4 w-4 ${hud.matchActive ? 'text-[#ff8c3a]' : 'text-[#efe2c8]/45'}`} />
              <div className="flex items-center gap-1.5">
                <span className="font-mono-tech mr-1 text-[10px] text-[#efe2c8]/65">MATCH [F]</span>
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-3 w-1.5 rounded-sm ${
                      i < hud.matches ? 'bg-[#ff9836]' : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Wind className={`h-4 w-4 ${hud.holdingBreath ? 'text-[#7ac7ff]' : 'text-[#efe2c8]/45'}`} />
              <div className="w-28">
                <div className="mb-1 flex justify-between font-mono-tech text-[10px] text-[#efe2c8]/65">
                  <span>{hud.hiding ? 'BREATH [SPACE]' : 'NOISE'}</span>
                  <span>{hud.hiding ? `${hud.breath}%` : `${hud.noiseLevel}%`}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.hiding ? 'bg-[#7ac7ff]' : hud.noiseLevel > 60 ? 'bg-[#c9404b]' : 'bg-[#d9a84e]'
                    }`}
                    style={{ width: `${hud.hiding ? hud.breath : hud.noiseLevel}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Mobile / Android Touch Controls */}
          <div className="pointer-events-auto absolute right-3 bottom-3 left-3 flex items-end justify-between sm:hidden">
            <div
              onTouchStart={handleJoyStart}
              onTouchMove={handleJoyMove}
              onTouchEnd={handleJoyEnd}
              className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#d9a84e]/35 bg-[#080a12]/70 touch-none"
            >
              <div
                className="h-10 w-10 rounded-full border border-[#f0ca7d]/70 bg-[#d9a84e]/35"
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  edgeRef.current.torch = true;
                }}
                aria-label="Toggle torch"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-[#080a12]/80 text-[#f0ca7d]"
              >
                <Flashlight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  edgeRef.current.match = true;
                }}
                aria-label="Strike match"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-[#080a12]/80 text-[#ff9836]"
              >
                <Flame className="h-5 w-5" />
              </button>
              <button
                type="button"
                onTouchStart={() => {
                  touchHoldBreathRef.current = true;
                }}
                onTouchEnd={() => {
                  touchHoldBreathRef.current = false;
                }}
                aria-label="Hold breath"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-[#080a12]/80 text-[#7ac7ff]"
              >
                <Wind className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  edgeRef.current.interact = true;
                }}
                aria-label="Interact"
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#d9a84e]/60 bg-[#d9a84e]/25 text-[#f0ca7d]"
              >
                <Hand className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-black/72 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#d9a84e]/35 bg-[#0e111a] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#efe2c8]">Paused</h2>
            <p className="font-mono-tech mt-2 text-xs text-[#efe2c8]/60">
              {hud.roomName} · {hud.relicsCollected.length}/3 Relics
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="w-full rounded-lg bg-[#d9a84e] px-5 py-3 text-sm font-bold text-[#150e05] transition-colors hover:bg-[#f0ca7d]"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={startGame}
                className="w-full rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-[#efe2c8] transition-colors hover:border-[#d9a84e]/50"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={onExitToPortal}
                className="w-full rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-[#efe2c8]/75 transition-colors hover:text-[#efe2c8]"
              >
                Back to APK Portal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Modal */}
      {(hud.phase === 'victory' || hud.phase === 'defeat') && (
        <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#d9a84e]/40 bg-[#0e111a] p-7 text-center shadow-2xl">
            <p
              className={`font-mono-tech text-xs tracking-[0.22em] ${
                hud.phase === 'victory' ? 'text-[#f0ca7d]' : 'text-[#e8636d]'
              }`}
            >
              {hud.phase === 'victory' ? 'ESCAPED THE HAVELI' : 'CAUGHT BY CHHAYA'}
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-[#efe2c8]">
              {hud.phase === 'victory' ? 'Dawn Broke Beyond the Gate' : 'The Ghungroo Stopped'}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#efe2c8]/75">{hud.endReason}</p>

            <div className="mt-5 grid grid-cols-3 gap-2 border-y border-white/10 py-4">
              <div>
                <p className="font-mono-tech text-[10px] text-[#efe2c8]/50">TIME</p>
                <p className="font-mono-tech mt-0.5 text-lg font-semibold text-[#efe2c8]">
                  {formatTime(hud.elapsed)}
                </p>
              </div>
              <div>
                <p className="font-mono-tech text-[10px] text-[#efe2c8]/50">RELICS</p>
                <p className="font-mono-tech mt-0.5 text-lg font-semibold text-[#f0ca7d]">
                  {hud.relicsCollected.length}/3
                </p>
              </div>
              <div>
                <p className="font-mono-tech text-[10px] text-[#efe2c8]/50">MATCHES</p>
                <p className="font-mono-tech mt-0.5 text-lg font-semibold text-[#ff9836]">
                  {hud.matchUsedCount}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="inline-flex items-center gap-2 rounded-lg bg-[#d9a84e] px-6 py-3 text-sm font-bold text-[#150e05] transition-colors hover:bg-[#f0ca7d]"
              >
                <RotateCcw className="h-4 w-4" />
                {hud.phase === 'victory' ? 'Play Again' : 'Try Again'}
              </button>
              <button
                type="button"
                onClick={onExitToPortal}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-[#efe2c8] transition-colors hover:border-[#d9a84e]/50"
              >
                <Home className="h-4 w-4" />
                APK Portal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
