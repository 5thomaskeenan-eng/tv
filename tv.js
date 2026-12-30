;
(() => {
  "use strict";
  const q = (s, n = document) => n.querySelector(s), root = document.documentElement;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
  function seed(n) {
    return () => (n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296;
  }
  function valley() {
    const rand = seed(148), int = (n) => Math.floor(rand() * n), pick = (a) => a[int(a.length)], bodies = [], lights = [], water = [];
    function box(x, y, z, w, h, d, c, lum = 1, glow = false) {
      bodies.push([x, y, z, x + w, y + h, z + d, c, lum, glow]);
    }
    function cube(x, y, z, c, s = 1, l = 1) {
      box(x, y, z, s, s, s, c, l);
    }
    const bark = 6370373, beam = 9191985, tile = 3429224, red = 12862254, gold = 16692307;
    const moss = [8957783, 6923863, 8435785, 11323989, 7838534, 8960067];
    const rock = [6447217, 8611688, 3950169, 7885648, 6509152, 6180185];
    const stream = [4642260, 6016970, 7267798, 3585468, 2732991];
    function pine(x, y, z, s) {
      const block = (a, b, c, w, h, d, col, l) => box(x + a * s, y + b * s, z + c * s, w * s, h * s, d * s, col, l);
      block(-0.34, 0, -0.34, 0.68, 9, 0.68, bark);
      for (let i = 0; i < 5; i++) {
        let r = 2.2 - 0.36 * i, h = i * 1.72 + 1.4;
        block(-r, h, -r * 0.68, 2 * r, 1.44, 1.36 * r, 2386262, 0.78 + i * 0.06);
        block(-r * 0.64, h, -r, 1.28 * r, 1.38, 2 * r, 2452577, 0.81 + i * 0.06);
        block(-r * 0.75, h + 1.35, -r * 0.75, r * 1.5, 0.9, r * 1.5, 3178596);
      }
      block(-0.34, 9.1, -0.34, 0.68, 1.3, 0.68, 6662001);
    }
    function lantern(x, y, z, r) {
      box(x - 0.42 * r, y - 0.08 * r, z - 0.42 * r, 0.84 * r, 1.18 * r, 0.84 * r, 16766316, 1, true);
      box(x - 0.44 * r, y + 0.13 * r, z - 0.44 * r, 0.88 * r, 0.66 * r, 0.88 * r, 16772502, 1, true);
      for (let i of [-0.25, 1.07]) box(x - 0.5 * r, y + i * r, z - 0.5 * r, r, 0.2 * r, r, 6367284);
      box(x - 0.07 * r, y - 0.66 * r, z - 0.07 * r, 0.14 * r, 0.43 * r, 0.14 * r, 16737592);
      lights.push([x, y + 0.52 * r, z, r]);
    }
    function cherry(x, y, z, s) {
      const block = (a, b, c, w, h, d, col, l) => box(x + a * s, y + b * s, z + c * s, w * s, h * s, d * s, col, l);
      for (let i = 0; i < 9; i++) {
        let u = i < 3 ? 0 : i < 6 ? -0.78 : -1.6;
        block(u, i, 0, 1.25, 1.18, 1.2, bark, 1 - i * 0.035);
        block(u - 0.15, i, 1.1, 0.42, 1.03, 0.22, 4532793);
      }
      for (const [a, b, c, e] of [[0, 3, -1, 1], [-1, 4, 0, -1], [0, 6, 1, 1], [-1, 7, 0, 1]]) {
        for (let j = 0; j < 4; j++) block(a + j * e, b + j, c + j * 0.36, 1.15, 1.52, 1.1, 4728118);
      }
      const blossom = [16481169, 16288157, 16755641, 16413317, 16357011, 16751275];
      for (let [a, b, c, r] of [[-4, 7, 1, 2.4], [2.5, 7.6, -1, 2.3], [1, 8.9, 2, 2.35], [-2.8, 9, 2, 2.2], [-2.6, 10, -1, 3.2], [1, 10.4, -1, 2.7], [-0.65, 11.3, 0.8, 2.5], [-0.88, 12.4, -0.23, 1.6]]) {
        let rr = Math.ceil(r);
        for (let i = -rr; i <= rr; i++) for (let k = -rr; k <= rr; k++) {
          let t = (i * i + k * k) / (r * r);
          if (t > 1 + rand() * 0.4) continue;
          let j = Math.floor((1 - t) * 1.3 + rand() * 0.9), u = b + j, v = 0.74 + 0.028 * (b - 7) + rand() * 0.15;
          block(a + i, u - 1.6, c + k, 1.04, 1.64, 1.04, pick(blossom), v);
          block(a + i, u + 0.01, c + k, 1.03, 0.48 + int(2) * 0.48, 1.03, pick(blossom), v + 0.12);
          if (rand() < 0.38) block(a + i + 0.3, u - 1.88 - rand(), c + k + 0.33, 0.52, 1.5, 0.55, 15225462, v);
          if (rand() < 0.29) block(a + i - 0.24, u + 0.18, c + k + 0.9, 0.51, 0.51, 0.51, 16758211, v);
        }
      }
      lantern(x - 2 * s, y + 3.4 * s, z + 1.3 * s, s * 0.88);
      block(-2.04, 4.35, 1.27, 0.1, 1.65, 0.1, bark);
    }
    function outcrop(x, y, z, s) {
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        let r = Math.hypot(i, j);
        if (r > 2.25) continue;
        box(x + s * i, y - (4 - r) * s, z + s * j, s, (4 - r) * s, s, pick(rock));
        box(x + s * i, y, z + s * j, s, 0.54 * s, s, pick(moss));
      }
      pine(x, y, z, s * 0.66);
      pine(x + s * 1.5, y, z + s, s * 0.39);
      for (let i = 0; i < 6; i++) cube(x + (rand() - 0.5) * 8 * s, y - (4 + rand() * 2) * s, z + rand() * 2 * s, pick(rock), s * 0.5);
    }
    outcrop(13, 2, -6, 0.76);
    outcrop(-13, 0.4, 4, 0.63);
    function bank(z) {
      return z < -3 ? -5 : z < 1 ? -4 : z < 3 ? -3 : z < 6 ? -2 : -1;
    }
    for (let i = -11; i < 11; i++) for (let j = -9; j <= 8; j++) {
      const r = Math.hypot((i + 0.5) / 11, (j + 0.5) / 8.7);
      const wet = i >= bank(j) && i < bank(j) + 3;
      if (r > 1.015 + rand() * 0.078 && !(wet && j > 2)) continue;
      const h = wet ? -0.52 : (i < -5 || j < -6 ? 1 : 0) + (r > 0.72 && rand() < 0.22 ? 1 : 0);
      const depth = 3 + (1 - r) * 7 + int(4);
      const shade = clamp(1.13 - (j < -1 && i < 7 ? 0.29 : 0) - (i < -4 && j < 1 ? 0.1 : 0), 0.55, 1.1);
      box(i, -depth, j, 1, depth + h - 0.68, 1, pick(rock), 0.64 + rand() * 0.26);
      if (r > 0.79) {
        for (let a = 1; a < depth; a += 2) {
          let delta = rand() * 0.26;
          box(i - delta, -a - 1.88, j - delta, 1 + 2 * delta, 1.75, 1 + 2 * delta, pick(rock), 0.9 - 0.045 * a);
        }
        if (rand() < 0.33) cube(i, -depth - 1.4 - rand() * 3, j, pick(rock), 0.2 + rand() * 0.54);
      }
      box(i, h - 1.3, j, 1, 1.05, 1, 8806468, shade);
      if (wet) {
        box(i, h - 0.35, j, 1, 0.4, 1, pick(stream));
        if (rand() < 0.56) box(i + 0.08, h + 0.06, j + 0.24, 0.7, 0.04, 0.16, 13762540);
        continue;
      }
      const path = (j === 3 || j === 4) && i >= -6 && i <= 5 || j >= 0 && j <= 4 && i >= 1 && i <= 3;
      if (path) {
        box(i, h - 0.45, j, 1, 0.46, 1, pick([14920303, 14192466, 12420179]), shade);
        continue;
      }
      const mat = pick(moss);
      box(i - 0.02, h - 0.72, j - 0.02, 1.04, 0.72, 1.04, mat, shade);
      if (r > 0.88 && rand() < 0.3) {
        for (let k = 0; k < int(4) + 2; k++) box(i + 0.2 * Math.sin(k) - 0.1, h - k - 0.9, j + 0.8, 0.6, 0.85, 0.58, pick(moss), 0.82 - k * 0.068);
      }
      if (rand() < 0.46) {
        let u = i + 0.22, v = j + 0.38;
        for (let n = 0; n < 3; n++) box(u + n * 0.21, h, v + rand() * 0.3, 0.16, 0.22 + rand() * 0.52, 0.14, pick([12835655, 7318833, 12046930]), shade);
        if (rand() < 0.49) cube(u, h + 0.54, v, pick([16762693, 16758203, 16736858, 16771797]), 0.34);
      }
      if (i < -2 && rand() < 0.33) box(i, h + 0.03, j, 0.28, 0.05, 0.22, 16749738);
    }
    for (let i = 0; i < 12; i++) {
      const u = -1 + i / 4, d = 6 + rand() * 5, z = 8.82 + rand() * 0.32;
      box(u, -d, z, 0.26, d - 0.45, 0.26, pick(stream), 0.97);
      box(u, -d + 0.15, z + 0.25, 0.13, rand() * 3, 0.07, 8447215);
      box(u, -0.67, z - 0.19, 0.28, 0.3, 0.43, 12318954);
      for (let n = 0; n < 3; n++) cube(u, -d - rand() * 2, z + rand(), 7728636, 0.1 + rand() * 0.2);
      water.push([u, -0.6, z + 0.32, d]);
    }
    for (let [x, z, r] of [[-9, 0, 0.78], [-8, -5, 0.88], [8, -4, 0.79], [6, -6, 0.85], [8, 1, 0.53], [7, 4, 0.38], [-8, 4, 0.44], [-5, 6, 0.36]]) pine(x, 0, z, r);
    cherry(-6, 0.85, -1, 0.94);
    cherry(8, 0.35, -0.65, 0.61);
    for (let j = 0; j < 7; j++) box(-1, 0.03, -6 + j, 8, 0.68, 1, j === 6 ? 8541760 : 10250823);
    for (let i = 0; i < 3; i++) box(0.8, 0.01, 1 + i * 0.44, 3.4, 0.62 - i * 0.21, 0.48, beam, 1.24);
    box(-0.6, 0.69, -5.7, 6.6, 4.23, 5.6, 12879188);
    for (let z of [-5.8, -0.01]) {
      box(-0.55, 0.91, z - 0.15, 6.42, 3.45, 0.32, 16758090, 1, true);
      for (let i = 0; i < 17; i++) box(-0.58 + i * 0.4, 0.92, z - 0.2, 0.09, 3.47, 0.46, beam, 0.82);
      for (let y of [1, 2.04, 3.1, 4.2]) box(-0.65, y, z - 0.24, 6.85, 0.13, 0.47, bark);
      for (let i of [-0.67, 1.43, 3.55, 5.77]) box(i, 0.6, z - 0.29, 0.33, 4.36, 0.62, 9319718);
      box(1.65, 0.69, z - 0.25, 1.9, 2.95, 0.52, 6628908);
      for (let x of [1.87, 2.76]) box(x, 1.91, z - 0.28, 0.65, 1.44, 0.58, 16768642, 1, true);
      for (let x of [0.46, 4.8]) lights.push([x, 2.5, z, 0.9]);
    }
    for (let x of [-0.68, 6.03]) {
      box(x - 0.08, 1.3, -4.78, 0.19, 2.63, 3.65, 16760162, 1, true);
      for (let z = -5.85; z <= 0.11; z += 0.61) box(x - 0.15, 0.72, z, 0.27, 4, 0.12, beam);
      for (let y of [1.27, 2.75, 3.97]) box(x - 0.19, y, -5.66, 0.35, 0.21, 5.58, bark);
    }
    for (let i = 0; i < 6; i++) {
      let n = i * 0.52;
      box(-0.7 + n, 4.82 + n, -5.82, 6.8 - 2 * n, 0.56, 5.88, 15309151);
      for (let z of [-5.95, 0.06]) box(2.42, 4.83 + n, z, 0.33, 0.57, 0.17, beam);
    }
    for (let i of [-1, 1]) for (let n = 0; n <= 8; n++) {
      let d = 4.95 - n * 0.6, h = 4.63 + Math.max(0, n - 1) * 0.52;
      let u = 2.65 + i * d - 0.39;
      box(u, h - 0.4, -7, 0.8, 0.44, 8.5, beam);
      box(u, h, -7.2, 0.8, 0.42, 8.97, tile);
      for (let j = 0; j <= 10; j++) box(u, h + 0.39, -7.16 + j * 0.81, 0.82, 0.16, 0.18, 5733510);
      for (let z of [1.41, -7.4]) {
        box(u, h - 0.07, z, 0.87, 0.7, 0.47, 2635079);
        box(u, h + 0.59, z, 0.88, 0.17, 0.48, 6788765);
        if (n < 2) box(u, h - 0.21, z, 0.81, 0.16, 0.48, gold);
      }
    }
    box(2.16, 8.58, -7.86, 0.97, 0.55, 10.03, tile);
    for (let z of [1.45, -7.88]) {
      box(2.18, 9.1, z, 0.88, 0.47, 0.86, 5797250);
      cube(2.39, 9.55, z + 0.19, gold, 0.46);
      box(-1.83, 4.49, z + 0.24, 8.86, 0.28, 0.28, red);
    }
    for (let x of [-0.52, 5.83]) {
      box(x, 3.4, 1.02, 0.12, 1.1, 0.12, bark);
      lantern(x, 2.44, 1.1, 0.93);
    }
    for (let n = 0; n < 11; n++) {
      let x = -4.5 + n * 0.52, y = 0.06 + 0.48 * Math.sin(n / 10 * Math.PI);
      box(x, y, 2.85, 0.51, 0.2, 2.2, 11945775);
      for (let z of [2.83, 4.96]) {
        box(x, y + 0.91, z, 0.6, 0.16, 0.14, red);
        if (n % 2 === 0) box(x, y, z, 0.18, 1.12, 0.18, 8398132);
      }
    }
    for (let [x, z, h] of [[-4.45, 5, 1.35], [0.75, 5, 1.35], [4.83, 4.44, 2.2], [-8, 2.5, 2.8], [5.3, -7, 3.8]]) {
      box(x - 0.15, 0, z - 0.15, 0.3, h, 0.3, bark);
      lantern(x, h, z, 0.71);
    }
    return { bodies, lights, water };
  }
  function raster(ctx, mesh, w, h, cx, cy, scale, angle, night) {
    const s = Math.sin(angle), c = Math.cos(angle), p = mesh.air ? 0.255 : 0.415, t = Math.sqrt(1 - p * p), length = w * h;
    const depth = new Float32Array(length).fill(-1e5), frame = ctx.createImageData(w, h), pixels = new Uint32Array(frame.data.buffer);
    const u = (x) => Math.ceil(cx + x * scale - 0.5), v = (y) => Math.ceil(cy + y * scale - 0.5);
    const project = ([x, y, z]) => [cx + scale * (c * x - s * z), cy + scale * ((s * x + c * z) * p - y * t)];
    const tint = (a, k, lit) => {
      let f = night && !lit;
      let R = Math.min(255, (a >> 16) * k * (f ? 0.54 : 1)), G = Math.min(255, (a >> 8 & 255) * k * (f ? 0.62 : 1)), B = Math.min(255, (a & 255) * k * (f ? 0.84 : 1));
      return 255 << 24 | (B | 0) << 16 | (G | 0) << 8 | (R | 0);
    };
    for (const [x, y, z, X, Y, Z, col, level, lit] of mesh.bodies) {
      const xa = s > 0 ? X : x, za = c > 0 ? Z : z, ca = c * xa, sz = s * za;
      const front = ca - sz, opposite = (x + X - xa) * c - (z + Z - za) * s;
      const a = ca - s * (z + Z - za), b = c * (x + X - xa) - sz;
      const min = Math.max(0, u(Math.min(a, b))), max = Math.min(w, u(Math.max(a, b)));
      const top = tint(col, level * (lit ? 1 : 1.13), lit), side1 = tint(col, level * (lit ? 1 : 0.64), lit), side2 = tint(col, level * (lit ? 1 : 0.88), lit);
      for (let i = min; i < max; i++) {
        const k = (i + 0.5 - cx) / scale;
        const nearX = k < front ? a < b : a > b;
        const farX = k < opposite ? a > b : a < b;
        const d = nearX ? (xa - c * k) / s : (za + s * k) / c;
        const far = farX ? (x + X - xa - c * k) / s : (z + Z - za + s * k) / c;
        let start = Math.max(0, v(far * p - Y * t)), mid = Math.min(h, v(d * p - Y * t)), end = Math.min(h, v(d * p - y * t));
        let j = start * w + i, d0 = ((start + 0.5 - cy) / scale + Y * t) / p;
        for (let r = start; r < mid; r++, j += w, d0 += 1 / (scale * p)) if (d0 >= depth[j]) {
          depth[j] = d0;
          pixels[j] = top;
        }
        const side = nearX ? side1 : side2;
        for (let r = Math.max(mid, 0), m = r * w + i; r < end; r++, m += w) if (d >= depth[m]) {
          depth[m] = d;
          pixels[m] = side;
        }
      }
    }
    const floor = cy + scale * (mesh.air ? 8 : 4);
    for (let y = 2; y < h - 2; y++) {
      let mist = clamp((y - floor) / Math.max(1, h - floor), 0, 1);
      for (let i = w * y + 2, end = i + w - 4; i < end; i++) {
        const d = depth[i];
        if (d === -1e5) continue;
        let shadow = (depth[i - 2] > d + 0.56) + (depth[i + 2] > d + 0.56) + (depth[i - w * 2] > d + 0.56) + (depth[i + w * 2] > d + 0.87);
        if (!shadow && !mist) continue;
        const k = 1 - shadow * 0.102;
        let n = i * 4;
        frame.data[n] *= k;
        frame.data[n + 1] *= k;
        frame.data[n + 2] *= k;
        if (mist) frame.data[n + 3] *= 1 - mist * 0.87;
      }
    }
    ctx.putImageData(frame, 0, 0);
    const visible = (point) => {
      let [x, y] = project(point), d = point[0] * s + point[2] * c;
      return x > 0 && x < w && y > 0 && y < h && depth[w * Math.floor(y) + Math.floor(x)] < d + 1.23;
    };
    const bulbs = mesh.lights.filter(visible).map((o) => [...project(o), o[3] * scale]);
    for (let [x, y, r] of bulbs) {
      let g = ctx.createRadialGradient(x, y, 0, x, y, 3.8 * r);
      g.addColorStop(0, night ? "#ffc169da" : "#ffc16999");
      g.addColorStop(0.24, night ? "#ff8b3168" : "#ff922437");
      g.addColorStop(1, "#ff630000");
      ctx.fillStyle = g;
      ctx.fillRect(x - 4 * r, y - 4 * r, r * 8, r * 8);
    }
    return { rain: mesh.water.filter(visible).map((o) => [...project(o), o[3] * scale * t]), bulbs };
  }
  function skyline(ctx, w, h, cx, night) {
    const r = seed(12764), px = Math.max(1, Math.floor(h / 185)), floor = (n) => Math.floor(n / px) * px;
    const heat = cx + Math.min(h * 0.385, w * 0.29), level = h * 0.31;
    let sky = ctx.createLinearGradient(0, 0, 0, h);
    const stops = night ? ["#091830", "#28365d", "#9d789c", "#394369", "#14263f"] : ["#376480", "#86b2bf", "#ffd0a1", "#cb8185", "#41586a"];
    [0, 0.24, 0.48, 0.68, 1].forEach((a, i) => sky.addColorStop(a, stops[i]));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    let halo = ctx.createRadialGradient(heat, level, 0, heat, level, h * 0.51);
    halo.addColorStop(0, night ? "#b4dffeab" : "#fff3baff");
    halo.addColorStop(0.37, night ? "#9ad6ff37" : "#ffb0716b");
    halo.addColorStop(1, "#ffc48b00");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w * (night ? 0.36 : 0.054); i++) {
      let a = floor(r() * w), b = floor(r() * level * 1.35);
      ctx.fillStyle = i % 3 ? "#fffbd8ba" : "#ffffffe6";
      ctx.fillRect(a, b, px, px);
      if (i % 20 === 1) {
        ctx.fillRect(a - px, b, 3 * px, px);
        ctx.fillRect(a, b - 2 * px, px, 5 * px);
      }
    }
    let rad = Math.min(h, w) * (night ? 0.067 : 0.087);
    ctx.fillStyle = night ? "#ddf8ff" : "#fffbd7";
    for (let i = -rad; i < rad; i += px) {
      let n = floor(Math.sqrt(rad * rad - i * i));
      ctx.fillRect(floor(heat) - n, floor(level + i), 2 * n, px);
    }
    for (let i = 0; i < 34; i++) {
      const x = floor(r() * w), y = floor(h * (0.04 + r() * 0.45)), a = floor((0.05 + 0.28 * r()) * h);
      ctx.fillStyle = night ? "#ba9abd22" : y > h * 0.25 ? "#fff2cd8a" : "#ffe6c14d";
      for (let j = 0; j < 5; j++) ctx.fillRect(floor(x + a * r()), y - j * px * 2, floor(a * (1.55 - j * 0.21)), px * 2);
      ctx.fillRect(x - a, y + 3 * px, a, px);
    }
    const ridges = night ? ["#565178", "#383c5d", "#243355", "#182944", "#132235", "#101c2c"] : ["#bd9394", "#907f8b", "#68738a", "#456578", "#2e4d60", "#1c3547"];
    for (let layer = 0; layer < 6; layer++) {
      let walk = 0, pine = 0;
      ctx.fillStyle = ridges[layer];
      for (let i = 0; i < w; i += px) {
        let a = i / h, phase = a * 7 + layer * 4 + 1;
        let f = (Math.sin(phase) + 0.6 * Math.cos(phase * 2.7) + 0.33 * Math.sin(phase * 5.4)) * 0.047;
        walk = walk * 0.956 + (r() - 0.5) * 0.021;
        let y = floor(h * (0.49 + layer * 0.088 + f + walk));
        ctx.fillRect(i, y, px, h - y);
        if (layer < 2 || i < pine) continue;
        let half = floor(h * layer * (1e-3 + r() * 45e-4)) + 1;
        pine = i + half + px;
        for (let n = 0; n < half; n += px) ctx.fillRect(i - n, y - 4 * half + n * 4, 2 * n + px, half * 3);
      }
    }
    ctx.fillStyle = night ? "#222b4d" : "#54516a";
    for (let [x, y] of [[-0.48, 0.26], [-0.51, 0.22], [-0.39, 0.19], [0.48, 0.21], [0.54, 0.18]]) {
      let u = floor(cx + x * h), v = floor(y * h), t = Math.max(2, floor(h / 155));
      for (let i = -2; i < 3; i++) ctx.fillRect(u + i * t, v - Math.abs(i) * px, t, t);
    }
  }
  const get = (k, d = "") => {
    var _a;
    try {
      return (_a = localStorage.getItem("sx.studio." + k)) != null ? _a : d;
    } catch (e) {
      return d;
    }
  };
  const set = (k, v) => {
    try {
      localStorage.setItem("sx.studio." + k, v);
    } catch (e) {
    }
  };
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  function ferry() {
    const bodies = [], water = [], lights = [], rng = seed(932);
    const box = (x, y, z, a, b, c, color, br = 1, glow = false) => bodies.push([x, y, z, x + a, y + b, z + c, color, br, glow]);
    const wood = 8405044, plank = 11362881, rail = 3943222, steel = 3489882, brass = 16100169, edge = 13991478, red = 14895670, cream = 16772546;
    function rope(x, y, z, X, Y, Z, r = 0.1, col = rail) {
      const n = Math.ceil(Math.max(Math.abs(x - X), Math.abs(y - Y), Math.abs(z - Z)) / 0.32);
      for (let i = 0; i < n; i++) {
        let f = i / n;
        box(x + f * (X - x) - r, y + f * (Y - y), z + f * (Z - z) - r, r * 2, 0.36, r * 2, col);
      }
    }
    function beam(x, y, z, w, h, d) {
      box(x, y, z, w, h, d, rail);
      box(x, y + h, z, w, 0.12, d, brass);
    }
    function lamp(x, y, z, s = 0.65) {
      box(x - s * 0.5, y, z - s * 0.5, s, s * 1.25, s, 16763717, 1, true);
      box(x - s * 0.52, y + 0.23 * s, z - s * 0.52, s * 1.04, s * 0.76, s * 1.04, 16774553, 1, true);
      for (const t of [-0.21, 1.25]) box(x - 0.63 * s, y + s * t, z - 0.63 * s, s * 1.26, s * 0.24, s * 1.26, rail);
      lights.push([x, y + s * 0.5, z, s * 1.28]);
    }
    for (let i = -21; i < 21; i++) {
      const u = (i + 0.5) / 21, xx = i * 0.55, H = 5.1 * Math.sqrt(1 - u * u) * (0.98 + u * 0.16), y = 5.36;
      const ring = [-20, -14, -7, 0, 7, 14, 19].includes(i), seam = [-19, -13, -6, 1, 8, 15, 20].includes(i);
      for (let j = -9; j < 9; j++) {
        let t = (j + 0.5) / 9, r = H * Math.sqrt(1 - t * t);
        if (ring) r += 0.15;
        const band = Math.abs(j + 0.5) < 1 || Math.abs(j + 0.5) > 6 || i <= -20 || i >= 18;
        let tone = band ? j >= 0 ? 14301487 : 12398641 : j >= 0 ? cream : 15311981;
        if (i >= 11 && i < 14) tone = red;
        if (ring) tone = wood;
        if (seam) tone = brass;
        let light = 0.94 + rng() * 0.06;
        box(xx, y + t * H - H / 18, -r, 0.557, H / 9 + 0.025, r * 2, tone, light);
        if (j === 0 && ring) {
          for (let d of [-1, 1]) box(xx - 0.09, y - 0.38, d * r - 0.13, 0.72, 0.83, 0.26, brass);
        }
      }
      if (ring) {
        for (let d of [-1, 1]) {
          let z = d * (H + 0.08);
          rope(xx + 0.22, y - 0.14, z, xx * 0.72, -2.1, d * 1.95, 0.072);
          box(xx + 0.08, y + H, -0.2, 0.35, 0.32, 0.4, brass);
        }
      }
    }
    for (let d of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        let a = 3.6 - i * 0.43;
        box(-14 + i * 0.7, 5.1, d > 0 ? 1 : -1 - a, 0.74, 0.36, a, i === 1 ? cream : 12858672);
        box(-13 + i * 0.7, 5.2, -0.12, 0.73, 5.52 - i * 0.44, 0.34, i === 1 ? cream : red);
        box(-13 + i * 0.7, 10.6 - i * 0.44, -0.16, 0.78, 0.28, 0.46, brass);
        box(-13 + i * 0.69, 2.1 + i * 0.36, -0.16, 0.74, 3.8 - i * 0.3, 0.36, i === 1 ? cream : 12397619);
      }
    }
    box(11.42, 4.27, -1.03, 1.16, 2.2, 2.06, wood);
    box(12.23, 4.75, -0.66, 0.68, 1.34, 1.32, brass);
    box(12.91, 5.11, -0.23, 1, 0.56, 0.47, steel);
    lamp(13.9, 5.07, 0, 0.4);
    for (let i = -10; i < 11; i++) {
      let t = i / 10, H = Math.round(4.5 - 2.25 * t * t), z = 2.24 - 1.6 * t * t, top = -1.52 + Math.floor(t * t * 4) * 0.36;
      box(i, top - H, -z, 1.01, H, z * 2, wood, 0.88 + rng() * 0.27);
      box(i, top - H + 0.35, -z - 0.06, 1.03, 0.22, 2 * z + 0.12, edge);
      box(i, top - 1.9, -z - 0.09, 1, 0.18, 2 * z + 0.18, brass);
      beam(i, top - 0.43, -z - 0.08, 1.05, 0.41, 2 * z + 0.16);
      box(i, top + 0.12, -z + 0.23, 1, 0.12, 2 * z - 0.46, plank);
      for (let d of [-1, 1]) {
        const zz = z * d;
        box(i, top + 0.89, zz - 0.095, 1.04, 0.155, 0.19, edge);
        box(i + 0.1, top + 0.11, zz - 0.1, 0.14, 0.82, 0.22, rail);
        if (Math.abs(i) < 9 && !(i % 2)) {
          box(i + 0.1, top - 1.61, zz - 0.14, 0.8, 0.82, 0.28, steel);
          box(i + 0.24, top - 1.48, zz - 0.16, 0.52, 0.52, 0.32, 16763736, 1, true);
        }
        if ([7, 3, -3, -7].includes(i)) {
          box(i + 0.13, top - H, zz - 0.09, 0.25, H, 0.23, rail);
          lamp(i + 0.27, top + 0.55, zz, 0.52);
        }
      }
    }
    box(-6, -1.4, -1.44, 4.76, 2.25, 2.88, wood);
    for (let i = 0; i < 6; i++) box(-5.85 + i * 0.78, -0.63, -1.475, 0.52, 1, 2.95, 16765544, 1, true);
    box(-6.34, 0.66, -1.71, 5.54, 0.34, 3.42, steel);
    box(-6.1, 1, -1.41, 4.93, 0.19, 2.82, edge);
    for (const d of [-1, 1]) {
      const z = d * 3.1;
      box(-4, -3.86, d > 0 ? 1.77 : -3.24, 2.3, 0.57, 1.47, rail);
      box(-5, -4.58, z - 1.03, 4.25, 2.08, 2.06, steel);
      for (const x of [-5.1, -4, -1.32]) box(x, -4.71, z - 1.17, 0.41, 2.34, 2.34, edge);
      for (let i = 0; i < 4; i++) box(-3.39, -4.26 + i * 0.46, z - 1.06, 1.7, 0.12, 2.12, 16758872, 1, true);
      box(-6.5, -3.75, z - 0.22, 1.51, 0.49, 0.44, rail);
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 5; i++) box(-6.37, -3.61 + sign * i * 0.51, z + sign * i * 0.37, 0.27, 0.68, 0.68, i === 4 ? brass : 9789515);
      }
      box(-6.64, -3.91, z - 0.34, 0.85, 0.77, 0.77, brass);
    }
    box(10.3, -0.96, -0.15, 3.35, 0.27, 0.3, wood);
    rope(13.45, -1, 0, 11.44, 4.74, 0, 0.055);
    lamp(12.66, -1.56, 0, 0.48);
    for (let n = 0; n < 10; n++) {
      let y = 9.6 - n * 0.13 + Math.sin(n * 0.8) * 0.41;
      box(-13.46 - n * 0.45, y, -0.04, 0.47, (10 - n) * 0.091, 0.15, n === 2 ? cream : red);
    }
    return { bodies, lights, water, air: true };
  }
  function harbour(ctx, w, h, cx, night) {
    const rand = seed(2911), p = Math.max(1, Math.floor(Math.min(w, h) / 236)), grid = (n) => Math.floor(n / p) * p;
    const mobile = w / h < 1.88, X = Math.min(w * 0.862, cx + Math.min(w * 0.178, h * 0.468)), Y = h * 0.405;
    const st = night ? ["#060e25", "#182454", "#505795", "#bc89ac", "#47538b", "#172641"] : ["#162846", "#465694", "#e68992", "#ffca90", "#bb8197", "#283963"];
    function grad(st2) {
      let g = ctx.createLinearGradient(0, 0, 0, h);
      [0, 0.205, 0.425, 0.56, 0.67, 1].forEach((a, i) => g.addColorStop(a, st2[i]));
      return g;
    }
    ctx.fillStyle = grad(st);
    ctx.fillRect(0, 0, w, h);
    let halo = ctx.createRadialGradient(X, Y, 0, X, Y, h * 0.68);
    halo.addColorStop(0, night ? "#c5edffbe" : "#fffadadd");
    halo.addColorStop(0.38, night ? "#257bff39" : "#ffb35ea0");
    halo.addColorStop(1, "#ffb37200");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w * 0.28; i++) {
      const a = grid(rand() * w), b = grid(rand() * h * 0.43);
      ctx.fillStyle = i % 4 ? "#ffe9dc8c" : "#fffbe6f5";
      ctx.fillRect(a, b, p, p);
      if (i % 29 === 0) {
        ctx.fillRect(a - p, b, 3 * p, p);
        ctx.fillRect(a, b - p * 2, p, 5 * p);
        if (i % 3 === 0) for (let k = 0; k < 23; k++) ctx.fillRect(a + k * 3 * p, b - k * p, 3 * p, p);
      }
    }
    const rad = Math.min(h, w) * (night ? 0.084 : 0.11);
    for (let i = -rad; i < rad; i += p) {
      let half = grid(Math.sqrt(rad * rad - i * i));
      ctx.fillStyle = night ? "#def6ff" : i < 0 ? "#fffbd3" : "#ffefad";
      ctx.fillRect(grid(X - half), grid(Y + i), 2 * half, p);
    }
    function cloud(x, y, size, depth) {
      let d = Math.floor(size * 0.5 / p), ridge3 = new Float32Array(d * 2);
      for (let n = 0; n < 16; n++) {
        let c = Math.floor(rand() * d * 1.72 + d * 0.14), r = (0.11 + rand() * 0.32) * d;
        r *= 0.39 + Math.sin(c / (2 * d) * Math.PI);
        for (let j = Math.max(0, Math.floor(c - r)); j < Math.min(2 * d, c + r); j++) {
          ridge3[j] = Math.max(ridge3[j], Math.sqrt(Math.max(0, r * r - (j - c) ** 2)));
        }
      }
      const bank = night ? [["#9495cc", "#697bb5", "#45569a"], ["#9b93c1", "#515f90", "#38497f"], ["#5e69a0", "#354672", "#263660"]] : [["#ffe2b1", "#ffc19d", "#ed9c94"], ["#ffbb8b", "#c7778d", "#a1688f"], ["#b58091", "#74628f", "#50517c"]];
      const [lit, mid, shadow] = bank[depth];
      for (let i = 0; i < ridge3.length; i++) {
        let u = grid(x + i * p), a = Math.floor(ridge3[i] * 0.69) * p;
        if (a <= 0) continue;
        ctx.fillStyle = lit;
        ctx.fillRect(u, y - a, p, a);
        ctx.fillStyle = mid;
        ctx.fillRect(u, y - a + p * (1 + depth), p, a);
        ctx.fillStyle = shadow;
        let low = grid(a * (0.43 + 0.22 * Math.sin(i * 0.082)));
        ctx.fillRect(u, y - low, p, low);
      }
      ctx.fillStyle = shadow;
      ctx.fillRect(grid(x + size * 0.22), y + p * 4, grid(size * 0.46), p);
    }
    for (let i = 0; i < 22; i++) {
      let a = rand() * w, b = grid(h * (0.16 + 0.46 * rand())), size = (0.02 + rand() * 0.22) * h;
      ctx.fillStyle = night ? "#b4b8ff29" : "#ffdba451";
      for (let j = 0; j < 4; j++) ctx.fillRect(grid(a + rand() * size * 0.57), b + j * 2 * p, grid((0.73 + rand()) * size), p * (1 + i % 3));
    }
    for (let d = 0; d < 3; d++) {
      for (let x = -h * 0.1; x < w; x += h * (0.17 + rand() * 0.35)) cloud(x, grid(h * (0.405 + 0.137 * d + 0.16 * rand())), h * (0.29 + rand() * 0.67), d);
    }
    const ridge2 = night ? ["#36436a", "#283862", "#1c2b4e", "#14213b", "#0b1528"] : ["#885f80", "#624f77", "#3b3d64", "#263451", "#14243d"];
    for (let l = 0; l < 5; l++) {
      let a = 0;
      ctx.fillStyle = ridge2[l];
      for (let x = 0; x < w; x += p) {
        a = 0.932 * a + (rand() - 0.5) * 0.021;
        let t = x / h * 7 + l * 3.2;
        let y = grid(h * (0.655 + l * 0.074 + a + 0.056 * Math.sin(t) + 0.031 * Math.sin(2.6 * t) + 0.012 * Math.cos(8 * t)));
        ctx.fillRect(x, y, p, h - y);
        if (rand() > 0.956) {
          let u = grid((rand() * 0.06 + 0.012) * h);
          ctx.fillRect(x, y - u, grid(u * 0.68), u * 2);
          ctx.fillRect(x + p * 2, y - u - p * 3, grid(u * 0.29), u);
          if (u > h * 0.04) {
            ctx.fillStyle = night ? "#ffd18e" : "#f6b27d";
            ctx.fillRect(x + 3 * p, y - u + p, p, 2 * p);
            ctx.fillStyle = ridge2[l];
          }
        }
      }
    }
    for (const side of [-1, 1]) {
      let x = grid(cx + h * (mobile ? 0.42 : 0.51) * side), height = grid(h * (side === 1 ? 0.26 : 0.18));
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = ridge2[2];
        ctx.fillRect(x, grid(h * 0.78) - height, grid(height * 0.34), height * 1.42);
        ctx.fillStyle = ridge2[3];
        ctx.fillRect(x + grid(height * 0.22), grid(h * 0.78) - height, grid(height * 0.16), height * 1.46);
        ctx.fillStyle = night ? "#ffe796" : "#ffcf98";
        for (let j = 0; j < 10; j++) ctx.fillRect(x + grid(rand() * height * 0.16), grid(h * 0.81 - height + rand() * height * 0.51), p, 2 * p);
        x += grid(height * 0.31);
        height = grid(height * (0.64 + 0.24 * rand()));
      }
    }
  }
  let ridge, ship;
  window.sxScene = (host, opts) => {
    const sky = document.createElement("canvas"), model = document.createElement("canvas");
    sky.setAttribute("aria-hidden", "true");
    model.setAttribute("aria-hidden", "true");
    const sc = sky.getContext("2d", { alpha: false }), mc = model.getContext("2d");
    if (!sc || !mc) return () => {
    };
    host.append(sky, model);
    let pending = 0, closed = false, version = "", drag = null;
    function paint() {
      pending = 0;
      if (closed) return;
      const rect = host.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const ratio = Math.min(1.25, 1450 / rect.width, 750 / rect.height);
      const w = Math.round(rect.width * ratio), h = Math.round(rect.height * ratio);
      const air = opts.air, night = opts.night, phone = rect.width / rect.height < 1.6;
      const cx = w * (phone ? 0.65 : air ? 0.704 : 0.736);
      const cy = h * (phone ? 0.425 : air ? 0.575 : 0.584);
      const size = air ? Math.min(h * (phone ? 0.026 : 0.039), w * (phone ? 0.024 : 0.016)) : Math.min(h * (phone ? 0.024 : 0.0345), w * (phone ? 0.024 : 0.0151));
      const next = [w, h, night, air].join(".");
      if (next !== version) {
        version = next;
        for (const c of [sky, model]) {
          c.width = w;
          c.height = h;
        }
        (air ? harbour : skyline)(sc, w, h, cx, night);
      }
      const mesh = air ? ship != null ? ship : ship = ferry() : ridge != null ? ridge : ridge = valley();
      raster(mc, mesh, w, h, cx, cy, size, opts.angle, night);
      host.dataset.rendered = air ? "harbour" : "ridge";
    }
    function request() {
      if (!pending && !closed) pending = requestAnimationFrame(paint);
    }
    const obs = window.ResizeObserver ? new ResizeObserver(request) : null;
    if (obs) obs.observe(host);
    window.addEventListener("resize", request);
    host.onpointerdown = (e) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, angle: opts.angle };
      if (host.setPointerCapture) host.setPointerCapture(e.pointerId);
    };
    host.onpointermove = (e) => {
      if (drag && drag.id === e.pointerId) {
        opts.angle = drag.angle - (e.clientX - drag.x) * 6 / host.clientWidth;
        request();
      }
    };
    host.onpointercancel = host.onpointerup = host.onlostpointercapture = () => {
      drag = null;
    };
    opts.redraw = request;
    request();
    return () => {
      closed = true;
      if (pending) cancelAnimationFrame(pending);
      if (obs) obs.disconnect();
      window.removeEventListener("resize", request);
      opts.redraw = () => {
      };
    };
  };
})();
;
"use strict";
(function() {
  const $ = (id) => document.getElementById(id);
  const panel = $("panel"), app = $("app"), wait = $("loading");
  const tv = !!window.tizen || /smart[- ]?tv|tizen|hbbtv|netcast|webos|googletv|aft\w+/i.test(navigator.userAgent);
  let touch = !tv && (navigator.maxTouchPoints > 0 || matchMedia("(pointer:coarse)").matches || "ontouchstart" in window || /iPhone|iPad|Android.*Mobile/i.test(navigator.userAgent));
  window.addEventListener("pointerdown", (e) => {
    if (!tv && e.pointerType === "touch") {
      touch = true;
      hint();
    }
  }, true);
  window.addEventListener("touchstart", () => {
    if (!tv) {
      touch = true;
      hint();
    }
  }, { capture: true, passive: true });
  let state = "home", last = "play", focus = [], selected = 0, session = null, worlds = [], dbPromise, working = false, err = "", busy = false;
  const prefs = { quality: "fast", display: "auto", map: false, inspect: true, light: false, food: true };
  try {
    const p = JSON.parse(localStorage.getItem("sx-tv-settings") || "{}");
    if (["fast", "balanced", "high"].includes(p.quality)) prefs.quality = p.quality;
    if (["auto", "direct", "safe"].includes(p.display)) prefs.display = p.display;
    for (const k of ["map", "inspect", "light", "food"]) if (typeof p[k] === "boolean") prefs[k] = p[k];
  } catch (e) {
  }
  function store() {
    try {
      localStorage.setItem("sx-tv-settings", JSON.stringify(prefs));
    } catch (e) {
    }
  }
  function db() {
    if (!dbPromise) dbPromise = new Promise((ok, bad) => {
      const r = indexedDB.open("sx.webcraft.tv.v1", 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore("worlds", { keyPath: "id" });
        r.result.createObjectStore("chunks", { keyPath: ["world", "k"] }).createIndex("world", "world");
      };
      r.onerror = r.onblocked = () => bad(Error("Storage blocked"));
      r.onsuccess = () => {
        const c = r.result;
        c.onversionchange = () => {
          c.close();
          dbPromise = null;
        };
        ok(c);
      };
    }).catch((e) => {
      dbPromise = null;
      throw e;
    });
    return dbPromise;
  }
  async function read(id) {
    const c = await db();
    return new Promise((ok, bad) => {
      const s = c.transaction(id ? "chunks" : "worlds").objectStore(id ? "chunks" : "worlds");
      const r = id ? s.index("world").getAll(id) : s.getAll();
      r.onsuccess = () => ok(r.result);
      r.onerror = () => bad(r.error);
    });
  }
  async function write(id, meta, chunks) {
    if (!meta || meta.id !== id || meta.ver !== 2 || typeof meta.name !== "string" || !meta.player || !Array.isArray(chunks) || chunks.some((c2) => typeof c2.k !== "string" || c2.k.length > 96)) throw Error("World mismatch");
    const c = await db();
    return new Promise((ok, bad) => {
      const t = c.transaction(["worlds", "chunks"], "readwrite");
      t.oncomplete = () => ok();
      t.onabort = () => bad(t.error);
      try {
        t.objectStore("worlds").put(meta);
        const s = t.objectStore("chunks");
        for (const { k, b, m, bi } of chunks) s.put({ world: id, k, b, m, bi });
      } catch (e) {
        t.abort();
        bad(e);
      }
    });
  }
  const icon = {
    play: "M6 4v16l14-8z",
    new: "M12 4v16M4 12h16",
    worlds: "M12 2l10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10",
    controls: "M8 5h8q4 0 5 6l1 6q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-6q1-6 5-6ZM8 9v5m-2.5-2.5h5M15 12h.2M18 10h.2",
    settings: "M3 6h6m4 0h8M3 18h10m4 0h4M9 4h4v4H9zM13 16h4v4h-4z",
    back: "M9 5l-7 7 7 7M2 12h20",
    info: "M12 11v6m0-10v.5M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0z",
    display: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"
  };
  const names = ["Meadow", "Cherry sunrise", "Sunset coast", "Wildlands"], vistas = ["meadow", "22", "876", ""];
  let biome = 0, mode = "creative";
  function el(tag, box, txt, id) {
    const n = document.createElement(tag);
    if (txt) n.textContent = txt;
    if (id) n.id = id;
    box.appendChild(n);
    return n;
  }
  function btn(box, id, label, action, glyph, value, cls) {
    const b = el("button", box, null, id);
    if (glyph) b.innerHTML = '<svg viewBox="0 0 24 24" fill="' + (glyph === "play" ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icon[glyph] + '"/></svg>';
    el("span", b, label);
    if (value) el("i", b, value);
    if (cls) b.className = cls;
    const pos = focus.length;
    focus.push(b);
    b.onclick = () => {
      if (!working && !session) {
        if (state === "home") last = id;
        action();
      }
    };
    b.onfocus = () => set(pos, false);
    return b;
  }
  function set(n, dom = true) {
    if (!focus.length) return;
    if (focus[selected]) focus[selected].classList.remove("active");
    selected = (n + focus.length) % focus.length;
    const b = focus[selected];
    b.classList.add("active");
    if (dom) {
      try {
        b.focus({ preventScroll: true });
      } catch (e) {
        b.focus();
      }
    }
    const c = b.parentElement;
    if (c.className === "menu") {
      if (b.offsetTop - c.offsetTop < c.scrollTop + 5) c.scrollTop = b.offsetTop - c.offsetTop - 8;
      if (b.offsetTop + b.offsetHeight - c.offsetTop > c.scrollTop + c.clientHeight - 5) c.scrollTop = b.offsetTop + b.offsetHeight - c.offsetTop - c.clientHeight + 10;
    }
  }
  const javaEntry = location.protocol === "https:" || location.protocol === "http:";
  function goJava(check) {
    if (navigator.onLine === false) {
      const box = page("offline", "You’re offline", "Connect to the internet to open Java or run the device check.", "Singularity X");
      btn(box, "retryJava", "Try again", () => goJava(check), "play", "", "primary");
      backBtn(box, () => portal());
      pick();
      return;
    }
    location.assign(check ? "https://singularityx.pages.dev/#java-check" : "https://singularityx.pages.dev/#mobile");
  }
  let releaseScene = null;
  const scene = { angle: 0.51, air: false, night: false, redraw: () => {
  } };
  try {
    scene.air = localStorage.getItem("sx.studio.view.home") === "ferry";
    scene.night = localStorage.getItem("sx.studio.time") === "night";
  } catch (e) {
  }
  Object.assign(icon, {
    home: "M3 10l9-8 9 8v11h-6v-8H9v8H3z",
    discover: "M12 2l5 3v6l-5 3-5-3V5zM7 5l5 3 5-3M12 8v6M7 10l-5 3v6l5 3 5-3 5 3 5-3v-6l-5-3M2 13l5 3 5-3 5 3 5-3M7 16v6m5-9v6m5-3v6",
    check: "M2 3h20v14H2zM12 17v4m-5 0h10M8 10l3 3 5-6",
    moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
    turn: "M3 8a9 9 0 1 1 0 8M3 3v6h6",
    help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6C12 12.5 12 13 12 14m0 3v.1",
    account: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0",
    layers: "M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"
  });
  function applyScene(kind) {
    if (kind === "turn") scene.angle += Math.PI / 4;
    if (kind === "time") scene.night = !scene.night;
    if (kind === "switch") {
      scene.air = !scene.air;
      scene.angle = 0.51;
    }
    try {
      localStorage.setItem("sx.studio.view.home", scene.air ? "ferry" : "ridge");
      localStorage.setItem("sx.studio.time", scene.night ? "night" : "day");
    } catch (e) {
    }
    if ($("sceneSwitch")) {
      $("sceneSwitch").querySelector("span").textContent = scene.air ? "Sky Harbour" : "Blossom Ridge";
      $("timeSwitch").setAttribute("aria-label", scene.night ? "Switch to daylight" : "Switch to night");
      $("timeSwitch").querySelector("path").setAttribute("d", icon[scene.night ? "sun" : "moon"]);
    }
    scene.redraw();
  }
  function portal(f) {
    if (!javaEntry) {
      refresh();
      return;
    }
    const box = page("portal", "", "", "");
    panel.querySelector("h1").remove();
    box.id = "desktop";
    const nav = el("nav", box, null, "directRail");
    nav.setAttribute("aria-label", "Main");
    const mark = el("div", nav, null, "directMark");
    mark.innerHTML = '<svg viewBox="0 0 44 34" aria-hidden="true"><path fill="#c6a9ff" d="M0 1h13l9 11L31 1h13L30 17l14 16H31L22 22l-9 11H0l14-16z"/><circle cx="22" cy="17" r="4" fill="#12151a"/></svg>SX Direct';
    const main = el("section", box, null, "directMain");
    const head = el("div", main, null, "directHead");
    el("strong", head, "Home");
    const h = el("div", head, null, "directStatus");
    el("span", h, tv ? "TV browser" : touch ? "Mobile browser" : "Web browser");
    el("span", h, "Java preview");
    const hero = el("section", main, null, "directHero");
    const art = el("div", hero, null, "ridge");
    const intro = el("div", hero, null, "directIntro");
    el("small", intro, "For Minecraft Java Edition");
    const title2 = el("h1", intro, "Singularity ");
    el("span", title2, "X");
    const version = el("div", intro, null, "directVersion");
    el("i", version);
    el("span", version, "Browser Java");
    el("b", version, "/");
    el("span", version, "1.21.11");
    const row = el("div", intro, null, "directRow");
    btn(row, "java", "Play Java", () => goJava(false), "play", "", "primary");
    btn(row, "javaHelp", "", guide, "help").setAttribute("aria-label", "How to play");
    const tools = el("div", hero, null, "directTools");
    btn(tools, "turnScene", "Rotate", () => applyScene("turn"), "turn");
    btn(tools, "timeSwitch", "", () => applyScene("time"), "moon");
    btn(tools, "sceneSwitch", "", () => applyScene("switch"), "worlds").setAttribute("aria-label", "Switch 3D scene");
    const lower = el("div", main, null, "quickLine");
    el("h2", lower, "Quick switch");
    el("span", lower, "Minecraft 1.21.11  ·  Java 21");
    const cards = el("div", main, null, "quickCards");
    for (const [id, label, fn, tag] of [
      ["checkJava", "Check device", () => goJava(true), "Java test"],
      ["modList", "Fabric mods", browserMods, "6 available"],
      ["signHelp", "Sign-in help", loginHelp, "Microsoft"],
      ["webcraft", "WebCraft", () => refresh(), "Separate game"]
    ]) {
      const card = btn(cards, id, label, fn);
      card.insertBefore(el("small", card, tag), card.firstChild);
    }
    el("div", main, "Unofficial Minecraft launcher. Not approved by or associated with Mojang or Microsoft.", "directLegal");
    const foot = el("div", main, null, "directFoot");
    el("span", foot, "Java opens on singularityx.pages.dev");
    el("span", foot, touch ? "Tap to select" : "Arrows to move  ·  OK to select");
    btn(nav, "railHome", "Home", () => pick("java"), "home").setAttribute("aria-current", "page");
    btn(nav, "railMods", "Discover", browserMods, "discover");
    btn(nav, "railCheck", "Device check", () => goJava(true), "check");
    el("hr", nav);
    btn(nav, "looks", "Appearance", appearance, "settings");
    btn(nav, "railHelp", "Guide", guide, "help");
    const pc = el("div", nav, null, "directInfo");
    el("strong", pc, "Browser edition");
    el("span", pc, "PC profiles stay on Windows.");
    btn(nav, "accountHelp", "Sign-in help", loginHelp, "account");
    applyScene("");
    try {
      releaseScene = window.sxScene(art, scene);
    } catch (e) {
    }
    pick(f || "java");
  }
  function directMove(key) {
    const buttons = focus.filter((n) => n.getClientRects().length);
    const here = focus[selected];
    if (!buttons.includes(here)) {
      pick("java");
      return true;
    }
    const rail = here.closest("nav"), up = key === "Up" || key === "Down", forward = key === "Right" || key === "Down";
    if (rail) {
      const railItems = buttons.filter((n) => n.closest("nav"));
      if (up) pick(railItems[(railItems.indexOf(here) + (forward ? 1 : railItems.length - 1)) % railItems.length].id);
      else if (forward) pick("java");
      return true;
    }
    const groups = [["java", "javaHelp", "turnScene", "timeSwitch", "sceneSwitch"], ["checkJava", "modList", "signHelp", "webcraft"]];
    const group = groups.findIndex((row) => row.includes(here.id));
    if (group < 0) {
      pick("java");
      return true;
    }
    const i = groups[group].indexOf(here.id);
    if (up) {
      if (innerWidth <= 700 && group === 1 && i < 2 === forward) pick(groups[1][i + (forward ? 2 : -2)]);
      else if (forward && group === 0) pick(groups[1][Math.min(3, i)]);
      else if (!forward && group === 1) pick(groups[0][i === 0 ? 0 : i === 1 ? 1 : i + 1]);
    } else {
      const dest = groups[group][i + (forward ? 1 : -1)];
      if (dest) pick(dest);
      else if (!forward && $("railHome").offsetWidth) pick(group === 0 ? "railHome" : "railCheck");
    }
    return true;
  }
  function appearance() {
    const box = page("appearance", "Appearance", "Use Rotate or drag the scene on Home. The changes stay on this device.", "SX Direct");
    btn(box, "switchLook", "Landscape", () => {
      applyScene("switch");
      portal("sceneSwitch");
    }, "worlds", scene.air ? "Blossom Ridge" : "Sky Harbour");
    btn(box, "switchTime", "Lighting", () => {
      applyScene("time");
      portal("timeSwitch");
    }, scene.night ? "sun" : "moon", scene.night ? "Day" : "Night");
    btn(box, "resetLook", "Reset angle", () => {
      scene.angle = 0.51;
      portal("turnScene");
    }, "turn");
    backBtn(box, () => portal("looks"));
    pick();
  }
  function browserMods() {
    const box = page("discover", "Fabric mods", "The browser offers six mods for Java 1.21.11. Select them in the Java launcher under Vanilla · Choose mods.", "Discover");
    btn(box, "chooseMods", "Open Java launcher", () => goJava(false), "play", "", "primary");
    for (const [name, desc] of [["Fabric API", "Mod libraries"], ["Lithium", "Game performance"], ["FerriteCore", "Memory usage"], ["AppleSkin", "Food details"], ["Jade", "Block information"], ["EntityCulling", "Rendering"]]) {
      const item = el("div", box, null);
      item.className = "modEntry";
      el("strong", item, name);
      el("span", item, desc);
    }
    backBtn(box, () => portal("modList"));
    pick();
  }
  function loginHelp() {
    const box = page("loginHelp", "Sign-in help", "A device check tests Java and graphics. It does not sign you in.", "SX Direct");
    for (const [title2, detail] of [
      ["Microsoft sign-in", "Use the same tab and a Microsoft account that owns Minecraft Java Edition."],
      ["Access denied (403)", "The browser service could not complete sign-in. Check which service SX names in the error. A working PC sign-in can still use a different connection."],
      ["Your PC profile", "SX Direct on Windows runs Eclipse 1.21.1. The browser has separate worlds and mod choices."]
    ]) {
      const line = el("p", box);
      el("strong", line, title2);
      el("span", line, detail);
    }
    btn(box, "trySignIn", "Open Java launcher", () => goJava(false), "account", "", "primary");
    backBtn(box, () => portal("signHelp"));
    pick();
  }
  function guide() {
    const box = page("guide", "Play Java", "Use a Microsoft account that owns Minecraft Java Edition.", "Singularity X");
    for (const [k, v] of [
      ["1   Check device", "Run the test on this device. Java needs WebGL 2, storage and an internet connection."],
      ["2   Choose mods", "Select Vanilla · Choose mods. Save your Fabric profile before signing in. The browser has six mod choices. PC saves and mod lists stay separate."],
      ["3   Start Java", "Sign in through Microsoft and select Start Java 1.21.11. Use a gamepad or keyboard and mouse for play. TV compatibility varies."]
    ]) {
      const line = el("p", box);
      el("strong", line, k);
      el("span", line, v);
    }
    btn(box, "test", "Check device", () => goJava(true), "display", "", "primary");
    backBtn(box, () => portal("javaHelp"));
    pick();
  }
  function page(key, head, desc, eyebrow) {
    if (releaseScene) {
      releaseScene();
      releaseScene = null;
    }
    document.body.classList.toggle("direct", key === "portal");
    state = key;
    focus = [];
    selected = 0;
    panel.textContent = "";
    panel.className = key;
    const isJava = ["portal", "guide", "offline"].includes(state);
    document.body.classList.toggle("java", isJava);
    document.body.classList.toggle("sub", state !== "home" && state !== "portal");
    $("place").textContent = isJava ? "Eclipse" : "Cherry Highlands";
    $("device").textContent = tv ? "TV edition" : touch ? "Touch controls" : isJava ? "Browser edition" : "Local play";
    if (eyebrow) el("small", panel, eyebrow);
    el(key === "home" || key === "portal" ? "h1" : "h2", panel, head);
    if (desc) el("p", panel, desc);
    const box = el("div", panel);
    if (key === "home" || key === "portal") box.id = "home";
    else box.className = "menu";
    return box;
  }
  function pick(id) {
    set(Math.max(0, focus.findIndex((b) => b.id === id)));
  }
  function backBtn(box, fn = home) {
    btn(box, "back", "Back", () => fn(), "back", "", "back");
  }
  function title(w) {
    return String(w.name).slice(0, 26);
  }
  function home() {
    if (err) {
      const m = page("notice", "Can’t open WebCraft", err, "Device check");
      btn(m, "retry", "Check again", () => refresh(), "play", "", "primary");
      btn(m, "info", "How to play", controls, "controls");
      if (javaEntry) backBtn(m, () => portal());
      pick();
      return;
    }
    const first = worlds[0], box = page("home", "WebCraft", "Single player · Worlds stay on this device", "");
    btn(box, "play", first ? "Continue" : "Play now", () => first ? launch(first) : create(0, "creative"), "play", first ? title(first) : "Meadow", "primary");
    const links = el("div", box, null, "links");
    btn(links, "worlds", "Worlds", list, "worlds", worlds.length ? String(worlds.length) : "");
    btn(links, "new", "New world", newWorld, "new");
    const minor = el("div", box, null, "minor");
    btn(minor, "controls", "Controls", controls, "controls");
    btn(minor, "settings", "Settings", settings, "settings");
    if (javaEntry) btn(minor, "toLauncher", "Launcher", () => portal("webcraft"), "back");
    else if (!tv && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) btn(minor, "display", "Full screen", fullscreen, "display");
    pick(last);
  }
  function fullscreen() {
    const root = document.documentElement;
    const p = document.fullscreenElement || document.webkitFullscreenElement ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    if (p && p.catch) p.catch(() => {
    });
  }
  function list() {
    const b = page("worlds", "Your worlds", worlds.length ? "Clearing this browser’s site data removes these saves." : "Your first world will appear here after you play.", "WebCraft");
    for (const w of worlds) btn(b, "w" + w.id, title(w), () => launch(w), "worlds", new Date(w.lastPlayed).toLocaleDateString());
    btn(b, "newWorld", "New world", newWorld, "new", "", "primary");
    backBtn(b);
    pick();
  }
  function create(i, m) {
    const base = names[i], count = worlds.filter((w) => w.name === base || w.name.indexOf(base + " ") === 0).length;
    launch({ name: base + (count ? " " + (count + 1) : ""), id: "tv-" + Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(16)).join(""), mode: m, vista: vistas[i], seed: i === 3 ? crypto.getRandomValues(new Int32Array(1))[0] : i === 2 ? 876 : 22 });
  }
  function newWorld(f) {
    const b = page("new", "New world", mode === "creative" ? "Unlimited blocks. Build and fly at your own pace." : "Gather supplies, craft tools and find shelter before dark.", "WebCraft");
    btn(b, "landscape", "Landscape", () => {
      biome = (biome + 1) % 4;
      newWorld("landscape");
    }, null, names[biome] + "  ›");
    btn(b, "mode", "Mode", () => {
      mode = mode === "creative" ? "survival" : "creative";
      newWorld("mode");
    }, null, mode === "creative" ? "Creative  ›" : "Survival  ›");
    btn(b, "create", "Create & play", () => create(biome, mode), "play", "", "primary");
    backBtn(b);
    pick(f);
  }
  function settings(f) {
    const b = page("settings", "Settings", "These features are built into WebCraft. Java mods and multiplayer servers need the Java app.", "WebCraft");
    const labels = { fast: tv ? "TV performance" : "Performance", balanced: "Balanced", high: "Sunlit" };
    btn(b, "quality", "Graphics", () => {
      prefs.quality = { fast: "balanced", balanced: "high", high: "fast" }[prefs.quality];
      store();
      settings("quality");
    }, null, labels[prefs.quality] + "  ›");
    for (const [k, l] of [["map", "Minimap"], ["inspect", "Block names"], ["light", "Torch lighting"], ["food", "Food details"]])
      btn(b, k, l, () => {
        prefs[k] = !prefs[k];
        store();
        settings(k);
      }, null, prefs[k] ? "On" : "Off");
    btn(b, "output", "Display", () => {
      prefs.display = { auto: "safe", safe: "direct", direct: "auto" }[prefs.display];
      store();
      settings("output");
    }, null, { auto: "Automatic", safe: "Compatibility", direct: "Direct" }[prefs.display] + "  ›");
    btn(b, "about", "About WebCraft", about, "info");
    backBtn(b);
    pick(f);
  }
  function about() {
    const b = page("help", "About WebCraft", "An independent, single-player sandbox by TomEageer, adapted for Singularity X. It uses Three.js and VoxeLibre artwork.", "Singularity X");
    el("p", b, "Your saves stay in this browser. You can play without a computer or a Microsoft account. This is separate from Minecraft Java Edition.");
    btn(b, "credits", "Credits & licenses", credits, "info");
    backBtn(b, () => settings("about"));
    pick();
  }
  function credits() {
    const b = page("credits", "Credits & licenses", "Use the arrows to read. Press Back to return.");
    backBtn(b, about);
    pick();
    for (const url of ["webcraft-licence.txt", "wc-artwork.txt"]) fetch(url).then((r) => r.text()).then((s) => {
      const t = el("p", b, s);
      t.style.whiteSpace = "pre-wrap";
      t.style.overflowWrap = "anywhere";
    }).catch(() => el("p", b, "See " + url + " in the app folder."));
  }
  function controls() {
    const b = page("help", "Controls", "", "WebCraft");
    for (const [k, v] of [
      ["TV remote", "Use ↑ ↓ to walk and ← → to turn. Press OK to switch between Walk, Look and Build. In Build, use ↑ to place, ↓ to mine and ← → to select blocks."],
      ["Menu", "Hold OK or press Back to pause, fly or save. If your TV uses a pointer, click the controls on screen."],
      ["Gamepad", "Left stick moves, right stick looks. A jumps, B descends, Y opens the bag and Menu pauses. Triggers build and mine. Bumpers change slots."],
      ["Touch & keyboard", "Turn your phone sideways. Use the left stick and drag to look. On a keyboard use WASD, Space, E and Esc."]
    ]) {
      const p = el("p", b);
      el("strong", p, k + "  ");
      p.appendChild(document.createTextNode(v));
    }
    backBtn(b);
    pick();
  }
  function back() {
    if (state === "portal") {
      if (selected !== 0) {
        set(0);
        return true;
      }
      return false;
    }
    if (state === "discover" || state === "loginHelp" || state === "appearance") {
      portal(state === "discover" ? "modList" : state === "loginHelp" ? "signHelp" : "looks");
      return true;
    }
    if (state === "guide" || state === "offline") {
      portal("javaHelp");
      return true;
    }
    if ((state === "home" || state === "notice") && javaEntry) {
      portal("webcraft");
      return true;
    }
    if (state === "home" || state === "notice") {
      if (window.tizen) {
        try {
          tizen.application.getCurrentApplication().exit();
        } catch (e) {
        }
      }
      return false;
    }
    if (state === "credits") about();
    else if (state === "help" && $("credits")) settings("about");
    else home();
    return true;
  }
  function navigate(key) {
    if (session) {
      if (wait.hidden) {
        if (session.port) session.port.postMessage({ input: key, down: true });
        return true;
      }
      if (key === "Back" || key === "OK") $("cancel").click();
      return true;
    }
    if (working) return true;
    if (key === "Back") return back();
    if (state === "credits" && key !== "OK") {
      const m = panel.querySelector(".menu");
      m.scrollTop += m.clientHeight * 0.65 * (key === "Up" || key === "Left" ? -1 : 1);
      return true;
    }
    if (key === "OK") {
      if (focus[selected]) focus[selected].click();
      return true;
    }
    if (state === "portal") return directMove(key);
    let n = selected;
    if (key === "Up" || key === "Down") {
      if (state === "home") {
        const rows = [[0], [1, 2], focus.length === 6 ? [3, 4, 5] : [3, 4]], r = n === 0 ? 0 : n <= 2 ? 1 : 2;
        const dest = rows[(r + (key === "Up" ? 2 : 1)) % 3];
        n = dest[Math.min(dest.length - 1, rows[r].indexOf(n))];
      } else n += key === "Up" ? -1 : 1;
    } else n += key === "Left" ? -1 : 1;
    set(n);
    return true;
  }
  const keys = { 37: "Left", 38: "Up", 39: "Right", 40: "Down", 13: "OK", 32: "OK", 8: "Back", 27: "Back", 10009: "Back", 461: "Back", 10252: "Back" };
  for (const type of ["keydown", "keyup"]) addEventListener(type, (e) => {
    const k = keys[e.keyCode] || { ArrowLeft: "Left", ArrowRight: "Right", ArrowDown: "Down", ArrowUp: "Up", Enter: "OK", Escape: "Back", BrowserBack: "Back", GoBack: "Back", Select: "OK" }[e.key];
    if (!k || e.altKey || e.ctrlKey || e.metaKey) return;
    if (type === "keyup") {
      if (session && session.port) session.port.postMessage({ input: k, down: false });
      return;
    }
    if (e.repeat && (k === "OK" || k === "Back") || navigate(k)) e.preventDefault();
  });
  try {
    if (window.tizen) tizen.tvinputdevice.registerKey("MediaPlayPause");
  } catch (e) {
  }
  let previous = [];
  function pads() {
    let pad;
    try {
      pad = Array.from(navigator.getGamepads() || []).find((p) => p && p.mapping === "standard");
    } catch (e) {
    }
    if (pad) {
      const k = [pad.buttons[0].pressed, pad.buttons[1].pressed, pad.buttons[12].pressed || pad.axes[1] < -0.6, pad.buttons[13].pressed || pad.axes[1] > 0.6, pad.buttons[14].pressed || pad.axes[0] < -0.6, pad.buttons[15].pressed || pad.axes[0] > 0.6];
      if (!session) k.forEach((v, i) => {
        if (v && !previous[i]) navigate(["OK", "Back", "Up", "Down", "Left", "Right"][i]);
      });
      previous = k;
    } else previous = [];
    setTimeout(pads, session ? 250 : 60);
  }
  function clock() {
    const t = /* @__PURE__ */ new Date();
    $("time").textContent = t.getHours() + ":" + ("0" + t.getMinutes()).slice(-2);
  }
  function hint() {
    $("device").textContent = tv ? "TV edition" : touch ? "Touch controls" : "Local play";
    $("hint").innerHTML = touch ? "Play in landscape for touch controls" : "<kbd>↑ ↓ ← →</kbd> Move <kbd>OK</kbd> Select <kbd>Back</kbd> Return";
  }
  async function refresh(reason) {
    if (busy) return;
    busy = true;
    working = true;
    err = reason || "";
    try {
      worlds = (await read()).filter((w) => w.ver === 2 && w.player).sort((a, b) => b.lastPlayed - a.lastPlayed);
    } catch (e) {
      err = "Worlds need local storage. Allow site data in your browser and open SX in a regular tab.";
    }
    working = false;
    busy = false;
    home();
  }
  async function launch(w) {
    if (working || session) return;
    working = true;
    try {
      const c = document.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) throw Error("WebGL");
      const ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    } catch (e) {
      working = false;
      err = "This browser cannot start WebGL. Try updating your TV software or use a device with WebGL enabled.";
      home();
      return;
    }
    const play = async (lock) => {
      if (lock === null) {
        working = false;
        err = "A world is open in another tab. Save and exit there before continuing.";
        home();
        return;
      }
      const safari = /AppleWebKit/i.test(navigator.userAgent) && !/Chrome|Chromium|Tizen|SamsungBrowser/i.test(navigator.userAgent);
      const compat = prefs.display === "safe" || prefs.display === "auto" && touch && safari;
      const cfg = {
        compat,
        id: w.id,
        name: w.name,
        vista: w.vista,
        mode: w.mode,
        seed: w.seed,
        graphics: prefs.quality,
        style: prefs.quality === "high" ? "sunlit" : "classic",
        tv,
        touch,
        modProfile: { ids: ["gvQqBUqZ", "uXXizFIs", "NNAgCjsB", "AANobbMI", "5ZwdcRci", "5CTSrY8X", "OsnvQwPM"].concat([prefs.map && "1bokaNcj", prefs.inspect && "nvQzSEkH", prefs.light && "yBW8D80W", prefs.food && "EsAfCjCV"].filter(Boolean)) }
      };
      if (w.player) {
        cfg.meta = w;
        cfg.resume = true;
        cfg.chunks = await read(w.id);
      }
      return start(cfg);
    };
    try {
      if (navigator.locks) await navigator.locks.request("sx.tv.session", { ifAvailable: true }, play);
      else await play(true);
    } catch (e) {
      working = false;
      err = "Could not read the world. Check the available storage and try again.";
      home();
    }
  }
  async function cachedGame() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller || !("srcdoc" in HTMLIFrameElement.prototype)) return;
    const files = ["game.html", "wc-play.css", "game.css", "wc-three.js", "wc-textures.js", "game.js"];
    const parts = await Promise.all(files.map(async (file) => {
      const response = await fetch("./" + file, { credentials: "omit" });
      if (!response.ok) throw Error("Missing local game resource");
      return response.text();
    }));
    let src = parts[0];
    for (let i = 1; i < files.length; i++) {
      const css = i < 3, tag = css ? '<link rel="stylesheet" href="' + files[i] + (i === 1 ? "?v=sxwc6" : "") + '">' : '<script src="' + files[i] + '"><\/script>';
      if (src.indexOf(tag) < 0) throw Error("Game files changed");
      src = src.replace(tag, () => css ? "<style>" + parts[i] + "</style>" : "<script>" + parts[i] + "<\/script>");
    }
    return src;
  }
  function start(cfg) {
    return new Promise((resolve) => {
      const frame = document.createElement("iframe"), id = cfg.id, job = { frame };
      session = job;
      frame.setAttribute("sandbox", "allow-scripts allow-pointer-lock");
      frame.allow = "fullscreen; gamepad";
      frame.title = "WebCraft";
      $("land").textContent = cfg.name;
      $("stage").textContent = cfg.resume ? "Opening saved terrain…" : "Building your world…";
      app.hidden = true;
      wait.hidden = false;
      $("cancel").focus();
      let queue = Promise.resolve(), timer = setTimeout(() => {
        $("stage").textContent = "Still loading. If this continues, cancel and retry.";
      }, 25e3);
      function close(reason) {
        if (session !== job) return;
        clearTimeout(timer);
        removeEventListener("message", ready);
        if (job.port) job.port.close();
        frame.remove();
        session = null;
        wait.hidden = true;
        app.hidden = false;
        $("cancel").onclick = null;
        last = "play";
        queue.then(() => {
          resolve();
          refresh(reason);
        });
      }
      $("cancel").onclick = () => close();
      function ready(e) {
        if (session !== job || e.source !== frame.contentWindow || e.origin !== "null" || e.data !== "sx-wc-ready" || job.port) return;
        const ch = new MessageChannel(), port = job.port = ch.port1;
        port.onmessage = ({ data: d }) => {
          if (session !== job || !d) return;
          if (d.type === "started") {
            wait.hidden = true;
            clearTimeout(timer);
            frame.focus();
          }
          if (d.type === "error") close("WebCraft could not start. Check graphics support and free space, then try again.");
          if (d.type === "exit") close();
          if (d.type === "store" && Number.isSafeInteger(d.seq)) {
            queue = queue.then(() => write(id, d.meta, d.chunks)).then(() => port.postMessage({ seq: d.seq, ok: true }), () => port.postMessage({ seq: d.seq, ok: false }));
          }
        };
        $("stage").textContent = "Preparing terrain…";
        frame.contentWindow.postMessage({ kind: "sx-wc-init", pick: cfg }, "*", [ch.port2]);
        delete cfg.meta;
        delete cfg.chunks;
      }
      addEventListener("message", ready);
      frame.onerror = () => close("Game files could not load. Check your connection and try again.");
      (async () => {
        let local;
        try {
          local = await cachedGame();
        } catch (e) {
        }
        if (session !== job) return;
        if (local) frame.srcdoc = local;
        else frame.src = "game.html";
        document.body.appendChild(frame);
      })();
    });
  }
  hint();
  clock();
  setInterval(clock, 1e4);
  pads();
  portal();
  if (location.protocol === "https:" && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {
  });
})();
