/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
// Va en el <head>: pone el tema antes de pintar y mueve el menú de todas las páginas.
(function () {
  "use strict";

  // La Lista se mudó a ferveeph.com/prospecciones: la dirección de GitHub lleva a la misma página allá.
  // El avance que quedó en ese navegador se trae desde la nueva con «Traer mi avance» (mudanza.html).
  if (/\.github\.io$/.test(location.hostname)) {
    const pagina = location.pathname.split("/").pop();
    const conocida = /^(lista|agenda|guion|planes)\.html$/.test(pagina) ? pagina : "";
    location.replace("https://ferveeph.com/prospecciones/" + conocida + location.hash);
    return;
  }

  const raiz = document.documentElement;
  const CLAVE_TEMA = "lista.tema";
  raiz.classList.add("js");

  let tema = null;
  try { tema = localStorage.getItem(CLAVE_TEMA); } catch (e) { /* sin almacenamiento: se usa el del equipo */ }
  if (!tema) tema = matchMedia("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
  raiz.dataset.tema = tema;

  // En el celular el panorama de la lista empieza plegado. Se pliega al terminar de leer el HTML, antes de que
  // corran los scripts diferidos (y de cargar los 4 MB de negocios), para que la página no brinque al pintar.
  document.addEventListener("readystatechange", () => {
    if (document.readyState !== "interactive") return;
    const caja = document.getElementById("panorama-caja");
    if (caja && matchMedia("(max-width: 640px)").matches) caja.open = false;
  });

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
