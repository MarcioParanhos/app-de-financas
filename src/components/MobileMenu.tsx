"use client";

import { useEffect, useState } from "react";
import { IconArrowRight, IconMenu2, IconX } from "@tabler/icons-react";

export type MobileMenuLink = {
  label: string;
  href: string;
  current?: boolean;
};

// Menu hambúrguer das páginas públicas (landing e planos), só no mobile e
// tablet: no desktop os links continuam na navbar, como já eram. Abre um
// painel de vidro escuro abaixo da navbar, no mesmo estilo premium, e
// fecha ao tocar num link, fora do painel ou na tecla Escape.
export default function MobileMenu({
  links,
  appUrl,
}: {
  links: MobileMenuLink[];
  appUrl: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        title={open ? "Fechar menu" : "Abrir menu"}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
      >
        {open ? (
          <IconX size={22} stroke={2.2} aria-hidden="true" />
        ) : (
          <IconMenu2 size={22} stroke={2.2} aria-hidden="true" />
        )}
      </button>

      {open && (
        <>
          {/* Área invisível para fechar ao tocar fora do painel */}
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 cursor-default bg-black/35"
          />
          <nav
            aria-label="Menu"
            className="absolute inset-x-0 top-full z-40 mt-3 overflow-hidden rounded-[1.75rem] border border-white/15 p-2.5 text-left shadow-[0_30px_60px_-20px_rgba(0,0,0,0.85),0_12px_32px_-18px_rgba(255,122,26,0.55)]"
            style={{
              background:
                "linear-gradient(155deg, rgba(38,42,50,0.96), rgba(18,20,25,0.97))",
              backdropFilter: "blur(18px)",
            }}
          >
            <ul className="flex flex-col">
              {links.map((link) => (
                <li key={link.href + link.label}>
                  <a
                    href={link.href}
                    aria-current={link.current ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-[48px] items-center justify-between gap-3 whitespace-nowrap rounded-2xl px-4 text-[15px] font-semibold transition hover:bg-white/10 ${
                      link.current ? "text-white" : "text-[#d7dae2]"
                    }`}
                  >
                    {link.label}
                    <IconArrowRight
                      size={16}
                      aria-hidden="true"
                      className={link.current ? "text-[#ff7a1a]" : "text-[#8b909c]"}
                    />
                  </a>
                </li>
              ))}
            </ul>
            <a
              href={appUrl}
              onClick={() => setOpen(false)}
              className="mt-2 flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-5 text-[15px] font-bold text-white shadow-[0_14px_32px_-12px_rgba(255,122,26,0.85)] transition active:scale-[0.98]"
            >
              Abrir o app <IconArrowRight size={17} aria-hidden="true" />
            </a>
          </nav>
        </>
      )}
    </div>
  );
}
