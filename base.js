/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
// Va en el <head>: pone el tema antes de pintar y mueve el menú de todas las páginas.
(function () {
  "use strict";

  const raiz = document.documentElement;
  const CLAVE_TEMA = "lista.tema";
  raiz.classList.add("js");

  let tema = null;
  try { tema = localStorage.getItem(CLAVE_TEMA); } catch (e) { /* sin almacenamiento: se usa el del equipo */ }
  if (!tema) tema = matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
  raiz.dataset.tema = tema;

  document.addEventListener("DOMContentLoaded", () => {
    const boton = document.getElementById("btn-tema");
    if (boton) {
      const etiqueta = () => boton.setAttribute("aria-label", raiz.dataset.tema === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
      boton.addEventListener("click", () => {
        raiz.dataset.tema = raiz.dataset.tema === "oscuro" ? "claro" : "oscuro";
        try { localStorage.setItem(CLAVE_TEMA, raiz.dataset.tema); } catch (e) { /* el cambio dura esta visita */ }
        etiqueta();
      });
      etiqueta();
    }

    const isla = document.querySelector(".isla");
    const hamburguesa = document.querySelector(".isla__menu");
    if (!isla || !hamburguesa) return;
    const abrir = (si) => {
      isla.classList.toggle("isla--abierta", si);
      raiz.classList.toggle("menu-abierto", si);
      hamburguesa.setAttribute("aria-expanded", String(si));
    };
    hamburguesa.addEventListener("click", () => abrir(!isla.classList.contains("isla--abierta")));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isla.classList.contains("isla--abierta")) { abrir(false); hamburguesa.focus(); }
    });
    isla.querySelector(".isla__nav").addEventListener("click", (e) => { if (e.target.closest("a")) abrir(false); });
    matchMedia("(min-width: 761px)").addEventListener("change", (e) => { if (e.matches) abrir(false); });
  });
})();
/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
