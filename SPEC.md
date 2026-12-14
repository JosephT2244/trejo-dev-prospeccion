# SPEC — La Lista
> Herramienta interna de Ferveeph para prospectar negocios. Único documento de diseño; no se sube al hosting.

## 1. Alcance
- Rediseño con la norma de la casa (`estandar-web/LEEME.md`), conservando la estética de lotería y rótulo.
- La usan Joseph y su socio, muchas veces desde el celular.
- Fuera de alcance: cambiar los datos, la puntuación, los planes o el guion; servidor o cuentas; service worker, página offline y 500.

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

Menú flotante (hamburguesa en teléfono), pie con las mismas páginas y «Sigue →» en cada una.

## 4. Movimiento y diseño
- Portada de 5 tramos, fijada solo en escritorio; en teléfono, sin JavaScript o con movimiento reducido se lee como página normal.
- Los tramos se dibujan con HTML y CSS (sin video): cada uno trae un dato real y el avance propio (frijoles, horario libre, demos, ventas).
- Tipografías: Bowlby One y Bricolage Grotesque, servidas desde `fonts/` (licencia OFL).

## 5. Datos
- `data/leads.js` (negocios), `data/perfiles.js`, `data/google.js`; `data/resumen.js` lo escribe `scripts/construir_leads.py` para la portada.
- El avance vive en `localStorage` (`lista.v1`, `lista.filtros`, `lista.tema`) con copia en IndexedDB (`la-lista`). Se guarda solo en cada cambio y con el botón «Guardar progreso»; se pasa al socio con Descargar y Cargar respaldo.

## 6. Criterios de aceptación
- [x] Las cinco páginas abren desde el menú y la hamburguesa, marcan la actual y cierran con «Sigue →»
- [x] Sin errores en consola ni bloqueos de la política de seguridad
- [x] 1440 px y 375 px sin desborde horizontal
- [x] El avance guardado antes del rediseño se sigue viendo
- [x] Una ficha abre desde la lista y desde la agenda, y guarda el estado
- [x] Sin textos internos de desarrollo en pantalla

## 7. Decisiones
- 2026-12-13 — La lista carga fichas por tandas al bajar (scroll infinito): es una herramienta de trabajo, no una landing.
- 2026-12-13 — Las cifras de la portada vienen escritas en el HTML y se actualizan desde `data/resumen.js`, para no cargar 4 MB en el inicio.
- 2026-12-13 — Sin service worker, offline ni 500: es un sitio estático en GitHub Pages.
- 2026-12-14 — Al guardar se junta con lo ya guardado (por negocio gana el cambio más reciente): otra pestaña o una página vuelta con «Atrás» borraba las llamadas nuevas. Las pestañas se sincronizan y «llamadas hoy» usa la fecha local (antes cambiaba de día a las 6 p. m.).
