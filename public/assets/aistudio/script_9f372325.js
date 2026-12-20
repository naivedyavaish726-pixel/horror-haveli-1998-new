/* Haveli 1998 — Official APK Download Website Interactions */
(function () {
  'use strict';

  const APK_PATH = './downloads/haveli-1998.apk';

  /* ===== 1. Monsoon Rain Canvas ===== */
  const canvas = document.getElementById('rain-canvas');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  const drops = [];
  const DROP_COUNT = 120;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < DROP_COUNT; i++) {
    drops.push({
      x: Math.random() * W,
      y: Math.random() * H,
      len: 14 + Math.random() * 22,
      spd: 9 + Math.random() * 8,
      alpha: 0.1 + Math.random() * 0.25
    });
  }

  function animateRain() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      ctx.strokeStyle = `rgba(176, 198, 232, ${d.alpha})`;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 2.2, d.y + d.len);
      ctx.stroke();

      d.y += d.spd;
      d.x -= 0.7;
      if (d.y > H + 30) {
        d.y = -30;
        d.x = Math.random() * (W + 80);
      }
    }
    requestAnimationFrame(animateRain);
  }
  requestAnimationFrame(animateRain);

  /* ===== 2. Occasional Distant Lightning & Subtle Title Glitch ===== */
  const flashEl = document.getElementById('lightning-flash');
  const titleEl = document.querySelector('.glitch');

  function triggerLightning() {
    flashEl.style.opacity = '0.9';
    if (titleEl) titleEl.classList.add('is-glitching');
    if (audioOn) playThunder();

    setTimeout(() => { flashEl.style.opacity = '0.15'; }, 90);
    setTimeout(() => { flashEl.style.opacity = '0.68'; }, 160);
    setTimeout(() => {
      flashEl.style.opacity = '0';
      if (titleEl) titleEl.classList.remove('is-glitching');
    }, 310);

    setTimeout(triggerLightning, 7500 + Math.random() * 11000);
  }
  setTimeout(triggerLightning, 4200);

  /* ===== 3. Live 1998 VHS Clock ===== */
  const clockEl = document.getElementById('vhs-clock');
  let secOffset = 12;
  setInterval(() => {
    secOffset += 1;
    const total = 47 * 60 + secOffset;
    const m = Math.floor(total / 60) % 60;
    const s = total % 60;
    if (clockEl) {
      clockEl.textContent = `23:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
  }, 1000);

  /* ===== 4. Optional Web Audio Monsoon Rain + Ghungroo Preview ===== */
  let audioCtx = null;
  let audioOn = false;
  let masterGain = null;
  let noiseBuf = null;
  let ghungrooTimer = null;

  function initAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(audioCtx.destination);

    const len = audioCtx.sampleRate * 2;
    noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      data[i] = (last + 0.08 * w) / 1.08;
      last = data[i];
      data[i] *= 2.1;
    }

    const rainSrc = audioCtx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100;
    bp.Q.value = 0.55;

    const rainGain = audioCtx.createGain();
    rainGain.gain.value = 0.24;

    rainSrc.connect(bp);
    bp.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();

    // Subtle low horror drone
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 55;
    const og = audioCtx.createGain();
    og.gain.value = 0.04;
    osc.connect(og);
    og.connect(masterGain);
    osc.start();
  }

  function playThunder() {
    if (!audioCtx || !noiseBuf) return;
    const now = audioCtx.currentTime;
    const s = audioCtx.createBufferSource();
    s.buffer = noiseBuf;
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(75, now + 2.2);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
    s.connect(lp);
    lp.connect(g);
    g.connect(masterGain);
    s.start(now);
    s.stop(now + 2.5);
  }

  function playGhungroo() {
    if (!audioCtx || !audioOn) return;
    const now = audioCtx.currentTime;
    [3400, 4120, 5180].forEach((f, idx) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = f + (Math.random() - 0.5) * 160;
      g.gain.setValueAtTime(0.001, now + idx * 0.02);
      g.gain.linearRampToValueAtTime(0.045, now + idx * 0.02 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.02 + 0.25);
      o.connect(g);
      g.connect(masterGain);
      o.start(now + idx * 0.02);
      o.stop(now + idx * 0.02 + 0.27);
    });
  }

  const ambBtn = document.getElementById('btn-ambience');
  ambBtn.addEventListener('click', () => {
    initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    audioOn = !audioOn;
    masterGain.gain.setTargetAtTime(audioOn ? 0.65 : 0, audioCtx.currentTime, 0.12);
    ambBtn.textContent = audioOn ? '🔊 Sound' : '🔇 Sound';
    ambBtn.classList.toggle('active', audioOn);

    if (audioOn) {
      playGhungroo();
      clearInterval(ghungrooTimer);
      ghungrooTimer = setInterval(playGhungroo, 5500);
    } else {
      clearInterval(ghungrooTimer);
    }
  });

  /* ===== 5. Smart APK Download Handler ===== */
  const modal = document.getElementById('apk-modal');
  const closeModal = () => modal.classList.add('hidden');
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-ok').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  async function handleApkDownload() {
    if (audioOn) playGhungroo();
    try {
      const res = await fetch(APK_PATH, { method: 'HEAD' });
      if (res.ok) {
        const a = document.createElement('a');
        a.href = APK_PATH;
        a.download = 'haveli-1998.apk';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
    } catch (_) {
      // File not present or opened via file:// — fall through to helpful modal
    }
    modal.classList.remove('hidden');
  }

  document.getElementById('btn-download-apk').addEventListener('click', handleApkDownload);
  document.querySelectorAll('.trigger-dl').forEach((btn) => {
    btn.addEventListener('click', handleApkDownload);
  });

  /* ===== 6. Scroll Reveal ===== */
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });

  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  /* ===== 7. Fallback if hero art hasn't loaded yet ===== */
  const heroImg = document.getElementById('hero-img');
  if (heroImg) {
    heroImg.addEventListener('error', () => {
      heroImg.style.display = 'none';
    });
  }
})();
