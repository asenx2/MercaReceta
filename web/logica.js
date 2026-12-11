// Lógica pura (sin DOM): la usan la web y los tests.

// Categorías de receta, en el orden en que se muestran.
export const CATEGORIAS = {
  desayunos: 'Desayunos', carnes: 'Carnes', pescado: 'Pescado', legumbres: 'Legumbres',
  'pasta-arroz': 'Pasta y arroz', huevos: 'Huevos', verduras: 'Verduras', cremas: 'Cremas y sopas',
};
// Categorías del libro del robot de cocina (las recetas con una de estas categorías solo salen en su pestaña).
export const CATEGORIAS_MC = {
  'mc-basicas': 'Recetas básicas', 'mc-salsas': 'Salsas y cremas para untar', 'mc-sopas': 'Sopas, cremas y ensaladas',
  'mc-entrantes': 'Entrantes y guarniciones', 'mc-principales': 'Carne, pescado y hortalizas', 'mc-bebidas': 'Bebidas',
  'mc-postres': 'Postres y platos dulces', 'mc-pasteles': 'Pasteles y panes',
};
// shortcut: ml y g se tratan con densidad 1 salvo `dens` explícita en el ingrediente; afinar si aparecen líquidos raros.

// Gramos de un ingrediente: `u` es g, ml o ud.
export const gramos = (ing, q, u) => u === 'g' ? q : u === 'ml' ? q * (ing.dens ?? 1) : q * ing.g_ud;

// Nutrición por ración de una receta.
export function nutricion(receta, ingredientes) {
  const t = { kcal: 0, prot: 0, grasa: 0, hc: 0 };
  for (const { i, q, u } of receta.ingredientes) {
    const ing = ingredientes[i], f = gramos(ing, q, u) / 100;
    for (const k in t) t[k] += ing[k] * f;
  }
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v / receta.raciones)]));
}

// Paquete más pequeño que cubre lo necesario; si ninguno llega, varias unidades del mayor.
export function elegir(ing, gr, productos) {
  const aUd = p => p.ud === 'g' ? gr : p.ud === 'ml' ? gr / (ing.dens ?? 1) : gr / ing.g_ud;
  const lista = ing.productos.map(id => productos[id]).sort((a, b) => a.tam - b.tam);
  const p = lista.find(p => p.tam >= aUd(p)) ?? lista.at(-1);
  const n = Math.ceil(aUd(p) / p.tam - 1e-9);
  return { producto: p, n, coste: n * p.precio };
}

// enCasa = { ingrediente: true|false }: lo que el usuario dice tener o no; sin dato, solo los básicos (despensa) se dan por tenidos
// sel = [{ id, raciones }] -> { compra: [...], despensa: [...], total }
export function carrito(sel, recetas, ingredientes, productos, enCasa = {}) {
  const suma = {};
  for (const { id, raciones } of sel) {
    const r = recetas[id], f = raciones / r.raciones;
    for (const { i, q, u } of r.ingredientes) suma[i] = (suma[i] ?? 0) + gramos(ingredientes[i], q, u) * f;
  }
  const compra = [], despensa = [];
  for (const [i, gr] of Object.entries(suma)) {
    const ing = ingredientes[i];
    if (enCasa[i] ?? !!ing.despensa) despensa.push({ i, nombre: ing.nombre });
    else compra.push({ i, nombre: ing.nombre, gramos: Math.round(gr), ...elegir(ing, gr, productos) });
  }
  compra.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return { compra, despensa, total: compra.reduce((s, x) => s + x.coste, 0) };
}
