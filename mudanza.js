/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
// Vive en la dirección anterior (josepht2244.github.io). La Lista nueva la abre en una ventanita con «Traer mi avance»:
// esta lee el avance que quedó en este navegador (localStorage y su copia en IndexedDB) y se lo pasa
// SOLO a ferveeph.com con postMessage. No borra ni cambia nada aquí.
(function () {
  "use strict";

  const DESTINO = location.hostname === "localhost" ? "http://localhost:8799" : "https://ferveeph.com"; // local: prueba
  const estado = document.getElementById("estado");

  if (!window.opener) {
    location.replace(DESTINO + "/prospecciones/");
    return;
  }

  // Lee la copia en IndexedDB sin crear la base si no existe.
  const leerCopia = () => new Promise((ok) => {
    try {
      const r = indexedDB.open("la-lista", 1);
      r.onupgradeneeded = () => r.transaction.abort();
      r.onerror = () => ok(null);
      r.onsuccess = () => {
        try {
          const g = r.result.transaction("avance").objectStore("avance").get("lista.v1");
          g.onsuccess = () => ok(typeof g.result === "string" ? g.result : null);
          g.onerror = () => ok(null);
        } catch (e) {
          ok(null);
        }
      };
    } catch (e) {
      ok(null);
    }
  });

  leerCopia().then((copia) => {
    let local = null;
    try { local = localStorage.getItem("lista.v1"); } catch (e) { /* sin almacenamiento */ }
    const avances = [local, copia].filter(Boolean);
    window.opener.postMessage({ tipo: "la-lista-mudanza", avances }, DESTINO);
    estado.textContent = avances.length ? "Listo, tu avance ya va en camino. Esta ventana se cierra sola." : "En este navegador no había avance guardado. Esta ventana se cierra sola.";
    setTimeout(() => window.close(), 1200);
  });
})();
