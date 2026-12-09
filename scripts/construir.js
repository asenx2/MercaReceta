// Valida data/ y genera web/data/datos.json (recetas + ingredientes + solo los productos usados).
// Uso: node scripts/construir.js   (requiere haber ejecutado antes: node scripts/catalogo.js)
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIAS, CATEGORIAS_MC, nutricion } from '../web/logica.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = async f => JSON.parse(await readFile(join(RAIZ, f), 'utf8'));
const errores = [];
const falla = m => errores.push(m);

const ingredientes = await leer('data/ingredientes.json');
const cache = await leer('scripts/.cache/catalogo.json').catch(() => { throw new Error('Falta la caché: ejecuta node scripts/catalogo.js'); });

// Normaliza un producto de Mercadona a { tam, ud } por unidad de compra.
// En latas/tarros manda el peso escurrido; en packs unit_size ya es el total.
function normalizar(p) {
  const { unit_size, drained_weight, size_format, unit_price } = p.pi;
  const base = drained_weight ?? unit_size;
  if (base == null) return null; // peso variable: no se puede calcular
  const [tam, ud] = size_format === 'kg' ? [base * 1000, 'g'] : size_format === 'l' ? [base * 1000, 'ml']
    : size_format === 'g' || size_format === 'ml' ? [base, size_format] : [base, 'ud'];
  return { id: p.id, nombre: p.nombre, envase: p.envase, tam: Math.round(tam), ud, precio: Number(unit_price), url: p.url, img: p.img };
}

const productos = {};
for (const [k, ing] of Object.entries(ingredientes)) {
  for (const key of ['kcal', 'prot', 'grasa', 'hc']) if (typeof ing[key] !== 'number') falla(`ingrediente ${k}: falta ${key}`);
  if (!ing.productos?.length) { falla(`ingrediente ${k}: sin productos de Mercadona`); continue; }
  for (const id of ing.productos) {
    const n = cache[id] && normalizar(cache[id]);
    if (!n) { falla(`ingrediente ${k}: producto ${id} no está en el catálogo o no tiene tamaño`); continue; }
    if (n.ud === 'ud' && !ing.g_ud) falla(`ingrediente ${k}: producto en unidades, falta g_ud`);
    productos[id] = n;
  }
}

const recetas = {};
for (const f of (await readdir(join(RAIZ, 'data/recetas'))).filter(f => f.endsWith('.json'))) {
  const id = f.slice(0, -5), r = await leer(`data/recetas/${f}`);
  if (!r.nombre || !r.raciones || !r.pasos?.length || !r.ingredientes?.length) falla(`receta ${id}: faltan campos`);
  if (!CATEGORIAS[r.categoria] && !CATEGORIAS_MC[r.categoria]) falla(`receta ${id}: categoría inválida "${r.categoria}"`);
  for (const { i, q, u } of r.ingredientes) {
    const ing = ingredientes[i];
    if (!ing) { falla(`receta ${id}: ingrediente desconocido "${i}"`); continue; }
    if (!(q > 0) || !['g', 'ml', 'ud'].includes(u)) falla(`receta ${id}: cantidad/unidad inválida en "${i}"`);
    if (u === 'ud' && !ing.g_ud) falla(`receta ${id}: "${i}" en ud pero sin g_ud`);
  }
  recetas[id] = r;
}
if (errores.length) { console.error(errores.join('\n')); process.exit(1); }

for (const r of Object.values(recetas)) {
  r.nutricion = nutricion(r, ingredientes);
  r.horno = r.pasos.some(p => /horn(o|ea)/i.test(p)); // requiere horno
  r.guarnicion = r.categoria !== 'desayunos' && r.nutricion.kcal < 250; // acompañamiento, no plato único
}
await mkdir(join(RAIZ, 'web/data'), { recursive: true });
await writeFile(join(RAIZ, 'web/data/datos.json'),
  JSON.stringify({ actualizado: new Date().toISOString().slice(0, 10), recetas, ingredientes, productos }));
console.log(`OK: ${Object.keys(recetas).length} recetas, ${Object.keys(productos).length} productos`);
for (const [id, r] of Object.entries(recetas)) console.log(` ${id}: ${r.nutricion.kcal} kcal/ración`);
