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

  /* ---------- inclinación ---------- */
  let tx = 0, ty = 0, x = 0, y = 0, base = null, raf = 0, tiltOn = false;
  const step = () => {
    x += (tx - x) * .1; y += (ty - y) * .1;
    root.style.setProperty("--tx", x.toFixed(3)); root.style.setProperty("--ty", y.toFixed(3));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > .002 ? requestAnimationFrame(step) : 0;
  };
  const onTilt = e => {
    if (e.gamma == null || document.hidden) return;
    if (reduced()) { tx = ty = 0; } else {
      base = base == null ? e.beta : base + (e.beta - base) * .01; // la postura en la que se sostiene es el centro
      // redondeado a centésimas: el temblor del sensor no repinta la pantalla sin parar
      tx = Math.round(clamp(e.gamma / 25, -1, 1) * 100) / 100; ty = Math.round(clamp((e.beta - base) / 25, -1, 1) * 100) / 100;
    }
    if (!raf) raf = requestAnimationFrame(step);
  };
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
