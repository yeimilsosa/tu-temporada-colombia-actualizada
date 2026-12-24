/** Vistas de la tienda (plantillas). La interacción se conecta en main.js y gallery.js. */
import { PRODUCTS, CATEGORIES, all, esc, label, activeCategories, small, query, features, waLink, formatCOP, studioClass, categoryImage, productImages, trendIndexes, newIndexes, subcats, catIndex, TREND, TENDENCIAS, TEMPORADAS, PROXIMAMENTE, byId } from "./catalog.js";
import { DESCRIPCIONES, BENEFICIOS } from "../data/tienda.js";
import { state, isSaved } from "./store.js";
import { grid, icon, price, card } from "./ui.js";
import { showcase, showcaseIndexes } from "./showcase.js";

export const SORTS = [
  ["", "Relevancia"],
  ["a", "Precio: menor a mayor"],
  ["d", "Precio: mayor a menor"],
  ["n", "Nombre: A–Z"],
];

/* ---------- Portada ---------- */
const QUOTE_MSG = "Hola, Tu Temporada Colombia. Quiero cotizar un producto que no encontré en el catálogo: ";

export function home() {
  const cats = activeCategories();
  const trend = trendIndexes();
  const thumbs = trend.slice(0, 3).map((i) => productImages(PRODUCTS[i])[0]).filter(Boolean);
  const tile = (c) => {
    const img = c.soon ? "" : categoryImage(c.code);
    const media = c.soon
      ? `<span class="cat-tile__media cat-tile__media--soon"><b>Nueva categoría</b><small>Cuéntanos qué buscas y te lo cotizamos.</small></span>`
      : `<span class="cat-tile__media">${img ? `<img src="${small(img)}" alt="" loading="lazy" decoding="async"${studioClass(img)}>` : ""}</span>`;
    return `<a class="cat-tile" href="#cat-${c.index}">${media}<span class="cat-tile__row"><span class="cat-tile__name">${esc(c.name)}</span><small>${c.soon ? "Nueva" : c.count}</small></span></a>`;
  };
  return `
  <div class="home">
    <div class="wrap">
      <section class="home-hero" aria-label="Destacados">
        <div class="home-hero__promo"><div data-promo-slot></div></div>
        ${trend.length ? `<a class="trend-card" href="#tendencias">
          <span class="trend-card__copy">
            <span class="eyebrow">Tendencias de temporada</span>
            <span class="trend-card__title">${esc(TENDENCIAS.corto)}</span>
            <span class="trend-card__text">${esc(TENDENCIAS.resumen || "")}</span>
          </span>
          <span class="trend-card__foot">
            <span class="btn btn--solid trend-card__btn">Ver la selección ${icon("right")}</span>
            <span class="trend-card__thumbs" aria-hidden="true">${thumbs.map((src) => `<img src="${small(src)}" alt="" decoding="async"${studioClass(src)}>`).join("")}</span>
          </span>
        </a>` : ""}
      </section>

      <section class="perks" aria-label="Por qué comprar en Tu Temporada Colombia">
        ${BENEFICIOS.map((b, k) => `<div class="perk"><span class="perk__n">0${k + 1}</span><div><p class="perk__t">${esc(b.t)}</p><p class="perk__d">${esc(b.d)}</p></div></div>`).join("")}
      </section>

      <section class="home-sec" aria-labelledby="h-cats">
        <div class="home-sec__head">
          <h2 class="home-sec__title" id="h-cats">Compra por categoría</h2>
          <a class="home-sec__link" href="#catalogo">${PRODUCTS.length} productos · ver catálogo completo ${icon("right")}</a>
        </div>
        <div class="cat-grid">
          ${cats.map(tile).join("")}
          <a class="cat-tile cat-tile--all" href="#catalogo"><span class="cat-tile__media cat-tile__media--all"><b>Ver el catálogo completo</b><small>${PRODUCTS.length} productos ${icon("right")}</small></span><span class="cat-tile__row"><span class="cat-tile__name">Todos los productos</span><small>${PRODUCTS.length}</small></span></a>
        </div>
      </section>

      ${trend.length ? `<section class="home-sec trend-band" aria-labelledby="h-trend">
        <div class="trend-band__intro">
          <p class="eyebrow">${esc(TENDENCIAS.etiqueta)}</p>
          <h2 class="home-sec__title" id="h-trend">${esc(TENDENCIAS.titulo)}</h2>
          <p class="trend-band__text">${esc(TENDENCIAS.texto)}</p>
          <a class="home-sec__link" href="#tendencias">Ver todas las tendencias ${icon("right")}</a>
        </div>
        <div class="grid trend-band__grid" data-grid>${trend.map((i) => card(PRODUCTS[i], i)).join("")}</div>
      </section>` : ""}

      <section class="home-sec" aria-labelledby="h-new">
        <div class="home-sec__head">
          <h2 class="home-sec__title" id="h-new">Recién llegados</h2>
          <a class="home-sec__link" href="#catalogo">Ver todo ${icon("right")}</a>
        </div>
        <div class="grid" data-grid>${newIndexes().map((i) => card(PRODUCTS[i], i)).join("")}</div>
      </section>

      <section class="quote-band">
        <div>
          <h2 class="quote-band__title">¿Buscas algo que no está en el catálogo?</h2>
          <p class="quote-band__text">Envíanos el nombre, una foto o un enlace del producto. Te respondemos con precio y disponibilidad, sin compromiso de compra.</p>
        </div>
        <div class="quote-band__cta">
          <a class="btn quote-band__btn" href="${waLink(QUOTE_MSG)}" target="_blank" rel="noopener">${icon("chat")}Pedir cotización por WhatsApp</a>
          <span>+57 316 529 8792</span>
        </div>
      </section>
    </div>
  </div>`;
}

