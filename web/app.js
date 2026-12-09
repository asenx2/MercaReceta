import { CATEGORIAS, CATEGORIAS_MC, carrito, menuSemana } from './logica.js';

const datos = await (await fetch('data/datos.json')).json();
const { recetas, ingredientes, productos } = datos;
const app = document.getElementById('app');

// Estado en el móvil: recetas elegidas, raciones por receta y artículos ya metidos en la cesta.
const est = JSON.parse(localStorage.getItem('mr') ?? '{}');
est.sel ??= {}; est.rac ??= {}; est.hecho ??= {}; est.casa ??= {};
const guardar = () => localStorage.setItem('mr', JSON.stringify(est));
const raciones = id => est.rac[id] ?? recetas[id].raciones;
const seleccion = () => Object.keys(est.sel).filter(id => recetas[id]).map(id => ({ id, raciones: raciones(id) }));

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = x => String(Math.round(x * 10) / 10).replace('.', ',');
const eur = x => x.toFixed(2).replace('.', ',') + ' €';
const tam = p => p.ud === 'ud' ? `${p.tam} ud` : p.tam >= 1000 ? `${num(p.tam / 1000)} ${p.ud === 'g' ? 'kg' : 'l'}` : `${p.tam} ${p.ud}`;
const cant = ({ q, u }, f) => u === 'ud' ? num(q * f) : `${Math.round(q * f)} ${u}`;

let busqueda = '';
let cats = CATEGORIAS; // categorías de la lista que se está viendo (recetas normales o del robot)
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const tarjeta = ([id, r]) => `
  <a class="tarjeta" href="#/receta/${esc(id)}">
    <span class="em">${esc(r.emoji ?? '🍽️')}</span>
    <span class="tx"><b>${esc(r.nombre)}</b>${r.guarnicion ? ' <span class="etq">Guarnición</span>' : ''}${r.horno ? ' <span class="etq">Horno</span>' : ''}<br><small>${r.nutricion.kcal} kcal/ración · ${r.minutos} min</small></span>
    <button class="mas ${est.sel[id] ? '' : 'sec'}" data-acc="alternar" data-id="${esc(id)}" aria-label="${est.sel[id] ? 'Quitar del carrito' : 'Añadir al carrito'}">${est.sel[id] ? '✓' : '+'}</button>
  </a>`;

function listaHtml() {
  const q = norm(busqueda.trim());
  const secciones = Object.entries(cats).map(([c, nombre]) => {
    const rs = Object.entries(recetas).filter(([, r]) => r.categoria === c && (!q || norm(r.nombre).includes(q)));
    return rs.length ? `<details${q ? " open" : ""}><summary>${esc(nombre)} <small>(${rs.length})</small></summary>${rs.map(tarjeta).join('')}</details>` : '';
  }).join('');
  const menu = q || cats !== CATEGORIAS ? '' : `<details open><summary>Menú de la semana</summary>
    ${menuSemana(recetas).map(id => tarjeta([id, recetas[id]])).join('')}
    <button class="sec" data-acc="menu">Añadir el menú al carrito</button></details>`;
  return menu + (secciones || `<p class="vacio">${q || cats === CATEGORIAS ? 'Sin resultados.' : 'Aún no hay recetas del robot.'}</p>`);
}

function vistaLista() {
  return `<input type="search" id="q" placeholder="Buscar receta…" aria-label="Buscar receta" value="${esc(busqueda)}"><div id="lista">${listaHtml()}</div>`;
}

