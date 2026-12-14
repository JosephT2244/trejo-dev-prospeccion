/*! ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════ */
// Worker de ferveeph.com.
// - «/»: página de espera de Ferveeph (dist/index.html) hasta que exista el sitio de la empresa.
// - /prospecciones/*: La Lista, solo para el equipo. La primera vez en cada navegador pide la clave del equipo
//   y deja una cookie de un año. La clave es el secreto CLAVE_EQUIPO (npx wrangler secret put CLAVE_EQUIPO);
//   si falta el secreto nadie entra.
// - /prospecciones/api/avance: GET baja los cambios desde un cursor, por páginas; POST junta registros.
//   Nada se borra: por registro (cada dato de un negocio, nota, llamada u objeción) gana el de «ts» mayor;
//   notas y llamadas no cambian nunca, así que solo se suman.
// - www -> sin www (301), cabeceras de seguridad, sin indexar, 404 y 500 propias.
const BASE = "/prospecciones";
const COOKIE = "lista_sesion";
const PUBLICAS = new Set(["/entrar.html", "/styles.css", "/base.js", "/icono.svg"]); // la página de entrada y lo que usa
const POR_PAGINA = 1000;         // registros por respuesta de GET
const MAX_REGISTROS = 500;       // registros por POST
const MAX_CUERPO = 2_000_000;    // bytes por POST
const MAX_DATOS = 50_000;        // caracteres por registro
const INTENTOS = { maximo: 8, ventana: 15 * 60 * 1000 };
const FUTURO = 5 * 60 * 1000;    // un reloj adelantado no gana para siempre: la hora se topa en ahora + 5 min
// Forma de cada registro (lo mismo que revisa sincronia.js al bajar): sin __proto__, toString ni datos raros.
const ID = /^[A-Za-z0-9-]{1,40}$/;
const DATO = /^[a-z][A-Za-z0-9]{0,30}$/;
const RESERVADOS = new Set(["constructor", "toString", "valueOf", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "prototype", "notas", "borrador", "ts", "tsc"]);
const texto = (v, max) => typeof v === "string" && v.length <= max;
const FORMA = {
  campo: (d) => ID.test(String(d.id)) && typeof d.k === "string" && DATO.test(d.k) && !RESERVADOS.has(d.k),
  nota: (d) => ID.test(String(d.id)) && texto(d.t, 40) && texto(d.txt, MAX_DATOS),
  llamada: (d) => ID.test(String(d.id)) && texto(d.t, 40),
  objecion: (d) => texto(d.o, 2000) && (d.borrada === true || texto(d.r, 20000)),
};
const UN_ANIO = 365 * 24 * 3600;

const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; " +
  "frame-src https://www.openstreetmap.org; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'";
const SEGURIDAD = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "X-Frame-Options": "DENY",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Content-Security-Policy": CSP,
  // «allow-popups»: la mudanza abre la dirección anterior en una ventana que devuelve el avance con postMessage.
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "X-Robots-Tag": "noindex, nofollow",
};

export default {
  async fetch(request, env) {
    try {
      return await atender(request, env);
    } catch (e) {
      console.error("Fallo del Worker:", e);
      const url = new URL(request.url);
      if (url.pathname.startsWith(BASE + "/api/")) return json({ error: "Falló el servidor" }, 500);
      return pagina(env, request, null, 500);
    }
  },
};

async function atender(request, env) {
  const url = new URL(request.url);
  if (url.hostname.startsWith("www.")) {
    url.hostname = url.hostname.slice(4);
    return Response.redirect(url.toString(), 301);
  }
  const ruta = url.pathname;
  if (!ruta.toLowerCase().startsWith(BASE)) return raiz(request, env, ruta);

  // /prospecciones, /Prospecciones/... -> /prospecciones/... ; /prospeccionesX no es nuestra.
  const resto = ruta.slice(BASE.length);
  if (resto && !resto.startsWith("/")) return raiz(request, env, ruta);
  if (!ruta.startsWith(BASE + "/")) return redirigir(new URL(BASE + (resto || "/") + url.search, url), 301);

  const sub = resto;
  if (sub === "/entrar" || sub === "/entrar.html") {
    return request.method === "POST" ? entrar(request, env, url) : paginaEntrar(request, env, url);
  }
  const dentro = await sesionValida(request, env);
  if (sub.startsWith("/api/")) return dentro ? api(request, env, url, sub) : json({ error: "Vuelve a entrar con la clave del equipo" }, 401);
  if (!dentro && !PUBLICAS.has(sub) && !sub.startsWith("/fonts/")) {
    const destino = new URL(BASE + "/entrar", url);
    destino.searchParams.set("volver", sub + url.search);
    return redirigir(destino, 302);
  }
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  return estatico(request, env, ruta, true);
}

