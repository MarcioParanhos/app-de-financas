"use client";

import { useEffect, useRef, useState } from "react";
import { IconRefresh, IconX } from "@tabler/icons-react";
import {
  CURRENT_APP_VERSION,
  UPDATE_CHECK_INTERVAL_MS,
  shouldShowUpdate,
} from "@/lib/app-version";

const DISMISSED_KEY = "myfinzy-update-dismissed-version";
const SERVICE_WORKER_VERSION = "service-worker";

/**
 * Aviso de nova versão do MyFinzy.
 *
 * O app aberto compara a versão dele com a publicação que está no
 * servidor ao abrir, ao voltar para a aba ou app e a cada 30
 * minutos. Quando muda, aparece um aviso discreto com o botão
 * Atualizar. Nada recarrega sozinho: a pessoa termina o que está
 * fazendo e atualiza quando quiser. Deixar para depois esconde o
 * aviso daquela versão nesta sessão, sem travar nada.
 *
 * O service worker novo também fica esperando, como no app de
 * mercado. Ele só assume quando a pessoa toca em Atualizar. Dados e
 * login moram no servidor, então recarregar não desloga nem apaga
 * nada salvo.
 */
export default function UpdateNotice({
  previewLatestVersion,
}: {
  // Só para prévia visual e teste manual da tela do aviso.
  previewLatestVersion?: string;
}) {
  const [latestVersion, setLatestVersion] = useState<string | null>(
    previewLatestVersion || null,
  );
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(
    null,
  );
  const [updating, setUpdating] = useState(false);
  const waitingRef = useRef<ServiceWorker | null>(null);
  const updatingRef = useRef(false);
  const versionCheckDoneRef = useRef(Boolean(previewLatestVersion));
  const versionCheckFailedRef = useRef(false);
  const latestRef = useRef<string | null>(previewLatestVersion || null);

  const show =
    shouldShowUpdate(CURRENT_APP_VERSION, latestVersion, dismissedVersion) ||
    Boolean(previewLatestVersion && latestVersion !== dismissedVersion);

  useEffect(() => {
    try {
      setDismissedVersion(sessionStorage.getItem(DISMISSED_KEY));
    } catch {
      // Sem acesso ao armazenamento da sessão, o aviso segue normal.
    }
  }, []);

  useEffect(() => {
    if (previewLatestVersion) return;

    let registration: ServiceWorkerRegistration | null = null;
    let interval: number | undefined;
    let reloaded = false;
    let cancelled = false;

    const announceWaiting = (worker: ServiceWorker) => {
      waitingRef.current = worker;
      // Espera a primeira checagem de versão: se a página já foi
      // recarregada para a versão nova, o service worker esperando
      // não precisa gerar um aviso repetido. Se a checagem falhar,
      // o service worker esperando vira o sinal de atualização.
      if (!versionCheckDoneRef.current) return;
      if (
        versionCheckFailedRef.current &&
        !shouldShowUpdate(CURRENT_APP_VERSION, latestRef.current, null)
      ) {
        latestRef.current = SERVICE_WORKER_VERSION;
        setLatestVersion(SERVICE_WORKER_VERSION);
      }
    };

    const track = (worker: ServiceWorker | null) => {
      if (!worker) return;
      if (worker.state === "installed" && navigator.serviceWorker.controller) {
        announceWaiting(worker);
        return;
      }
      worker.addEventListener("statechange", () => {
        if (
          worker.state === "installed" &&
          navigator.serviceWorker.controller
        ) {
          announceWaiting(worker);
        }
      });
    };

    const checkVersion = async () => {
      try {
        const response = await fetch("/api/version", {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("version check failed");
        const data = (await response.json()) as { version?: unknown };
        if (cancelled) return;
        versionCheckFailedRef.current = false;
        versionCheckDoneRef.current = true;
        if (typeof data.version === "string" && data.version) {
          latestRef.current = data.version;
          setLatestVersion(data.version);
        }
      } catch {
        if (cancelled) return;
        versionCheckFailedRef.current = true;
        versionCheckDoneRef.current = true;
        if (waitingRef.current) announceWaiting(waitingRef.current);
      }
    };

    const checkForUpdate = () => {
      void checkVersion();
      void registration?.update().catch(() => undefined);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") checkForUpdate();
    };
    const onControllerChange = () => {
      if (!updatingRef.current || reloaded) return;
      reloaded = true;
      window.location.reload();
    };

    void checkVersion();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", checkForUpdate);
    interval = window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);

    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV !== "production") {
        // Em desenvolvimento, remove registros antigos para o cache
        // não atrapalhar o trabalho local.
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => regs.forEach((reg) => void reg.unregister()))
          .catch(() => undefined);
      } else {
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          onControllerChange,
        );
        navigator.serviceWorker
          // updateViaCache none: o arquivo do service worker é
          // buscado sempre fresquinho, sem ficar preso no cache.
          .register("/sw.js", { updateViaCache: "none" })
          .then((reg) => {
            if (cancelled) return;
            registration = reg;
            if (reg.waiting && navigator.serviceWorker.controller) {
              announceWaiting(reg.waiting);
            }
            reg.addEventListener("updatefound", () => track(reg.installing));
            void reg.update().catch(() => undefined);
          })
          .catch(() => undefined);
      }
    }

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", checkForUpdate);
      if (interval) window.clearInterval(interval);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          onControllerChange,
        );
      }
    };
  }, [previewLatestVersion]);

  function dismiss() {
    if (!latestVersion) return;
    setDismissedVersion(latestVersion);
    try {
      sessionStorage.setItem(DISMISSED_KEY, latestVersion);
    } catch {
      // Se não der para guardar, esconde só nesta tela mesmo.
    }
  }

  function applyUpdate() {
    updatingRef.current = true;
    setUpdating(true);
    const worker = waitingRef.current;
    if (worker) {
      worker.postMessage({ type: "SKIP_WAITING" });
      // Se a troca demorar, recarrega mesmo assim: a página busca a
      // versão nova direto do servidor e a sessão continua salva.
      window.setTimeout(() => window.location.reload(), 2500);
    } else {
      window.location.reload();
    }
  }

  if (!show) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-2xl sm:left-auto sm:right-6 sm:w-[380px] lg:bottom-6"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
        <IconRefresh
          size={20}
          stroke={2.2}
          className={updating ? "animate-spin" : undefined}
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="whitespace-nowrap text-sm font-bold leading-tight font-display">
          Nova versão pronta
        </p>
        <p className="mt-0.5 whitespace-nowrap text-xs leading-tight text-[var(--dim)]">
          Seus dados continuam salvos
        </p>
      </div>
      <button
        type="button"
        onClick={applyUpdate}
        disabled={updating}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[var(--accent)] px-4 text-[13px] font-bold text-[var(--on-accent)] shadow-md disabled:opacity-60 font-display"
      >
        {updating ? "Atualizando" : "Atualizar"}
      </button>
      <button
        type="button"
        onClick={dismiss}
        disabled={updating}
        aria-label="Deixar para depois"
        title="Deixar para depois"
        className="absolute -right-1.5 -top-1.5 grid h-7 w-7 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)] shadow-md disabled:opacity-60"
      >
        <IconX size={14} stroke={2.2} />
      </button>
    </div>
  );
}
