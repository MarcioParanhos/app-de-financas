"use client";

import { useEffect, useRef, useState } from "react";

// Efeitos da landing: reveal ao rolar, tilt nos celulares, abas das telas
// mobile com avanço automático e contadores. Tudo respeita
// prefers-reduced-motion e pausa fora da tela / com o mouse em cima.

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Revela o conteúdo com fade + subida quando entra na tela. */
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateY(28px)",
        transition: reduced
          ? "none"
          : `opacity 0.7s ease ${delay}ms, transform 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
        willChange: visible ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

/** Número que conta até o valor quando aparece na tela. */
export function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      setValue(to);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1100);
          setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, reduced]);

  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

export type MobileShot = {
  src: string;
  title: string;
  caption: string;
  alt: string;
};

/** Composição do hero: três prints reais, com tilt leve seguindo o mouse. */
export function HeroPhones({ shots }: { shots: MobileShot[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const reduced = useReducedMotion();
  const [left, center, right] = shots;

  function onMove(e: React.MouseEvent) {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: px * 10, y: -py * 8 });
  }

  const phoneClass =
    "block w-full rounded-[2.2rem] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] ring-1 ring-white/15";

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative mx-auto w-full max-w-[560px]"
      style={{ perspective: "1100px" }}
    >
      <div
        aria-hidden="true"
        className="mf-pulse-glow absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff7a1a]/25 blur-3xl"
      />
      <div
        className="relative flex items-end justify-center transition-transform duration-300 ease-out"
        style={{
          transform: `rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={left.src}
          alt={left.alt}
          className={`${phoneClass} z-0 -mr-14 hidden w-[225px] shrink-0 -rotate-6 opacity-95 transition duration-500 hover:-translate-y-3 hover:rotate-[-3deg] sm:block lg:-mr-16`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={center.src}
          alt={center.alt}
          className={`${phoneClass} mf-float relative z-10 w-[270px] shrink-0 sm:w-[295px]`}
          style={{ transform: "translateZ(45px)" }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={right.src}
          alt={right.alt}
          className={`${phoneClass} z-0 -ml-14 hidden w-[225px] shrink-0 rotate-6 opacity-95 transition duration-500 hover:-translate-y-3 hover:rotate-[3deg] sm:block lg:-ml-16`}
        />
      </div>
    </div>
  );
}

/** Abas interativas com as cinco telas mobile reais. */
export function MobileShowcase({ shots }: { shots: MobileShot[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (paused || reduced) return;
    const id = setInterval(() => setActive((a) => (a + 1) % shots.length), 4200);
    return () => clearInterval(id);
  }, [paused, reduced, shots.length]);

  const shot = shots[active];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        role="tablist"
        aria-label="Telas do MyFinzy no celular"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {shots.map((s, i) => (
          <button
            key={s.src}
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={`font-display rounded-full px-4 py-2.5 text-sm font-bold transition duration-300 sm:px-5 ${
              i === active
                ? "bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] text-white shadow-[0_14px_30px_-12px_rgba(255,122,26,0.9)]"
                : "border hover:-translate-y-0.5"
            }`}
            style={
              i === active
                ? undefined
                : { background: "var(--surface)", borderColor: "var(--border)", color: "var(--dim)" }
            }
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="mt-10 flex flex-col items-center">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff7a1a]/20 blur-3xl"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={shot.src}
            src={shot.src}
            alt={shot.alt}
            className="mf-shot-in relative block w-[280px] rounded-[2.4rem] shadow-[0_45px_85px_-32px_rgba(0,0,0,0.75)] ring-1 ring-black/10 transition duration-500 hover:-translate-y-2 hover:rotate-1 sm:w-[310px]"
          />
        </div>
        <p key={`caption-${shot.src}`} className="mf-shot-in mt-7 max-w-md text-center">
          <span className="font-display block text-lg font-extrabold">{shot.title}</span>
          <span className="mt-1 block leading-relaxed" style={{ color: "var(--dim)" }}>
            {shot.caption}
          </span>
        </p>
        <div className="mt-6 flex items-center gap-2" aria-hidden="true">
          {shots.map((s, i) => (
            <span
              key={s.src}
              className="h-2 rounded-full transition-all duration-500"
              style={{
                width: i === active ? 26 : 8,
                background: i === active ? "#ff7a1a" : "var(--border)",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
