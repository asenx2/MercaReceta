// Uso:
//   node scripts/catalogo.js                 -> descarga el catálogo de Mercadona a la caché local
//   node scripts/catalogo.js buscar <texto>  -> busca productos en la caché (para rellenar ingredientes.json)
// Almacén (precios/catálogo por código postal): MERCADONA_WH. Por defecto 4568 = CP 45003 (Toledo).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE = join(RAIZ, 'scripts/.cache/catalogo.json');
const BASE = 'https://tienda.mercadona.es/api/categories/';
const WH = `?lang=es&wh=${process.env.MERCADONA_WH ?? '4568'}`;

const getJson = async url => {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};

async function descargar() {
  const raiz = await getJson(BASE + WH);
  const ids = raiz.results.flatMap(c => c.categories.map(s => s.id));
  const productos = {};
  for (let i = 0; i < ids.length; i += 6) { // 6 en paralelo, para no saturar su API
    const lote = await Promise.all(ids.slice(i, i + 6).map(id => getJson(`${BASE}${id}/${WH}`)));
    for (const cat of lote) for (const sub of cat.categories) for (const p of sub.products) {
      const pi = p.price_instructions;
      productos[p.id] = {
        id: p.id, nombre: p.display_name, envase: p.packaging, url: p.share_url, img: p.thumbnail,
        pi: Object.fromEntries(['is_pack', 'pack_size', 'total_units', 'unit_size', 'size_format',
          'unit_price', 'approx_size', 'selling_method', 'drained_weight', 'unit_name'].map(k => [k, pi[k]])),
      };
    }
  }
  await mkdir(dirname(CACHE), { recursive: true });
  await writeFile(CACHE, JSON.stringify(productos));
  console.log(`${Object.keys(productos).length} productos en caché`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...resto] = process.argv.slice(2);
  if (cmd === 'buscar') {
    const q = resto.join(' ').toLowerCase();
    const cat = JSON.parse(await readFile(CACHE, 'utf8'));
    for (const p of Object.values(cat).filter(p => p.nombre.toLowerCase().includes(q)))
      console.log(p.id, '|', p.nombre, '|', p.envase, '|', JSON.stringify(p.pi));
  } else await descargar();
}
