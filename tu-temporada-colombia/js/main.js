/**
 * Punto de entrada: enrutador por hash y marketplace.
 * Rutas: (vacío) portada · #catalogo todos los productos · #cat-N categoría · #tendencias Tendencias de temporada ·
 * #producto-N detalle · #ref-<código> detalle por código (enlace para compartir) · #favoritos guardados
 * · #carrito carrito. #colecciones redirige al catálogo.
 */
import { PRODUCTS, CATEGORIES, esc, waLink, activeCategories, seo, categoryImage, small, studioClass, TREND, TENDENCIAS, PROXIMAMENTE, trendIndexes, plainOptions, sizeMessage } from "./shop/catalog.js";
import { GRUPOS, EN_BARRA } from "./data/tienda.js";
import { state, toggleSaved, pushRecent, onChange, addToCart, cartCount } from "./shop/store.js";
import { cartView, openOrder, initOrder, closeOrder } from "./shop/order.js";
import { initShare, closeShare, findBySlug } from "./shop/share.js";
import * as V from "./shop/views.js";
import { mountGallery } from "./shop/gallery.js";
import { observe, enterView, swap } from "./shop/motion.js";
import { prefersReducedMotion } from "./core/env.js";
import { initTheme } from "./core/theme.js";
import { initCards } from "./shop/cards.js";
import { initShowcase, syncShowcases } from "./shop/showcase.js";
import { attachPromo, detachPromo } from "./shop/promo.js";
import { initPopup } from "./shop/popup.js";
import { t, initLanguage } from "./core/i18n.js";
import { initAccount, renderAccount, renderCallback, isAccountRoute, isAuthCallback } from "./shop/account.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const app = $("#app");
const header = $("#header");
const toastEl = $(".toast");
const searchInput = $("#hsearch");
const searchClear = $("[data-search-clear]");
const DEFAULT_TITLE = "Tu Temporada Colombia · Tienda en línea";
const smoothScroll = () => (prefersReducedMotion() ? "auto" : "smooth");

let view = null;
/* ---------- Cabecera ---------- */
initLanguage();
initTheme();
initCards();
initShowcase();
const WA_GENERAL = waLink(t("Hola, quiero información de Tu Temporada Colombia."));
$$("[data-wa]").forEach((a) => (a.href = WA_GENERAL));
$("[data-year]").textContent = new Date().getFullYear();

/* Menús de categorías: barra del header, panel «Todas las categorías», menú del celular y pie. */
const cats = activeCategories();
const byCode = Object.fromEntries(cats.map((c) => [c.code, c]));
const countText = (c) => (c.soon ? "Nueva" : `${c.count} ${c.count === 1 ? "producto" : "productos"}`);
const thumb = (c) => {
  const img = c.soon ? "" : categoryImage(c.code);
  return `<span class="cat-thumb${c.soon ? " cat-thumb--soon" : ""}">${img ? `<img src="${small(img)}" alt="" loading="lazy"${studioClass(img)}>` : ""}</span>`;
};
$("[data-catbar]").innerHTML =
  `<a class="catbar__link catbar__link--trend" href="#tendencias" data-catlink="${TREND}"><i class="dot" aria-hidden="true"></i>Tendencias de temporada</a>` +
  cats.map((c, k) => `<a class="catbar__link${k >= EN_BARRA ? " catbar__link--extra" : ""}" href="#cat-${c.index}" data-catlink="${esc(c.code)}">${esc(c.name)}</a>`).join("");
const trendThumbs = trendIndexes().slice(0, 3).map((i) => PRODUCTS[i].img[0]).filter(Boolean);
$("[data-cat-panel]").innerHTML =
  GRUPOS.map((g) => {
    const items = g.c.map((code) => byCode[code]).filter(Boolean);
    return items.length
      ? `<div class="mega__group"><p class="mega__title">${esc(g.t)}</p>${items.map((c) => `<a class="mega__item" href="#cat-${c.index}">${thumb(c)}<span><b>${esc(c.name)}</b><small>${countText(c)}</small></span></a>`).join("")}</div>`
      : "";
  }).join("") +
  `<a class="mega__feature" href="#tendencias"><span class="eyebrow">Tendencias de temporada</span><span class="mega__feature-title">${esc(TENDENCIAS.corto)}</span><span class="trend-card__thumbs" aria-hidden="true">${trendThumbs.map((src) => `<img src="${small(src)}" alt="" loading="lazy">`).join("")}</span><span class="mega__feature-cta">Ver selección →</span></a>`;
