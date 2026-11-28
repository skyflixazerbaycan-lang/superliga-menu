// SUPER LIGA GAME CENTER — menyu saytının bütün kodu.
// Məhsulları bu faylda YOX, menu.ts faylında dəyişin.
import { AnimatePresence, MotionConfig, motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import type { MotionStyle, MotionValue } from 'framer-motion';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import { SITE, categories, formatPrice } from './menu';
import type { Category, CategoryId, Product } from './menu';
import { supabase } from './supabase';

// ═════════ Particles ═════════
type ParticlesProps = { density?: number; className?: string };

const COLORS = ['61,232,255', '157,92,255', '255,45,85', '255,62,207', '77,124,255'];

type Particle = { x: number; y: number; r: number; vx: number; vy: number; a: number; c: string; t: number };

/** Yumşaq, yuxarı üzən neon hissəciklər (canvas, yüngül). */
function Particles({ density = 1, className = '' }: ParticlesProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let raf = 0;
    let ps: Particle[] = [];

    const make = (): Particle => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -(Math.random() * 0.28 + 0.06),
      a: Math.random() * 0.55 + 0.25,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      t: Math.random() * Math.PI * 2,
    });

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        if (!reduce) {
          p.x += p.vx;
          p.y += p.vy;
          p.t += 0.025;
          if (p.y < -12) {
            p.y = h + 12;
            p.x = Math.random() * w;
          }
        }
        const a = p.a * (0.65 + 0.35 * Math.sin(p.t));
        ctx.fillStyle = `rgba(${p.c},${a * 0.18})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${p.c},${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(80, (w * h) / 20000) * density);
      ps = Array.from({ length: n }, make);
      if (reduce) draw();
    };

    const particleResize = new ResizeObserver(resize);
    particleResize.observe(canvas);

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(draw);
    };
    document.addEventListener('visibilitychange', onVisibility);
    if (!reduce) raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      particleResize.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [density]);

  return <canvas ref={ref} className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden="true" />;
}

// ═════════ NeonLines ═════════
type NeonLinesProps = { className?: string; opacity?: number };

/** Ekranı keçən, üzərində işıq axan neon enerji xətləri (şəkillərdəki dalğalı xətlər kimi). */
function NeonLines({ className = '', opacity = 1 }: NeonLinesProps) {
  const lines = useMemo(() => {
    const defs = [
      { y: 260, amp: 70, f: 1.3, ph: 0.2, grad: 'nl-cyan', d: 7, delay: 0 },
      { y: 330, amp: 55, f: 1.7, ph: 1.4, grad: 'nl-violet', d: 9, delay: -3 },
      { y: 520, amp: 90, f: 1.1, ph: 2.1, grad: 'nl-red', d: 8, delay: -1.5 },
      { y: 600, amp: 60, f: 1.9, ph: 0.8, grad: 'nl-cyan', d: 10, delay: -5 },
      { y: 700, amp: 80, f: 1.4, ph: 2.8, grad: 'nl-violet', d: 11, delay: -2 },
      { y: 160, amp: 50, f: 2.1, ph: 1.9, grad: 'nl-red', d: 12, delay: -6 },
    ];
    return defs.map((l) => {
      let d = '';
      for (let x = -40; x <= 1480; x += 40) {
        const t = (x / 1440) * Math.PI * 2 * l.f + l.ph;
        const y = l.y + Math.sin(t) * l.amp + Math.sin(t * 2.7) * l.amp * 0.25;
        d += `${x === -40 ? 'M' : 'L'}${x} ${y.toFixed(1)} `;
      }
      return { ...l, d };
    });
  }, []);

  return (
    <svg
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ opacity }}
    >
      <defs>
        <linearGradient id="nl-cyan" x1="0" x2="1">
          <stop offset="0" stopColor="#3de8ff" stopOpacity="0" />
          <stop offset=".5" stopColor="#3de8ff" />
          <stop offset="1" stopColor="#4d7cff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="nl-violet" x1="0" x2="1">
          <stop offset="0" stopColor="#9d5cff" stopOpacity="0" />
          <stop offset=".5" stopColor="#b07bff" />
          <stop offset="1" stopColor="#ff3ecf" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="nl-red" x1="0" x2="1">
          <stop offset="0" stopColor="#ff2d55" stopOpacity="0" />
          <stop offset=".5" stopColor="#ff2d55" />
          <stop offset="1" stopColor="#ff3ecf" stopOpacity="0" />
        </linearGradient>
      </defs>
      {lines.map((l, i) => (
        <g key={i}>
          <path d={l.d} fill="none" stroke={`url(#${l.grad})`} strokeWidth="6" strokeOpacity=".08" />
          <path d={l.d} fill="none" stroke={`url(#${l.grad})`} strokeWidth="1" strokeOpacity=".35" />
          <path
            d={l.d}
            pathLength={1}
            className="flow"
            fill="none"
            stroke={`url(#${l.grad})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            style={{ ['--d' as string]: `${l.d}s`, ['--delay' as string]: `${l.delay}s` }}
          />
        </g>
      ))}
    </svg>
  );
}

// ═════════ Atmosphere ═════════
type AtmosphereProps = { strength?: number };

/** Bənövşəyi-mavi duman, yumşaq tüstü və üzən neon dairələr. */
function Atmosphere({ strength = 1 }: AtmosphereProps) {
  const smokes = [
    { c: 'rgba(124,58,237,.55)', s: '70vmax', l: '-15%', t: '-20%', x: '8vw', y: '6vh', d: 28 },
    { c: 'rgba(61,232,255,.22)', s: '55vmax', l: '55%', t: '-10%', x: '-10vw', y: '8vh', d: 34 },
    { c: 'rgba(255,45,85,.22)', s: '50vmax', l: '60%', t: '55%', x: '-6vw', y: '-8vh', d: 30 },
    { c: 'rgba(77,124,255,.28)', s: '60vmax', l: '-20%', t: '50%', x: '10vw', y: '-5vh', d: 38 },
    { c: 'rgba(255,62,207,.16)', s: '40vmax', l: '25%', t: '30%', x: '5vw', y: '7vh', d: 24 },
  ];
  const orbs = [
    { s: 90, l: '12%', t: '22%', c: '#3de8ff', d: 13 },
    { s: 54, l: '78%', t: '18%', c: '#9d5cff', d: 16 },
    { s: 120, l: '84%', t: '62%', c: '#ff3ecf', d: 18 },
    { s: 40, l: '30%', t: '74%', c: '#3de8ff', d: 12 },
    { s: 70, l: '58%', t: '84%', c: '#9d5cff', d: 15 },
    { s: 30, l: '48%', t: '12%', c: '#ff2d55', d: 11 },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 70% at 70% 20%, #2a0f6b 0%, transparent 60%), radial-gradient(ellipse 80% 60% at 10% 90%, #170a4a 0%, transparent 65%), linear-gradient(180deg, #07041a 0%, #05030c 100%)',
        }}
      />
      {smokes.map((s, i) => (
        <div
          key={i}
          className="smoke"
          style={{
            width: s.s,
            height: s.s,
            left: s.l,
            top: s.t,
            opacity: strength,
            background: `radial-gradient(circle, ${s.c} 0%, transparent 65%)`,
            ['--x' as string]: s.x,
            ['--y' as string]: s.y,
            ['--d' as string]: `${s.d}s`,
          }}
        />
      ))}
      {orbs.map((o, i) => (
        <div
          key={i}
          className="orb"
          style={{
            width: o.s,
            height: o.s,
            left: o.l,
            top: o.t,
            opacity: 0.55 * strength,
            border: `1px solid ${o.c}55`,
            background: `radial-gradient(circle at 35% 30%, ${o.c}33, transparent 70%)`,
            boxShadow: `0 0 24px ${o.c}33, inset 0 0 18px ${o.c}22`,
            ['--x' as string]: `${(i % 2 ? -1 : 1) * 18}px`,
            ['--y' as string]: `${-20 - i * 6}px`,
            ['--d' as string]: `${o.d}s`,
          }}
        />
      ))}
      {/* perspektiv neon döşəmə */}
      <div
        className="absolute inset-x-0 bottom-0 h-[38%]"
        style={{
          opacity: 0.35 * strength,
          background:
            'repeating-linear-gradient(90deg, rgba(157,92,255,.5) 0 1px, transparent 1px 70px), repeating-linear-gradient(0deg, rgba(61,232,255,.4) 0 1px, transparent 1px 46px)',
          transform: 'perspective(420px) rotateX(62deg)',
          transformOrigin: 'bottom',
          maskImage: 'linear-gradient(to top, #000 10%, transparent 85%)',
          WebkitMaskImage: 'linear-gradient(to top, #000 10%, transparent 85%)',
        }}
      />
    </div>
  );
}

// ═════════ YouTubeBackground ═════════
/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<any> | null = null;

function loadYouTubeApi(): Promise<any> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error('YouTube API yüklənmədi'));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

type YouTubeBackgroundProps = {
  videoId: string;
  onStatus?: (s: 'playing' | 'failed') => void;
};

/**
 * Tam ekran, səssiz, təkrarlanan YouTube fon videosu.
 * Video yalnız həqiqətən oynamağa başlayanda görünür; alınmasa
 * (bloklanıb, internet zəifdir, telefon avtomatik oynatmanı qadağan edib)
 * arxadakı animasiyalı fon qalır.
 */
function YouTubeBackground({ videoId, onStatus }: YouTubeBackgroundProps) {
  const host = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const statusRef = useRef(onStatus);
  statusRef.current = onStatus;

  useEffect(() => {
    let player: any = null;
    let settled = false;
    let alive = true;

    const fail = () => {
      if (settled) return;
      settled = true;
      statusRef.current?.('failed');
      try {
        player?.destroy();
      } catch {
        /* boş */
      }
    };
    const timer = window.setTimeout(fail, SITE.videoTimeoutMs);

    loadYouTubeApi()
      .then((YT) => {
        if (!alive || !host.current || settled) return;
        const el = document.createElement('div');
        host.current.appendChild(el);
        player = new YT.Player(el, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            loop: 1,
            playlist: videoId,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            disablekb: 1,
            fs: 0,
          },
          events: {
            onReady: (e: any) => {
              e.target.mute();
              e.target.playVideo();
            },
            onStateChange: (e: any) => {
              if (e.data === 1 && !settled) {
                settled = true;
                window.clearTimeout(timer);
                setPlaying(true);
                statusRef.current?.('playing');
              }
              if (e.data === 0) {
                e.target.seekTo(0);
                e.target.playVideo();
              }
            },
            onError: fail,
          },
        });
      })
      .catch(fail);

    return () => {
      alive = false;
      window.clearTimeout(timer);
      try {
        player?.destroy();
      } catch {
        /* boş */
      }
    };
  }, [videoId]);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-[1400ms]"
      style={{ opacity: playing ? 1 : 0 }}
      aria-hidden="true"
    >
      <div ref={host} className="yt-cover absolute inset-0" />
    </div>
  );
}

// ═════════ Icons ═════════
type IconsProps = { id: CategoryId; className?: string; animated?: boolean };

/** Kateqoriyalar üçün neon xətli ikonlar. animated=true olanda xətlər "çəkilir". */
function CategoryIcon({ id, className = '', animated = false }: IconsProps) {
  const pl = animated ? 1 : undefined;
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <svg viewBox="0 0 48 48" className={`${className} ${animated ? 'draw' : ''}`} aria-hidden="true" {...common}>
      {id === 'atisdirmaliqlar' && (
        <>
          <path pathLength={pl} d="M12 20h24l-3 22H15z" />
          <path pathLength={pl} d="M20 20l1 22M28 20l-1 22" />
          <circle pathLength={pl} cx="14" cy="16" r="4" />
          <circle pathLength={pl} cx="21" cy="12" r="5" />
          <circle pathLength={pl} cx="29" cy="12" r="5" />
          <circle pathLength={pl} cx="35" cy="16" r="4" />
        </>
      )}
      {id === 'yemekler' && (
        <>
          <path pathLength={pl} d="M8 22c0-8 7-13 16-13s16 5 16 13z" />
          <path pathLength={pl} d="M7 27c3-2 5 2 8 0s5 2 8 0 5 2 8 0 5 2 8 0 3 1 3 1" />
          <rect pathLength={pl} x="8" y="30" width="32" height="5" rx="2.5" />
          <path pathLength={pl} d="M9 38h30c0 3-2 5-5 5H14c-3 0-5-2-5-5z" />
          <path pathLength={pl} d="M18 15l1 1M25 13l1 1M31 16l1 1" />
        </>
      )}
      {id === 'soyuq-ickiler' && (
        <>
          <path pathLength={pl} d="M13 16h22l-3 27H16z" />
          <path pathLength={pl} d="M11 16h26" />
          <path pathLength={pl} d="M26 16l4-11h5" />
          <rect pathLength={pl} x="18" y="23" width="6" height="6" rx="1" transform="rotate(12 21 26)" />
          <rect pathLength={pl} x="24" y="30" width="5" height="5" rx="1" transform="rotate(-10 26.5 32.5)" />
        </>
      )}
      {id === 'isti-ickiler' && (
        <>
          <path pathLength={pl} d="M9 21h25v9c0 7-5.5 12-12.5 12S9 37 9 30z" />
          <path pathLength={pl} d="M34 24h3c4.5 0 4.5 9 0 9h-3" />
          <path pathLength={pl} d="M16 16c-2-3 2-4 0-8M22 16c-2-3 2-4 0-8M28 16c-2-3 2-4 0-8" />
          <path pathLength={pl} d="M6 45h32" />
        </>
      )}
      {id === 'setler' && (
        <>
          <path pathLength={pl} d="M4 42h40" />
          <path pathLength={pl} d="M8 17h9l-1.5 22h-6z" />
          <path pathLength={pl} d="M13 17l2-7h3" />
          <path pathLength={pl} d="M20 27h9l-1.5 12h-6z" />
          <path pathLength={pl} d="M22 27l-1-7M24.5 27v-8M27 27l1-7" />
          <path pathLength={pl} d="M31 31c0-4 3-6 6.5-6s6.5 2 6.5 6z" />
          <path pathLength={pl} d="M31 34h13" />
          <path pathLength={pl} d="M32 37h11c0 1.5-1 2-2.5 2h-6c-1.5 0-2.5-.5-2.5-2z" />
        </>
      )}
    </svg>
  );
}

/** Neon pult loqo işarəsi. */
function PadMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="padg" x1="0" x2="1">
          <stop offset="0" stopColor="#3de8ff" />
          <stop offset="1" stopColor="#9d5cff" />
        </linearGradient>
      </defs>
      <path
        d="M16 5h32c8 0 12 6 13.5 15l1.5 11c.8 8-6.5 12-12 7.5L43 33H21l-8 5.5C7.5 43 .2 39 1 31l1.5-11C4 11 8 5 16 5z"
        fill="rgba(61,232,255,.08)"
        stroke="url(#padg)"
        strokeWidth="2.4"
      />
      <path d="M16 15v10M11 20h10" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="46" cy="14" r="2.6" fill="#3de8ff" />
      <circle cx="51" cy="19.5" r="2.6" fill="#ff2d55" />
      <circle cx="41" cy="19.5" r="2.6" fill="#9d5cff" />
      <circle cx="46" cy="25" r="2.6" fill="#ff3ecf" />
    </svg>
  );
}

// ═════════ TiltCard ═════════
type TiltCardProps = {
  children: ReactNode;
  className?: string;
  style?: MotionStyle;
  max?: number;
  onClick?: () => void;
  ariaLabel?: string;
  ariaPressed?: boolean;
};

/** 3D hover effekti (siçanla əyilir, parıltı izləyir) və toxunanda yumşaq sıxılma. */
function TiltCard({ children, className = '', style, max = 9, onClick, ariaLabel, ariaPressed }: TiltCardProps) {
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 220, damping: 22, mass: 0.6 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const gx = useTransform(px, (v) => `${v * 100}%`);
  const gy = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgba(255,255,255,.16), transparent 55%)`;

  const move = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const leave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  const shared = {
    className: `group relative block w-full text-left ${className}`,
    style: { ...style, rotateX, rotateY, transformPerspective: 900 } as MotionStyle,
    onPointerMove: move,
    onPointerLeave: leave,
    whileTap: { scale: 0.97 },
  };

  const inner = (
    <>
      <motion.span
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: glare }}
        aria-hidden="true"
      />
      {children}
    </>
  );

  return onClick ? (
    <motion.button type="button" onClick={onClick} aria-label={ariaLabel} aria-pressed={ariaPressed} {...shared}>
      {inner}
    </motion.button>
  ) : (
    <motion.div {...shared}>{inner}</motion.div>
  );
}

