/* ================= MÓVIL: la galaxia en tus manos =================
   - Inclinar el móvil mueve la galaxia por capas: el fondo de estrellas, el planeta de cine y el holocrón
     (en iPhone pide permiso al pulsar «Desbloquear» o el primer botón).
   - Deslizar el dedo a izquierda o derecha cambia de sección, con la misma transición de las pestañas.
   - En una carta abierta, deslizar pasa a la anterior o a la siguiente.
   - Vibración muy corta al tocar, al desbloquear y al saltar (solo Android; respeta «Silenciar efectos»).
   - Polvo de estrellas que cae hacia donde inclinas el móvil y destello al tocar.
   Solo en pantallas táctiles. Se apaga con «Reducir las animaciones» o con prefers-reduced-motion. */
(() => {
  if (!matchMedia("(hover: none) and (pointer: coarse)").matches) return;
  const root = document.documentElement;

  /* ---------- inclinación ----------
     Se usa la dirección de la gravedad (calculada con beta y gamma), no los ángulos sueltos:
     así no hay saltos cuando el móvil está casi de pie ni al girarlo en horizontal.
     El centro es la postura en la que se sostiene y solo se reajusta muy despacio (unos 10 s). */
  let tx = 0, ty = 0, x = 0, y = 0, bx = null, by = null, raf = 0, last = 0, tiltOn = false;
  const R = Math.PI / 180;
  const soft = v => { const a = Math.abs(v), d = .06; return a < d ? 0 : Math.sign(v) * Math.min(1, (a - d) / (1 - d)); }; // zona muerta: el pulso no mueve nada
  // las variables van solo en las piezas que se mueven: ponerlas en <html> recalculaba los estilos de toda la página en cada fotograma
  const MOVING = ".map>canvas:first-child, .view-bg, .pv-amb canvas, .pv-cine, .gate-lock, .lcard, .pcard, .mission, .enc-card, .shop-card, .scene-fig, .phead-art, .droid-fab";
  const paint = () => { const sx = x.toFixed(3), sy = y.toFixed(3);
    for (const el of document.querySelectorAll(MOVING)) { el.style.setProperty("--tx", sx); el.style.setProperty("--ty", sy); } };
  setInterval(() => { if (tiltOn && !raf && !document.hidden) paint(); }, 700); // piezas que aparecen al cambiar de sección
  const step = t => {
    const k = 1 - Math.exp(-(last ? Math.min(64, t - last) : 16) / 140); last = t; // suavizado igual a 60 o 120 Hz
    x += (tx - x) * k; y += (ty - y) * k;
    paint();
    if (Math.abs(tx - x) + Math.abs(ty - y) > .003) raf = requestAnimationFrame(step); else { raf = 0; last = 0; }
  };
  const onTilt = e => {
    if (e.beta == null || e.gamma == null || document.hidden) return;
    if (reduced()) { tx = ty = 0; } else {
      const b = e.beta * R, g = e.gamma * R;
      let gx = Math.sin(g) * Math.cos(b), gy = Math.sin(b); // gravedad en el plano de la pantalla
      const a = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * R; // móvil en horizontal
      const sx = gx * Math.cos(a) + gy * Math.sin(a), sy = gy * Math.cos(a) - gx * Math.sin(a);
      if (bx == null) { bx = sx; by = sy; } else { bx += (sx - bx) * .0015; by += (sy - by) * .0015; }
      tx = soft(clamp((sx - bx) / .4, -1, 1)); ty = soft(clamp((sy - by) / .35, -1, 1));
    }
    if (!raf) raf = requestAnimationFrame(step);
  };
  addEventListener("orientationchange", () => { bx = by = null; });
  const startTilt = () => { if (tiltOn) return; tiltOn = true; root.classList.add("tilt"); addEventListener("deviceorientation", onTilt, { passive: true }); };
  // iPhone pide permiso para el sensor y solo deja preguntarlo al tocar la pantalla: se pregunta con el primer toque
  // en cualquier sitio (no solo en botones) y se sigue intentando hasta que se concede. En Android arranca solo.
  const D = window.DeviceOrientationEvent;
  if (D && typeof D.requestPermission === "function") {
    let busy = false;
    const off = () => ["touchend", "click"].forEach(t => document.removeEventListener(t, ask, true));
    const ask = () => { if (busy || tiltOn) return; busy = true;
      D.requestPermission().then(r => { if (r === "granted") { off(); startTilt(); } }).catch(() => { }).finally(() => { busy = false; }); };
    ["touchend", "click"].forEach(t => document.addEventListener(t, ask, true));
  } else if (D) startTilt();

  /* ---------- vibración ---------- */
  if (navigator.vibrate) {
    const buzz = p => { if (S.settings.muted || reduced()) return; try { navigator.vibrate(p); } catch (e) { } };
    const wrap = (k, p) => { const f = SFX[k]; if (f) SFX[k] = (...a) => { buzz(p); return f(...a); }; };
    wrap("tap", 6); wrap("select", 10); wrap("unlock", [14, 50, 22]); wrap("saber", [10, 30, 30]); wrap("jump", [8, 24, 8, 24, 40]);
  }

  /* ---------- deslizar para cambiar de sección o de carta ---------- */
  const ORDER = TABS.map(t => t[0]);
  const blocked = el => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.matches("input,textarea,select,[type=range],.map,.modal,.sheet,.tour,.intro,.setup,.gate,[data-noswipe]")) return true;
      const cs = getComputedStyle(n);
      if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(cs.overflowX)) return true;
    }
    return false;
  };
  let s0 = null;
  document.addEventListener("touchstart", e => {
    s0 = e.touches.length === 1 && !blocked(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null;
  }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!s0) return;
    const t = e.changedTouches[0], dx = t.clientX - s0.x, dy = t.clientY - s0.y, dt = performance.now() - s0.t; s0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .5 || dt > 600) return;
    const dir = dx < 0 ? 1 : -1;
    if (readerEl) { // carta abierta: anterior / siguiente
      const want = dir > 0 ? "Siguiente" : "Anterior";
      const b = [...readerEl.querySelectorAll("button.btn")].find(b => b.textContent.includes(want) && !b.disabled);
      if (b) b.click(); else edge(dir);
      return;
    }
    if ($(".modal") || route.name === "map") return;
    const cur = ORDER.indexOf(route.name); // solo en las cinco secciones de la barra
    if (cur < 0) return;
    const nx = ORDER[cur + dir];
    if (!nx) return edge(dir);
    SFX.tap(); go(nx);
  }, { passive: true });
  /* al llegar al final, la página se estira un poco y vuelve, como en una app */
  function edge(dir) {
    if (reduced()) return;
    const el = readerEl || viewEl;
    el.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-dir * 14}px)` }, { transform: "translateX(0)" }], { duration: 320, easing: "cubic-bezier(.23,1,.32,1)" });
  }
  /* ---------- polvo de estrellas: cae hacia el lado al que inclinas, como en una bola de nieve,
     y al tocar la pantalla salta un destello. Pausa con la pestaña oculta y con «reducir movimiento». ---------- */
  const polvo = (cols, quiet, dim) => {
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true"); cv.className = "polvo";
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000";
    document.body.appendChild(cv);
    const c = cv.getContext("2d");
    let W = 0, H = 0, raf = 0, t0 = 0, fade = 1;
    const size = () => { const d = 1; W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener("resize", size);
    const P = Array.from({ length: 40 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, z: .3 + Math.random() * .7, ph: Math.random() * 6.3, col: cols[i % cols.length], rgb: `rgb(${cols[i % cols.length]})` }));
    const S = [], R = [];
    const frame = t => {
      raf = 0;
      if (document.hidden) { t0 = 0; return; }
      if (quiet()) { c.clearRect(0, 0, W, H); t0 = 0; setTimeout(kick, 1000); return; }
      const dt = Math.min(3, t0 ? (t - t0) / 16.7 : 1); t0 = t;
      const gx = x, gy = y, drag = Math.pow(.95, dt);
      fade += ((dim ? dim() : 1) - fade) * .08;
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
      for (const p of P) {
        p.vx = (p.vx + (gx * .09 * p.z + Math.sin(t / 2600 + p.ph) * .004) * dt) * drag;
        p.vy = (p.vy + (gy * .09 * p.z + .004) * dt) * drag;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < -12) p.x = W + 12; else if (p.x > W + 12) p.x = -12;
        if (p.y < -12) p.y = H + 12; else if (p.y > H + 12) p.y = -12;
        const a = (.22 + .5 * p.z) * (.55 + .45 * Math.sin(t / 650 + p.ph * 3)) * fade, r = .5 + p.z * 1.2;
        const v = Math.hypot(p.vx, p.vy);
        c.fillStyle = c.strokeStyle = p.rgb; // un color fijo por partícula y transparencia con globalAlpha: mucho más barato
        if (v > .8) { c.globalAlpha = a * .5; c.lineWidth = r * 1.3; c.beginPath(); c.moveTo(p.x - p.vx * 7, p.y - p.vy * 7); c.lineTo(p.x, p.y); c.stroke(); }
        c.globalAlpha = a; c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
      for (let i = R.length; i--;) { const o = R[i]; o.l -= .045 * dt; if (o.l <= 0) { R.splice(i, 1); continue; }
        c.globalAlpha = o.l * .5; c.strokeStyle = `rgb(${o.col})`; c.lineWidth = 1.5; c.beginPath(); c.arc(o.x, o.y, 6 + (1 - o.l) * 30, 0, 6.283); c.stroke(); }
      for (let i = S.length; i--;) { const s = S[i]; s.l -= .03 * dt; if (s.l <= 0) { S.splice(i, 1); continue; }
        s.vx = (s.vx + gx * .12 * dt) * Math.pow(.92, dt); s.vy = (s.vy + gy * .12 * dt + .03 * dt) * Math.pow(.92, dt);
        s.x += s.vx * dt; s.y += s.vy * dt;
        const q = .6 + s.l * 1.8; c.globalAlpha = s.l; c.fillStyle = `rgb(${s.col})`; c.fillRect(s.x - q, s.y - q, q * 2, q * 2); }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    document.addEventListener("visibilitychange", kick);
    addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" || quiet()) return;
      const col = cols[(Math.random() * cols.length) | 0];
      R.push({ x: e.clientX, y: e.clientY, l: 1, col });
      for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, v = 1.5 + Math.random() * 3.2;
        S.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .7 + Math.random() * .3, col: cols[(Math.random() * cols.length) | 0] }); }
      if (S.length > 120) S.splice(0, S.length - 120);
      kick();
    }, { passive: true, capture: true });
    kick();
  };
  polvo(["235,242,255", "160,205,255", "255,228,185"], reduced, () => document.querySelector(".reader,.modal") ? .3 : 1);
})();
