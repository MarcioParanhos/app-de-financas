// Gera os ícones PNG do PWA a partir do desenho do icon.svg (M laranja com
// ponto verde azulado), sem dependência externa. Roda no build, antes do
// Next compilar, para os PNGs entrarem no deploy junto com o manifest.
//
// Variantes:
// - icon-192.png e icon-512.png: quadrado arredondado, cantos transparentes.
// - icon-maskable-512.png: fundo cheio e desenho menor, dentro da zona
//   segura que o Android recorta.
// - apple-touch-icon.png (180): fundo cheio, porque o iPhone aplica a
//   própria máscara arredondada e não aceita transparência bem.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

// Desenho em coordenadas de 512, iguais às do icon.svg.
const M_POINTS = [
  [110, 372],
  [110, 150],
  [202, 268],
  [256, 198],
  [310, 268],
  [402, 150],
  [402, 372],
];
const M_STROKE = 46;
const DOT = { x: 402, y: 118, r: 34 };
const TEAL = [45, 212, 191];
const GRAD_FROM = [255, 122, 26];
const GRAD_TO = [232, 93, 4];

function distToSegment(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

// Cor de um ponto do desenho, ou null quando transparente.
// variant: "rounded" (cantos transparentes), "full" (fundo cheio, desenho
// em tamanho normal, para o iPhone) ou "maskable" (fundo cheio e desenho
// reduzido para a zona segura do Android).
function sample(x, y, variant) {
  const scale = variant === "maskable" ? 0.8 : 1;
  const cx = 256 + (x - 256) / scale;
  const cy = 256 + (y - 256) / scale;

  if (variant === "rounded") {
    const r = 112;
    const qx = Math.max(r - x, x - (512 - r), 0);
    const qy = Math.max(r - y, y - (512 - r), 0);
    if (Math.hypot(qx, qy) > r) return null;
  }

  const t = Math.max(0, Math.min(1, (x + y) / 1024));
  let color = GRAD_FROM.map((from, i) => Math.round(from + (GRAD_TO[i] - from) * t));

  for (let i = 0; i < M_POINTS.length - 1; i++) {
    if (distToSegment(cx, cy, M_POINTS[i], M_POINTS[i + 1]) <= M_STROKE / 2) {
      color = [255, 255, 255];
      break;
    }
  }
  if (Math.hypot(cx - DOT.x, cy - DOT.y) <= DOT.r) color = TEAL;
  return color;
}

function render(size, variant) {
  const SS = 4; // superamostragem para bordas suaves
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let py = 0; py < size; py++) {
    const rowStart = py * (1 + size * 4);
    raw[rowStart] = 0; // filtro none
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((px + (sx + 0.5) / SS) / size) * 512;
          const y = ((py + (sy + 0.5) / SS) / size) * 512;
          const color = sample(x, y, variant);
          if (color) {
            r += color[0];
            g += color[1];
            b += color[2];
            a += 255;
          }
        }
      }
      const n = SS * SS;
      const o = rowStart + 1 + px * 4;
      if (a > 0) {
        const covered = a / 255;
        raw[o] = Math.round(r / covered);
        raw[o + 1] = Math.round(g / covered);
        raw[o + 2] = Math.round(b / covered);
        raw[o + 3] = Math.round(a / n);
      }
    }
  }
  return encodePng(size, raw);
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(size, raw) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync(outDir, { recursive: true });
const files = [
  ["icon-192.png", 192, "rounded"],
  ["icon-512.png", 512, "rounded"],
  ["icon-maskable-512.png", 512, "maskable"],
  ["apple-touch-icon.png", 180, "full"],
];
for (const [name, size, variant] of files) {
  writeFileSync(join(outDir, name), render(size, variant));
  console.log(`ícone gerado: public/icons/${name} (${size}x${size})`);
}
