# La Lista: prospección de negocios en México

Dashboard para llamar a negocios **sin página web**, conseguir la cita del demo en la misma semana y cerrar uno de los 5 planes. Arriba van los que más venden y más gente reciben.

## Abrirlo

- **En tu compu:** dentro de esta carpeta corre `python -m http.server 8765` y abre http://localhost:8765. Hace falta un servidor; con doble clic el navegador bloquea el guardado.
- **En GitHub Pages:** sube esta carpeta a un repo (por ejemplo `la-lista`), entra a Settings → Pages → Deploy from branch → `main` / root. Si no quieres que los datos sean públicos, usa un repo privado. GitHub Pages con repo privado requiere un plan de pago.

## Cómo trabajan dos personas

El avance (estados, notas, citas) se guarda en el navegador de cada quien. Para pasárselo:
1. **Guardar progreso** descarga un `.json`.
2. La otra persona usa **Cargar progreso**. Los cambios se combinan: gana el más reciente y las notas se juntan.

## Regenerar los datos (DENUE del INEGI)

```powershell
python -I scripts\construir_leads.py <carpeta-con-los-zip-del-denue> data\leads.js --por-sector 300
```

## Comparar con Google Maps (opcional)

Trae reseñas, estrellas y si de verdad tiene web. Con eso la lista se reordena: más reseñas suben y los que sí tienen web bajan.

1. En Google Cloud crea un proyecto, activa **Places API (New)** y crea una clave de API restringida a esa API.
2. Revisa en la consola cuánta cuota gratis mensual te da el SKU *Text Search Enterprise*, porque las reseñas y la web cobran a ese nivel.
3. Corre:

```powershell
$env:GOOGLE_MAPS_KEY = "tu-clave"
python -I scripts\verificar_google.py data\leads.js data\google.js --limite 900
```

Guarda lo ya consultado y no repite consultas, así que se puede correr por partes. **No subas la clave a GitHub.**

## Fuente y aspectos legales

- Datos: INEGI, Directorio Estadístico Nacional de Unidades Económicas (DENUE), noviembre de 2026. Son de libre uso citando la fuente.
- Antes de llamar, revisa el **REPEP de PROFECO**. Si el número está inscrito, no se llama.

## Publicación

La página está en https://josepht2244.github.io/trejo-dev-prospeccion/ y GitHub Pages la sirve desde la rama `gh-pages`. Para publicar cambios, sube las dos ramas:

```
git push origin main
git push origin main:gh-pages
```
