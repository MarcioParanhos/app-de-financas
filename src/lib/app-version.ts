// Versão da publicação que está rodando.
//
// No build de produção, o next.config.js grava o commit publicado em
// NEXT_PUBLIC_APP_VERSION. A tela compara esse valor com o que a rota
// /api/version responde agora: se forem diferentes, saiu uma versão
// nova enquanto o app estava aberto e o aviso de atualização aparece.
// Assim o aviso não depende de alguém lembrar de mudar o service
// worker a cada publicação.

export const DEVELOPMENT_VERSION = "desenvolvimento";

// Checagem espaçada: ao abrir, ao voltar para o app e a cada 30
// minutos com ele aberto. É uma rota leve, sem banco, então não pesa
// no plano gratuito.
export const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

export const CURRENT_APP_VERSION =
  process.env.NEXT_PUBLIC_APP_VERSION || DEVELOPMENT_VERSION;

type VersionEnv = Record<string, string | undefined>;

// No servidor, a versão atual vem do ambiente da publicação. O valor
// público entra como reserva para ambientes sem commit identificado.
export function resolveAppVersion(env: VersionEnv): string {
  return (
    env.VERCEL_GIT_COMMIT_SHA ||
    env.VERCEL_DEPLOYMENT_ID ||
    env.NEXT_PUBLIC_APP_VERSION ||
    DEVELOPMENT_VERSION
  );
}

// Só avisa quando a versão do servidor é conhecida, é diferente da
// que está aberta e a pessoa ainda não deixou essa mesma versão para
// depois nesta sessão. Versão de desenvolvimento nunca gera aviso.
export function shouldShowUpdate(
  currentVersion: string,
  latestVersion: string | null | undefined,
  dismissedVersion: string | null | undefined,
): boolean {
  if (!latestVersion) return false;
  if (currentVersion === DEVELOPMENT_VERSION) return false;
  if (latestVersion === DEVELOPMENT_VERSION) return false;
  if (latestVersion === currentVersion) return false;
  if (dismissedVersion === latestVersion) return false;
  return true;
}
