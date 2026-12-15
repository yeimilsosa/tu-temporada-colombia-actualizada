/**
 * Carrito y solicitud de pedido por WhatsApp.
 *
 * - Vista #carrito: líneas con foto, opción (color/diseño), cantidad, subtotal; total del pedido.
 * - Formulario de pedido (diálogo): datos del cliente + productos con cantidad, precio unitario y
 *   total, completados solos. Se abre desde la ficha (un producto), desde las tarjetas o desde el
 *   carrito (todos sus productos).
 * - «Enviar pedido por WhatsApp» arma el mensaje y abre WhatsApp con el número de la tienda
 *   (WHATSAPP en js/data/catalog.js), sin cambiarlo.
 */
import { PRODUCTS, esc, formatCOP, small, productImages, label, waLink } from "./catalog.js";
import { state, setCartQty, setCartVariant, removeFromCart, clearCart, replaceCart } from "./store.js";
import { icon } from "./ui.js";
import { t } from "../core/i18n.js";
import { customerDefaults, recordOrder } from "./account.js";

const variantOf = (p, v) => (p.v && v >= 0 ? p.v[v] : null);
const refOf = (p, v) => (variantOf(p, v) && variantOf(p, v).id) || p.id || "";
const lineTotal = (l) => (PRODUCTS[l.i].p || 0) * l.q;
export const orderTotal = (lines) => lines.reduce((t, l) => t + lineTotal(l), 0);
const needsVariant = (l) => PRODUCTS[l.i].v && PRODUCTS[l.i].v.length && !(l.v >= 0);

function qtyControl(value, attrs, name) {
  return `<div class="qty" role="group" aria-label="Cantidad de ${name}">
    <button type="button" class="qty__btn" ${attrs} data-qty-step="-1" aria-label="Quitar una unidad">−</button>
    <input class="qty__input" type="number" inputmode="numeric" min="1" max="99" value="${value}" ${attrs} data-qty-input aria-label="Cantidad">
    <button type="button" class="qty__btn" ${attrs} data-qty-step="1" aria-label="Agregar una unidad">+</button>
  </div>`;
}

function variantSelect(p, v, attrs) {
  if (!p.v || !p.v.length) return "";
  return `<label class="line__opt"><span>${esc(p.vl || "Opción")}</span>
    <select ${attrs} data-variant-select${v >= 0 ? "" : ' aria-invalid="true"'}>
      <option value="-1"${v >= 0 ? "" : " selected"} disabled>Elige una opción</option>
      ${p.v.map((x, k) => `<option value="${k}"${k === v ? " selected" : ""}>${esc(x.n)}</option>`).join("")}
    </select></label>`;
}

function lineHTML(l, k, scope) {
  const p = PRODUCTS[l.i];
  const vv = variantOf(p, l.v);
  const img = (vv && vv.img && vv.img[0]) || productImages(p)[0];
  const attrs = `data-scope="${scope}" data-k="${k}"`;
  return `<li class="line">
    <a class="line__img" href="#producto-${l.i}" tabindex="-1" aria-hidden="true">${img ? `<img src="${small(img)}" alt="" loading="lazy">` : ""}</a>
    <div class="line__body">
      <a class="line__name" href="#producto-${l.i}">${esc(p.n)}</a>
      <p class="line__meta">${esc(label(p.c))}${refOf(p, l.v) ? ` · Ref. ${esc(refOf(p, l.v))}` : ""}</p>
      ${variantSelect(p, l.v, attrs)}
      <div class="line__row">
        ${qtyControl(l.q, attrs, esc(p.n))}
        <div class="line__price"><small>${formatCOP(p.p)} c/u</small><b>${formatCOP(lineTotal(l))}</b></div>
      </div>
    </div>
    <button type="button" class="line__remove" ${attrs} data-line-remove aria-label="Quitar ${esc(p.n)}">${icon("close")}</button>
  </li>`;
}