$("[data-mobile-cats]").innerHTML = cats.map((c) => `<a href="#cat-${c.index}">${thumb(c)}<span>${esc(c.name)}</span><small>${c.soon ? "Nueva" : c.count}</small></a>`).join("");
$("[data-footer-cats]").innerHTML = cats.map((c) => `<li><a href="#cat-${c.index}">${esc(c.name)}</a></li>`).join("");

/** Marca en la barra la categoría que se está viendo. */
function syncCatbar() {
  const current = view === "market" ? state.filters.cat : "";
  $$("[data-catlink]").forEach((a) => (a.dataset.catlink === current && current ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
}

const catToggle = $("[data-cat-toggle]");
const catPanel = $("#cat-panel");
function setCatPanel(open) {
  catToggle.setAttribute("aria-expanded", String(open));
  catPanel.classList.toggle("is-open", open);
}
catToggle.addEventListener("click", () => setCatPanel(catToggle.getAttribute("aria-expanded") !== "true"));

const menuBtn = $("[data-menu-toggle]");
const menu = $("#mobile-menu");
function setMenu(open) {
  menu.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  menuBtn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${open ? "close" : "menu"}"/></svg>`;
  document.body.style.overflow = open ? "hidden" : "";
}
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));

function syncChrome() {
  header.classList.add("is-visible");
}

/* ---------- Búsqueda (header) ---------- */
const mqMobile = window.matchMedia("(max-width: 760px)");
const setPlaceholder = () => (searchInput.placeholder = mqMobile.matches ? "Buscar productos" : "Buscar por nombre, referencia o categoría");
setPlaceholder();
mqMobile.addEventListener?.("change", setPlaceholder);
let searchT = 0;
searchInput.addEventListener("input", () => {
  state.filters.q = searchInput.value;
  searchClear.hidden = !searchInput.value;
  if (view === "home" && searchInput.value.trim()) { state.filters.cat = ""; state.filters.sub = ""; location.hash = "catalogo"; return; }
  if (view !== "market") return;
  clearTimeout(searchT);
  searchT = setTimeout(() => updateMarket({ animate: true, reveal: true }), 160);
});
$("[data-search-form]").addEventListener("submit", (e) => {
  e.preventDefault();
  state.filters.q = searchInput.value;
  searchInput.blur();
  if (view === "market") updateMarket({ animate: true, reveal: true });
  else { state.filters.cat = ""; state.filters.sub = ""; location.hash = "catalogo"; }
});
searchClear.addEventListener("click", () => {
  searchInput.value = "";
  state.filters.q = "";
  searchClear.hidden = true;
  searchInput.focus();
  if (view === "market") updateMarket({ animate: true });
});

/* ---------- Guardados y acciones globales ---------- */
function updateSavedCount() {
  $$("[data-saved-count]").forEach((el) => (el.textContent = state.saved.length || ""));
  // Todos los corazones del mismo producto (tarjeta, detalle, relacionados) quedan sincronizados.
  $$("[data-save]").forEach((b) => {
    const on = state.saved.includes(+b.dataset.save);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", b.dataset.name ? `${on ? "Quitar de guardados" : "Guardar"}: ${b.dataset.name}` : on ? "Quitar de guardados" : "Guardar producto");
  });
}
onChange(updateSavedCount);
updateSavedCount();

/* ---------- Carrito ---------- */
function updateCart() {
  const n = cartCount();
  $$("[data-cart-count]").forEach((el) => (el.textContent = n || ""));
  if (view === "cart") {
    const y = window.scrollY;
    app.innerHTML = cartView();
    window.scrollTo(0, y);
  }
}
onChange(updateCart);
initOrder({ onCartChange: updateCart });
initShare({ toast });
initAccount({ toast });

/** Agrega al carrito y avisa; si el producto tiene opciones sin elegir, se eligen en el carrito. */
function addAndTell(i, v, q) {
  addToCart(i, v, q);
  const p = PRODUCTS[i];
  toast(p.v && p.v.length && !(v >= 0) ? "Agregado al carrito · elige la opción en el carrito" : `Agregado al carrito (${cartCount()})`);
}

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("is-on");
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove("is-on"), 1900);
}

