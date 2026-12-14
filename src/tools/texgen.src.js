/* Generador original de texturas (no entra en el bundle).
   Se usó para crear tex/*.webp; para regenerarlas, pegarlo en core.js y exportar. */
/* ================= procedural planet textures ================= */
const TEX = {};
function vnoise(r) {
  const G = 64, g = []; for (let i = 0; i < G * G; i++) g.push(r());
  const at = (x, y) => g[((y % G + G) % G) * G + ((x % G + G) % G)];
  const sm = t => t * t * (3 - 2 * t);
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi); return lerp(lerp(at(xi, yi), at(xi + 1, yi), xf), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), xf), yf); };
}
function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
function ramp(cols, t) { t = clamp(t, 0, .9999) * (cols.length - 1); const i = Math.floor(t); return mix(cols[i], cols[i + 1], t - i); }
const TEXV = "galaxia-arian:tex2";
try { Object.assign(TEX, JSON.parse(localStorage.getItem(TEXV) || "{}")); } catch (e) { }
let texSaveT = 0;
const TEXHI = {};
function clouds(pid) {
  const key = pid + "@cl"; if (TEXHI[key]) return TEXHI[key];
  const k = LOOK[pid].kind; if (!["terran", "ocean", "forest", "swamp", "ice", "lava", "gas"].includes(k)) return null;
  const W = 256, H = 128, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), img = g.createImageData(W, H), n = vnoise(rng(hash(pid + "cl")));
  const fbm = (u, v) => { let a = 0, amp = .5, fr = 2.2; for (let o = 0; o < 5; o++) { const ang = u * Math.PI * 2, R = fr * 1.6; a += amp * n(Math.cos(ang) * R + 20, Math.sin(ang) * R + 20 + v * fr * 3.4); amp *= .5; fr *= 2; } return a; };
  const tint = k === "lava" ? [40, 20, 20] : k === "gas" ? [255, 235, 225] : [255, 255, 255], thr = k === "gas" ? .58 : k === "lava" ? .56 : .5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H, c = fbm(x / W, v * (k === "gas" ? .4 : 1)), a = clamp((c - thr) * 3.4, 0, 1) * (1 - Math.pow(Math.abs(v - .5) * 2, 6));
    const i = (y * W + x) * 4; img.data[i] = tint[0]; img.data[i + 1] = tint[1]; img.data[i + 2] = tint[2]; img.data[i + 3] = a * 235;
  }
  g.putImageData(img, 0, 0); return TEXHI[key] = cv.toDataURL("image/png");
}
function texture(pid, hi) {
  if (hi) { if (TEXHI[pid]) return TEXHI[pid]; } else if (TEX[pid]) return TEX[pid];
  if (!hi) { clearTimeout(texSaveT); texSaveT = setTimeout(() => { try { localStorage.setItem(TEXV, JSON.stringify(TEX)); } catch (e) { } }, 2000); }
  const L = LOOK[pid], W = hi ? 512 : 256, H = W / 2, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const cx = cv.getContext("2d"), img = cx.createImageData(W, H), r = rng(hash(pid)), n = vnoise(r), n2 = vnoise(r);
  const C = L.c.map(hex2rgb);
  // tileable horizontally: sample on a cylinder
  const fbm = (u, v, oct, f) => { if (hi) oct += 1; let a = 0, amp = .5, fr = f; for (let o = 0; o < oct; o++) { const ang = u * Math.PI * 2, R = fr * 1.6; a += amp * n(Math.cos(ang) * R + 32, Math.sin(ang) * R + 32 + v * fr * 3.2); amp *= .5; fr *= 2; } return a; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, lat = Math.abs(v - .5) * 2; let col;
    const e = fbm(u, v, 5, 1.6);
    switch (L.kind) {
      case "terran": {
        const land = e > .52; col = land ? ramp([C[1], C[2]], (e - .52) * 3) : ramp([C[0], mix(C[0], [255, 255, 255], .25)], e * 1.4);
        const cl = fbm(u + .3, v * 1.3, 4, 2.4); if (cl > .55) col = mix(col, C[3], clamp((cl - .55) * 3.2, 0, .85));
        if (lat > .86) col = mix(col, [250, 255, 255], (lat - .86) * 7);
        break;
      }
      case "city": {
        const q = hi ? 2 : 1, xx = x / q, yy = y / q, blk = (Math.floor(xx / 3) * 7 + Math.floor(yy / 3) * 13) % 5 === 0;
        col = ramp([C[0], C[1]], e); const lights = n2(xx * .9, yy * .9) > .62 || (blk && e > .45);
        if (lights) col = mix(col, C[2], .55 + r() * .4); if (r() > .985) col = C[3];
        break;
      }
      case "desert": { const b = Math.sin(v * 24 + e * 6) * .5 + .5; col = ramp([C[0], C[1], C[2], C[3]], e * .7 + b * .3); break; }
      case "forest": { col = ramp([C[0], C[1], C[2]], e * 1.15); const cl = fbm(u + .5, v, 4, 2.2); if (cl > .6) col = mix(col, C[3], (cl - .6) * 2.2); break; }
      case "ocean": { col = ramp([C[0], C[1], C[2]], e); if (e > .64) col = mix([60, 90, 70], [120, 130, 110], (e - .64) * 4); const cl = fbm(u + .2, v, 4, 2.6); if (cl > .56) col = mix(col, C[3], clamp((cl - .56) * 2.8, 0, .8)); break; }
      case "swamp": { col = ramp([C[0], C[1], C[2]], e * 1.1); const w = n2(x * .3, y * .3); if (w > .66) col = mix(col, [40, 60, 60], .6); const cl = fbm(u + .3, v, 4, 2.4); if (cl > .5) col = mix(col, C[3], clamp((cl - .5) * 2, 0, .75)); break; }
      case "lava": { col = ramp([C[0], C[1]], e); const cr = Math.abs(fbm(u, v, 4, 2.2) - .5); if (cr < .05) col = mix(C[3], C[2], cr * 20); else if (cr < .09) col = mix(col, C[2], (.09 - cr) * 14); break; }
      case "ice": { col = ramp([C[0], C[1], C[2], C[3]], e * 1.1); const cr = Math.abs(fbm(u + .4, v, 3, 3) - .5); if (cr < .03) col = mix(col, [140, 180, 220], .6); break; }
      case "gas": { const b = Math.sin(v * 30 + fbm(u, v, 3, 1.4) * 5) * .5 + .5; col = ramp([C[3], C[0], C[1], C[2]], b * .8 + e * .2); break; }
      case "moon": { col = ramp([C[0], C[1], C[2]], e); const cr = n2(x * .25, y * .25); if (cr > .72) col = mix(col, C[0], .5); if (cr > .78) col = mix(col, C[3], .3); break; }
      case "void": { const sw = Math.sin(u * 12 + v * 8 + e * 9) * .5 + .5; col = ramp([C[0], C[1], C[2]], sw * .7 + e * .3); if (r() > .995) col = C[3]; break; }
    }
    const i = (y * W + x) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  const url = cv.toDataURL("image/jpeg", hi ? .9 : .86);
  return hi ? (TEXHI[pid] = url) : (TEX[pid] = url);
}
