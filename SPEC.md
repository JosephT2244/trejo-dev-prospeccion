# SPEC — La Lista
> Herramienta interna de Ferveeph para prospectar negocios. Único documento de diseño; no se sube al hosting.

## 1. Alcance
- Rediseño con la norma de la casa (`estandar-web/LEEME.md`), conservando la estética de lotería y rótulo.
- La usan Joseph y su socio, muchas veces desde el celular.
- Fuera de alcance: cambiar los datos, la puntuación, los planes o el guion; cuentas por persona; service worker y página offline.
- Desde el 14-dic-2026 vive en **ferveeph.com/prospecciones** (Worker de Cloudflare + base D1, plan gratis) con el avance compartido entre el equipo. La dirección de GitHub solo lleva a la nueva y guarda la mudanza.

## 2. Objetivo
- Acción principal: llamar al siguiente negocio y anotar el resultado.
- Sin campañas, sin indexar (`noindex`), sin analítica.

## 3. Páginas
| Página | Contenido |
|---|---|
| index.html | Portada por tramos: la lista, la llamada, la cita, el demo, la venta |
| lista.html | Lotería de sectores, panorama, filtros, fichas |
| agenda.html | Rellamadas vencidas, citas y semana |
| guion.html | Datos propios, llamada paso a paso, objeciones |
| planes.html | Paquetes, precios y lo que gana cada socio |
| 404.html | «La perdida», con vuelta al inicio y a la lista |
| entrar.html | «La llave»: clave del equipo, una vez por navegador |
| mudanza.html | Solo en GitHub: devuelve el avance viejo de ese navegador a la dirección nueva |

Menú flotante (hamburguesa en teléfono), pie con las mismas páginas y «Sigue →» en cada una.

## 4. Movimiento y diseño
- Portada de 5 tramos, fijada solo en escritorio; en teléfono, sin JavaScript o con movimiento reducido se lee como página normal.
- Los tramos se dibujan con HTML y CSS (sin video): cada uno trae un dato real y el avance propio (frijoles, horario libre, demos, ventas).
- Tipografías: Bowlby One y Bricolage Grotesque, servidas desde `fonts/` (licencia OFL).

## 5. Datos
- `data/leads.js` (negocios), `data/perfiles.js`, `data/google.js`; `data/resumen.js` lo escribe `scripts/construir_leads.py` para la portada.
- El avance vive en `localStorage` (`lista.v1`, `lista.filtros`, `lista.tema`) con copia en IndexedDB (`la-lista`). Se guarda solo en cada cambio, cada 20 s (autoguardado de lo que se está escribiendo) y con «Guardar progreso»; al cerrar con una nota escrita o cambios sin compartir, el navegador pregunta.
- **Compartido:** `sincronia.js` sube y baja registros de `ferveeph.com/prospecciones/api/avance` (`nube/worker.js`, base D1 `la-lista`, `nube/migraciones/`). Un registro por dato de negocio, nota, llamada u objeción; por registro gana el `ts` mayor; nada se borra. Los datos propios (nombre, agencia…) y los borradores se quedan en cada equipo. Descargar y Cargar respaldo siguen funcionando.
- **Acceso:** clave del equipo = secreto `CLAVE_EQUIPO` del Worker (lo escribe Joseph con `npx wrangler secret put CLAVE_EQUIPO`); cookie de sesión de un año, HttpOnly; 8 intentos fallidos por IP cada 15 min.

## 6. Criterios de aceptación
- [x] Las cinco páginas abren desde el menú y la hamburguesa, marcan la actual y cierran con «Sigue →»
- [x] Sin errores en consola ni bloqueos de la política de seguridad
- [x] 1440 px y 375 px sin desborde horizontal
- [x] El avance guardado antes del rediseño se sigue viendo
- [x] Una ficha abre desde la lista y desde la agenda, y guarda el estado
- [x] Sin textos internos de desarrollo en pantalla

## 6b. Despliegue
- Origen: `nube/armar.py` arma `nube/dist` (pasa por `preparar_despliegue.py --interno`) y desde `nube/` se sube con `npx wrangler deploy`. Nunca publicar desde otra carpeta.
- Worker `ferveeph` con dominio propio `ferveeph.com` y `www`; «/» es una página de espera hasta que exista el sitio de Ferveeph.
- A ×10 (más socios): no cambia nada; la base aguanta en el plan gratis (100 000 escrituras al día). Con cuentas por persona habría que cambiar la clave única por usuarios.

## 7. Decisiones
- 2026-12-13 — La lista carga fichas por tandas al bajar (scroll infinito): es una herramienta de trabajo, no una landing.
- 2026-12-13 — Las cifras de la portada vienen escritas en el HTML y se actualizan desde `data/resumen.js`, para no cargar 4 MB en el inicio.
- 2026-12-13 — Sin service worker, offline ni 500: es un sitio estático en GitHub Pages.
- 2026-12-14 — Al guardar se junta con lo ya guardado (por negocio gana el cambio más reciente): otra pestaña o una página vuelta con «Atrás» borraba las llamadas nuevas. Las pestañas se sincronizan y «llamadas hoy» usa la fecha local (antes cambiaba de día a las 6 p. m.).
- 2026-12-14 — Mudanza a ferveeph.com/prospecciones con base compartida: el avance de cada navegador no lo veía el socio. Cada dato del negocio es un registro propio con su hora (`tsc`), para que anotar la cita no regrese el estado que cambió el otro. Una ficha abierta se pone al día al salir del campo y un campo solo se guarda si se escribió en él.
- 2026-12-14 — Auditoría con `--interno` (herramienta del equipo detrás de clave): el aviso de privacidad para visitantes, el anti-spam de formularios y los huecos `[nombre]` de los guiones de llamada quedan en REVISAR. La entrada tiene límite de intentos en vez de honeypot.
- 2026-12-14 — Marcador «llamadas hoy» cuenta las del equipo (el registro de llamadas se comparte).
- 2026-12-14 — Rendimiento móvil de lista y agenda (~66–73): lo frena `data/leads.js` (4 MB, ~6 s de LCP), igual que en GitHub. Pendiente aparte: partir los datos por estado y cargarlos por tandas.