// ═════════ ProductCard ═════════
type ProductCardProps = {
  product: Product;
  category: Category;
  index: number;
  placeholder?: boolean;
  onOpen?: (p: Product) => void;
};

/** Məhsul kartı: şəkil, ad, qısa açıqlama və AZN qiymət. */
function ProductCard({ product, category, index, placeholder = false, onOpen }: ProductCardProps) {
  const soldOut = product.available === false;
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: (index % 4) * 0.07, duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
      className="h-full"
    >
      <TiltCard
        onClick={placeholder ? undefined : () => onOpen?.(product)}
        ariaLabel={placeholder ? undefined : `${product.name}, ${formatPrice(product.price)}`}
        className="glass flex h-full flex-col overflow-hidden rounded-2xl transition-[border-color,box-shadow] duration-300 hover:border-white/25"
        style={{ boxShadow: `0 18px 40px -22px ${category.accent}` }}
      >
        <span className="relative block aspect-[4/3] overflow-hidden bg-night">
          {product.image ? (
            <img
              src={product.image}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center"
              style={{ background: `radial-gradient(circle at 50% 60%, ${category.accent}40, transparent 65%)` }}
            >
              <CategoryIcon id={category.id} className="h-1/2 w-1/2 opacity-70" />
              {placeholder && (
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap text-[13px] text-white/50">Məhsul şəkli</span>
              )}
            </span>
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/80 to-transparent" />
          {product.badge && (
            <span
              className="absolute left-3 top-3 rounded-md px-2.5 py-0.5 text-[13px] font-bold text-white"
              style={{ background: category.accent, boxShadow: `0 0 16px ${category.accent}` }}
            >
              {product.badge}
            </span>
          )}
          {soldOut && (
            <span className="absolute inset-0 flex items-center justify-center bg-ink/70 font-brand text-sm font-extrabold tracking-[0.2em] text-white/80">
              BİTİB
            </span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1 p-3.5 sm:p-4">
          <span className={`text-[16px] font-bold leading-tight sm:text-[17px] ${placeholder ? 'text-white/55' : ''}`}>{product.name}</span>
          {product.description && (
            <span className={`line-clamp-2 text-[13px] leading-snug sm:text-sm ${placeholder ? 'text-white/35' : 'text-white/60'}`}>
              {product.description}
            </span>
          )}
          <span className="mt-auto pt-2">
            <span
              className="inline-block whitespace-nowrap rounded-lg px-3 py-1 text-[15px] font-bold sm:text-base"
              style={{
                color: placeholder ? 'rgba(255,255,255,.5)' : '#fff',
                background: `linear-gradient(100deg, ${category.accent}33, ${category.accent}11)`,
                border: `1px solid ${category.accent}66`,
                textShadow: placeholder ? 'none' : `0 0 10px ${category.accent}`,
              }}
            >
              {placeholder ? '— AZN' : formatPrice(product.price)}
            </span>
          </span>
        </span>
      </TiltCard>
    </motion.div>
  );
}

// ═════════ EmptyState ═════════
/** Kateqoriyada məhsul olmayanda göstərilən səliqəli ekran. */
function EmptyState({ category }: { category: Category }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      className="glass relative overflow-hidden rounded-3xl px-6 py-14 text-center sm:py-20"
    >
      {/* skan xətti */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="scan absolute inset-x-0 h-1/2"
          style={{ background: `linear-gradient(180deg, transparent, ${category.accent}22 85%, ${category.accent}66 100%)` }}
        />
      </div>
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: `radial-gradient(circle, ${category.accent}30, transparent 65%)` }}
        aria-hidden="true"
      />

      <div className="relative mx-auto flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
        <svg viewBox="0 0 120 120" className="spin-slow absolute inset-0 h-full w-full" style={{ ['--d' as string]: '18s' }} aria-hidden="true">
          <circle cx="60" cy="60" r="56" fill="none" stroke={category.accent} strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="4 10" />
        </svg>
        <svg viewBox="0 0 120 120" className="spin-slow spin-rev absolute inset-0 h-full w-full" style={{ ['--d' as string]: '26s' }} aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="1" strokeDasharray="60 30" />
        </svg>
        <span style={{ color: category.accent, filter: `drop-shadow(0 0 10px ${category.accent})` }}>
          <CategoryIcon id={category.id} animated className="h-14 w-14 sm:h-16 sm:w-16" />
        </span>
      </div>

      <h3 className="relative mt-6 font-brand text-[clamp(18px,3vw,24px)] font-extrabold tracking-[0.06em] text-white">
        Tezliklə burada
      </h3>
      <p className="relative mx-auto mt-2 max-w-sm text-[15px] text-white/60 sm:text-base">
        Bu bölmənin məhsulları hazırlanır. Digər kateqoriyalara baxa bilərsiniz.
      </p>
    </motion.div>
  );
}

// ═════════ ProductModal ═════════
type ProductModalProps = { product: Product | null; category: Category; onClose: () => void };

function ProductModal({ product, category, onClose }: ProductModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!product) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="fixed inset-0 z-40 flex items-end justify-center bg-ink/70 backdrop-blur-sm sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
        >
          <motion.div
            className="glass-dark neon-border relative w-full max-w-md overflow-hidden rounded-t-3xl pb-[max(24px,env(safe-area-inset-bottom))] sm:rounded-3xl"
            initial={{ y: 80, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-ink/70 text-2xl text-white backdrop-blur"
              aria-label="Bağla"
            >
              ×
            </button>
            <div className="relative aspect-[16/11] bg-night">
              {product.image ? (
                <img src={product.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <div
                  className="flex h-full items-center justify-center"
                  style={{ color: category.accent, background: `radial-gradient(circle, ${category.accent}40, transparent 65%)` }}
                >
                  <CategoryIcon id={category.id} className="h-1/2 w-1/2" />
                </div>
              )}
            </div>
            <div className="px-6 pt-5">
              <p className="text-[13px] font-semibold tracking-[0.14em]" style={{ color: category.accent }}>
                {category.title}
              </p>
              <h3 className="mt-1 text-2xl font-bold leading-tight">{product.name}</h3>
              {product.description && <p className="mt-2 text-white/70">{product.description}</p>}
              <p className="mt-4 text-2xl font-bold" style={{ textShadow: `0 0 14px ${category.accent}` }}>
                {formatPrice(product.price)}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ═════════ NeonTransition ═════════
const neonTransitionEase = [0.7, 0, 0.3, 1] as const;

/** Menyuya keçərkən neon işıq keçidi: xətt → işıq pərdəsi → qaranlıq → menyu. */
function NeonTransition() {
  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-50"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.7, ease: 'easeOut' } }}
      aria-hidden="true"
    >
      <motion.div
        className="absolute inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-neon-cyan to-transparent shadow-[0_0_24px_#3de8ff,0_0_70px_#9d5cff]"
        style={{ top: 'calc(50% - 1.5px)' }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.4, ease: neonTransitionEase }}
      />
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #05030c 0%, #2a0f6b 28%, #ff3ecf 44%, #3de8ff 50%, #9d5cff 56%, #2a0f6b 72%, #05030c 100%)',
        }}
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay: 0.32, duration: 0.45, ease: neonTransitionEase }}
      />
      <motion.div
        className="absolute inset-0 bg-ink"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.62, duration: 0.25 }}
      />
      <motion.div
        className="absolute inset-0 flex items-center justify-center font-brand text-[clamp(28px,7vw,72px)] font-black"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: [0, 1, 1], scale: [0.85, 1, 1.04] }}
        transition={{ delay: 0.7, duration: 0.8, times: [0, 0.4, 1] }}
      >
        <span className="neon-white">{SITE.brand}</span>
      </motion.div>
    </motion.div>
  );
}

