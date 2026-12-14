/* ================= ACABADO PREMIUM: movimiento con intención =================
   - revelado al hacer scroll (IntersectionObserver, solo transform/opacity)
   - indicador de la barra de pestañas que se desliza a la sección activa
   - contadores que suben al aparecer
   - parallax suave del planeta de cine con el ratón (solo puntero fino)
   Todo se apaga con «Reducir las animaciones» o con prefers-reduced-motion. */
const FX_SEL = ".lcard,.pcard,.mission,.enc-card,.secret-row,.tl-item,.setrow,.effect,.ach-group,.shop-card,.npc,.summary,.counter,.memgrid>*,.section-t";
let fxIO = null;
function fxReveal(root) {
  if (reduced() || !("IntersectionObserver" in window)) return;
  if (!fxIO) fxIO = new IntersectionObserver(es => {
    let k = 0;
    for (const e of es) if (e.isIntersecting) {
      const el = e.target; fxIO.unobserve(el);
      el.style.setProperty("--rd", Math.min(k++, 6) * 55 + "ms");
      const done = ev => { if (ev.target === el && ev.propertyName === "transform") { el.classList.remove("rv", "rv-in"); el.removeEventListener("transitionend", done); } };
      el.addEventListener("transitionend", done);
      requestAnimationFrame(() => el.classList.add("rv-in"));
    }
  }, { rootMargin: "0px 0px -6% 0px", threshold: .08 });
  const fold = innerHeight * .92;
  // primero se leen todas las posiciones y después se escribe: una sola maquetación
  const below = [...root.querySelectorAll(FX_SEL)].filter(el => !el.closest(".modal") && el.getBoundingClientRect().top >= fold);
  below.forEach(el => { el.classList.add("rv"); fxIO.observe(el); });
}
function fxCount(root) {
  if (reduced()) return;
  root.querySelectorAll(".counter b").forEach(b => {
    const to = parseInt(b.textContent, 10); if (!(to > 0)) return;
    const t0 = performance.now() + 250, dur = 1100 + Math.min(to, 400) * 2;
    b.textContent = "0";
    const tick = now => { const t = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - t, 3); b.textContent = Math.round(to * e); if (t < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
}
function fxTabInd() { cancelAnimationFrame(fxTabInd.r); fxTabInd.r = requestAnimationFrame(fxTabIndNow); }
function fxTabIndNow() {
  if (!tabbar) return;
  let ind = tabbar.querySelector(".tab-ind"); if (!ind) { ind = h("span", { class: "tab-ind", "aria-hidden": "true" }); tabbar.append(ind); }
  const t = tabbar.querySelector('.tab[aria-current="page"]');
  if (!t) { ind.style.opacity = "0"; return; }
  const side = matchMedia("(min-width:1024px)").matches;
  ind.classList.toggle("side", side);
  if (side) { ind.style.height = t.offsetHeight * .6 + "px"; ind.style.width = ""; ind.style.transform = `translate3d(0,${t.offsetTop + t.offsetHeight * .2}px,0)`; }
  else { ind.style.width = t.offsetWidth * .48 + "px"; ind.style.height = ""; ind.style.transform = `translate3d(${t.offsetLeft + t.offsetWidth * .26}px,0,0)`; }
  ind.style.opacity = "1";
}
addEventListener("resize", () => { clearTimeout(fxTabInd.t); fxTabInd.t = setTimeout(fxTabInd, 120); });
/* parallax del planeta de cine: el ratón lo inclina un poco, como si fuera una cámara */
function fxParallax(root) {
  const sec = root.querySelector(".pv-cine");
  if (!sec || reduced() || LITE() || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const step = () => { x += (tx - x) * .08; y += (ty - y) * .08; sec.style.setProperty("--px", x.toFixed(3)); sec.style.setProperty("--py", y.toFixed(3)); raf = Math.abs(tx - x) + Math.abs(ty - y) > .002 ? requestAnimationFrame(step) : 0; };
  sec.addEventListener("pointermove", e => { const r = sec.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; if (!raf) raf = requestAnimationFrame(step); });
  sec.addEventListener("pointerleave", () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
}
function fxAfterRender(fresh) {
  fxTabInd();
  if (!fresh) return;
  const root = viewEl;
  requestAnimationFrame(() => { fxReveal(root); fxCount(root); fxParallax(root); });
}

/* ---- transición compartida: la miniatura de la carta crece y se convierte en su ilustración ----
   View Transitions (Chrome, Safari 18+). Donde no existe, la carta se abre como siempre. */
const fxVT = () => !!document.startViewTransition && !reduced();
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 40 && r.top < innerHeight - 40; };
function fxOpenLetter(id, card) {
  const thumb = card && card.querySelector(".lk--scene");
  if (!fxVT() || !thumb || !inView(thumb)) return openLetter(id);
  thumb.style.viewTransitionName = "lhero"; document.documentElement.dataset.wipe = "letter";
  let fig = null;
  const t = document.startViewTransition(() => {
    thumb.style.viewTransitionName = "";
    openLetter(id);
    fig = readerEl && readerEl.querySelector(".scene-fig");
    if (fig) { readerEl.classList.add("vt-in"); fig.style.viewTransitionName = "lhero"; }
  });
  t.finished.finally(() => { if (fig) fig.style.viewTransitionName = ""; });
}
function fxCloseReader() {
  const id = readerEl && readerEl.dataset.id, fig = readerEl && readerEl.querySelector(".scene-fig");
  if (!fxVT() || !fig || !inView(fig)) return closeReader();
  fig.style.viewTransitionName = "lhero"; document.documentElement.dataset.wipe = "letter";
  let thumb = null;
  const t = document.startViewTransition(() => {
    fig.style.viewTransitionName = "";
    closeReader();
    thumb = viewEl.querySelector(`.lcard[data-id="${id}"] .lk--scene`);
    if (thumb && inView(thumb)) thumb.style.viewTransitionName = "lhero"; else thumb = null;
  });
  t.finished.finally(() => { if (thumb) thumb.style.viewTransitionName = ""; });
}

/* ---- foco de luz que sigue al ratón por las tarjetas (solo ordenador) ---- */
if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
  let last = null;
  document.addEventListener("pointermove", e => {
    const c = e.target.closest && e.target.closest(".lcard,.pcard,.enc-card,.shop-card,.mission");
    if (!c) return; if (c !== last) { last = c; c._r = null; }
    const r = c._r || (c._r = c.getBoundingClientRect());
    c.style.setProperty("--mx", (e.clientX - r.left).toFixed(0) + "px"); c.style.setProperty("--my", (e.clientY - r.top).toFixed(0) + "px");
  }, { passive: true });
  addEventListener("scroll", () => { if (last) last._r = null; }, { passive: true });
}
