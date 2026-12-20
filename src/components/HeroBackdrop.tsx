import { useEffect, useRef, useState } from 'react';

interface HeroBackdropProps {
  onLightning?: () => void;
}

export function HeroBackdrop({ onLightning }: HeroBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [flashOpacity, setFlashOpacity] = useState(0);
  const onLightningRef = useRef(onLightning);
  onLightningRef.current = onLightning;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let raf = 0;
    const drops: Array<{ x: number; y: number; len: number; spd: number; alpha: number }> = [];

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 82; i++) {
      drops.push({
        x: Math.random() * W,
        y: Math.random() * H,
        len: 16 + Math.random() * 24,
        spd: 10 + Math.random() * 7.5,
        alpha: 0.16 + Math.random() * 0.22,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(182, 206, 240, 0.22)';
      ctx.beginPath();
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 2.4, d.y + d.len);
        d.y += d.spd;
        d.x -= 0.75;
        if (d.y > H + 30) {
          d.y = -30;
          d.x = Math.random() * (W + 80);
        }
      }
      ctx.stroke();
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    let t1: number | undefined;
    let t2: number | undefined;
    let t3: number | undefined;
    let next: number | undefined;

    const trigger = () => {
      setFlashOpacity(0.75);
      onLightningRef.current?.();
      t1 = window.setTimeout(() => setFlashOpacity(0.12), 90);
      t2 = window.setTimeout(() => setFlashOpacity(0.55), 160);
      t3 = window.setTimeout(() => setFlashOpacity(0), 320);
      next = window.setTimeout(trigger, 7500 + Math.random() * 10000);
    };

    next = window.setTimeout(trigger, 4800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(next);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Deep monsoon sky + haveli glow gradients */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 62%, rgba(255, 138, 48, 0.24), transparent 40%), radial-gradient(ellipse at 50% 20%, rgba(44, 68, 108, 0.56), #07080d 72%)',
        }}
      />

      {/* Architectural SVG silhouette of the 1998 courtyard haveli */}
      <svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full opacity-75"
      >
        <defs>
          <radialGradient id="diyaGlowCenter" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff9e38" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#ff9e38" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Distant parapet rooflines */}
        <path
          d="M0 430 L160 430 L160 310 L210 276 L260 310 L260 430 L430 430 L430 264 L490 226 L550 264 L550 380 L890 380 L890 264 L950 226 L1010 264 L1010 430 L1180 430 L1180 310 L1230 276 L1280 310 L1280 430 L1440 430 L1440 820 L0 820 Z"
          fill="#0a0d16"
          stroke="rgba(217,168,78,0.16)"
          strokeWidth="1.5"
        />
        {/* Left & right pillared dalan wings */}
        <rect x="0" y="420" width="380" height="400" fill="#0b0e18" />
        <rect x="1060" y="420" width="380" height="400" fill="#0b0e18" />
        {/* Cusped Indian arches */}
        <path
          d="M420 820 V520 Q420 450 510 415 Q600 380 720 350 Q840 380 930 415 Q1020 450 1020 520 V820 Z"
          fill="#07090f"
          stroke="rgba(217,168,78,0.3)"
          strokeWidth="2"
        />
        {/* Main chained gate bars */}
        <g stroke="rgba(217,168,78,0.2)" strokeWidth="3">
          <line x1="620" y1="420" x2="620" y2="790" />
          <line x1="660" y1="408" x2="660" y2="790" />
          <line x1="700" y1="400" x2="700" y2="790" />
          <line x1="740" y1="400" x2="740" y2="790" />
          <line x1="780" y1="408" x2="780" y2="790" />
          <line x1="820" y1="420" x2="820" y2="790" />
          <path d="M580 570 Q720 620 860 570" fill="none" stroke="rgba(217,168,78,0.3)" strokeWidth="4" />
        </g>
        {/* Warm side jharokha window slits */}
        <rect x="198" y="330" width="24" height="44" rx="12" fill="#ff9e38" opacity="0.34" />
        <rect x="1218" y="330" width="24" height="44" rx="12" fill="#ff9e38" opacity="0.28" />
        {/* Wet courtyard floor reflection */}
        <ellipse cx="720" cy="700" rx="340" ry="70" fill="url(#diyaGlowCenter)" opacity="0.35" />
        {/* Twin gate diyas */}
        <circle cx="566" cy="642" r="34" fill="url(#diyaGlowCenter)" className="animate-diya" />
        <circle cx="566" cy="642" r="4" fill="#ffc470" className="animate-diya" />
        <circle cx="874" cy="642" r="34" fill="url(#diyaGlowCenter)" className="animate-diya" />
        <circle cx="874" cy="642" r="4" fill="#ffc470" className="animate-diya" />
      </svg>

      {/* Rain streaks canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-60" />

      {/* Lightning flash */}
      <div
        className="absolute inset-0 transition-opacity duration-75"
        style={{
          opacity: flashOpacity,
          background:
            'radial-gradient(circle at 46% 16%, rgba(190, 214, 255, 0.34), rgba(140, 170, 220, 0.08) 55%, transparent 80%)',
        }}
      />

      {/* Measured contrast vignette & subtle film overlays */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(7,8,13,0.16) 14%, rgba(7,8,13,0.78) 72%, #07080d 100%), linear-gradient(to bottom, rgba(7,8,13,0.58) 0%, transparent 25%, transparent 64%, #07080d 100%)',
        }}
      />
      <div className="haveli-grain absolute inset-0 opacity-[0.05]" />
      <div className="haveli-scanlines absolute inset-0" />
    </div>
  );
}
