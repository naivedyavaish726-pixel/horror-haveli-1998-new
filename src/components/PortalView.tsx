import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  CloudRain,
  DoorClosed,
  Download,
  Flame,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HaveliAudio } from '../game/audio';
import { HeroBackdrop } from './HeroBackdrop';
import { ApkModal } from './ApkModal';

interface PortalViewProps {
  onPlayGame: (audioEnabled: boolean) => void;
}

const APK_PATH = './downloads/haveli-1998.apk';

const FAQ_ITEMS = [
  {
    q: 'Is the APK safe and free of ads or tracking?',
    a: 'Yes. The build contains zero ads, zero analytics trackers, zero login walls, and requests no sensitive Android permissions. Everything runs locally offline inside WebView.',
  },
  {
    q: 'Why does Android warn about installing an APK?',
    a: 'Android displays a standard warning for any app installed outside the Google Play Store. Once the full game is published on Google Play as a signed .aab bundle, that warning goes away.',
  },
  {
    q: 'Can I play on desktop or tablet without installing?',
    a: 'Yes. Click Play in Browser above to launch the live playable courtyard build with WASD + Mouse controls, or touch joystick controls on phones and tablets.',
  },
  {
    q: 'How do I get the compiled haveli-1998.apk file on GitHub?',
    a: 'Push this repository to GitHub (using the GitHub button in chat). The included .github/workflows/build-apk.yml workflow automatically installs Java 17, Android SDK, and Capacitor, builds haveli-1998.apk, and attaches it to Releases & Artifacts.',
  },
];