// ═════════ Intro ═════════
const introEase = [0.7, 0, 0.2, 1] as const;

function Intro({ onEnter }: { onEnter: () => void }) {
  const [video, setVideo] = useState<'loading' | 'playing' | 'failed'>('loading');
  const letters = SITE.brand.split('');

  return (
    <motion.section
      className="fixed inset-0 z-30 flex flex-col overflow-hidden bg-ink"
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      aria-label="Giriş"
    >
      {/* 1. Alternativ animasiyalı fon (video oynamasa görünür) */}
      <Atmosphere strength={video === 'playing' ? 0.6 : 1} />

      {/* 2. YouTube fon videosu */}
      <YouTubeBackground videoId={SITE.youtubeId} onStatus={setVideo} />

      {/* 3. Qara şəffaf örtük və bənövşəyi vinyet */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 50% 50%, rgba(5,3,12,.35) 0%, rgba(5,3,12,.78) 100%), linear-gradient(180deg, rgba(28,11,69,.45), rgba(5,3,12,.55))',
        }}
      />

      {/* 4. Hərəkətli neon xətlər, tüstü işığı və hissəciklər */}
      <NeonLines opacity={video === 'playing' ? 0.55 : 0.9} />
      <Particles density={0.9} />

      {/* 5. Kinematik "pərdə" açılışı */}
      <motion.div
        className="absolute inset-x-0 top-0 z-20 bg-ink"
        initial={{ height: '50%' }}
        animate={{ height: '0%' }}
        transition={{ delay: 0.25, duration: 1.4, ease: introEase }}
      >
        <div className="absolute inset-x-0 bottom-0 h-px bg-neon-cyan shadow-[0_0_18px_#3de8ff,0_0_40px_#9d5cff]" />
      </motion.div>
      <motion.div
        className="absolute inset-x-0 bottom-0 z-20 bg-ink"
        initial={{ height: '50%' }}
        animate={{ height: '0%' }}
        transition={{ delay: 0.25, duration: 1.4, ease: introEase }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-neon-violet shadow-[0_0_18px_#9d5cff,0_0_40px_#ff3ecf]" />
      </motion.div>

      {/* 6. Məzmun */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <PadMark className="h-12 w-16 drop-shadow-[0_0_14px_rgba(61,232,255,.8)] sm:h-14 sm:w-20" />
        </motion.div>

        <h1 className="mt-5 font-brand font-black leading-none" style={{ perspective: 800 }}>
          <span className="sr-only">{`${SITE.brand} ${SITE.brandSub}`}</span>
          <span aria-hidden="true" className="relative block whitespace-nowrap text-[clamp(44px,12.5vw,150px)] tracking-[-0.01em]">
            {letters.map((ch, i) => (
              <motion.span
                key={i}
                className="neon-white inline-block"
                initial={{ opacity: 0, y: 50, rotateX: -90 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ delay: 1.25 + i * 0.06, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {ch === ' ' ? '\u00a0' : ch}
              </motion.span>
            ))}
          </span>
          <motion.span
            aria-hidden="true"
            className="neon-cyan mt-3 block text-[clamp(15px,3.4vw,38px)] font-semibold"
            initial={{ opacity: 0, letterSpacing: '1.1em' }}
            animate={{ opacity: 1, letterSpacing: '0.42em' }}
            transition={{ delay: 1.9, duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {SITE.brandSub}
          </motion.span>
        </h1>

        <motion.div
          className="mt-5 flex items-center gap-3 text-[15px] font-medium text-white/80 sm:text-base"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.4, duration: 0.6 }}
        >
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-neon-red sm:w-14" />
          {SITE.branch}
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-neon-cyan sm:w-14" />
        </motion.div>

        <motion.button
          type="button"
          onClick={onEnter}
          className="neon-border shimmer group relative mt-10 inline-flex min-h-[56px] items-center gap-3 overflow-hidden rounded-2xl bg-white/[.06] px-8 font-brand text-[15px] font-extrabold tracking-[0.18em] text-white backdrop-blur-md sm:min-h-[62px] sm:px-10 sm:text-base"
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 2.7, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          whileHover={{ scale: 1.05, boxShadow: '0 0 34px rgba(61,232,255,.55), 0 0 70px rgba(157,92,255,.45)' }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="pulse-glow absolute inset-0 -z-10 rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(157,92,255,.45),transparent_70%)]" />
          MENYUYA KEÇ
          <svg viewBox="0 0 24 24" className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </motion.button>
      </div>

      <motion.footer
        className="relative z-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-5 pb-[max(20px,env(safe-area-inset-bottom))] text-center text-[13px] text-white/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 3.1, duration: 0.8 }}
      >
        <span>{SITE.address}</span>
        <span>TikTok: @{SITE.tiktok}</span>
      </motion.footer>
    </motion.section>
  );
}

// ═════════ Məhsullar (Supabase bazasından) ═════════
type ProductsState = { loading: boolean; byCat: Record<string, Product[]> };

function useProducts(): ProductsState {
  const [state, setState] = useState<ProductsState>({ loading: true, byCat: {} });
  useEffect(() => {
    let alive = true;
    supabase
      .from('products')
      .select('id,category,name,price,description,image_url,badge,available,sort,created_at')
      .order('sort')
      .order('created_at')
      .then(({ data }) => {
        if (!alive) return;
        const byCat: Record<string, Product[]> = {};
        for (const r of data ?? []) {
          (byCat[r.category] ??= []).push({
            id: r.id,
            name: r.name,
            price: Number(r.price),
            description: r.description ?? undefined,
            image: r.image_url ?? undefined,
            badge: r.badge ?? undefined,
            available: r.available,
          });
        }
        setState({ loading: false, byCat });
      });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

// ═════════ MenuPage ═════════
type MenuPageProps = { onBack: () => void; preview?: boolean };

const PLACEHOLDERS: Product[] = [1, 2, 3, 4].map((n) => ({
  id: `bos-${n}`,
  name: 'Məhsul adı',
  description: 'Qısa açıqlama',
  price: 0,
}));

function MenuPage({ onBack, preview = false }: MenuPageProps) {
  const [active, setActive] = useState<CategoryId>(categories[0].id);
  const [dir, setDir] = useState(1);
  const [open, setOpen] = useState<Product | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const isTouch = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches, []);

  const cat = categories.find((c) => c.id === active) as Category;
  const { loading, byCat } = useProducts();
  const catProducts = byCat[cat.id] ?? [];
  const products = preview && catProducts.length === 0 ? PLACEHOLDERS : catProducts;

  const { scrollY } = useScroll();
  const hazeY = useTransform(scrollY, [0, 3000], [0, -320]);
  const linesY = useTransform(scrollY, [0, 3000], [0, -140]);
  const titleY = useTransform(scrollY, [0, 600], [0, 110]);
  const titleO = useTransform(scrollY, [0, 450], [1, 0.25]);
  const portalY = useTransform(scrollY, [0, 600], [0, -70]);
  const portalR = useTransform(scrollY, [0, 900], [0, 40]);

  const select = useCallback(
    (id: CategoryId, scroll: 'always' | 'if-below') => {
      const from = categories.findIndex((c) => c.id === active);
      const to = categories.findIndex((c) => c.id === id);
      setDir(to >= from ? 1 : -1);
      setActive(id);
      const el = panelRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 130;
      if (scroll === 'always' || window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
    },
    [active],
  );

  const step = (delta: number) => {
    const i = categories.findIndex((c) => c.id === active);
    const next = categories[(i + delta + categories.length) % categories.length];
    select(next.id, 'if-below');
  };

  // aktiv tab görünən yerə sürüşsün
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    const box = tabsRef.current;
    if (el && box) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [active]);

  return (
    <motion.div className="relative min-h-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
      {/* Hərəkətli fon (parallax) */}
      <div className="pointer-events-none fixed inset-0 -z-0" aria-hidden="true">
        <motion.div className="absolute -inset-x-0 -bottom-[340px] top-0" style={{ y: hazeY }}>
          <Atmosphere strength={0.75} />
        </motion.div>
        <motion.div className="absolute inset-0" style={{ y: linesY }}>
          <NeonLines opacity={0.32} />
        </motion.div>
        <Particles density={0.55} />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(5,3,12,.7)_100%)]" />
      </div>

      {/* Başlıq və kateqoriya keçidləri */}
      <header className="glass-dark sticky top-0 z-30 border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 pt-3 sm:px-6">
          <div className="flex items-center gap-3">
            <PadMark className="h-8 w-11 drop-shadow-[0_0_8px_rgba(61,232,255,.7)]" />
            <div className="leading-none">
              <div className="neon-white font-brand text-[17px] font-black sm:text-lg">{SITE.brand}</div>
              <div className="mt-1 text-[12px] font-semibold tracking-[0.3em] text-neon-cyan/90 sm:text-[13px]">{SITE.brandSub}</div>
            </div>
          </div>
          <motion.button
            type="button"
            onClick={onBack}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 text-sm font-semibold text-white/85 transition-colors hover:border-neon-cyan/60 hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l10.5-6.5z" />
            </svg>
            Giriş
          </motion.button>
        </div>
        <nav ref={tabsRef} className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 sm:px-6" aria-label="Kateqoriyalar">
          {categories.map((c) => {
            const on = c.id === active;
            return (
              <motion.button
                key={c.id}
                data-id={c.id}
                type="button"
                onClick={() => select(c.id, 'if-below')}
                whileTap={{ scale: 0.93 }}
                aria-current={on}
                className={`relative flex min-h-[44px] flex-none items-center gap-2 rounded-xl px-4 text-[14px] font-bold tracking-[0.04em] transition-colors sm:text-[15px] ${
                  on ? 'text-white' : 'text-white/65 hover:text-white'
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-xl"
                    style={{
                      background: `linear-gradient(100deg, ${c.accent}55, ${c.accent}1a)`,
                      border: `1px solid ${c.accent}`,
                      boxShadow: `0 0 18px ${c.accent}66, inset 0 0 14px ${c.accent}33`,
                    }}
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative" style={{ color: on ? '#fff' : c.accent }}>
                  <CategoryIcon id={c.id} className="h-5 w-5" />
                </span>
                <span className="relative whitespace-nowrap">{c.title}</span>
              </motion.button>
            );
          })}
        </nav>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-2 px-4 pb-6 pt-8 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pb-10 md:pt-12">
          <motion.div style={{ y: titleY, opacity: titleO }}>
            <motion.p
              className="text-[14px] font-semibold tracking-[0.3em] text-neon-cyan"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              {SITE.brand} {SITE.brandSub}
            </motion.p>
            <motion.h1
              className="grad-text font-brand text-[clamp(64px,13vw,150px)] font-black leading-[0.95] tracking-[-0.02em]"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
            >
              MENYU
            </motion.h1>
            <motion.p
              className="mt-3 max-w-md text-[16px] text-white/70 sm:text-[17px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.6 }}
            >
              Yeməklər, içkilər və atışdırmalıqlar. Kateqoriyanı seçin.
            </motion.p>
          </motion.div>

          <motion.div className="relative mx-auto h-[190px] w-full max-w-[420px] sm:h-[260px] md:h-[340px]" style={{ y: portalY }}>
            <Portal rotate={portalR} />
          </motion.div>
        </section>

        {/* Kateqoriya plitələri */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6" aria-label="Kateqoriya seçimi">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {categories.map((c, i) => {
              const on = c.id === active;
              return (
                <motion.div
                  key={c.id}
                  className={i === categories.length - 1 ? 'col-span-2 sm:col-span-1' : ''}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.15 + i * 0.08, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <TiltCard
                    onClick={() => select(c.id, 'always')}
                    ariaPressed={on}
                    className={`glass h-full overflow-hidden rounded-2xl p-4 transition-shadow duration-300 sm:p-5 ${on ? 'neon-border' : ''}`}
                    style={{ boxShadow: on ? `0 0 30px -6px ${c.accent}` : undefined }}
                  >
                    <span
                      className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full"
                      style={{ background: `radial-gradient(circle, ${c.accent}55, transparent 70%)` }}
                    />
                    <span className="relative flex flex-col items-start gap-3">
                      <span className="flex-none" style={{ color: c.accent, filter: `drop-shadow(0 0 8px ${c.accent})` }}>
                        <CategoryIcon id={c.id} className="h-10 w-10 sm:h-12 sm:w-12" />
                      </span>
                      <span className="min-w-0">
                        <span className="block break-words text-[13px] font-bold leading-tight tracking-[0.02em] min-[400px]:text-[14px] sm:text-[16px] sm:tracking-[0.04em]">{c.title}</span>
                        <span className="mt-1 block text-[13px] text-white/55">
                          {loading ? '…' : byCat[c.id]?.length ? `${byCat[c.id].length} məhsul` : 'Tezliklə'}
                        </span>
                      </span>
                    </span>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Seçilmiş kateqoriya */}
        <section ref={panelRef} className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14" aria-live="polite">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={active}
              custom={dir}
              initial={{ opacity: 0, x: dir * 60, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: dir * -60, scale: 0.98 }}
              transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
              drag={isTouch ? 'x' : false}
              dragDirectionLock
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70) step(1);
                else if (info.offset.x > 70) step(-1);
              }}
            >
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-4">
                  <span
                    className="flex h-14 w-14 flex-none items-center justify-center rounded-2xl border"
                    style={{ color: cat.accent, borderColor: `${cat.accent}88`, background: `${cat.accent}14`, boxShadow: `0 0 22px ${cat.accent}55` }}
                  >
                    <CategoryIcon id={cat.id} className="h-8 w-8" />
                  </span>
                  <div>
                    <h2 className="text-[clamp(26px,4vw,40px)] font-bold leading-none tracking-[0.03em]">{cat.title}</h2>
                    <p className="mt-1.5 text-[15px] text-white/60">{cat.tagline}</p>
                  </div>
                </div>
                <div className="h-[3px] min-w-[80px] flex-1 self-center rounded-full sm:mx-6" style={{ background: `linear-gradient(90deg, ${cat.accent}, transparent)` }} />
              </div>

              {products.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                  {products.map((p, i) => (
                    <ProductCard key={p.id} product={p} category={cat} index={i} placeholder={preview && catProducts.length === 0} onOpen={setOpen} />
                  ))}
                </div>
              ) : loading ? (
                <div className="glass flex items-center justify-center gap-3 rounded-3xl py-16 text-white/60">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-neon-cyan" />
                  Menyu yüklənir…
                </div>
              ) : (
                <EmptyState category={cat} />
              )}

              {isTouch && <p className="mt-5 text-center text-[13px] text-white/40">Kateqoriyalar arasında keçmək üçün sağa-sola sürüşdürün</p>}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-ink/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-7 pb-[max(28px,env(safe-area-inset-bottom))] text-[14px] text-white/60 sm:px-6">
          <div className="flex items-center gap-3">
            <PadMark className="h-7 w-10" />
            <span className="font-brand text-[15px] font-extrabold tracking-[0.06em] text-white">
              {SITE.brand} {SITE.brandSub}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <span>{SITE.address}</span>
            <a className="text-white/80 underline-offset-4 hover:text-neon-cyan hover:underline" href={`https://www.tiktok.com/@${SITE.tiktok}`} target="_blank" rel="noreferrer">
              TikTok: @{SITE.tiktok}
            </a>
          </div>
        </div>
      </footer>

      <ProductModal product={open} category={cat} onClose={() => setOpen(null)} />
    </motion.div>
  );
}

/** Hero-dakı neon portal: fırlanan halqalar, orbitdə işıq və mərkəzdə pult. */
function Portal({ rotate }: { rotate: MotionValue<number> }) {
  return (
    <motion.svg viewBox="0 0 400 340" className="absolute inset-0 h-full w-full" aria-hidden="true" style={{ rotate }}>
      <defs>
        <radialGradient id="pg-core" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#9d5cff" stopOpacity=".55" />
          <stop offset=".55" stopColor="#4d7cff" stopOpacity=".18" />
          <stop offset="1" stopColor="#05030c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pg-ring" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#3de8ff" />
          <stop offset=".5" stopColor="#9d5cff" />
          <stop offset="1" stopColor="#ff2d55" />
        </linearGradient>
        <radialGradient id="pg-floor" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ff3ecf" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff3ecf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="318" rx="170" ry="18" fill="url(#pg-floor)" />
      <circle cx="200" cy="165" r="150" fill="url(#pg-core)" />
      <g className="spin-slow" style={{ ['--d' as string]: '40s' }}>
        <circle cx="200" cy="165" r="140" fill="none" stroke="url(#pg-ring)" strokeWidth="1.5" strokeDasharray="3 9" opacity=".8" />
      </g>
      <g className="spin-slow spin-rev" style={{ ['--d' as string]: '24s' }}>
        <circle cx="200" cy="165" r="118" fill="none" stroke="#3de8ff" strokeWidth="2.5" strokeDasharray="160 60 40 60" opacity=".85" />
        <circle cx="318" cy="165" r="5" fill="#3de8ff" />
      </g>
      <g className="spin-slow" style={{ ['--d' as string]: '16s' }}>
        <circle cx="200" cy="165" r="94" fill="none" stroke="#ff2d55" strokeWidth="2" strokeDasharray="90 40 20 40" opacity=".8" />
        <circle cx="200" cy="71" r="4" fill="#ff3ecf" />
      </g>
      <circle cx="200" cy="165" r="70" fill="rgba(13,8,36,.85)" stroke="url(#pg-ring)" strokeWidth="2" />
      <g transform="translate(152 135) scale(1.5)">
        <path
          d="M16 5h32c8 0 12 6 13.5 15l1.5 11c.8 8-6.5 12-12 7.5L43 33H21l-8 5.5C7.5 43 .2 39 1 31l1.5-11C4 11 8 5 16 5z"
          fill="rgba(61,232,255,.1)"
          stroke="#3de8ff"
          strokeWidth="2"
        />
        <path d="M16 15v10M11 20h10" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="46" cy="14" r="2.4" fill="#3de8ff" />
        <circle cx="51" cy="19.5" r="2.4" fill="#ff2d55" />
        <circle cx="41" cy="19.5" r="2.4" fill="#9d5cff" />
        <circle cx="46" cy="25" r="2.4" fill="#ff3ecf" />
      </g>
    </motion.svg>
  );
}

// ═════════ BackgroundMusic ═════════
/**
 * Arxa fon musiqisi. Brauzerlər səsli musiqinin özbaşına başlamasına icazə vermir,
 * ona görə musiqi səssiz hazırlanır və istifadəçi ekrana ilk toxunanda səs açılır.
 * Sağ aşağı küncdəki düymə ilə söndürüb-yandırmaq olur.
 */
function BackgroundMusic() {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const ready = useRef(false);
  const wanted = useRef(false);
  const started = useRef(false);
  const [audible, setAudible] = useState(false);
  const [visible, setVisible] = useState(false);

  const start = useCallback(() => {
    wanted.current = true;
    const p = player.current;
    if (!ready.current || !p) return;
    try {
      if (!started.current) {
        started.current = true;
        p.seekTo(0, true);
      }
      p.unMute();
      p.setVolume(SITE.musicVolume);
      p.playVideo();
      setAudible(true);
    } catch {
      /* boş */
    }
  }, []);

  const stop = useCallback(() => {
    wanted.current = false;
    try {
      player.current?.pauseVideo();
    } catch {
      /* boş */
    }
    setAudible(false);
  }, []);

  useEffect(() => {
    if (!SITE.musicId) return;
    let alive = true;
    loadYouTubeApi()
      .then((YT) => {
        if (!alive || !host.current) return;
        const el = document.createElement('div');
        host.current.appendChild(el);
        player.current = new YT.Player(el, {
          host: 'https://www.youtube-nocookie.com',
          videoId: SITE.musicId,
          width: '200',
          height: '200',
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            loop: 1,
            playlist: SITE.musicId,
            playsinline: 1,
            rel: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
          },
          events: {
            onReady: (e: any) => {
              ready.current = true;
              setVisible(true);
              e.target.mute();
              e.target.playVideo();
              if (wanted.current) start();
            },
            onStateChange: (e: any) => {
              if (e.data === 0) {
                e.target.seekTo(0);
                e.target.playVideo();
              }
            },
          },
        });
      })
      .catch(() => {
        /* musiqi yüklənmədi — sayt musiqisiz işləyir */
      });
    return () => {
      alive = false;
      try {
        player.current?.destroy();
      } catch {
        /* boş */
      }
    };
  }, [start]);

  // ilk toxunuşda (və ya klaviatura düyməsində) səsi aç
  useEffect(() => {
    if (!SITE.musicId) return;
    const events = ['pointerdown', 'touchend', 'keydown'];
    const remove = () => events.forEach((ev) => window.removeEventListener(ev, onFirst, true));
    function onFirst(e: Event) {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('[data-music-toggle]')) return;
      start();
      remove();
    }
    events.forEach((ev) => window.addEventListener(ev, onFirst, true));
    return remove;
  }, [start]);

  if (!SITE.musicId) return null;

  return (
    <>
      <div ref={host} aria-hidden="true" className="pointer-events-none fixed bottom-0 left-0 -z-10 h-[200px] w-[200px] opacity-0" />
      <AnimatePresence>
        {visible && (
          <motion.button
            type="button"
            data-music-toggle
            onClick={() => (audible ? stop() : start())}
            aria-label={audible ? 'Musiqini dayandır' : 'Musiqini aç'}
            className="glass-dark fixed bottom-[max(16px,env(safe-area-inset-bottom))] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-white/15"
            style={{ boxShadow: audible ? '0 0 18px rgba(61,232,255,.55), 0 0 40px rgba(157,92,255,.35)' : 'none' }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            whileTap={{ scale: 0.9 }}
          >
            {audible ? (
              <span className="flex h-5 items-end gap-[3px]" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <motion.span
                    key={i}
                    className="w-[3px] rounded-full bg-neon-cyan"
                    animate={{ height: ['30%', '100%', '45%', '80%', '30%'] }}
                    transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
                  />
                ))}
              </span>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-white/80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4V5z" />
                <path d="m22 9-6 6M16 9l6 6" />
              </svg>
            )}
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}

// ═════════ App ═════════
type View = 'intro' | 'menu';

// #menyu → girişi keçib birbaşa menyu açılır
// #kart-onizleme → boş kateqoriyalarda kart dizaynının boş şablonu göstərilir (yalnız yoxlamaq üçün)
const hash = typeof window !== 'undefined' ? window.location.hash : '';
const PREVIEW = hash.includes('kart-onizleme');

function MenuApp() {
  const [view, setView] = useState<View>(/menyu|kart-onizleme/.test(hash) ? 'menu' : 'intro');
  const [transition, setTransition] = useState(false);
  const busy = useRef(false);

  const enterMenu = () => {
    if (busy.current) return;
    busy.current = true;
    setTransition(true);
    window.setTimeout(() => {
      setView('menu');
      window.scrollTo(0, 0);
    }, 820);
    window.setTimeout(() => {
      setTransition(false);
      busy.current = false;
    }, 1650);
  };

  const backToIntro = () => {
    window.scrollTo(0, 0);
    setView('intro');
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>{view === 'intro' && <Intro key="intro" onEnter={enterMenu} />}</AnimatePresence>
      {view === 'menu' && <MenuPage onBack={backToIntro} preview={PREVIEW} />}
      <AnimatePresence>{transition && <NeonTransition key="transition" />}</AnimatePresence>
      <BackgroundMusic />
    </MotionConfig>
  );
}

// ═════════ Marşrut: menyu və ya admin panel (#admin) ═════════
const Admin = lazy(() => import('./Admin'));
const isAdminHash = () => window.location.hash.startsWith('#admin');

export default function App() {
  const [admin, setAdmin] = useState(isAdminHash);
  useEffect(() => {
    const onHash = () => setAdmin(isAdminHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  if (admin) {
    return (
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-white/60">Yüklənir…</div>}>
        <Admin />
      </Suspense>
    );
  }
  return <MenuApp />;
}