function vistaReceta(id) {
  const r = recetas[id];
  if (!r) return '<p class="vacio">Receta no encontrada.</p>';
  const n = raciones(id), f = n / r.raciones, nu = r.nutricion;
  const fila = i => `<li><span>${esc(ingredientes[i.i].nombre)}</span><span>${cant(i, f)}</span></li>`;
  return `
    <a href="#/${CATEGORIAS_MC[r.categoria] ? 'robot' : ''}" class="peq">Volver</a>
    <h2>${esc(r.emoji ?? '')} ${esc(r.nombre)}</h2>
    <p class="peq">⏱ ${r.minutos} min de preparación${r.horno ? ' · 🔥 Requiere horno' : ''}</p>
    <div class="macros"><b>${nu.kcal} kcal</b> por ración<br>${nu.prot} g proteínas · ${nu.grasa} g grasas · ${nu.hc} g hidratos
      <br><small class="peq">Valores aproximados</small></div>
    <div class="fila"><h2>Ingredientes</h2>
      <label>Raciones <select data-acc="raciones" data-id="${esc(id)}">
        ${[1, 2, 4, 6].map(x => `<option ${x === n ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <ul class="ing">${r.ingredientes.filter(i => !ingredientes[i.i].despensa).map(fila).join('')}</ul>
    <p class="peq">Probablemente ya tienes:</p>
    <ul class="ing">${r.ingredientes.filter(i => ingredientes[i.i].despensa).map(fila).join('')}</ul>
    <h2>Preparación</h2><ol>${r.pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
    <button class="fijo ${est.sel[id] ? 'sec' : ''}" data-acc="alternar" data-id="${esc(id)}" aria-label="${est.sel[id] ? 'Quitar del carrito' : 'Añadir al carrito'}">${est.sel[id] ? '✓' : '+'}</button>`;
}

function textoLista(c) {
  return c.compra.map(x => `${x.n} × ${x.producto.nombre} (${tam(x.producto)})`).join('\n');
}

function vistaCarrito() {
  const sel = seleccion();
  if (!sel.length) return '<p class="vacio">El carrito está vacío.<br>Elige recetas con el botón +.</p>';
  const c = carrito(sel, recetas, ingredientes, productos, est.casa);
  return `
    <h2>Recetas elegidas</h2>
    ${sel.map(({ id, raciones: n }) => `<div class="fila peq"><span>${esc(recetas[id].emoji ?? '')} ${esc(recetas[id].nombre)} · ${n} rac.</span>
      <button class="sec" data-acc="alternar" data-id="${esc(id)}">Quitar</button></div>`).join('')}
    <h2>Comprar en Mercadona</h2>
    ${c.compra.map(x => `
      <label class="item ${est.hecho[x.producto.id] ? 'hecho' : ''}">
        <input type="checkbox" data-acc="hecho" data-id="${x.producto.id}" ${est.hecho[x.producto.id] ? 'checked' : ''}>
        <span><b>${x.n} × ${esc(x.producto.nombre)}</b> <small class="peq">(${tam(x.producto)})</small>
          ${x.producto.img ? `<button type="button" class="sec peq-b" data-acc="foto" data-id="${x.producto.id}">${fotos[x.producto.id] ? 'Ocultar foto' : 'Ver foto'}</button>` : ''}
          <button type="button" class="sec peq-b" data-acc="casa" data-id="${x.i}">Ya lo tengo</button><br>
          ${x.producto.img && fotos[x.producto.id] ? `<img class="foto" loading="lazy" alt="${esc(x.producto.nombre)}" src="${esc(x.producto.img)}"><br>` : ''}
          <small class="peq">Necesitas ~${x.gramos} g · ${eur(x.coste)} · </small><a href="${esc(x.producto.url)}" target="_blank" rel="noopener noreferrer">ver en Mercadona</a>
</span>
      </label>`).join('')}
    <div class="total">Total estimado: ${eur(c.total)}</div>
    <p class="peq">Ya en casa: ${c.despensa.map(d => `<button type="button" class="sec peq-b" data-acc="compra" data-id="${esc(d.i)}" title="Volver a la compra">${esc(d.nombre)} ✕</button>`).join(' ') || '—'}</p>
    <p class="peq">Precios y catálogo de Mercadona a fecha ${esc(datos.actualizado)}; pueden variar.</p>
    <div class="fila"><button data-acc="copiar">Copiar lista</button><button class="sec" data-acc="vaciar">Vaciar carrito</button></div>`;
}

function pintar() {
  const [, ruta, id] = location.hash.split('/');
  cats = ruta === 'robot' ? CATEGORIAS_MC : CATEGORIAS;
  app.innerHTML = ruta === 'receta' ? vistaReceta(id) : ruta === 'carrito' ? vistaCarrito() : vistaLista();
  document.getElementById('nav-recetas').classList.toggle('act', ruta !== 'carrito' && ruta !== 'robot');
  document.getElementById('nav-robot').classList.toggle('act', ruta === 'robot');
  document.getElementById('nav-carrito').classList.toggle('act', ruta === 'carrito');
  document.getElementById('n').textContent = seleccion().length || '';
}

const fotos = {}; // fotos desplegadas en el carrito (solo en esta sesión)
app.addEventListener('click', async e => {
  const el = e.target.closest('[data-acc]'); if (!el) return;
  const { acc, id } = el.dataset;
  if (acc === 'alternar') { e.preventDefault(); if (est.sel[id]) delete est.sel[id]; else est.sel[id] = true; }
  else if (acc === 'foto') { e.preventDefault(); if (fotos[id]) delete fotos[id]; else fotos[id] = true; pintar(); return; }
  else if (acc === 'casa') est.casa[id] = true;
  else if (acc === 'compra') est.casa[id] = false;
  else if (acc === 'menu') menuSemana(recetas).forEach(id => { est.sel[id] = true; });
  else if (acc === 'vaciar') { if (!confirm('¿Vaciar el carrito?')) return; est.sel = {}; est.hecho = {}; }
  else if (acc === 'copiar') {
    const t = textoLista(carrito(seleccion(), recetas, ingredientes, productos, est.casa));
    try { await navigator.clipboard.writeText(t); el.textContent = 'Copiada ✓'; } catch { prompt('Copia la lista:', t); }
    return;
  } else return;
  guardar(); pintar();
});
app.addEventListener('change', e => {
  const el = e.target.closest('[data-acc]'); if (!el) return;
  if (el.dataset.acc === 'raciones') est.rac[el.dataset.id] = Number(el.value);
  else if (el.dataset.acc === 'hecho') { if (el.checked) est.hecho[el.dataset.id] = true; else delete est.hecho[el.dataset.id]; }
  guardar(); pintar();
});
app.addEventListener('input', e => {
  if (e.target.id !== 'q') return;
  busqueda = e.target.value;
  document.getElementById('lista').innerHTML = listaHtml();
});
addEventListener('hashchange', () => { pintar(); scrollTo(0, 0); });
pintar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
