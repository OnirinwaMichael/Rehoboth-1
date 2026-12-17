/**
 * The animated night sky behind the Christmas and New Year greeting: aurora, star of
 * Bethlehem, snow, gold particles that spell the greetings, and fireworks.
 * Plain canvas, so it costs nothing when it is not on screen.
 */
export type Scene = 'star' | 'christmas' | 'newyear';
type Dot = { x: number; y: number; vx: number; vy: number; p: number; d: number; tx: number | null; ty: number };
type Rocket = { x: number; y: number; ty: number; v: number; kind: number; hue: number; done?: boolean };
type Spark = { x: number; y: number; px: number; py: number; vx: number; vy: number; life: number; fade: number; g: number; hue: number; crackle: boolean };
type Flake = { x: number; y: number; z: number; r: number; v: number; p: number };

const R = Math.random;
const TAU = Math.PI * 2;
/** Seconds at which each part of the story starts, and when the drawing stops. */
export const TIMELINE = { christmas: 2.2, newyear: 9.2, blessing: 14, end: 20 };

const sprite = (inner: string, outer: string) => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, inner); r.addColorStop(0.25, outer); r.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  return c;
};

export function startCinema(
  sky: HTMLCanvasElement,
  ink: HTMLCanvasElement,
  fx: HTMLCanvasElement,
  options: { year: number; startAt?: number; still?: boolean; onScene: (scene: Scene) => void; onBlessing: () => void },
) {
  const g = sky.getContext('2d');
  const f = fx.getContext('2d');
  const k = ink.getContext('2d');
  if (!g || !f || !k) return () => {};
  const glowW = sprite('#fff', 'rgba(255,255,255,.55)');
  const glowG = sprite('#fff', 'rgba(255,196,80,.5)');
  const aur = document.createElement('canvas');
  const back = document.createElement('canvas');
  const ag = aur.getContext('2d')!;
  let dotSize = 3;
  let W = 0, H = 0, quality = 1.25, frameId = 0, last = 0, tick = 0, slowMs = 16, nextRocket = 0;
  let t = options.still ? TIMELINE.blessing : options.startAt ?? 0;
  let scene: Scene | null = null;
  let blessed = false;
  let snow: Flake[] = [], stars: { x: number; y: number; p: number; s: number }[] = [];
  let born = 0;
  let dots: Dot[] = [], rockets: Rocket[] = [], sparks: Spark[] = [];

  const setSize = () => {
    const d = Math.min(window.devicePixelRatio || 1, quality);
    for (const c of [sky, fx]) { c.width = W * d; c.height = H * d; c.getContext('2d')!.setTransform(d, 0, 0, d, 0, 0); }
  };

  type Line = { text: string; font: string; size: number; y: number };

  const layout = (lines: [string, string, number][]) => {
    const x = document.createElement('canvas').getContext('2d')!;
    let y = H * 0.27;
    return lines.map(([text, font, size]): Line => {
      let s = size;
      do { x.font = font.replace('#', String(s)); s -= 2; } while (x.measureText(text).width > W * 0.9 && s > 16);
      const line = { text, font: x.font, size: s, y };
      y += s * 1.12;
      return line;
    });
  };

  const letter = (x: CanvasRenderingContext2D, line: Line) => {
    x.font = line.font; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = Math.max(1, line.size * 0.012);
    x.strokeText(line.text, W / 2, line.y); x.fillText(line.text, W / 2, line.y);
  };

  // The finished lettering: solid text at the screen's own resolution, so it stays sharp.
  // It is painted once per scene and faded in as the gold particles arrive.
  const engrave = (lines: Line[]) => {
    const d = Math.min(window.devicePixelRatio || 1, 3);
    ink.width = W * d; ink.height = H * d;
    k.setTransform(d, 0, 0, d, 0, 0);
    for (const line of lines) {
      const fill = k.createLinearGradient(0, line.y - line.size / 2, 0, line.y + line.size / 2);
      fill.addColorStop(0, '#fffbea'); fill.addColorStop(0.55, '#ffe39a'); fill.addColorStop(1, '#f2bd45');
      k.fillStyle = k.strokeStyle = fill;
      k.shadowColor = 'rgba(0,0,0,.75)'; k.shadowBlur = 6 * d; k.shadowOffsetY = 2 * d;
      letter(k, line);
      k.shadowColor = 'transparent';
      letter(k, line);
    }
    ink.style.transition = 'none';
    ink.style.opacity = '0';
    void ink.offsetWidth;
    ink.style.transition = options.still ? 'none' : 'opacity .8s ease 1.1s';
    ink.style.opacity = '1';
  };

  // Points that fill the lettering; particles fly to them.
  const words = (lines: Line[]) => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.fillStyle = x.strokeStyle = '#fff';
    for (const line of lines) letter(x, line);
    const data = x.getImageData(0, 0, W, H).data;
    dotSize = Math.max(H < 500 ? 2 : 3, Math.round(Math.sqrt(W * H) / 300));
    const step = dotSize;
    const out: [number, number][] = [];
    for (let j = 0; j < H; j += step) for (let i = 0; i < W; i += step) if (data[(j * W + i) * 4 + 3] > 128) out.push([i, j]);
    return out.sort(() => R() - 0.5);
  };

  const setScene = (next: Scene) => {
    if (next === scene) return;
    scene = next;
    options.onScene(next);
    if (next === 'star') return;
    const short = H < 500;
    const big = Math.min(W * 0.2, H * (short ? 0.16 : 0.12), 140);
    const script = "400 #px 'Great Vibes', cursive";
    const serif = "600 #px 'Cormorant Garamond', serif";
    const narrow = W < 600;
    const lines = layout(next === 'christmas'
      ? (narrow ? [['Merry', script, big * 1.25], ['Christmas', script, big * 1.25]] : [['Merry Christmas', script, big * 1.2]])
      : (narrow ? [['Happy', script, big * 1.2], ['New Year', script, big * 1.2], [String(options.year), serif, big * 1.2]]
        : [['Happy New Year', script, big * 1.1], [String(options.year), serif, big * 1.3]]));
    const points = words(lines);
    engrave(lines);
    born = options.still ? -99 : t;
    while (dots.length < points.length) {
      dots.push({ x: W / 2 + (R() - 0.5) * W * 0.3, y: H * 0.14, vx: (R() - 0.5) * 300, vy: (R() - 0.5) * 300, p: R() * 9, d: 0, tx: null, ty: 0 });
    }
    dots.forEach((dot, i) => {
      if (i < points.length) {
        [dot.tx, dot.ty] = points[i];
        dot.d = R() * 0.5;
        if (options.still) { dot.x = dot.tx; dot.y = dot.ty; dot.d = 0; dot.vx = dot.vy = 0; }
      } else dot.tx = null;
    });
  };

  const resize = () => {
    W = Math.max(1, Math.round(sky.clientWidth)); H = Math.max(1, Math.round(sky.clientHeight));
    setSize();
    aur.width = Math.ceil(W / 12); aur.height = Math.ceil(H / 12);
    ag.setTransform(1 / 12, 0, 0, 1 / 12, 0, 0);
    back.width = W; back.height = H;
    const bx = back.getContext('2d')!;
    const bg = bx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#03110f'); bg.addColorStop(0.55, '#0a3326'); bg.addColorStop(1, '#0f4a33');
    bx.fillStyle = bg; bx.fillRect(0, 0, W, H);
    const n = Math.min(90, (W * H / 7000) | 0);
    snow = Array.from({ length: n }, (_, i) => {
      const z = i < n * 0.6 ? 0 : i < n * 0.92 ? 1 : 2;
      return { x: R() * W, y: R() * H, z, r: [2.5, 5, 16][z] * (0.6 + R() * 0.7), v: [16, 34, 70][z] * (0.7 + R() * 0.6), p: R() * 9 };
    });
    stars = Array.from({ length: Math.min(110, (W * H / 7000) | 0) }, () => ({ x: R() * W, y: R() * H * 0.7, p: R() * 9, s: R() < 0.1 ? 2.2 : 1.2 }));
    const current = scene;
    scene = null;
    if (current) setScene(current);
    tick = 0;
  };

  const aurora = () => {
    ag.clearRect(0, 0, W + 12, H + 12);
    ag.globalCompositeOperation = 'lighter';
    const bands: [string, number, number, number][] = [['60,255,170', 0.22, 0.2, 1], ['40,190,255', 0.14, 0.3, 1.7], ['170,120,255', 0.1, 0.14, 2.3]];
    for (const [color, alpha, base, k] of bands) {
      for (let x = 0; x < W; x += 16) {
        const u = x / W;
        const y = H * (base + 0.08 * Math.sin(u * 5 * k + t * 0.35) + 0.05 * Math.sin(u * 11 + t * 0.6 * k));
        const len = H * (0.22 + 0.1 * Math.sin(u * 9 - t * 0.5 + k));
        const gr = ag.createLinearGradient(0, y - len * 0.3, 0, y + len);
        gr.addColorStop(0, `rgba(${color},0)`);
        gr.addColorStop(0.3, `rgba(${color},${alpha * (0.6 + 0.4 * Math.sin(u * 23 + t * k))})`);
        gr.addColorStop(1, `rgba(${color},0)`);
        ag.fillStyle = gr; ag.fillRect(x, y - len * 0.3, 16, len * 1.3);
      }
    }
  };

  const town = () => {
    g.fillStyle = '#020d0a'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.93);
    const n = Math.max(8, (W / 55) | 0);
    const lit: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const x = (i * W) / n, w = W / n, h = H * (0.04 + 0.035 * Math.abs(Math.sin(i * 2.7)));
      g.lineTo(x, H - h);
      if (i % 3 === 1) g.quadraticCurveTo(x + w / 2, H - h - w * 0.6, x + w, H - h);
      else { g.lineTo(x + w / 2, H - h - (i % 3 ? 0 : w * 0.45)); g.lineTo(x + w, H - h); }
      if (i % 2) lit.push([x + w * 0.45, H - h * 0.55]);
    }
    g.lineTo(W, H); g.fill();
    g.fillStyle = '#ffd978';
    for (const [x, y] of lit) g.fillRect(x - 1.5, y - 2.5, 3, 5);
  };

  const star = (x: number, y: number, s: number) => {
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y);
    for (let i = 0; i < 12; i++) {
      g.save(); g.rotate((i * TAU) / 12 + t * 0.05);
      const L = H * (0.14 + 0.11 * Math.abs(Math.sin(i * 1.9 + t * 0.4))) * s;
      const r = g.createLinearGradient(0, 0, 0, L);
      r.addColorStop(0, 'rgba(255,225,160,.16)'); r.addColorStop(1, 'rgba(255,225,160,0)');
      g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.lineTo(-L * 0.045, L); g.lineTo(L * 0.045, L); g.fill(); g.restore();
    }
    const k = 40 * s * (1 + 0.06 * Math.sin(t * 3));
    g.drawImage(glowG, -k * 1.6, -k * 1.6, k * 3.2, k * 3.2);
    g.fillStyle = '#fffbe8'; g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 - TAU / 4, r = i % 2 ? k * 0.1 : i % 4 ? k * 0.55 : k * (i ? 1 : 1.5);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.fill(); g.restore();
  };

  const launch = () => {
    const left = R() < 0.5;
    rockets.push({ x: W * (left ? 0.06 + R() * 0.2 : 0.74 + R() * 0.2), y: H, ty: H * (0.08 + R() * 0.5), v: H * (0.75 + R() * 0.2), kind: (R() * 3) | 0, hue: [44, 8, 150, 205, 285][(R() * 5) | 0] });
  };

  const explode = (r: Rocket) => {
    const n = Math.min(80, (44 + W / 16) | 0), willow = r.kind === 1, base = Math.min(W, H) * (willow ? 0.32 : 0.45);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, z = r.kind === 2 ? 0.75 + R() * 0.08 : Math.sqrt(R());
      sparks.push({ x: r.x, y: r.ty, px: r.x, py: r.ty, vx: Math.cos(a) * base * z, vy: Math.sin(a) * base * z, life: 1, fade: willow ? 0.38 : 0.65, g: willow ? 70 : 45, hue: willow ? 42 : r.hue, crackle: r.kind === 2 && R() < 0.5 });
    }
  };

  const draw = (dt: number) => {
    setScene(t < TIMELINE.christmas ? 'star' : t < TIMELINE.newyear ? 'christmas' : 'newyear');
    if (!blessed && t >= TIMELINE.blessing) { blessed = true; options.onBlessing(); }
    g.drawImage(back, 0, 0, W, H);
    if (tick++ % 5 === 0) aurora();
    g.globalCompositeOperation = 'lighter'; g.drawImage(aur, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#fff';
    for (const s of stars) { g.globalAlpha = 0.25 + 0.7 * Math.abs(Math.sin(t * 1.2 + s.p)); g.fillRect(s.x, s.y, s.s, s.s); }
    g.globalAlpha = 1;

    const e = Math.min(t / 2, 1), ease = 1 - Math.pow(1 - e, 3);
    const sx = W * (-0.1 + 0.6 * ease), sy = H * (0.38 - 0.28 * ease);
    if (e < 1) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 1; i < 30; i++) {
        const q = Math.max(0, ease - i * 0.01), z = 34 * (1 - i / 34);
        g.globalAlpha = (1 - i / 30) * 0.6;
        g.drawImage(glowG, W * (-0.1 + 0.6 * q) - z / 2, H * (0.38 - 0.28 * q) - z / 2, z, z);
      }
      g.restore();
    }
    star(sx, sy, 0.5 + 0.5 * ease);

    g.globalCompositeOperation = 'lighter';
    // Once the solid lettering has faded in, only a few dots remain, as sparkles.
    const settled = Math.min(1, Math.max(0, (t - born - 1.2) / 0.8));
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      if (d.tx != null) {
        if (d.d > 0) d.d -= dt;
        else {
          d.vx += (d.tx - d.x) * 26 * dt; d.vy += (d.ty - d.y) * 26 * dt;
          const damp = Math.pow(0.003, dt); d.vx *= damp; d.vy *= damp;
        }
      } else { d.vy += 40 * dt; d.vx *= 0.99; }
      d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.tx == null && d.y > H) continue;
      if (d.tx != null && settled === 1 && i % 14) continue;
      const tw = Math.sin(t * 3 + d.p), sweep = Math.abs(d.x - (((t * 0.45) % 1.6) - 0.3) * W) < 22;
      if (sweep || tw > 0.93) { const z = tw > 0.93 ? 12 : 6.5; g.globalAlpha = 1; g.drawImage(glowW, d.x - z / 2, d.y - z / 2, z, z); }
      else { g.globalAlpha = d.tx == null ? 0.2 : 0.9 * (1 - settled); g.fillStyle = d.p > 4.5 ? '#ffe9ae' : '#f2c14e'; g.fillRect(d.x - dotSize / 2, d.y - dotSize / 2, dotSize + 0.4, dotSize + 0.4); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    town();
    for (const s of snow) {
      s.y += s.v * dt; s.x += Math.sin(t + s.p) * s.z * 8 * dt;
      if (s.y > H + 20) { s.y = -20; s.x = R() * W; }
      g.globalAlpha = [0.5, 0.75, 0.2][s.z]; g.drawImage(glowW, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    }
    g.globalAlpha = 1;

    // Fireworks have their own layer so that they leave trails.
    f.globalCompositeOperation = 'destination-out'; f.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 9)})`; f.fillRect(0, 0, W, H);
    f.globalCompositeOperation = 'lighter';
    if (t > TIMELINE.newyear + 0.4 && t < TIMELINE.end - 3 && t > nextRocket) {
      launch(); if (R() < 0.35) launch(); nextRocket = t + 0.45 + R() * 0.4;
    }
    for (const r of rockets) {
      const py = r.y; r.y -= r.v * dt;
      f.strokeStyle = 'rgba(255,220,150,.9)'; f.lineWidth = 2; f.beginPath(); f.moveTo(r.x, py); f.lineTo(r.x, r.y); f.stroke();
      if (r.y <= r.ty) { explode(r); r.done = true; }
    }
    rockets = rockets.filter((r) => !r.done);
    for (const p of sparks) {
      p.px = p.x; p.py = p.y;
      const drag = Math.pow(0.25, dt);
      p.vx *= drag; p.vy = p.vy * drag + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.fade * dt;
      if (p.life <= 0) continue;
      f.strokeStyle = `hsla(${p.hue},100%,${55 + 35 * p.life}%,${p.life})`; f.lineWidth = 1 + 1.6 * p.life;
      f.beginPath(); f.moveTo(p.px, p.py); f.lineTo(p.x, p.y); f.stroke();
      if (p.crackle && p.life < 0.45 && R() < 0.12) { f.fillStyle = '#fff'; f.fillRect(p.x + (R() - 0.5) * 8, p.y + (R() - 0.5) * 8, 2, 2); }
    }
    sparks = sparks.filter((p) => p.life > 0);
  };

  const loop = (now: number) => {
    const elapsed = last ? now - last : 16;
    last = now;
    // A device that cannot keep up gets lower resolution and half the snow.
    slowMs = slowMs * 0.95 + elapsed * 0.05;
    if (slowMs > 30 && quality > 1) { quality = 1; snow = snow.filter((_, i) => i % 2); setSize(); }
    const dt = Math.min(elapsed / 1000, 0.05);
    t += dt;
    draw(dt);
    // Hold the last picture once the story is over, so nothing keeps the device busy.
    if (t < TIMELINE.end) frameId = requestAnimationFrame(loop);
  };

  let cancelled = false;
  const begin = () => {
    if (cancelled) return;
    resize();
    window.addEventListener('resize', onResize);
    if (options.still) draw(0); else frameId = requestAnimationFrame(loop);
  };
  const onResize = () => { resize(); if (options.still || t >= TIMELINE.end) draw(0); };
  // The lettering is drawn from the web fonts, so wait for them.
  Promise.all([document.fonts.load("100px 'Great Vibes'"), document.fonts.load("600 100px 'Cormorant Garamond'")]).then(begin, begin);

  return () => { cancelled = true; cancelAnimationFrame(frameId); window.removeEventListener('resize', onResize); };
}
