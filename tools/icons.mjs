// Bespoke geometric prism-on-cotton-paper icon generator (zero external dependencies).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function blendRgb(dst, r, g, b, alpha) {
  const a = clamp(alpha);
  dst[0] = mix(dst[0], r, a);
  dst[1] = mix(dst[1], g, a);
  dst[2] = mix(dst[2], b, a);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax, vy = by - ay;
  const wx = px - ax, wy = py - ay;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function signedTriangleDist(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = distToSegment(px, py, ax, ay, bx, by);
  const d2 = distToSegment(px, py, bx, by, cx, cy);
  const d3 = distToSegment(px, py, cx, cy, ax, ay);
  const e1 = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  const e2 = (cx - bx) * (py - by) - (cy - by) * (px - bx);
  const e3 = (ax - cx) * (py - cy) - (ay - cy) * (px - cx);
  const inside = (e1 >= 0 && e2 >= 0 && e3 >= 0) || (e1 <= 0 && e2 <= 0 && e3 <= 0);
  const d = Math.min(d1, d2, d3);
  return inside ? -d : d;
}

function renderPixel(u, v) {
  // Deep quiet slate-charcoal backdrop like a dark desk holding a sunlit glass prism.
  const vignette = Math.hypot((u - 0.5) * 1.15, (v - 0.48) * 1.15);
  const bg = [
    mix(242, 228, clamp(vignette * 0.65)),
    mix(238, 222, clamp(vignette * 0.65)),
    mix(229, 211, clamp(vignette * 0.65))
  ];

  // Soft warm paper halo around the prism
  const glowD = Math.hypot(u - 0.52, v - 0.5);
  blendRgb(bg, 255, 251, 240, (1 - smoothstep(0.05, 0.46, glowD)) * 0.45);

  // Subtle rounded inner border line mimicking archival stationery
  const bx = Math.abs(u - 0.5) - 0.37;
  const by = Math.abs(v - 0.5) - 0.37;
  const corner = Math.hypot(Math.max(bx, 0), Math.max(by, 0)) + Math.min(Math.max(bx, by), 0) - 0.04;
  const frameLine = 1 - smoothstep(0.0, 0.008, Math.abs(corner));
  blendRgb(bg, 72, 66, 56, frameLine * 0.14);

  // Incoming quiet white-warm ray from upper left hitting left face of prism
  const inDist = distToSegment(u, v, 0.08, 0.58, 0.41, 0.46);
  const inBeam = 1 - smoothstep(0.003, 0.019, inDist);
  blendRgb(bg, 255, 252, 242, inBeam * 0.85);
  const inEdge = 1 - smoothstep(0.002, 0.008, inDist);
  blendRgb(bg, 110, 102, 88, inEdge * 0.16);

  // Outgoing soft refracted dispersion fan (amber, rose, cyan, violet — restrained natural tones)
  const rays = [
    { target: [0.95, 0.37], rgb: [232, 168, 86], w: 0.026, a: 0.55 },
    { target: [0.95, 0.455], rgb: [212, 138, 162], w: 0.028, a: 0.50 },
    { target: [0.95, 0.545], rgb: [122, 188, 204], w: 0.030, a: 0.52 },
    { target: [0.95, 0.635], rgb: [136, 128, 192], w: 0.026, a: 0.46 }
  ];
  if (u > 0.52) {
    const fadeX = smoothstep(0.53, 0.59, u) * (1 - smoothstep(0.84, 0.99, u));
    for (const ray of rays) {
      const d = distToSegment(u, v, 0.55, 0.48, ray.target[0], ray.target[1]);
      const spread = ray.w * (0.65 + (u - 0.52) * 1.6);
      const band = (1 - smoothstep(0, spread, d)) * fadeX;
      blendRgb(bg, ray.rgb[0], ray.rgb[1], ray.rgb[2], band * ray.a);
    }
  }

  // Equilateral optical glass prism
  const ax = 0.50, ay = 0.255;
  const pxB = 0.725, pyB = 0.665;
  const cx = 0.275, cy = 0.665;
  const sd = signedTriangleDist(u, v, ax, ay, pxB, pyB, cx, cy);

  // Faint drop shadow below base
  const shY = Math.abs(v - 0.695);
  const shX = Math.max(0, Math.abs(u - 0.5) - 0.16);
  const sh = (1 - smoothstep(0, 0.045, Math.hypot(shX, shY * 2.1)));
  blendRgb(bg, 44, 41, 36, sh * 0.14);

  // Glass interior
  if (sd < 0.008) {
    const fill = 1 - smoothstep(-0.004, 0.005, sd);
    const sheen = clamp(1 - (u - 0.28) * 1.3 - (v - 0.26) * 0.7);
    blendRgb(bg, 252, 253, 254, fill * 0.58);
    blendRgb(bg, 198, 224, 232, fill * (0.14 + sheen * 0.10));

    // Internal faint ray crossing prism
    const coreD = distToSegment(u, v, 0.39, 0.465, 0.59, 0.495);
    blendRgb(bg, 255, 250, 236, fill * (1 - smoothstep(0, 0.025, coreD)) * 0.65);

    // Subtle facet shading on right half
    if (u > 0.50) {
      blendRgb(bg, 68, 74, 82, fill * 0.07 * smoothstep(0.5, 0.62, u));
    }
  }

  // Crisp slate ink prism outline
  const stroke = 1 - smoothstep(0.009, 0.017, Math.abs(sd));
  blendRgb(bg, 44, 50, 56, stroke * 0.88);

  // Inner glass edge highlight along left facet
  const hiD = distToSegment(u, v, ax + 0.008, ay + 0.036, cx + 0.028, cy - 0.018);
  blendRgb(bg, 255, 255, 255, (1 - smoothstep(0.002, 0.009, hiD)) * 0.62);

  return [
    Math.round(clamp(bg[0], 0, 255)),
    Math.round(clamp(bg[1], 0, 255)),
    Math.round(clamp(bg[2], 0, 255))
  ];
}

mkdirSync('icons', { recursive: true });
for (const size of [180, 192, 512]) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const [r, g, b] = renderPixel(u, v);
      const off = y * (size * 3 + 1) + 1 + x * 3;
      raw[off] = r;
      raw[off + 1] = g;
      raw[off + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(size), u32(size), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw, { level: 6 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + size + '.png', png);
}
console.log('Generated prism-letter icons: 180, 192, 512');
