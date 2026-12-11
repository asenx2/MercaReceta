# Historial de cambios

## 2026-12-09
- Carrito: botón "Ver foto" del producto, "Ya lo tengo" / "Ya en casa" reversible; las 7 especias/aceite de despensa tienen producto de Mercadona.
- Pestaña "Robot" con categorías propias `mc-*` (recetas para el robot, texto reescrito).
- 108 recetas del robot importadas de todas las secciones del libro (sopas, entrantes, platos, bebidas, postres, pasteles y panes, básicas, salsas). Total 228 recetas, 213 productos.
- Ingredientes nuevos y hierbas frescas; maicena corregida (producto 9588); cebolla del minestrone corregida a 400 g.
- Nata para cocinar pasa a la nata fresca (10117, ~30 % grasa).
- Revisión: kcal frente al libro, cantidades y disponibilidad de todos los productos en Mercadona (almacén 4568).
- Service worker `mr-19`. El libro de origen (`data/monsieur-cuisine/`) queda fuera del repositorio (derechos de autor, 147 MB).
- Ficha de receta: el enlace "← Recetas" pasa a "Volver" y se añade un botón "Inicio" debajo. Service worker `mr-20`.
- Pestaña "Monsieur" renombrada a "Robot"; quitados del código el código postal y la marca. Service worker `mr-21`.
- Categorías de la lista comprimidas por defecto (abiertas al buscar); quitado el botón "Inicio" suelto de la ficha la pestaña sigue llamándose "Recetas". Service worker `mr-23`.
- Workflow semanal `.github/workflows/precios.yml` (catálogo -> construir -> test -> commit de `web/data/datos.json`).
- El workflow también publica `web/` en Netlify (CLI con secretos `NETLIFY_AUTH_TOKEN` y `NETLIFY_SITE_ID`), cada lunes, a mano y en cada push a `main`.
- `actualizar-precios.bat` (doble clic en Windows, usa el Node de WSL): catálogo -> construir -> test -> commit y push de `web/data/datos.json`. El workflow `publicar.yml` solo despliega `web/` en Netlify en cada push: Mercadona devuelve 403 a las IPs de GitHub (también con Node 22), así que no se descarga el catálogo allí.
- Botonera movida arriba (la etiqueta "Powered by Netlify" tapaba la inferior); el botón fijo de las fichas sube a 64 px. Service worker `mr-24`.
- Ficha de receta: el botón "Añadir al carrito" pasa a círculo con + (✓ si ya está) abajo a la izquierda. Service worker `mr-25`.
- Quitado el menú de la semana de la lista (con su función `menuSemana` y sus tests). Service worker `mr-26`.
