/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Cabeçalhos de segurança em todas as respostas e nada de cache
  // nas APIs (dados financeiros/de conta nunca ficam guardados em
  // cache de navegador/proxy). Sem CSP completa por enquanto, para
  // não correr o risco de quebrar scripts/estilos do Next, o PDF ou
  // o PWA: só frame-ancestors, que impede o app de ser embutido em
  // site de terceiros (clickjacking).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};