/* ---------- Catálogo y categorías ---------- */
export function market(f) {
  const cats = activeCategories();
  const chips = [`<button type="button" class="chip" data-cat="" aria-pressed="${!f.cat}">Todos <small>${PRODUCTS.length}</small></button>`,
    `<button type="button" class="chip chip--trend" data-cat="${TREND}" aria-pressed="${f.cat === TREND}"><i class="dot" aria-hidden="true"></i>Tendencias <small>${trendIndexes().length}</small></button>`]
    .concat(cats.map((c) => `<button type="button" class="chip" data-cat="${esc(c.code)}" aria-pressed="${f.cat === c.code}">${esc(c.name)} <small>${c.soon ? "Nueva" : c.count}</small></button>`))
    .join("");
  const priceOn = f.min !== "" || f.max !== "";
  return `
  <section class="market" aria-labelledby="h-market">
    <div class="wrap">
      <header class="page-intro" data-market-head>${marketHead(f)}</header>
      <div class="market__bar" data-market-bar>
        <nav class="chips" aria-label="Categorías" data-chips>${chips}</nav>
        <div class="tools">
          <span class="market__count" data-count aria-live="polite"></span>
          <div class="tools__wrap">
            <button type="button" class="tool${priceOn ? " is-active" : ""}" data-price-toggle aria-expanded="false" aria-controls="price-pop">${icon("sliders")}<span class="tool__text">Precio</span></button>
            <form class="price-pop" id="price-pop" data-price-form hidden>
              <div class="price-pop__row">
                <label class="field"><span>Mínimo</span><input name="min" type="number" min="0" inputmode="numeric" placeholder="$" value="${esc(f.min)}"></label>
                <label class="field"><span>Máximo</span><input name="max" type="number" min="0" inputmode="numeric" placeholder="$" value="${esc(f.max)}"></label>
              </div>
              <div class="price-pop__actions">
                <button type="button" class="link-btn" data-price-clear>Limpiar</button>
                <button type="submit" class="btn btn--solid">Aplicar</button>
              </div>
            </form>
          </div>
          <label class="tool tool--select">${icon("sort", "icon tool__sort-icon")}<span class="sr-only">Ordenar</span>
            <select data-sort>${SORTS.map(([v, t]) => `<option value="${v}"${f.sort === v ? " selected" : ""}>${t}</option>`).join("")}</select>
          </label>
        </div>
      </div>
      <div class="subs" data-subs role="group" aria-label="Subcategorías"></div>
      <div class="market__meta" data-meta></div>
      <div class="market__results" data-results></div>
    </div>
  </section>`;
}