document.addEventListener("click", (e) => {
  if (!e.target.closest("#cat-panel, [data-cat-toggle]")) setCatPanel(false);
  if (e.target.closest(".skip-link")) {
    e.preventDefault();
    if (view === "market") { landOnMarket(false); app.focus({ preventScroll: true }); }
    else app.focus();
    return;
  }
  const save = e.target.closest("[data-save]");
  if (save) {
    e.preventDefault();
    const i = +save.dataset.save;
    const on = toggleSaved(i);
    save.classList.remove("is-pop");
    if (on) { void save.offsetWidth; save.classList.add("is-pop"); }
    toast(on ? "Guardado" : "Quitado de guardados");
    if (!on && view === "saved") removeSavedCard(save.closest("[data-card]"));
    return;
  }
  const ord = e.target.closest("[data-order]");
  if (ord) {
    e.preventDefault();
    openOrder([{ i: +ord.dataset.order, v: -1, q: 1 }]);
    return;
  }
  const add = e.target.closest("[data-add-cart]");
  if (add) {
    e.preventDefault();
    addAndTell(+add.dataset.addCart, -1, 1);
    return;
  }
  const home = e.target.closest("[data-home]");
  if (home) {
    e.preventDefault();
    setMenu(false);
    goMarket();
    return;
  }
  if (e.target.closest("#mobile-menu a")) setMenu(false);
  if (e.target.closest(".cat-panel a")) setCatPanel(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (document.body.classList.contains("has-order") || document.body.classList.contains("has-share")) return; // se cierran solos
  if (menu.classList.contains("is-open")) setMenu(false);
  setCatPanel(false);
  closePrice();
});

/** En Guardados, quitar el corazón retira la tarjeta. */
function removeSavedCard(cardEl) {
  if (!cardEl) return;
  const done = () => {
    cardEl.remove();
    const sup = $(".page-head sup", app);
    if (sup) sup.textContent = state.saved.length || "";
    if (!$("[data-card]", app)) { app.innerHTML = V.saved(); enterView(app); }
  };
  if (prefersReducedMotion() || !window.gsap) return done();
  window.gsap.to(cardEl, { opacity: 0, scale: 0.97, duration: 0.3, ease: "power2.in", onComplete: done });
}

/** Ir a la portada. */
function goMarket() {
  if (location.hash) history.pushState(null, "", location.pathname + location.search);
  state.filters.cat = "";
  state.filters.sub = "";
  if (view !== "home") route({ land: true });
  else landOnMarket(true);
}

/** Lleva el marketplace al inicio de la página. */
function landOnMarket(smooth) {
  window.scrollTo({ top: 0, behavior: smooth ? smoothScroll() : "auto" });
}

/** Lleva la barra de categorías a la vista si quedó por encima (al cambiar de filtro). */
function revealBar() {
  const bar = $("[data-market-bar]", app);
  if (!bar) return;
  const r = bar.getBoundingClientRect();
  const headerH = header.offsetHeight;
  if (r.top < headerH - 1 && app.getBoundingClientRect().top < headerH) {
    const results = $("[data-results]", app);
    const y = window.scrollY + results.getBoundingClientRect().top - headerH - bar.offsetHeight - 8;
    if (window.scrollY > y) window.scrollTo({ top: y, behavior: smoothScroll() });
  }
}

/* ---------- Enrutador ---------- */
function parse() {
  const raw = location.hash.slice(1);
  if (isAuthCallback(raw)) return { name: "callback" }; // enlace del correo (confirmar cuenta o recuperar contraseña)
  const h = decodeURIComponent(raw);
  if (isAccountRoute(h)) return { name: "account", h };
  if (h.startsWith("producto-")) return { name: "detail", i: +h.slice(9) };
  if (h.startsWith("ref-")) {
    // Enlace compartido: se busca el producto por su código y se deja la ruta normal de la ficha.
    const i = findBySlug(h.slice(4));
    if (i < 0) return { name: "redirect", to: "catalogo" };
    history.replaceState(null, "", `#producto-${i}`);
    return { name: "detail", i };
  }
  if (h === "catalogo" || h === "colecciones") return { name: "market", cat: "", land: true };
  if (h === "tendencias") return { name: "market", cat: TREND, land: true };
  if (h.startsWith("cat-")) {
    const code = (CATEGORIES[+h.slice(4)] || [""])[0];
    return { name: "market", cat: code === "NAVIDAD" ? TREND : code, land: true }; // la antigua «De temporada» es Tendencias
  }
  if (h === "favoritos") return { name: "saved" };
  if (h === "carrito") return { name: "cart" };
  return { name: "home" };
}

function route(opts = {}) {
  const r = parse();
  if (r.name === "redirect") { location.replace("#" + r.to); return; }
  if (r.name === "detail" && !PRODUCTS[r.i]) { location.hash = "catalogo"; return; }
  setCatPanel(false);
  closePrice();

  // Dentro del marketplace solo cambia la cuadrícula
  if (r.name === "market" && view === "market") {
    if (r.cat !== state.filters.cat) state.filters.sub = "";
    state.filters.cat = r.cat;
    updateMarket({ animate: true });
    if (r.land) revealBar();
    return;
  }

  const prev = view;
  view = r.name;
  const market = view === "market";
  document.body.classList.toggle("is-market", market);

  if (view === "home") {
    document.title = DEFAULT_TITLE;
    seo(null);
    closeOrder();
    closeShare();
    app.innerHTML = V.home();
    attachPromo($("[data-promo-slot]", app));
    syncChrome();
    if (prev) window.scrollTo(0, 0);
    observe(app);
  } else if (market) {
    if (r.cat !== state.filters.cat) state.filters.sub = "";
    state.filters.cat = r.cat;
    detachPromo();
    app.innerHTML = V.market(state.filters);
    bindMarket();
    updateMarket({ animate: false });
    syncChrome();
    if (opts.land || r.land || (prev && prev !== "market")) landOnMarket(false);
  } else {
    detachPromo();
    closeOrder();
    closeShare();
    if (view === "saved") {
      document.title = "Guardados · Tu Temporada Colombia";
      seo(null);
      app.innerHTML = V.saved();
    } else if (view === "cart") {
      document.title = "Carrito · Tu Temporada Colombia";
      seo(null);
      app.innerHTML = cartView();
    } else if (view === "account") {
      seo(null);
      renderAccount(app, r.h);
    } else if (view === "callback") {
      seo(null);
      renderCallback(app);
    } else renderDetail(r.i);
    syncChrome();
    window.scrollTo(0, 0);
    enterView(app);
    observe(app);
  }
  syncCatbar();
  $$("[data-nav]").forEach((a) => ((a.dataset.nav === "favoritos" && view === "saved") || (a.dataset.nav === "carrito" && view === "cart") || (a.dataset.nav === "cuenta" && view === "account" && r.h.startsWith("cuenta")) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
}

/* ---------- Marketplace ---------- */
const pricePop = () => $("[data-price-form]", app);
function closePrice() {
  const pop = pricePop();
  if (!pop || pop.hidden) return;
  pop.hidden = true;
  $("[data-price-toggle]", app)?.setAttribute("aria-expanded", "false");
}

function bindMarket() {
  $("[data-sort]", app).addEventListener("change", (e) => {
    state.filters.sort = e.target.value;
    updateMarket({ animate: true, reveal: true });
  });
  $("[data-price-form]", app).addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.filters.min = String(fd.get("min") || "");
    state.filters.max = String(fd.get("max") || "");
    closePrice();
    updateMarket({ animate: true, reveal: true });
  });
}

// Un solo manejador para la vista actual (evita escuchas duplicadas al navegar)
app.addEventListener("click", (e) => {
  if (view === "market") onMarketClick(e);
  else if (view === "detail") onDetailClick(e);
});

function onMarketClick(e) {
  const sub = e.target.closest("[data-sub]");
  if (sub) {
    state.filters.sub = sub.dataset.sub;
    updateMarket({ animate: true, reveal: true });
    return;
  }
  const chip = e.target.closest("[data-cat]");
  if (chip) {
    state.filters.cat = chip.dataset.cat;
    state.filters.sub = "";
    const idx = CATEGORIES.findIndex((c) => c[0] === chip.dataset.cat);
    history.replaceState(null, "", chip.dataset.cat === TREND ? "#tendencias" : idx >= 0 ? `#cat-${idx}` : "#catalogo");
    syncCatbar();
    updateMarket({ animate: true, reveal: true });
    chip.scrollIntoView({ block: "nearest", inline: "nearest", behavior: smoothScroll() });
    return;
  }
  const toggle = e.target.closest("[data-price-toggle]");
  if (toggle) {
    const pop = pricePop();
    pop.hidden = !pop.hidden;
    toggle.setAttribute("aria-expanded", String(!pop.hidden));
    if (!pop.hidden) pop.querySelector("input").focus();
    return;
  }
  if (!e.target.closest(".tools__wrap")) closePrice();
  const clear = e.target.closest("[data-clear], [data-price-clear]");
  if (clear) {
    const what = clear.dataset.clear || "price";
    if (what === "q" || what === "all") { state.filters.q = ""; searchInput.value = ""; searchClear.hidden = true; }
    if (what === "price" || what === "all") { state.filters.min = ""; state.filters.max = ""; }
    if (what === "all") { state.filters.cat = ""; state.filters.sub = ""; state.filters.sort = ""; const s = $("[data-sort]", app); if (s) s.value = ""; }
    closePrice();
    updateMarket({ animate: true, reveal: true });
  }
}

function updateMarket({ animate, reveal } = {}) {
  if (view !== "market" || !$("[data-results]", app)) return; // la búsqueda con retraso puede llegar después de cambiar de página
  const f = state.filters;
  const current = CATEGORIES.find((c) => c[0] === f.cat);
  document.title = f.cat === TREND ? "Tendencias de temporada · Tu Temporada Colombia" : current ? `${current[1]} · Tu Temporada Colombia` : "Todos los productos · Tu Temporada Colombia";
  $("[data-market-head]", app).innerHTML = V.marketHead(f);
  const subs = $("[data-subs]", app);
  subs.innerHTML = V.subChips(f);
  subs.hidden = !subs.innerHTML;
  syncCatbar();
  seo(null);
  $$("[data-cat]", app).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === (f.cat || ""))));
  const priceOn = f.min !== "" || f.max !== "";
  $("[data-price-toggle]", app)?.classList.toggle("is-active", priceOn);
  const form = pricePop();
  if (form) { form.min.value = f.min; form.max.value = f.max; }
  const { count, html } = V.results(f);
  $("[data-meta]", app).innerHTML = V.meta(f, count);
  $("[data-count]", app).textContent = !count && PROXIMAMENTE[f.cat] ? "" : `${count} ${count === 1 ? "producto" : "productos"}`;
  const box = $("[data-results]", app);
  if (animate) swap(box, html, () => syncShowcases(box));
  else { box.innerHTML = html; syncShowcases(box); observe(app); }
  if (reveal) revealBar();
}