// ---------- Sitio raíz (fuera de /prospecciones) ----------
async function raiz(request, env, ruta) {
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  return estatico(request, env, ruta, false);
}

// Archivo estático de dist/ con sus cabeceras; «/» y «carpeta/» sirven index.html.
async function estatico(request, env, ruta, privado) {
  const u = new URL(request.url);
  u.pathname = ruta.endsWith("/") ? ruta + "index.html" : ruta;
  const respuesta = await env.ASSETS.fetch(new Request(u, request));
  if (respuesta.status === 404) return pagina(env, request, privado ? BASE + "/404.html" : null, 404);
  return conCabeceras(respuesta, u.pathname, privado);
}

// Página de sistema con su estado real; fuera de La Lista, o si faltara el archivo, un texto mínimo.
async function pagina(env, request, archivo, estado) {
  let cuerpo = null;
  if (archivo) {
    try {
      const r = await env.ASSETS.fetch(new Request(new URL(archivo, request.url)));
      if (r.ok) cuerpo = r.body;
    } catch (e) {
      console.error("No se pudo leer la página de sistema:", e);
    }
  }
  if (!cuerpo) {
    cuerpo = `<!doctype html><html lang="es-MX"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>Página no disponible · Ferveeph</title>` +
      `<p>${estado === 404 ? "Esta página no existe." : "Algo falló. Inténtalo en unos minutos."} <a href="/">Ir al inicio</a></p>`;
  }
  const salida = new Response(cuerpo, { status: estado, headers: { "Content-Type": "text/html; charset=utf-8" } });
  return conCabeceras(salida, archivo || "/x.html", false, true);
}

function cacheDe(ruta, privado) {
  const pre = privado ? "private, " : "";
  if (/\/fonts\//.test(ruta)) return "public, max-age=31536000, immutable";
  if (/\.html$/.test(ruta)) return pre + "no-cache, no-transform";
  if (/\.(css|js|svg|webmanifest)$/.test(ruta)) return pre + "no-cache";
  return null;
}

function conCabeceras(respuesta, ruta, privado, sinCache = false) {
  const salida = new Response(respuesta.body, respuesta);
  for (const [k, v] of Object.entries(SEGURIDAD)) salida.headers.set(k, v);
  const cache = sinCache ? "no-store, no-transform" : cacheDe(ruta, privado);
  if (cache) salida.headers.set("Cache-Control", cache);
  return salida;
}

function redirigir(destino, estado, extra = {}) {
  return new Response(null, { status: estado, headers: Object.assign({ Location: destino.toString(), "Cache-Control": "no-store" }, extra) });
}

function json(datos, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: Object.assign({}, SEGURIDAD, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }),
  });
}

// ---------- Clave del equipo y sesión ----------
const codificar = (txt) => new TextEncoder().encode(txt);

// La sesión es una firma HMAC hecha con la clave del equipo: si la clave cambia, todas las sesiones caducan.
async function firma(clave) {
  const k = await crypto.subtle.importKey("raw", codificar(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, codificar("la-lista|sesion|v1")));
}

let firmaGuardada = { clave: null, valor: null };
async function firmaDelEquipo(env) {
  if (!env.CLAVE_EQUIPO) return null;
  if (firmaGuardada.clave !== env.CLAVE_EQUIPO) firmaGuardada = { clave: env.CLAVE_EQUIPO, valor: await firma(env.CLAVE_EQUIPO) };
  return firmaGuardada.valor;
}

function iguales(a, b) {
  if (!a || !b || a.byteLength !== b.byteLength) return false;
  return crypto.subtle.timingSafeEqual(a, b);
}