/** Encabezado del catálogo: ruta, título y descripción de la categoría (o de Tendencias). */
export function marketHead(f) {
  const crumbs = (name) => `<nav class="crumbs" aria-label="Ruta"><a href="#" data-home>Inicio</a><span aria-hidden="true">/</span>${name ? `<a href="#catalogo">Tienda</a><span aria-hidden="true">/</span><span>${esc(name)}</span>` : `<span>Tienda</span>`}</nav>`;
  if (f.cat === TREND) {
    const t = TEMPORADAS.find((x) => x.n === f.sub) || TENDENCIAS;
    return `${crumbs("Tendencias de temporada")}<p class="eyebrow">${esc(TENDENCIAS.etiqueta)}${f.sub ? ` · ${esc(f.sub)}` : ""}</p><h1 class="page-intro__title" id="h-market">${esc(t.titulo)}</h1><p class="page-intro__text">${esc(t.texto)}</p>${seasons(f)}`;
  }
  if (f.cat) {
    const name = label(f.cat);
    const d = DESCRIPCIONES[f.cat];
    return `${crumbs(name)}<h1 class="page-intro__title" id="h-market">${esc(name)}</h1>${d ? `<p class="page-intro__text">${esc(d)} Te confirmamos disponibilidad por WhatsApp antes de enviar.</p>` : ""}`;
  }
  return `${crumbs("")}<h1 class="page-intro__title" id="h-market">Todos los productos</h1><p class="page-intro__text">${PRODUCTS.length} productos para cada momento, con envíos a toda Colombia.</p>`;
}

/** Tarjetas para elegir temporada dentro de Tendencias (Regreso a Clases, Navidad...). Cada una es un enlace #tendencias/<slug>. */
function seasons(f) {
  const cards = TEMPORADAS.map((t) => {
    const idx = t.ids.map((id) => byId(id)).filter((i) => i >= 0);
    if (!idx.length) return "";
    const img = productImages(PRODUCTS[idx[0]])[0];
    const on = f.sub === t.n || TEMPORADAS.length === 1; // con una sola temporada, es la que se está viendo
    return `<a class="season${on ? " is-active" : ""}" href="#tendencias/${esc(t.slug)}"${on ? ' aria-current="page"' : ""} data-season="${esc(t.slug)}">
      <span class="season__media">${img ? `<img src="${small(img)}" alt="" loading="lazy" decoding="async"${studioClass(img)}>` : ""}</span>
      <span class="season__body"><span class="season__name">${esc(t.n)}</span><span class="season__text">${esc(t.corto || "")}</span><small class="season__count">${idx.length} ${idx.length === 1 ? "producto" : "productos"}</small></span>
      <span class="season__go" aria-hidden="true">${icon("right")}</span>
    </a>`;
  }).join("");
  return cards ? `<nav class="seasons" aria-label="Temporadas">${cards}</nav>` : "";
}

/** Chips de subcategoría de la categoría actual (vacío si no tiene). En Tendencias son las temporadas. */
export function subChips(f) {
  const list = f.cat ? subcats(f.cat) : [];
  if (!list.length || (f.cat === TREND && list.length < 2)) return ""; // con una sola temporada no hay nada que filtrar
  const total = f.cat === TREND ? trendIndexes().length : PRODUCTS.filter((p) => p.c === f.cat).length;
  return [`<button type="button" class="sub" data-sub="" aria-pressed="${!f.sub}">Todas <small>${total}</small></button>`]
    .concat(list.map((s) => `<button type="button" class="sub" data-sub="${esc(s.n)}" aria-pressed="${f.sub === s.n}">${esc(s.n)} <small>${s.idx.length}</small></button>`))
    .join("");
}

