// node scripts/test.js  (usa datos reales de web/data/datos.json)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CATEGORIAS, CATEGORIAS_MC, carrito, elegir, menuSemana } from '../web/logica.js';

const { recetas, ingredientes, productos } = JSON.parse(await readFile(new URL('../web/data/datos.json', import.meta.url)));

// Siempre se compra más de lo que pide la receta.
for (const [id, r] of Object.entries(recetas)) for (const raciones of [1, 2, 6]) {
  const c = carrito([{ id, raciones }], recetas, ingredientes, productos);
  for (const x of c.compra) {
    const ing = ingredientes[x.i];
    const comprado = x.n * x.producto.tam;
    const necesario = x.producto.ud === 'g' ? x.gramos : x.producto.ud === 'ml' ? x.gramos / (ing.dens ?? 1) : x.gramos / ing.g_ud;
    assert(comprado >= necesario - 1, `${id} x${raciones}: ${x.nombre} compra ${comprado} < necesita ${necesario}`);
  }
}

// 4 huevos -> un paquete de 6 (el más pequeño que cubre), no 12.
const h = elegir(ingredientes.huevo, 240, productos);
assert.equal(h.producto.tam, 6); assert.equal(h.n, 1);
// Más huevos de los que caben en el mayor -> varias unidades del mayor.
assert.equal(elegir(ingredientes.huevo, 60 * 30, productos).n, 3);

// Suma entre recetas: tortilla (4 huevos) + otra tortilla = 8 huevos -> 12 ud en un paquete, no dos de 6.
const dos = carrito([{ id: 'tortilla-de-patatas', raciones: 2 }, { id: 'tortilla-de-patatas', raciones: 2 }], recetas, ingredientes, productos);
assert.equal(dos.compra.find(x => x.i === 'huevo').producto.tam, 12);

// La sal y el aceite no se compran.
assert(!dos.compra.some(x => ingredientes[x.i].despensa));
// "Ya lo tengo": el ingrediente sale de la compra y del total, y pasa a la despensa como manual.
const casa = carrito([{ id: 'tortilla-de-patatas', raciones: 2 }], recetas, ingredientes, productos, { huevo: true });
assert(!casa.compra.some(x => x.i === 'huevo') && casa.despensa.some(x => x.i === 'huevo'));
assert(casa.total < carrito([{ id: 'tortilla-de-patatas', raciones: 2 }], recetas, ingredientes, productos).total);
// Un básico (sal, curry...) se da por tenido; si dices que no lo tienes, entra en la compra con precio.
const sin = carrito([{ id: 'tortilla-de-patatas', raciones: 2 }], recetas, ingredientes, productos, { 'aceite-oliva': false });
assert(sin.compra.some(x => x.i === 'aceite-oliva' && x.coste > 0));
// Las categorías del robot no se mezclan con las normales (el menú y la lista principal no mostrarían sus recetas).
assert(!Object.keys(CATEGORIAS_MC).some(c => c in CATEGORIAS));
// Guarnición = menos de 250 kcal por ración (los desayunos no cuentan).
for (const [id, r] of Object.entries(recetas)) assert.equal(r.guarnicion, r.categoria !== 'desayunos' && r.nutricion.kcal < 250, id);

// Menú semanal: 7 platos distintos con el cupo por categoría, sin guarniciones, estable en la semana y distinto en otra.
const lunes = new Date('2026-12-07T10:00:00Z'), domingo = new Date('2026-12-13T22:00:00Z'), siguiente = new Date('2026-12-14T10:00:00Z');
const m = menuSemana(recetas, lunes);
assert.equal(new Set(m).size, 7);
assert(m.every(id => !recetas[id].guarnicion));
const porCat = m.reduce((c, id) => (c[recetas[id].categoria] = (c[recetas[id].categoria] ?? 0) + 1, c), {});
const huevosOVerdura = (porCat.huevos ?? 0) + (porCat.verduras ?? 0);
assert.deepEqual({ ...porCat, huevos: 0, verduras: 0 }, { carnes: 2, pescado: 2, legumbres: 1, 'pasta-arroz': 1, huevos: 0, verduras: 0 });
assert.equal(huevosOVerdura, 1);
// Durante 52 semanas siempre sale el cupo completo.
for (let w = 0; w < 52; w++) assert.equal(menuSemana(recetas, new Date(lunes.getTime() + w * 7 * 864e5)).length, 7);
assert.deepEqual(menuSemana(recetas, domingo), m);
assert.notDeepEqual(menuSemana(recetas, siguiente), m);

// Horno: se deduce de los pasos.
assert.equal(recetas['pollo-al-horno-con-patatas'].horno, true);
assert.equal(recetas['tortilla-de-patatas'].horno, false);
assert.equal(recetas['tostada-de-pavo-y-queso'].horno, false);
assert.equal(Object.values(recetas).filter(r => r.horno && !CATEGORIAS_MC[r.categoria]).length, 12);

console.log('tests OK');