const aBase64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function deBase64(txt) {
  try {
    const bin = atob(txt.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch (e) {
    return null;
  }
}

function leerCookie(request, nombre) {
  const linea = request.headers.get("Cookie") || "";
  for (const parte of linea.split(";")) {
    const [k, ...v] = parte.trim().split("=");
    if (k === nombre) return v.join("=");
  }
  return null;
}

async function sesionValida(request, env) {
  const valor = leerCookie(request, COOKIE);
  const esperada = await firmaDelEquipo(env);
  return Boolean(valor && esperada && iguales(deBase64(valor), esperada));
}

// Solo se aceptan envíos hechos desde La Lista (freno a formularios de otros sitios).
function mismoOrigen(request, url) {
  const origen = request.headers.get("Origin");
  if (origen) return origen === url.origin;
  return request.headers.get("Sec-Fetch-Site") === "same-origin";
}

// «volver» solo puede llevar a una página de La Lista.
function destinoSeguro(valor) {
  const v = typeof valor === "string" ? valor : "";
  return /^\/(?!\/)[^\\\s]*$/.test(v) && !v.startsWith("/api/") && !v.startsWith("/entrar") ? v : "/";
}

async function paginaEntrar(request, env, url) {
  const volver = destinoSeguro(url.searchParams.get("volver"));
  if (await sesionValida(request, env)) return redirigir(new URL(BASE + volver, url), 302);
  const archivo = await env.ASSETS.fetch(new Request(new URL(BASE + "/entrar.html", url)));
  if (!archivo.ok) return pagina(env, request, null, 500);
  const error = { 1: "Esa no es la clave del equipo. Revísala e inténtalo otra vez.", 2: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo." }[url.searchParams.get("error")];
  const html = new HTMLRewriter()
    .on('input[name="volver"]', { element: (e) => e.setAttribute("value", volver) })
    .on("[data-error]", {
      element: (e) => {
        if (!error) return;
        e.removeAttribute("hidden");
        e.setInnerContent(error);
      },
    })
    .transform(archivo);
  return conCabeceras(html, "/entrar.html", true, true);
}

// Quién intenta entrar: la IP; en IPv6, su red /64 (cambiar de dirección dentro de ella no reinicia el conteo).
function quien(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") + "::/64" : ip;
}

async function entrar(request, env, url) {
  if (!mismoOrigen(request, url)) return new Response("Envío no permitido", { status: 403 });
  const form = await request.formData().catch(() => null);
  const volver = destinoSeguro(form && form.get("volver"));
  const deVuelta = (codigo) => {
    const d = new URL(BASE + "/entrar", url);
    d.searchParams.set("error", codigo);
    if (volver !== "/") d.searchParams.set("volver", volver);
    return redirigir(d, 303);
  };
  const ip = quien(request);
  const ahora = Date.now();
  // Se anota el intento ANTES de contar: varios a la vez no pueden pasar el tope.
  const [, conteo] = await env.DB.batch([
    env.DB.prepare("INSERT INTO intentos (ip, t) VALUES (?1, ?2)").bind(ip, ahora),
    env.DB.prepare("SELECT COUNT(*) AS n FROM intentos WHERE ip = ?1 AND t > ?2").bind(ip, ahora - INTENTOS.ventana),
  ]);
  if (conteo.results[0].n > INTENTOS.maximo) return deVuelta(2);

  const clave = form ? String(form.get("clave") || "") : "";
  const esperada = await firmaDelEquipo(env);
  if (clave && esperada && iguales(await firma(clave), esperada)) {
    // Entró: su intento no cuenta contra el tope.
    await env.DB.prepare("DELETE FROM intentos WHERE ip = ?1 AND t = ?2").bind(ip, ahora).run();
    const cookie = `${COOKIE}=${aBase64(esperada)}; Path=${BASE}; Max-Age=${UN_ANIO}; HttpOnly; Secure; SameSite=Lax`;
    return redirigir(new URL(BASE + volver, url), 303, { "Set-Cookie": cookie });
  }
  await env.DB.prepare("DELETE FROM intentos WHERE t < ?1").bind(ahora - 24 * 3600 * 1000).run();
  return deVuelta(1);
}

// ---------- API del avance ----------
async function api(request, env, url, sub) {
  if (sub !== "/api/avance") return json({ error: "No existe" }, 404);
  if (request.method === "GET") return bajar(env, url);
  if (request.method === "POST") return mismoOrigen(request, url) ? subir(request, env) : json({ error: "Envío no permitido" }, 403);
  return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
}

// Cambios con rev mayor al cursor, en orden y por páginas. «mas» dice si quedan.
async function bajar(env, url) {
  const desde = Math.max(0, Math.trunc(Number(url.searchParams.get("desde"))) || 0);
  const { results } = await env.DB.prepare("SELECT tipo, clave, datos, ts, rev FROM registros WHERE rev > ?1 ORDER BY rev LIMIT ?2")
    .bind(desde, POR_PAGINA + 1).all();
  const filas = results.slice(0, POR_PAGINA);
  const registros = [];
  for (const f of filas) {
    try {
      registros.push({ tipo: f.tipo, clave: f.clave, datos: JSON.parse(f.datos), ts: f.ts });
    } catch (e) {
      console.error("Registro ilegible:", f.tipo, f.clave);
    }
  }
  return json({ registros, rev: filas.length ? filas[filas.length - 1].rev : desde, mas: results.length > POR_PAGINA });
}

// Junta los registros que manda La Lista. Una sola consulta en lote: sube el contador y hace el upsert de todos.
// El rev de cada registro es contador × 1 000 000 + su posición, así es único y sirve de cursor exacto.
async function subir(request, env) {
  if (Number(request.headers.get("Content-Length") || 0) > MAX_CUERPO) return json({ error: "Envío demasiado grande" }, 413);
  const crudo = await request.text();
  if (crudo.length > MAX_CUERPO) return json({ error: "Envío demasiado grande" }, 413);
  let cuerpo = null;
  try { cuerpo = JSON.parse(crudo); } catch (e) { /* abajo responde 400 */ }
  const registros = cuerpo && Array.isArray(cuerpo.registros) ? cuerpo.registros : null;
  if (!registros || registros.length > MAX_REGISTROS) return json({ error: `Manda entre 0 y ${MAX_REGISTROS} registros` }, 400);
  // Un registro inválido (de una versión vieja, o enorme) se descarta solo: no frena a los demás,
  // porque si se rechazara el lote entero ese navegador ya no podría compartir nada.
  const limpios = [];
  let descartados = 0;
  const tope = Date.now() + FUTURO;
  for (const r of registros) {
    const forma = r && typeof r === "object" && Object.hasOwn(FORMA, r.tipo) ? FORMA[r.tipo] : null;
    const valido = forma && r.datos && typeof r.datos === "object" && !Array.isArray(r.datos) && forma(r.datos) &&
      typeof r.clave === "string" && r.clave && r.clave.length <= 400 && Number.isFinite(r.ts) && r.ts >= 0;
    const datos = valido ? JSON.stringify(r.datos) : "";
    if (!valido || datos.length > MAX_DATOS) {
      descartados++;
      continue;
    }
    limpios.push({ tipo: r.tipo, clave: r.clave, datos, ts: Math.min(Math.trunc(r.ts), tope) });
  }
  if (descartados) console.warn("Registros descartados:", descartados);
  if (!limpios.length) return json({ ok: true, recibidos: 0, descartados });
  await env.DB.batch([
    env.DB.prepare("UPDATE meta SET v = v + 1 WHERE k = 'rev'"),
    env.DB.prepare(
      `INSERT INTO registros (tipo, clave, datos, ts, rev)
       SELECT json_extract(j.value, '$.tipo'), json_extract(j.value, '$.clave'), json_extract(j.value, '$.datos'),
              json_extract(j.value, '$.ts'), (SELECT v FROM meta WHERE k = 'rev') * 1000000 + j.key
       FROM json_each(?1) AS j WHERE 1
       ON CONFLICT (tipo, clave) DO UPDATE SET datos = excluded.datos, ts = excluded.ts, rev = excluded.rev
       WHERE excluded.ts > registros.ts`
    ).bind(JSON.stringify(limpios)),
  ]);
  return json({ ok: true, recibidos: limpios.length, descartados });
}
