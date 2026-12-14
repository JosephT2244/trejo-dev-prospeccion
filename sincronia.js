/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
// Comparte el avance de La Lista con el equipo a través de la base de ferveeph.com (api/avance, junto a esta página).
// Sube lo que cambió desde la última subida y baja lo que anotó el otro. Nada se pisa: por negocio gana el
// cambio más reciente de cada dato, y las notas y llamadas solo se suman. app.js le pasa el estado y cómo juntar lo que llega.
(function () {
  "use strict";

  const API = "api/avance";
  const CLAVE = "lista.nube";      // { rev: cursor de bajada, subida: cuándo empezó la última subida, todo: pedido de subir todo }
  const TANDA = 300;               // registros por envío
  const PESO = 1500000;            // y no más de 1.5 MB por envío (el servidor acepta 2 MB)
  const CADA = 45000;              // ms entre bajadas mientras la página está a la vista
  const MARGEN = 10 * 60 * 1000;   // se vuelve a subir lo de los últimos 10 min: cubre otras pestañas y relojes desfasados

  let cfg = null;
  let actual = null;      // sincronización en curso
  let siguiente = null;   // la que espera turno
  let espera = 0;
  let pendiente = false;   // hay una subida programada que aún no sale
  let porSubir = false;    // hay cambios guardados aquí que el equipo todavía no tiene
  let estado = "esperando";

  const leer = () => {
    try { return Object.assign({ rev: 0, subida: 0, todo: 0 }, JSON.parse(localStorage.getItem(CLAVE) || "{}")); } catch (e) { return { rev: 0, subida: 0, todo: 0 }; }
  };
  // Cursor y subida: siempre el mayor, así dos pestañas no se regresan una a la otra.
  // «todo» es la hora del último pedido de subir todo; solo lo borra la vuelta que lo atendió.
  const anotar = (cambio) => {
    const n = leer();
    const sig = { rev: Math.max(n.rev, cambio.rev ?? 0), subida: Math.max(n.subida, cambio.subida ?? 0), todo: "todo" in cambio ? cambio.todo : n.todo };
    try { localStorage.setItem(CLAVE, JSON.stringify(sig)); } catch (e) { /* sin almacenamiento: se sube todo cada vez */ }
  };

  // Huella corta y estable de un texto (cyrb53), para identificar notas y objeciones sin mandar el texto en la clave.
  function huella(txt) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < txt.length; i++) {
      const c = txt.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  // Lo que hay que subir: todo si «desde» es 0, o lo editado después de «desde».
  // Los datos propios (nombre, agencia…) y el borrador de cada nota se quedan en este equipo.
  function paquete(S, desde) {
    const r = [];
    Object.entries(S.leads || {}).forEach(([id, l]) => {
      // Un registro por dato (estado, cita, rellamar…), con la hora en que se cambió ese dato.
      // Avance anterior a las horas: entra con la del negocio (o 1), y pierde ante cualquier cambio real.
      Object.keys(l).forEach((k) => {
        if (k === "notas" || k === "borrador" || k === "ts" || k === "tsc") return;
        const ts = (l.tsc ? l.tsc[k] : l.ts) || 1;
        if (ts > desde) r.push({ tipo: "campo", clave: `${id}|${k}`, datos: { id, k, v: l[k] }, ts });
      });
      (l.notas || []).forEach((n) => {
        const t = Date.parse(n.t) || 1;
        if (t > desde) r.push({ tipo: "nota", clave: `${id}|${n.t}|${huella(n.txt || "")}`, datos: { id, t: n.t, txt: n.txt }, ts: t });
      });
    });
    (S.log || []).forEach((e) => {
      const t = Date.parse(e.t) || 1;
      if (t > desde) r.push({ tipo: "llamada", clave: `${e.t}|${e.id}`, datos: e, ts: t });
    });
    (S.objeciones || []).forEach((o) => {
      const ts = o.ts || S.tsGuion || 1;
      if (ts > desde) r.push({ tipo: "objecion", clave: huella(o.o), datos: { o: o.o, r: o.r }, ts });
    });
    Object.entries(S.objBorradas || {}).forEach(([o, ts]) => {
      if (ts > desde) r.push({ tipo: "objecion", clave: huella(o), datos: { o, borrada: true }, ts });
    });
    return r;
  }

  const ID = /^[A-Za-z0-9-]{1,40}$/;
  const DATO = /^[a-z][A-Za-z0-9]{0,30}$/;
  const RESERVADOS = new Set(["constructor", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "prototype", "notas", "borrador", "ts", "tsc"]);
  const datoValido = (k) => typeof k === "string" && DATO.test(k) && !RESERVADOS.has(k);

  // Registros de la base -> un avance con la forma de La Lista, listo para mezclar().
  function armar(registros) {
    const otro = { leads: Object.create(null), log: [], objecionesNube: [] };
    // Si de un negocio solo llegan notas, «nuevo» queda sin hora y nunca pisa un estado guardado aquí.
    const lead = (id) => otro.leads[id] || (otro.leads[id] = { estado: "nuevo", notas: [], tsc: {} });
    registros.forEach(({ tipo, clave, datos, ts }) => {
      if (!datos || typeof datos !== "object") return;
      if ((tipo === "campo" || tipo === "nota" || tipo === "llamada") && !ID.test(String(datos.id))) return;
      if (tipo === "campo" && datoValido(datos.k)) {
        const l = lead(datos.id);
        l[datos.k] = datos.v;
        (l.tsc || (l.tsc = {}))[datos.k] = ts;
        l.ts = Math.max(l.ts || 0, ts);
      }
      else if (tipo === "nota" && typeof datos.t === "string" && typeof datos.txt === "string") lead(datos.id).notas.push({ t: datos.t, txt: datos.txt });
      else if (tipo === "llamada" && typeof datos.t === "string") otro.log.push(datos);
      else if (tipo === "objecion" && typeof datos.o === "string") otro.objecionesNube.push(Object.assign({}, datos, { ts }));
    });
    return otro;
  }

  async function pedir(metodo, cuerpo, desde) {
    const txt = cuerpo ? JSON.stringify(cuerpo) : undefined;
    const r = await fetch(metodo === "GET" ? `${API}?desde=${desde}` : API, {
      method: metodo,
      headers: txt ? { "Content-Type": "application/json" } : undefined,
      body: txt,
      cache: "no-store",
      credentials: "same-origin",
      keepalive: Boolean(txt && txt.length < 60000), // termina aunque cierres la pestaña
    });
    if (r.status === 401) throw Object.assign(new Error("sin sesión"), { estado: "sin-sesion" });
    if (r.status === 404) throw Object.assign(new Error("sin base"), { estado: "sin-nube" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }

  function poner(nuevo) {
    if (nuevo === estado) return;
    estado = nuevo;
    if (cfg && cfg.alCambiar) cfg.alCambiar(estado);
  }

  // Parte los registros en envíos de hasta TANDA registros y PESO bytes.
  function tandas(registros) {
    const salida = [];
    let actualT = [], peso = 0;
    registros.forEach((r) => {
      const p = JSON.stringify(r).length;
      if (actualT.length && (actualT.length >= TANDA || peso + p > PESO)) { salida.push(actualT); actualT = []; peso = 0; }
      actualT.push(r); peso += p;
    });
    if (actualT.length) salida.push(actualT);
    return salida;
  }

  async function una() {
    const n = leer();
    const inicio = Date.now();
    const pedido = n.todo || 0;
    const registros = paquete(cfg.estado(), pedido || !n.subida ? 0 : n.subida - MARGEN);
    // Si la subida falla (por ejemplo, un envío que el servidor no acepta), igual se baja lo del equipo.
    let fallo = null;
    try {
      for (const t of tandas(registros)) await pedir("POST", { registros: t });
      anotar(pedido && leer().todo === pedido ? { subida: inicio, todo: 0 } : { subida: inicio });
    } catch (e) {
      if (e.estado) throw e;
      fallo = e;
    }
    let rev = n.rev;
    for (let mas = true; mas;) {
      const r = await pedir("GET", null, rev);
      if (r.registros.length) cfg.aplicar(armar(r.registros));
      rev = r.rev;
      mas = r.mas;
      anotar({ rev });
    }
    if (fallo) throw fallo;
  }

  async function correr() {
    poner(estado === "listo" ? "listo" : "subiendo");
    porSubir = false; // esta vuelta sube todo lo guardado hasta ahora; si falla, queda pendiente
    try { await una(); poner("listo"); return true; } catch (e) { porSubir = true; poner(e.estado || "sin-conexion"); return false; }
  }

  // Una sincronización a la vez. Si piden otra mientras corre, queda una sola en fila y sale al terminar;
  // así quien espera (el botón «Guardar progreso») sabe cuándo ya se compartió lo último.
  function sincronizar() {
    if (!cfg) return Promise.resolve(false);
    clearTimeout(espera);
    pendiente = false;
    if (!actual) return (actual = correr().finally(() => { actual = null; }));
    if (!siguiente) siguiente = actual.then(() => { siguiente = null; return sincronizar(); });
    return siguiente;
  }

  function programar(ms = 1500) {
    if (!cfg) return;
    clearTimeout(espera);
    pendiente = true;
    porSubir = true;
    espera = setTimeout(sincronizar, ms);
  }

  window.Sincronia = {
    // cfg: { estado: () => S, aplicar(otro), alCambiar(estado) }
    iniciar(opciones) {
      cfg = opciones;
      sincronizar();
      setInterval(() => { if (document.visibilityState === "visible") sincronizar(); }, CADA);
      document.addEventListener("visibilitychange", () => {
        // Al volver se baja lo nuevo; al irte (otra app, otra pestaña) sale lo que estaba por subirse.
        if (document.visibilityState === "visible" || pendiente) sincronizar();
      });
      addEventListener("online", () => sincronizar());
    },
    programar,
    ahora: sincronizar,
    // Tras cargar un respaldo o traer el avance de la dirección anterior: se sube todo, no solo lo reciente.
    subirTodo() { anotar({ todo: Date.now() }); return sincronizar(); },
    estado: () => estado,
    // ¿Queda algo sin compartir? (por subir, subiéndose o sin conexión)
    porSubir: () => porSubir || pendiente || Boolean(actual),
  };
})();
