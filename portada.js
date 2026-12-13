/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */

/* El scroll decide qué carta está en la mesa. La disposición fija vive en portada.css;
   aquí solo se marcan la carta activa, las ya sacadas y el avance. */
(() => {
  "use strict";
  const portada = document.querySelector(".portada");
  if (!portada) return;
  const tramos = [...portada.querySelectorAll(".tramo")];
  const botones = [...portada.querySelectorAll(".hud button")];
  const barra = portada.querySelector(".hud__barra i");
  // Misma condición que en portada.css
  const fija = matchMedia("(min-width: 900px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)");
  let activo = -1, pendiente = false;

  const recorrido = () => Math.max(1, portada.offsetHeight - innerHeight);

  function pintar() {
    pendiente = false;
    if (!fija.matches) return;
    const avance = Math.min(1, Math.max(0, -portada.getBoundingClientRect().top / recorrido()));
    barra.style.transform = `scaleX(${avance})`;
    const i = Math.round(avance * (tramos.length - 1));
    if (i === activo) return;
    activo = i;
    tramos.forEach((t, k) => {
      t.classList.toggle("es-activo", k === i);
      t.classList.toggle("es-pasada", k < i);
    });
    botones.forEach((b, k) => (k === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  }
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };

  function irA(i, suave) {
    const arriba = portada.getBoundingClientRect().top + scrollY;
    scrollTo({ top: arriba + recorrido() * (i / (tramos.length - 1)), behavior: suave ? "smooth" : "auto" });
  }

  addEventListener("scroll", pedir, { passive: true });
  addEventListener("resize", pedir, { passive: true });
  fija.addEventListener("change", () => { activo = -1; pintar(); });
  botones.forEach((b, i) => b.addEventListener("click", () => irA(i, true)));
  // Con teclado: al llegar a un botón de otra carta, el scroll la trae a la mesa.
  tramos.forEach((t, i) => t.addEventListener("focusin", () => { if (fija.matches && i !== activo) irA(i, false); }));
  pintar();
})();
/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