/* ---------- Vista del carrito ---------- */
export function cartView() {
  const lines = state.cart.filter((l) => PRODUCTS[l.i]);
  const n = lines.reduce((t, l) => t + l.q, 0);
  return `<div class="wrap">
    <header class="page-head">
      <nav class="crumbs" aria-label="Ruta"><a href="#catalogo">Tienda</a><span aria-hidden="true">/</span><span>Carrito</span></nav>
      <h1>Carrito<sup>${n || ""}</sup></h1>
    </header>
    ${lines.length
      ? `<div class="cart">
          <ul class="cart__lines">${lines.map((l, k) => lineHTML(l, k, "cart")).join("")}</ul>
          <aside class="cart__summary" aria-label="Resumen del pedido">
            <dl>
              <div><dt>Productos</dt><dd>${n} ${n === 1 ? "unidad" : "unidades"}</dd></div>
              <div><dt>Subtotal</dt><dd>${formatCOP(orderTotal(lines))}</dd></div>
              <div class="cart__total"><dt>Total</dt><dd>${formatCOP(orderTotal(lines))}</dd></div>
            </dl>
            <p class="cart__note">El envío se confirma por WhatsApp según tu ciudad.</p>
            <button type="button" class="btn btn--wa btn--block" data-order-cart>${icon("chat")}Solicitar pedido por WhatsApp</button>
            <a class="btn btn--ghost btn--block" href="#catalogo">Seguir comprando</a>
            <button type="button" class="link-btn cart__clear" data-cart-clear>Vaciar carrito</button>
          </aside>
        </div>`
      : `<div class="empty"><h2>Tu carrito está vacío</h2><p>Agrega productos desde el catálogo o desde la página de cada producto.</p><a class="btn btn--solid" href="#catalogo">Ver productos</a></div>`}
  </div>`;
}

/* ---------- Formulario de pedido ---------- */
let dlg = null;
let order = null; // { lines: [{i,v,q}], fromCart: bool }
let lastFocus = null;

