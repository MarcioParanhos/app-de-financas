"use client";
import { useEffect, useRef } from "react";
import { IconAlertTriangle } from "@tabler/icons-react";

// Erro de salvar dentro da própria janelinha, perto do botão
// Salvar. Ao aparecer, rola até ficar visível, porque a janelinha
// pode estar rolada para baixo no celular. Nunca fica escondido
// atrás do modal nem some sem a pessoa ver.
export default function ModalError({ message }: { message: string }) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  useEffect(() => {
    if (message) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [message]);
  if (!message) return null;
  return (
    <p
      ref={ref}
      role="alert"
      className="flex items-start gap-2 rounded-2xl border border-[var(--danger)]/30 bg-red-500/10 px-4 py-3 text-sm font-semibold leading-snug text-[var(--danger)]"
    >
      <IconAlertTriangle size={17} className="mt-0.5 shrink-0" />
      <span className="min-w-0">{message}</span>
    </p>
  );
}