/** Categoría nueva sin productos: mensaje para cotizar y lo que va a tener. */
function soonPanel(cat) {
  const name = label(cat);
  const msg = `Hola, Tu Temporada Colombia. Quiero cotizar un producto de ${name.toLowerCase()}: `;
  return `<section class="soon">
    <div class="soon__main">
      <h2 class="soon__title">Estamos armando esta sección</h2>
      <p class="soon__text">Cuéntanos qué producto de ${esc(name.toLowerCase())} buscas y te lo cotizamos sin compromiso.</p>
      <a class="btn btn--solid" href="${waLink(msg)}" target="_blank" rel="noopener">${icon("chat")}Cotizar por WhatsApp</a>
    </div>
    <div class="soon__list">
      <p class="soon__label">Lo que vas a encontrar aquí</p>
      <ul>${(PROXIMAMENTE[cat] || []).map((x) => `<li><span>${esc(x)}</span><small>Próximamente</small></li>`).join("")}</ul>
    </div>
  </section>`;
}

/** Línea de estado: número de productos y filtros activos que se pueden quitar. */
export function meta(f, count) {
  const pills = [];
  if (f.q.trim()) pills.push(`<button type="button" class="pill" data-clear="q">«${esc(f.q.trim())}» ${icon("close")}<span class="sr-only">Quitar búsqueda</span></button>`);
  if (f.min !== "" || f.max !== "") {
    const t = f.min !== "" && f.max !== "" ? `${formatCOP(+f.min)} – ${formatCOP(+f.max)}` : f.min !== "" ? `Desde ${formatCOP(+f.min)}` : `Hasta ${formatCOP(+f.max)}`;
    pills.push(`<button type="button" class="pill" data-clear="price">${t} ${icon("close")}<span class="sr-only">Quitar filtro de precio</span></button>`);
  }
  return pills.join("");
}

export function results(f) {
  const r = query(f);
  if (!r.length && f.cat && PROXIMAMENTE[f.cat] && !PRODUCTS.some((p) => p.c === f.cat)) return { count: 0, html: soonPanel(f.cat) };
  if (!r.length)
    return {
      count: 0,
      html: `<div class="empty"><h2>No hay productos con estos filtros</h2><p>Prueba con otra palabra, cambia el rango de precio o revisa todas las categorías.</p><button type="button" class="btn btn--ghost" data-clear="all">Ver todos los productos</button></div>`,
    };
  // Carrusel destacado de la categoría (js/data/showcases.js): sus productos salen de la cuadrícula
  // para no mostrarse dos veces. El conteo sigue incluyéndolos.
  const featured = f.cat && !f.sub ? showcaseIndexes(f.cat).filter((i) => r.some(([, j]) => j === i)) : [];
  const rest = r.filter(([, j]) => !featured.includes(j));
  return { count: r.length, html: showcase(f.cat, featured) + (rest.length ? grid(rest) : "") };
}

/* ---------- Guardados ---------- */
export function saved() {
  const list = state.saved.filter((i) => PRODUCTS[i]).map((i) => [PRODUCTS[i], i]);
  return `<div class="wrap">
    <header class="page-head">
      <nav class="crumbs" aria-label="Ruta"><a href="#catalogo">Tienda</a><span aria-hidden="true">/</span><span>Guardados</span></nav>
      <h1>Guardados<sup>${list.length || ""}</sup></h1>
    </header>
    ${list.length
      ? grid(list)
      : `<div class="empty"><h2>Aún no tienes productos guardados</h2><p>Toca el corazón de un producto en el catálogo o en su página y aparecerá aquí.</p><a class="btn btn--solid" href="#catalogo">Ver productos</a></div>`}
  </div><div class="related"></div>`;
}

