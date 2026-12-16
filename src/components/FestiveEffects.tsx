import React, { useEffect, useRef } from 'react';
import { cn } from '../lib/utils';

const GOLDS = ['#ffd978', '#fff3c4', '#ff6b6b', '#b8f5cf', '#8ec5ff'];
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string };

/** Snow, twinkling stars, a shooting star and (optionally) fireworks, on one canvas. */
export const FestiveSky = ({ fireworks = false }: { fireworks?: boolean }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let w = 0, h = 0, frame = 0, last = 0, nextBurst = 0.2, clock = 0;
    let sparks: Spark[] = [];
    let flakes: { x: number; y: number; r: number; s: number; p: number }[] = [];
    let stars: { x: number; y: number; p: number }[] = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = w * h;
      flakes = Array.from({ length: Math.min(90, Math.round(area / 2600)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.2, s: 14 + Math.random() * 30, p: Math.random() * 6 }));
      stars = Array.from({ length: Math.min(50, Math.round(area / 5000)) }, () => ({ x: Math.random() * w, y: Math.random() * h * 0.7, p: Math.random() * 6 }));
    };
    const burst = () => {
      // Alternate left and right so the bursts stay clear of the wording.
      const left = Math.random() < 0.5;
      const x = w * (left ? 0.08 + Math.random() * 0.2 : 0.72 + Math.random() * 0.2);
      const y = h * (0.12 + Math.random() * 0.3);
      const color = GOLDS[Math.floor(Math.random() * GOLDS.length)];
      const speed = Math.min(230, Math.min(w, h) * 0.7);
      for (let i = 0; i < 56; i++) {
        const a = (i / 56) * Math.PI * 2, v = speed * (0.55 + Math.random() * 0.45);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color });
      }
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now; clock += dt;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#fff6dc';
      for (const s of stars) { ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(clock * 1.4 + s.p)); ctx.fillRect(s.x, s.y, 2, 2); }
      // Shooting star every 6 seconds.
      const t = (clock % 6) / 1.1;
      if (t < 1) {
        const x = w * (0.05 + t * 0.7), y = h * (0.05 + t * 0.25);
        const tail = ctx.createLinearGradient(x - 70, y - 25, x, y);
        tail.addColorStop(0, 'rgba(255,230,160,0)'); tail.addColorStop(1, '#fff6dc');
        ctx.globalAlpha = 1 - t * 0.6; ctx.strokeStyle = tail; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 70, y - 25); ctx.lineTo(x, y); ctx.stroke();
      }
      if (fireworks && clock > nextBurst) { burst(); nextBurst = clock + 0.4 + Math.random() * 0.5; }
      sparks = sparks.filter((p) => p.life > 0);
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const p of sparks) {
        p.life -= dt * 0.55; p.vy += 45 * dt; p.vx *= 0.98; p.vy *= 0.98;
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(p.life, 0); ctx.strokeStyle = p.color;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.14, p.y - p.vy * 0.14); ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.s * dt; if (f.y > h) { f.y = -4; f.x = Math.random() * w; }
        ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(f.x + Math.sin(clock + f.p) * 8, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [fireworks]);
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none" />;
};

/** A string of glowing festive bulbs. */
export const FairyLights = ({ className }: { className?: string }) => (
  <div aria-hidden="true" className={cn('relative flex justify-between overflow-hidden px-2 h-5', className)}>
    <div className="absolute inset-x-0 top-0.5 h-px bg-[#e9c877]/50" />
    {Array.from({ length: 16 }, (_, i) => {
      const color = ['#ffd978', '#ff5c5c', '#54d68a', '#6fb4ff'][i % 4];
      return <span key={i} className={cn('xmas-bulb relative mt-1 h-3 w-2 shrink-0 rounded-full', i % 2 && 'mt-2')}
        style={{ backgroundColor: color, boxShadow: `0 0 10px 3px ${color}`, animationDelay: `${(i % 4) * 0.35}s` }} />;
    })}
  </div>
);