export function PortalView({ onPlayGame }: PortalViewProps) {
  const [soundOn, setSoundOn] = useState(false);
  const [vhsClock, setVhsClock] = useState('23:47:12');
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const audioRef = useRef<HaveliAudio | null>(null);
  const ghungrooTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.body.dataset.state = 'portal';
    const audio = new HaveliAudio();
    audioRef.current = audio;

    let secOffset = 12;
    const clockId = window.setInterval(() => {
      secOffset += 1;
      const total = 47 * 60 + secOffset;
      const m = Math.floor(total / 60) % 60;
      const s = total % 60;
      setVhsClock(`23:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
    }, 1000);

    return () => {
      window.clearInterval(clockId);
      if (ghungrooTimerRef.current) window.clearInterval(ghungrooTimerRef.current);
      audio.dispose();
    };
  }, []);

  const handleToggleSound = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const nowOn = audio.toggle();
    setSoundOn(nowOn);
    if (ghungrooTimerRef.current) {
      window.clearInterval(ghungrooTimerRef.current);
      ghungrooTimerRef.current = null;
    }
    if (nowOn) {
      audio.playGhungroo(0.55);
      ghungrooTimerRef.current = window.setInterval(() => {
        audio.playGhungroo(0.45);
      }, 6200);
    }
  };

  const handleApkDownload = async () => {
    if (soundOn) audioRef.current?.playGhungroo(0.55);
    try {
      const res = await fetch(APK_PATH, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && !contentType.includes('text/html')) {
        const a = document.createElement('a');
        a.href = APK_PATH;
        a.download = 'haveli-1998.apk';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
    } catch {
      // Binary not attached yet — fall through to GitHub Actions APK setup modal
    }
    setApkModalOpen(true);
  };

  return (
    <div className="relative min-h-screen bg-[#07080d] text-[#efe2c8]">
      <HeroBackdrop onLightning={() => soundOn && audioRef.current?.playThunder()} />

      {/* Clean 3-Zone Top Bar */}
      <header className="fixed top-0 right-0 left-0 z-30 flex items-center justify-between gap-8 bg-gradient-to-b from-[#06070c]/95 via-[#06070c]/75 to-transparent px-6 py-4">
        <a
          href="#top"
          className="font-display shrink-0 whitespace-nowrap text-base font-bold tracking-[0.16em] text-[#efe2c8]"
        >
          HAVELI <span className="text-[#d9a84e]">1998</span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#efe2c8]/70 md:flex">
          <a href="#story" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f0ca7d]">
            Lore
          </a>
          <a href="#features" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f0ca7d]">
            Features
          </a>
          <a href="#items" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f0ca7d]">
            Escape
          </a>
          <a href="#install" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f0ca7d]">
            Install APK
          </a>
          <a href="#faq" className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f0ca7d]">
            FAQ
          </a>
        </nav>

        <button
          type="button"
          onClick={handleApkDownload}
          className="shrink-0 whitespace-nowrap rounded-md bg-[#d9a84e] px-4 py-2 text-xs font-bold tracking-[0.08em] text-[#161006] transition-colors hover:bg-[#f0ca7d]"
        >
          Get APK
        </button>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero Section */}
        <section className="relative flex min-h-screen flex-col items-center justify-center px-6 pt-28 pb-16 text-center">
          {/* Camcorder frame timestamps inside hero */}
          <div className="font-mono-tech absolute top-20 left-6 flex items-center gap-2 text-xs tracking-[0.12em] text-[#efe2c8]/65">
            <span className="animate-rec h-2 w-2 rounded-full bg-[#d9382c]" />
            <span>REC · 17 AUG 1998</span>
          </div>
          <div className="font-mono-tech absolute top-20 right-6 text-xs tracking-[0.12em] text-[#efe2c8]/65">
            {vhsClock}
          </div>

          <div className="max-w-3xl">
            <p className="font-mono-tech mb-4 text-xs font-medium tracking-[0.22em] text-[#d9a84e]">
              Indian survival-escape horror · Android APK &amp; Web
            </p>
            <h1 className="font-display mb-4 text-balance text-5xl font-bold leading-[1.04] tracking-[0.12em] text-[#efe2c8] sm:text-7xl lg:text-8xl">
              HAVELI <span className="text-[#d9a84e]">1998</span>
            </h1>
            <p className="font-hindi mb-5 text-lg text-[#f4d6a3] sm:text-2xl">
              पायल की आवाज़ सुनो... पर पीछे मत मुड़ना।
            </p>
            <p className="mx-auto mb-9 max-w-xl text-sm leading-relaxed text-[#efe2c8]/80 sm:text-base">
              Trapped inside a rain-soaked haveli with a dying torch, five matchsticks, and something wearing{' '}
              <em>ghungroo</em> in the dark. Find three relics. Unseal the North Gate. Get out alive.
            </p>

            <div className="mb-6 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={handleApkDownload}
                className="inline-flex items-center gap-3 whitespace-nowrap rounded-lg bg-[#d9a84e] px-6 py-3.5 text-left text-[#160f06] shadow-lg transition-colors hover:bg-[#f0ca7d]"
              >
                <Download className="h-5 w-5 shrink-0" />
                <span className="flex flex-col leading-tight">
                  <strong className="text-sm font-bold tracking-[0.06em]">Download Android APK</strong>
                  <small className="text-[11px] opacity-80">GitHub Actions Build · Android 8.0+</small>
                </span>
              </button>

              <button
                type="button"
                onClick={() => onPlayGame(soundOn)}
                className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-lg border border-[#d9a84e]/45 bg-[#0c0e16]/85 px-6 py-4 text-sm font-semibold tracking-[0.08em] text-[#efe2c8] transition-colors hover:border-[#f0ca7d] hover:bg-[#d9a84e]/15"
              >
                <Play className="h-4 w-4 fill-current text-[#d9a84e]" />
                Play in Browser
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[#efe2c8]/60">
              <span>Headphones recommended</span>
              <span aria-hidden="true">·</span>
              <span>No ads</span>
              <span aria-hidden="true">·</span>
              <span>No login</span>
              <span aria-hidden="true">·</span>
              <span>100% offline</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleToggleSound}
                className="inline-flex items-center gap-1.5 text-[#f0ca7d] transition-colors hover:text-[#efe2c8]"
              >
                {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                {soundOn ? 'Mute rain ambience' : 'Enable rain ambience'}
              </button>
            </div>
          </div>
        </section>

        {/* Archival Case File Dossier */}
        <section id="story" className="mx-auto max-w-6xl px-6 py-20">
          <div className="rounded-xl border border-[#d9a84e]/25 bg-[#0d1018]/92 p-7 sm:p-11">
            <p className="font-mono-tech mb-4 inline-block border border-[#c9404b]/55 px-2.5 py-1 text-[11px] tracking-[0.16em] text-[#ea757d]">
              CASE FILE · 17-08-98
            </p>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.35fr_0.95fr]">
              <div>
                <h2 className="font-display mb-4 text-3xl font-bold text-[#efe2c8] sm:text-4xl">
                  The Night the Lights Died
                </h2>
                <p className="mb-4 text-sm leading-relaxed text-[#efe2c8]/75 sm:text-base">
                  August 1998. A relentless monsoon knocks out power across the old courtyard haveli. By
                  midnight, the brass main gate is chained from the inside, the oil <em>diyas</em> are
                  sputtering out, and the caretaker&apos;s <em>rasoi</em> sits abandoned mid-meal.
                </p>
                <p className="text-sm leading-relaxed text-[#efe2c8]/75 sm:text-base">
                  Somewhere along the pillared <em>dalan</em>, the faint chime of ankle bells pauses outside
                  your door. People called her <strong className="text-[#efe2c8]">Chhaya</strong>. Don&apos;t
                  sprint. Don&apos;t rattle the locked <em>kothri</em> without a key. And when your torch
                  starts to flicker, hide.
                </p>
              </div>
              <dl className="flex flex-col gap-3.5 border-t border-[#d9a84e]/20 pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                {[
                  { k: 'Location', v: 'Old Courtyard Haveli' },
                  { k: 'Date', v: '17 August 1998' },
                  { k: 'Playtime', v: '1–3 min vertical slice' },
                  { k: 'Threat', v: 'Chhaya (Ghungroo Entity)', danger: true },
                  { k: 'Controls', v: 'Touch joystick & keyboard' },
                ].map((row) => (
                  <div
                    key={row.k}
                    className="flex items-center justify-between gap-4 border-b border-white/10 pb-2.5 text-sm"
                  >
                    <dt className="font-mono-tech text-xs text-[#efe2c8]/55">{row.k}</dt>
                    <dd className={row.danger ? 'font-semibold text-[#ea666f]' : 'font-medium text-[#efe2c8]'}>
                      {row.v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Core Survival Mechanics */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-11 text-center">
            <p className="font-mono-tech mb-2 text-xs tracking-[0.22em] text-[#d9a84e]">
              Built for dread &amp; offline play
            </p>
            <h2 className="font-display text-3xl font-bold text-[#efe2c8] sm:text-4xl">
              Core Survival Mechanics
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Flame,
                title: 'Light Is Finite',
                body: 'Your halogen torch drains battery and flickers near danger. Strike five scarce matchsticks for a brief warm amber radius.',
              },
              {
                icon: Bell,
                title: 'Chhaya Stalker AI',
                body: 'She patrols the verandahs, investigates noise spikes from sprinting or rattling locks, and hunts with ghungroo chime cues.',
              },
              {
                icon: DoorClosed,
                title: 'Hide & Hold Breath',
                body: 'Slip inside carved teakwood almirahs or behind torn velvet curtains. Hold your breath quietly — gasp too late and she hears you.',
              },
              {
                icon: CloudRain,
                title: 'Procedural Monsoon Audio',
                body: 'Real-time synthesized rain, distant thunder, tanpura drone, rising heartbeat, and spatial ghungroo chimes with zero bulky audio files.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className="rounded-xl border border-white/10 bg-[#0d1018]/85 p-6 transition-colors hover:border-[#d9a84e]/35"
                >
                  <Icon className="mb-4 h-6 w-6 text-[#d9a84e]" />
                  <h3 className="font-display mb-2 text-lg font-semibold text-[#efe2c8]">
                    {feat.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#efe2c8]/70">{feat.body}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Three Relics Escape Loop */}
        <section id="items" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-11 text-center">
            <p className="font-mono-tech mb-2 text-xs tracking-[0.22em] text-[#d9a84e]">
              The escape loop
            </p>
            <h2 className="font-display text-3xl font-bold text-[#efe2c8] sm:text-4xl">
              Three Relics Between You and the Gate
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Brass Courtyard Key',
                loc: 'Baithak (East Parlor)',
                body: 'Unlocks the sealed Kothri storehouse and removes the outer padlock on the Main Haveli Gate.',
              },
              {
                num: '02',
                title: 'Kerosene Can',
                loc: 'Rasoi (SE Kitchen)',
                body: 'Soaks the seized, monsoon-rusted chain and hinges so the iron gate latch can finally turn.',
              },
              {
                num: '03',
                title: 'Fuse / Latch Bolt',
                loc: 'Locked Kothri (SW)',
                body: 'Completes the gate mechanism and drops the heavy crossbar. Expect a loud noise spike when it clangs open.',
              },
            ].map((item) => (
              <div
                key={item.num}
                className="rounded-xl border border-[#d9a84e]/25 bg-[#0e1017]/90 p-6"
              >
                <span className="font-mono-tech mb-2 block text-2xl font-semibold text-[#d9a84e]/45">
                  {item.num}
                </span>
                <h3 className="font-display text-xl font-semibold text-[#f0ca7d]">{item.title}</h3>
                <p className="mt-1 mb-3 text-xs text-[#efe2c8]/85">Found in: {item.loc}</p>
                <p className="text-sm leading-relaxed text-[#efe2c8]/68">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Android APK Install & Release Specs */}
        <section id="install" className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-11 text-center">
            <p className="font-mono-tech mb-2 text-xs tracking-[0.22em] text-[#d9a84e]">
              Android installation &amp; GitHub build
            </p>
            <h2 className="font-display text-3xl font-bold text-[#efe2c8] sm:text-4xl">
              How to Build &amp; Install the APK
            </h2>
          </div>

          <div className="mb-7 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                step: '1',
                title: 'Push Repo to GitHub',
                body: 'Export this app to your GitHub repository. The included Actions workflow handles Java 17, Android SDK, and Capacitor automatically.',
              },
              {
                step: '2',
                title: 'Download haveli-1998.apk',
                body: 'Open Actions or Releases once the build turns green (~3–4 min) and save haveli-1998.apk to your Android phone.',
              },
              {
                step: '3',
                title: 'Install & Play Offline',
                body: 'Allow "Install unknown apps" when Android asks, rotate to landscape mode, put on headphones, and tap Enter Haveli.',
              },
            ].map((s) => (
              <div key={s.step} className="rounded-xl border border-white/10 bg-[#0d1018]/85 p-6">
                <div className="font-mono-tech mb-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#d9a84e]/60 bg-[#d9a84e]/15 text-sm font-semibold text-[#f0ca7d]">
                  {s.step}
                </div>
                <h3 className="mb-2 text-base font-semibold text-[#efe2c8]">{s.title}</h3>
                <p className="text-sm leading-relaxed text-[#efe2c8]/68">{s.body}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-[#d9a84e]/30 bg-[#0d1018]/92 p-7 lg:flex-row lg:items-center">
            <div>
              <h3 className="font-display mb-3 text-2xl font-bold text-[#efe2c8]">
                Release Build Info
              </h3>
              <div className="mb-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#efe2c8]/85">
                <span>
                  <strong className="text-[#d9a84e]">Version:</strong> v0.1.0 Vertical Slice
                </span>
                <span>
                  <strong className="text-[#d9a84e]">Package:</strong>{' '}
                  <code className="font-mono-tech text-[#f0ca7d]">com.desihorror.haveli1998</code>
                </span>
                <span>
                  <strong className="text-[#d9a84e]">Min Android:</strong> 8.0 Oreo
                </span>
                <span>
                  <strong className="text-[#d9a84e]">Orientation:</strong> Landscape
                </span>
                <span>
                  <strong className="text-[#d9a84e]">Network:</strong> 100% Offline
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#efe2c8]/62">
                Includes full playable monsoon courtyard slice, Chhaya AI state machine, 3 hiding
                spots, procedural Web Audio soundscape, mobile touch controls, and automated GitHub
                Actions APK compilation.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={handleApkDownload}
                className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-lg bg-[#d9a84e] px-6 py-3.5 text-sm font-bold text-[#160f06] transition-colors hover:bg-[#f0ca7d]"
              >
                <Download className="h-4 w-4" />
                Get APK Kit v0.1.0
              </button>
              <button
                type="button"
                onClick={() => onPlayGame(soundOn)}
                className="text-xs font-medium text-[#f0ca7d] transition-colors hover:underline"
              >
                Or play instantly in browser →
              </button>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-6 py-16">
          <div className="mb-9 text-center">
            <p className="font-mono-tech mb-2 text-xs tracking-[0.22em] text-[#d9a84e]">
              Questions
            </p>
            <h2 className="font-display text-3xl font-bold text-[#efe2c8] sm:text-4xl">
              Before You Enter
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-white/10 bg-[#0d1018]/85 px-5 py-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#efe2c8]">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#d9a84e] transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-[#efe2c8]/70">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-[#050609] px-6 py-9">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold tracking-[0.14em] text-[#efe2c8]">
              HAVELI <span className="text-[#d9a84e]">1998</span>
            </p>
            <p className="mt-1 text-xs text-[#efe2c8]/55">
              Indie Indian survival-escape horror vertical slice · Wear headphones in a dark room.
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs text-[#efe2c8]/65">
            <button
              type="button"
              onClick={() => onPlayGame(soundOn)}
              className="transition-colors hover:text-[#f0ca7d]"
            >
              Play Web Build
            </button>
            <button
              type="button"
              onClick={() => setApkModalOpen(true)}
              className="transition-colors hover:text-[#f0ca7d]"
            >
              APK Build Kit
            </button>
            <a href="#install" className="transition-colors hover:text-[#f0ca7d]">
              Install Guide
            </a>
          </div>
        </div>
      </footer>

      <ApkModal
        open={apkModalOpen}
        onClose={() => setApkModalOpen(false)}
        onPlayNow={() => onPlayGame(soundOn)}
      />
    </div>
  );
}
