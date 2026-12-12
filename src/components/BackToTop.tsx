"use client";

import { useEffect, useState } from "react";
import { IconArrowUp } from "@tabler/icons-react";

// Botão flutuante "voltar ao topo" das páginas públicas (landing e planos).
// Aparece só depois de rolar um pouco, some ao voltar para o topo e sobe
// com rolagem suave (instantânea para quem prefere menos movimento).
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      setVisible(window.scrollY > 600);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const goToTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={goToTop}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-50 flex h-12 w-12 items-center justify-center rounded-full text-white transition-all duration-300 hover:-translate-y-0.5 active:scale-95 sm:bottom-[max(1.75rem,env(safe-area-inset-bottom))] sm:right-[max(1.75rem,env(safe-area-inset-right))] sm:h-[52px] sm:w-[52px] ${
        visible
          ? "pointer-events-auto translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
      style={{
        background: "linear-gradient(140deg, #ff7a1a, #e85d04)",
        border: "1px solid rgba(255,255,255,0.35)",
        boxShadow:
          "0 18px 36px -12px rgba(232,93,4,0.65), 0 8px 20px -10px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)",
      }}
    >
      <IconArrowUp size={24} stroke={2.4} aria-hidden="true" />
    </button>
  );
}
