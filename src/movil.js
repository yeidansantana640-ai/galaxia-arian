/* ================= MÓVIL: la galaxia en tus manos =================
   - Inclinar el móvil mueve la galaxia por capas: el fondo de estrellas, el planeta de cine y el holocrón
     (en iPhone pide permiso al pulsar «Desbloquear» o el primer botón).
   - Deslizar el dedo a izquierda o derecha cambia de sección, con la misma transición de las pestañas.
   - En una carta abierta, deslizar pasa a la anterior o a la siguiente.
   - Vibración muy corta al tocar, al desbloquear y al saltar (solo Android; respeta «Silenciar efectos»).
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
  const step = t => {
    const k = 1 - Math.exp(-(last ? Math.min(64, t - last) : 16) / 140); last = t; // suavizado igual a 60 o 120 Hz
    x += (tx - x) * k; y += (ty - y) * k;
    root.style.setProperty("--tx", x.toFixed(3)); root.style.setProperty("--ty", y.toFixed(3));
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
  const D = window.DeviceOrientationEvent;
  if (D && typeof D.requestPermission === "function") {
    const ask = e => {
      if (!e.target.closest("button")) return;
      document.removeEventListener("click", ask, true);
      D.requestPermission().then(r => r === "granted" && startTilt()).catch(() => { });
    };
    document.addEventListener("click", ask, true);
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
})();
