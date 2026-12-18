// Rasterize the stationary surfaces once. Only the dial index and finger rest
// need to move at runtime. Run with Node 22+ to regenerate the bundled assets.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const clamp = (x, max = 1) => Math.min(max, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * clamp(t);
let seed = 538;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gray = (v, a = 1) => [v + 1, v, v - 1, a * 255];
function word(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const block = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([word(data.length), block, word(crc32(block))]);
}
function render(name, n, f) {
  const stride = n * 4 + 1;
  const pixels = Buffer.alloc(n * stride);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * 2) / n - 1,
        y = ((j + 0.5) * 2) / n - 1;
      const rgba = f(x, y, Math.hypot(x, y), Math.atan2(y, x));
      for (let c = 0; c < 4; c++) pixels[stride * j + i * 4 + c + 1] = clamp(Math.round(rgba[c]), 255);
    }
  writeFileSync(
    'assets/' + name + '.png',
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk('IHDR', Buffer.concat([word(n), word(n), Buffer.from([8, 6, 0, 0, 0])])),
      chunk('IDAT', deflateSync(pixels)),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}
function dialSurface(x, y, r, a) {
  if (r >= 1) return gray(0, 0);
  const light = -Math.cos(a - 1.04);
  const knurl = (1 + Math.cos(176 * a + 2 * Math.sin(a))) / 2;
  const brushed = 1.3 * Math.sin(r * 980) + 0.7 * Math.sin(r * 880);
  const noise = (random() + random() - 1) * 13;
  let v;
  if (r < 0.865) v = 47 - 11 * y - 6 * x + 4 * (1 - r) + brushed + noise;
  else if (r < 0.88) v = mix(47 + 14 * light, 67 + 47 * light, (r - 0.865) / 0.015) + noise;
  else if (r < 0.892) v = mix(67 + 47 * light, 39 + 32 * light, (r - 0.88) / 0.012) + noise;
  else if (r < 0.908) v = 23 + light * 15;
  else if (r < 0.965)
    v = (23 + 53 * knurl ** 1.9) * (1 + 0.61 * light) * (1 - (0.56 * (r - 0.908)) / 0.057) + noise;
  else if (r < 0.976) v = 14 + 8 * light;
  else if (r < 0.988) v = 68 - light * 59;
  else v = mix(112 - light * 85, 200 - light * 36, (r - 0.988) / 0.012);
  return gray(v, (1 - r) * 400);
}
render('dial', 896, dialSurface);
render('rest', 240, (x, y, r, a) => {
  const l = Math.cos(a - 1.1);
  let v = 38 + 24 * l * r * r - 19 * r * r + 9 * r ** 6;
  if (r > 0.87) v = mix(v, 47 + 41 * l, (r - 0.87) / 0.07);
  return gray(v + 9 * (random() - 0.5), (1 - r) * 13);
});
render('shadow', 320, (x, y) =>
  gray(0, 0.65 * clamp((0.996 - Math.hypot(x + 0.028, y + 0.056)) / 0.24) ** 1.9),
);
render('grain', 512, () => gray(random() * 255, 1));
// A felted key returning against a wooden stop. Two short impacts with
// different pitches and a quiet, quickly damped spring.
const count = 3900,
  buf = Buffer.alloc(44 + count * 2);
buf.write('RIFF');
buf.writeUInt32LE(buf.length - 8, 4);
buf.write('WAVEfmt ', 8);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(44100, 24);
buf.writeUInt32LE(88200, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(count * 2, 40);
for (let i = 0; i < count; i++) {
  const t = i / 44100;
  const hit = (s, hz) => {
    if (s < 0) return 0;
    const a = 2 * Math.PI * hz * s;
    return (
      Math.min(1, s * 2000) *
      (Math.exp(-s * 84) * Math.sin(a) * 0.66 +
        Math.exp(-s * 172) * Math.sin(a * 2.37) * 0.38 +
        Math.exp(-s * 450) * (random() - 0.5) * 0.82)
    );
  };
  const sample =
    hit(t, 530) + 0.54 * hit(t - 0.019, 345) + 0.09 * Math.exp(-t * 78) * Math.sin(t * 11600);
  buf.writeInt16LE(Math.round(sample * 16700), 44 + i * 2);
}
writeFileSync('assets/click.wav', buf);

// Concept E. Use the same brushed face and knurling as the main dial.
// Coordinates are in a 100-unit square. Extend the Android foreground
// past the visible launcher mask so its crop survives parallax.
function dialIcon(name, size, adaptive = false) {
  const span = adaptive ? 150 : 100;
  const angle = (43 * Math.PI) / 180;
  const sin = Math.sin(angle),
    cos = Math.cos(angle);
  const count = name === 'badge' ? 7 : 13;
  const marks = Array.from({ length: count }, (_, i) => {
    const a = ((4 + (82 * i) / (count - 1)) * Math.PI) / 180;
    return { x: Math.sin(a), y: -Math.cos(a), major: i % 3 === 0 };
  });
  const orange = [255, 100, 26, 255];
  const cream = [255, 245, 222, 255];
  const paint = (x, y) => {
    const dx = 18.5 + (x * span) / 2;
    const dy = -18.5 + (y * span) / 2;
    const r = Math.hypot(dx, dy);
    if (r <= 58.5) {
      const along = dx * sin - dy * cos;
      const across = dx * cos + dy * sin;
      if (along >= 22.46 && along <= 50.54 && Math.abs(across) <= 3.22) return cream;
      const tint = dialSurface(dx / 58.5, dy / 58.5, r / 58.5, Math.atan2(dy, dx));
      return [tint[0], tint[1], tint[2], 255];
    }
    if (r > 59 && r < 67) {
      for (const mark of marks) {
        const along = dx * mark.x + dy * mark.y;
        const across = dx * mark.y - dy * mark.x;
        if (
          along >= (mark.major ? 60 : 63) &&
          along <= 66 &&
          Math.abs(across) < (mark.major ? 1.05 : 0.68)
        )
          return [33, 29, 23, 255];
      }
    }
    const shadow = 0.38 * clamp((62.5 - Math.hypot(dx - 0.8, dy - 2.2)) / 6) ** 2;
    return adaptive
      ? [0, 0, 0, shadow * 255]
      : [orange[0] * (1 - shadow), orange[1] * (1 - shadow), orange[2] * (1 - shadow), 255];
  };
  // The standalone store image is viewed at its native resolution.
  // Supersample its diagonal edges here instead of relying on launcher scaling.
  if (name !== 'play-store') return render(name, size, paint);
  const offset = 0.5 / size;
  render(name, size, (x, y) => {
    const samples = [
      paint(x - offset, y - offset),
      paint(x + offset, y - offset),
      paint(x - offset, y + offset),
      paint(x + offset, y + offset),
    ];
    return samples[0].map((_, i) => samples.reduce((sum, pixel) => sum + pixel[i], 0) / 4);
  });
}
dialIcon('icon', 1024);
dialIcon('badge', 192);
dialIcon('adaptive', 1296, true);
dialIcon('play-store', 512);
