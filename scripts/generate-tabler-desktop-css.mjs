// Gera src/app/tabler-desktop.css a partir do CSS oficial do pacote
// @tabler/core, sem reescrever nem imitar nenhum componente.
//
// O Tabler é um framework global: o CSS dele traz reset e variáveis em
// :root e body. Para ele valer só no desktop do MyFinzy e não vazar para
// o mobile nem para a landing, cada seletor oficial é escopado em
// .myfinzy-tabler e o arquivo inteiro fica dentro de uma media query de
// 1024px. Só o seletor muda de endereço; as declarações são as do pacote.
//
// Roda no build (scripts/build.mjs) e pode rodar na mão com
// "npm run tabler:css". O arquivo gerado não vai para o repositório.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import postcss from "postcss";

const require = createRequire(import.meta.url);
const sourcePath = require.resolve("@tabler/core/dist/css/tabler.min.css");
const version = require("@tabler/core/package.json").version;
const outPath = new URL("../src/app/tabler-desktop.css", import.meta.url);

const SCOPE = ".myfinzy-tabler";

function scopeSelector(selector) {
  let s = selector.trim();
  if (!s) return s;

  // Tema escuro do Tabler vira o tema escuro que o MyFinzy já usa (.dark
  // no html). Combinações de tema aninhado do Tabler caem no escopo base.
  if (/\[data-(?:bs-)?theme=dark/.test(s)) {
    s = s
      .replace(/^html\[data-bs-navbar-theme=(?:dark|primary)\]\s+/, "")
      .replace(/^body\[data-bs-theme=dark i\]\s+\[data-bs-theme=light\]\s*/, "")
      .replace(/^\[data-(?:bs-)?theme=dark\]\s*/, "")
      .replace(/^body\[data-bs-theme=dark i\]\s*/, "");
    if (!s) return `.dark ${SCOPE}`;
    if (s.startsWith("body")) s = s.replace(/^body/, SCOPE);
    else if (!s.startsWith(SCOPE)) s = `${SCOPE} ${s}`;
    return `.dark ${s}`;
  }

  // Variáveis e tema claro moram no próprio escopo, não no :root global.
  if (/^(:root|:host|\[data-(?:bs-)?theme=light\])$/.test(s)) return SCOPE;
  s = s.replace(/^html\[[^\]]+\]\s+body\s+/, `${SCOPE} `);
  s = s.replace(/^html\[[^\]]+\]\s+/, `${SCOPE} `);
  s = s.replace(/^:root\s+/, `${SCOPE} `);
  if (s === "body" || s === "html") return SCOPE;
  if (s.startsWith("body.") || s.startsWith("body:") || s.startsWith("body[")) {
    return SCOPE + s.slice(4);
  }
  if (s.startsWith("body ")) return `${SCOPE} ${s.slice(5)}`;
  if (s === "*") return `${SCOPE}, ${SCOPE} *`;
  if (s.startsWith("*::") || s.startsWith("*:")) return `${SCOPE} ${s}`;
  if (s.startsWith(SCOPE)) return s;
  return `${SCOPE} ${s}`;
}

const root = postcss.parse(readFileSync(sourcePath, "utf8"), { from: sourcePath });

// Renomeia os keyframes do Tabler para não colidir com animações do app.
const keyframes = new Set();
root.walkAtRules(/^(-\w+-)?keyframes$/, (rule) => {
  keyframes.add(rule.params.trim());
  rule.params = `tblr-${rule.params.trim()}`;
});
root.walkDecls(/^(-\w+-)?animation(-name)?$/, (decl) => {
  decl.value = decl.value.replace(/[\w-]+/g, (token) =>
    keyframes.has(token) ? `tblr-${token}` : token
  );
});

root.walkRules((rule) => {
  // Regras dentro de @keyframes não têm seletor de elemento.
  let parent = rule.parent;
  while (parent) {
    if (parent.type === "atrule" && /keyframes$/.test(parent.name)) return;
    parent = parent.parent;
  }
  rule.selectors = rule.selectors.map(scopeSelector);
});
root.walkAtRules("charset", (rule) => rule.remove());

const media = postcss.atRule({ name: "media", params: "(min-width: 1024px)" });
media.append(...root.nodes.map((node) => node.clone()));
const out = postcss.root();
out.append(
  postcss.comment({
    text: ` Gerado de @tabler/core@${version} (dist/css/tabler.min.css) por scripts/generate-tabler-desktop-css.mjs. Não editar na mão. `,
  })
);
out.append(media);

writeFileSync(outPath, out.toString());
console.log(`Tabler ${version} escopado para desktop em src/app/tabler-desktop.css`);