/* ---------- Detalle ---------- */
let detailCtx = null;
function onDetailClick(e) {
  if (!detailCtx) return;
  const { p, gal } = detailCtx;
  const qtyInput = $("[data-pdp-qty]", app);
  const qty = () => Math.max(1, Math.min(99, parseInt(qtyInput.value, 10) || 1));
  const step = e.target.closest("[data-pdp-step]");
  if (step) { qtyInput.value = Math.max(1, Math.min(99, qty() + +step.dataset.pdpStep)); return; }
  if (e.target.closest("[data-pdp-order]")) { openOrder([{ i: detailCtx.i, v: detailCtx.v, q: qty() }]); return; }
  if (e.target.closest("[data-pdp-cart]")) { addAndTell(detailCtx.i, detailCtx.v, qty()); return; }
  const sc = e.target.closest("[data-size-check]");
  if (sc && sc.getAttribute("aria-disabled") === "true") {
    e.preventDefault();
    toast("Elige una talla primero");
    $("[data-variants-block]", app)?.scrollIntoView({ behavior: smoothScroll(), block: "center" });
    return;
  }
  const vb = e.target.closest("[data-variant]");
  if (vb && plainOptions(p)) { detailCtx.sync(+vb.dataset.variant); return; } // tallas: no cambian la foto
  if (vb) {
    gal.showVariant(+vb.dataset.variant);
    if (window.innerWidth <= 760) $("[data-gallery]", app).scrollIntoView({ behavior: smoothScroll(), block: "start" });
  }
}