function ensureDialog() {
  if (dlg) return dlg;
  dlg = document.createElement("div");
  dlg.className = "order";
  dlg.hidden = true;
  dlg.innerHTML = `<div class="order__backdrop" data-order-close></div>
  <div class="order__panel" role="dialog" aria-modal="true" aria-labelledby="order-title">
    <header class="order__head">
      <h2 id="order-title">Solicitar pedido</h2>
      <button type="button" class="order__x" data-order-close aria-label="Cerrar">${icon("close")}</button>
    </header>
    <form class="order__form" novalidate>
      <section class="order__sec" aria-label="Productos">
        <h3>Productos</h3>
        <ul class="order__lines" data-order-lines></ul>
        <p class="order__total"><span>Total del pedido</span><b data-order-total></b></p>
      </section>
      <section class="order__sec">
        <h3>Tus datos</h3>
        <div class="order__grid">
          <label class="ofield ofield--full"><span>Nombre completo</span><input name="nombre" autocomplete="name" required></label>
          <label class="ofield"><span>Teléfono o WhatsApp</span><input name="telefono" type="tel" inputmode="tel" autocomplete="tel" required></label>
          <label class="ofield"><span>Ciudad y departamento</span><input name="ciudad" autocomplete="address-level2" placeholder="Ej.: Bogotá, Cundinamarca" required></label>
          <label class="ofield ofield--full"><span>Dirección de entrega</span><input name="direccion" autocomplete="street-address" required></label>
          <label class="ofield ofield--full"><span>Observaciones <em>(opcional)</em></span><textarea name="obs" rows="3"></textarea></label>
        </div>
      </section>
      <p class="order__err" data-order-err role="alert" hidden></p>
      <button type="submit" class="btn btn--wa btn--block">${icon("chat")}Enviar pedido por WhatsApp</button>
      <p class="order__note">Se abre WhatsApp con tu pedido listo para enviar. Te confirmamos disponibilidad, costo de envío y tiempo de entrega.</p>
      <div class="order__done" data-order-done hidden></div>
    </form>
  </div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener("click", (e) => { if (e.target.closest("[data-order-close]")) closeOrder(); });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeOrder();
    if (e.key === "Tab") trapFocus(e);
  });
  dlg.querySelector("form").addEventListener("submit", submitOrder);
  dlg.querySelector("form").addEventListener("input", (e) => {
    if (e.target.matches(".ofield input, .ofield textarea")) e.target.removeAttribute("aria-invalid");
  });
  // Recuerda los datos del cliente en este navegador para el próximo pedido.
  try {
    const saved = JSON.parse(localStorage.getItem("cliente") || "{}");
    for (const [k, v] of Object.entries(saved)) { const f = dlg.querySelector(`[name="${k}"]`); if (f && k !== "obs") f.value = v; }
  } catch (e) { /* sin almacenamiento */ }
  return dlg;
}

function trapFocus(e) {
  const f = [...dlg.querySelectorAll("button, input, select, textarea, a[href]")].filter((x) => !x.disabled && x.offsetParent);
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
}

function renderOrderLines() {
  dlg.querySelector("[data-order-lines]").innerHTML = order.lines.map((l, k) => lineHTML(l, k, "order")).join("");
  dlg.querySelector("[data-order-total]").textContent = formatCOP(orderTotal(order.lines));
  dlg.querySelectorAll("[data-scope=order][data-line-remove]").forEach((b) => (b.hidden = order.lines.length < 2));
}

/** Abre el formulario. lines: [{i,v,q}]; fromCart: si viene del carrito (las cantidades se sincronizan). */
export function openOrder(lines, fromCart = false) {
  ensureDialog();
  order = { lines: lines.map((l) => ({ ...l })), fromCart, recorded: false };
  // Con sesión iniciada: los campos vacíos se completan con los datos de «Mi cuenta».
  for (const [k, v] of Object.entries(customerDefaults())) { const f = dlg.querySelector(`[name="${k}"]`); if (f && !f.value && v) f.value = v; }
  dlg.querySelector("[data-order-err]").hidden = true;
  dlg.querySelector("[data-order-done]").hidden = true;
  dlg.querySelector("#order-title").textContent = order.lines.length > 1 ? `Solicitar pedido · ${order.lines.length} productos` : "Solicitar pedido";
  renderOrderLines();
  lastFocus = document.activeElement;
  dlg.hidden = false;
  document.body.classList.add("has-order");
  requestAnimationFrame(() => {
    dlg.classList.add("is-open");
    const first = dlg.querySelector('[data-variant-select][aria-invalid="true"]') || dlg.querySelector('[name="nombre"]');
    first.focus({ preventScroll: true });
  });
}

export function closeOrder() {
  if (!dlg || dlg.hidden) return;
  dlg.classList.remove("is-open");
  document.body.classList.remove("has-order");
  setTimeout(() => (dlg.hidden = true), 200);
  lastFocus?.focus?.({ preventScroll: true });
}

export function orderMessage(lines, c) {
  const prods = lines
    .map((l) => {
      const p = PRODUCTS[l.i];
      const v = variantOf(p, l.v);
      return [
        `- ${p.n}${v ? ` (${t(p.vl || "Opción")}: ${v.n})` : ""}`,
        `- ${t("Código ID")}: ${refOf(p, l.v)}`,
        `- ${t("Cantidad")}: ${l.q}`,
        `- ${t("Precio unitario")}: ${formatCOP(p.p)}`,
        `- ${t("Total")}: ${formatCOP(lineTotal(l))}`,
      ].join("\n");
    })
    .join("\n\n");
  return [
    t("Hola, Tu Temporada Colombia. Quiero realizar el siguiente pedido:"),
    "",
    t("PRODUCTOS:"),
    prods,
    ...(lines.length > 1 ? ["", `${t("TOTAL DEL PEDIDO")}: ${formatCOP(orderTotal(lines))}`] : []),
    "",
    t("DATOS DEL CLIENTE:"),
    `- ${t("Nombre")}: ${c.nombre}`,
    `- ${t("Teléfono")}: ${c.telefono}`,
    `- ${t("Ciudad")}: ${c.ciudad}`,
    `- ${t("Dirección")}: ${c.direccion}`,
    "",
    `${t("Observaciones")}: ${c.obs || t("Ninguna")}`,
    "",
    t("Por favor, confirmen la disponibilidad y el proceso de entrega."),
  ].join("\n");
}

function submitOrder(e) {
  e.preventDefault();
  const form = e.target;
  const err = dlg.querySelector("[data-order-err]");
  const c = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));
  const bad = [];
  const mark = (name, ok) => { const f = form.elements[name]; if (!ok) { f.setAttribute("aria-invalid", "true"); bad.push(f); } else f.removeAttribute("aria-invalid"); };
  mark("nombre", c.nombre.length >= 3);
  mark("telefono", c.telefono.replace(/\D/g, "").length >= 7);
  mark("ciudad", c.ciudad.length >= 3);
  mark("direccion", c.direccion.length >= 5);
  const missingVar = order.lines.findIndex(needsVariant);
  if (missingVar >= 0) bad.unshift(dlg.querySelectorAll("[data-scope=order][data-variant-select]")[0]);
  if (bad.length) {
    err.textContent = missingVar >= 0 ? "Elige el color o diseño de cada producto y completa tus datos." : "Completa los campos marcados para enviar tu pedido.";
    err.hidden = false;
    (dlg.querySelector('[data-variant-select][aria-invalid="true"]') || bad[0])?.focus();
    return;
  }
  err.hidden = true;
  try { const { obs, ...keep } = c; localStorage.setItem("cliente", JSON.stringify(keep)); } catch (e2) { /* sin almacenamiento */ }
  const url = waLink(orderMessage(order.lines, c));
  let opened = false;
  try { const w = window.open(url, "_blank"); if (w) { w.opener = null; opened = true; } } catch (e3) { /* bloqueado */ }
  const done = dlg.querySelector("[data-order-done]");
  done.innerHTML = `<p><b>${opened ? "Abrimos WhatsApp con tu pedido." : "Tu pedido está listo."}</b> ${opened ? "Si no se abrió, usa este botón." : "Toca el botón para enviarlo."}</p>
    <a class="btn btn--wa" href="${url}" target="_blank" rel="noopener">${icon("chat")}Abrir WhatsApp</a>
    ${order.fromCart ? `<button type="button" class="link-btn" data-cart-clear-after>Vaciar el carrito</button>` : ""}`;
  done.hidden = false;
  // Con sesión iniciada, el pedido queda en «Mis pedidos» (una sola vez por formulario).
  if (!order.recorded) {
    order.recorded = true;
    const resolved = order.lines.map((l) => { const p = PRODUCTS[l.i]; return { p, v: variantOf(p, l.v), q: l.q, ref: refOf(p, l.v) }; });
    recordOrder(resolved, orderTotal(order.lines), c).then((ok) => {
      if (!ok || done.hidden) return;
      done.insertAdjacentHTML("beforeend", `<p class="order__saved">${t("Guardamos este pedido en tu cuenta.")} <a href="#cuenta/pedidos" data-order-close>${t("Ver mis pedidos")}</a></p>`);
    });
  }
  done.querySelector("[data-cart-clear-after]")?.addEventListener("click", () => { clearCart(); closeOrder(); });
}

/* ---------- Interacción compartida (carrito y formulario) ---------- */
function linesFor(scope) { return scope === "order" ? order.lines : state.cart; }
export function initOrder({ onCartChange }) {
  const handle = (el, fn) => {
    const scope = el.dataset.scope;
    const k = +el.dataset.k;
    const lines = linesFor(scope);
    if (!lines[k]) return;
    if (scope === "cart") fn({ cart: true, k, line: lines[k] });
    else { fn({ cart: false, k, line: lines[k] }); if (order.fromCart) syncCartFromOrder(); renderOrderLines(); }
  };
  document.addEventListener("click", (e) => {
    const step = e.target.closest("[data-qty-step][data-scope]");
    if (step) return handle(step, ({ cart, k, line }) => {
      const q = Math.max(1, Math.min(99, line.q + +step.dataset.qtyStep));
      if (cart) setCartQty(k, q); else line.q = q;
    });
    const rm = e.target.closest("[data-line-remove][data-scope]");
    if (rm) return handle(rm, ({ cart, k }) => {
      if (cart) removeFromCart(k); else order.lines.splice(k, 1);
    });
    if (e.target.closest("[data-cart-clear]")) { clearCart(); return; }
    if (e.target.closest("[data-order-cart]")) {
      const lines = state.cart.filter((l) => PRODUCTS[l.i]);
      if (lines.length) openOrder(lines, true);
    }
  });
  document.addEventListener("change", (e) => {
    const inp = e.target.closest("[data-qty-input][data-scope]");
    if (inp) return handle(inp, ({ cart, k, line }) => {
      const q = Math.max(1, Math.min(99, parseInt(inp.value, 10) || 1));
      if (cart) setCartQty(k, q); else line.q = q;
    });
    const sel = e.target.closest("[data-variant-select][data-scope]");
    if (sel) return handle(sel, ({ cart, k, line }) => {
      const v = +sel.value;
      if (cart) setCartVariant(k, v);
      else {
        const other = order.lines.findIndex((l, j) => j !== k && l.i === line.i && l.v === v);
        if (other >= 0) { order.lines[other].q = Math.min(99, order.lines[other].q + line.q); order.lines.splice(k, 1); }
        else line.v = v;
      }
    });
  });
  onCartChange?.();
}

/** Si el formulario se abrió desde el carrito, los cambios de cantidad u opción se guardan en el carrito. */
function syncCartFromOrder() { replaceCart(order.lines); }