/* ---------- Detalle de producto ---------- */
export function detail(i, d) {
  const p = PRODUCTS[i];
  const v = d.v >= 0 ? p.v[d.v] : null;
  const ref = (v && v.id) || p.id;
  const catIndex = CATEGORIES.findIndex((c) => c[0] === p.c);
  const feats = features(p)
    .map((x) => (x.h ? `<li class="features__h"><h3>${esc(x.h)}</h3></li>` : `<li>${esc(x.t)}</li>`))
    .join("");
  const sizes = p.vl === "Talla";
  const variants = p.v
    ? `<div class="pdp__block" data-variants-block>
        <p class="pdp__label"><span>${sizes ? `Tallas disponibles: ${p.v.map((x) => esc(x.n)).join(", ")}` : `${esc(p.vl || "Opciones")} · ${p.v.length} referencias`}</span><b data-variant-name>${v ? esc(v.n) : sizes ? "Elige tu talla" : ""}</b></p>
        <div class="variants" role="group" aria-label="${esc(p.vl || "Opciones")}">${p.v
          .map((vv, k) => {
            const img = vv.img && vv.img[0];
            return `<button type="button" class="variant${img ? "" : " variant--text"}" data-variant="${k}" aria-pressed="${k === d.v}">${
              img ? `<img src="${small(img)}" alt="" loading="lazy" decoding="async">` : ""
            }${esc(vv.n)}</button>`;
          })
          .join("")}</div>
        ${sizes ? `<p class="pdp__hint">Elige tu talla y consulta la disponibilidad por WhatsApp antes de comprar.</p>
        <a class="btn btn--ghost btn--block pdp__size-check" data-size-check href="#" target="_blank" rel="noopener" aria-disabled="true">${icon("chat")}Consultar disponibilidad de talla</a>` : ""}
      </div>`
    : "";
  const related = all().filter(([q, j]) => q.c === p.c && j !== i).concat(all().filter(([q]) => q.c !== p.c)).slice(0, 4);
  const sv = isSaved(i);

  return `<div class="wrap">
    <div class="pdp">
      <div class="pdp__gallery" data-gallery></div>
      <div class="pdp__info">
        <nav class="crumbs" aria-label="Ruta"><a href="#catalogo">Tienda</a><span aria-hidden="true">/</span><a href="${p.c === TREND ? "#tendencias" : "#cat-" + catIndex}">${esc(label(p.c))}</a></nav>
        <h1>${esc(p.n)}</h1>
        ${ref ? `<p class="pdp__ref">Ref. <span data-ref>${esc(ref)}</span></p>` : ""}
        ${p.pr ? `<p class="pdp__pres">${esc(p.pr)}</p>` : ""}
        ${price(p, "pdp__price")}
        ${variants}
        <div class="pdp__block">
          <p class="pdp__label"><span>Características</span></p>
          <ul class="features">${feats}</ul>
        </div>
        <div class="pdp__buy">
          <div class="pdp__qty">
            <span class="pdp__label"><span>Cantidad</span></span>
            <div class="qty" role="group" aria-label="Cantidad">
              <button type="button" class="qty__btn" data-pdp-step="-1" aria-label="Quitar una unidad">−</button>
              <input class="qty__input" type="number" inputmode="numeric" min="1" max="99" value="1" data-pdp-qty aria-label="Cantidad">
              <button type="button" class="qty__btn" data-pdp-step="1" aria-label="Agregar una unidad">+</button>
            </div>
          </div>
          <button class="btn btn--wa" type="button" data-pdp-order>${icon("chat")}Solicitar pedido por WhatsApp</button>
          <div class="pdp__actions">
            <button class="btn btn--ghost" type="button" data-pdp-cart>${icon("cart")}Agregar al carrito</button>
            <button class="btn btn--ghost btn--icon" type="button" data-save="${i}" aria-pressed="${sv}" aria-label="${sv ? "Quitar de guardados" : "Guardar producto"}">${icon("heart")}</button>
          </div>
          <button class="btn btn--ghost btn--block pdp__share" type="button" data-share-product="${i}">${icon("share")}Compartir producto</button>
        </div>
        <p class="pdp__note">Envíos a toda Colombia. ¿Tienes dudas antes de pedir? <a data-wa-product target="_blank" rel="noopener" href="${waLink(waMessage(p, v))}">Consultar por WhatsApp</a>.</p>
      </div>
    </div>
  </div>
  <section class="related" aria-labelledby="h-rel">
    <div class="wrap">
      <h2 id="h-rel">También te puede interesar</h2>
      ${grid(related)}
    </div>
  </section>`;
}

export function waMessage(p, v) {
  const ref = (v && v.id) || p.id;
  return `Hola, me interesa: ${p.n}${v ? " - " + v.n : ""}${ref ? " (Ref. " + ref + ")" : ""}`;
}