function renderDetail(i) {
  const p = PRODUCTS[i];
  pushRecent(i);
  document.title = `${p.n} · Tu Temporada Colombia`;
  seo(p);
  const d = { i, k: 0, v: -1 };
  app.innerHTML = V.detail(i, d);
  const gal = mountGallery($("[data-gallery]", app), p, d, { onVariant: syncVariant });

  function syncVariant(vi) {
    const v = vi >= 0 ? p.v[vi] : null;
    $$("[data-variant]", app).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.variant === vi)));
    const name = $("[data-variant-name]", app);
    if (name) name.textContent = v ? v.n : p.vl === "Talla" ? "Elige tu talla" : "";
    const ref = $("[data-ref]", app);
    if (ref) ref.textContent = (v && v.id) || p.id || "";
    const wa = $("[data-wa-product]", app);
    if (wa) wa.href = waLink(V.waMessage(p, v));
    const sc = $("[data-size-check]", app);
    if (sc) { sc.href = v ? waLink(sizeMessage(p, v)) : "#"; sc.setAttribute("aria-disabled", String(!v)); }
    if (detailCtx) detailCtx.v = vi;
  }
  detailCtx = { p, gal, i, v: d.v, sync: syncVariant };
  syncVariant(d.v);
}

/* ---------- Arranque ---------- */
window.addEventListener("hashchange", () => route());
route();
initPopup();
