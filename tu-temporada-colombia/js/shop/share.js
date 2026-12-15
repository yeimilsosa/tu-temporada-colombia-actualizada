/**
 * Compartir producto: WhatsApp (principal), copiar enlace y menú nativo del dispositivo.
 *
 * Enlace propio de cada producto, por su código (no por su posición en el catálogo, que cambia
 * cuando se retiran productos):
 *   - /p/<código>/  → página que genera el build (scripts/build-web.mjs) con la foto, el nombre y el
 *                     precio para la vista previa de WhatsApp/Facebook; redirige a la ficha.
 *   - #ref-<código> → la misma ficha dentro de la tienda (se usa si la página /p/ no está publicada,
 *                     por ejemplo en desarrollo local).
 */
import { PRODUCTS, esc, formatCOP, small, productImages } from "./catalog.js";
import { t } from "../core/i18n.js";
import { icon } from "./ui.js";

export const productSlug = (p) => String(p.id || "").toLowerCase();
export const findBySlug = (slug) => PRODUCTS.findIndex((p) => productSlug(p) === String(slug).toLowerCase());

const base = () => location.origin + location.pathname.replace(/index\.html$/, "");

// ¿Están publicadas las páginas /p/? Se comprueba una vez, con el primer producto.
let pagesOK = null;
function sharePagesAvailable() {
  if (!pagesOK) {
    const first = PRODUCTS.find((p) => p.id);
    pagesOK = !first || location.protocol === "file:"
      ? Promise.resolve(false)
      : fetch(`${base()}p/${encodeURIComponent(productSlug(first))}/`, { method: "HEAD", cache: "no-store" })
          .then((r) => r.ok && (r.headers.get("content-type") || "").includes("html"))
          .catch(() => false);
  }
  return pagesOK;
}

export async function productUrl(p) {
  const slug = encodeURIComponent(productSlug(p));
  return (await sharePagesAvailable()) ? `${base()}p/${slug}/` : `${base()}#ref-${slug}`;
}

/** Descripción breve: las primeras características (sin subtítulos). */
function brief(p) {
  const f = (p.f || []).filter((x) => !x.startsWith("##")).slice(0, 3);
  if (!f.length) return "";
  const s = f.map((x, k) => (k ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(", ");
  return s.length > 160 ? s.slice(0, 157).replace(/[ ,]+\S*$/, "") + "…" : s + ".";
}

export function shareMessage(p, url) {
  const d = brief(p);
  return [
    t("¡Mira este producto de Tu Temporada Colombia!"),
    "",
    t("Producto: {name}", { name: p.n }),
    ...(p.p != null ? ["", t("Precio: {price}", { price: formatCOP(p.p) })] : []),
    ...(d ? ["", d] : []),
    ...(url ? ["", t("Descúbrelo aquí:"), url] : []),
    "",
    t("¡Encuentra productos increíbles en Tu Temporada Colombia!"),
  ].join("\n");
}

// Celular o tableta: wa.me abre la app instalada (WhatsApp o WhatsApp Business, el sistema deja elegir).
// Computador: WhatsApp Web directamente.
const isMobile = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
export const whatsappShareLink = (text) =>
  (isMobile() ? "https://wa.me/?text=" : "https://web.whatsapp.com/send?text=") + encodeURIComponent(text);

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* sigue con el respaldo */ }
  const ta = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
  ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}

/* ---------- Menú de compartir ---------- */
let sheet = null;
let current = null; // { p, url, text }
let lastFocus = null;
let notify = () => {};

function ensureSheet() {
  if (sheet) return sheet;
  sheet = document.createElement("div");
  sheet.className = "share";
  sheet.hidden = true;
  sheet.innerHTML = `<div class="share__backdrop" data-share-close></div>
  <div class="share__panel" role="dialog" aria-modal="true" aria-labelledby="share-title">
    <header class="share__head">
      <h2 id="share-title">Compartir producto</h2>
      <button type="button" class="share__x" data-share-close aria-label="Cerrar">${icon("close")}</button>
    </header>
    <div class="share__prod" data-share-prod></div>
    <div class="share__opts">
      <a class="btn btn--wa btn--block share__wa" data-share-wa target="_blank" rel="noopener">${icon("chat")}Compartir por WhatsApp</a>
      <button type="button" class="btn btn--ghost btn--block" data-share-copy>${icon("link")}Copiar enlace</button>
      <button type="button" class="btn btn--ghost btn--block" data-share-native hidden>${icon("share")}Más opciones</button>
    </div>
    <p class="share__url" data-share-url></p>
  </div>`;
  document.body.appendChild(sheet);
  sheet.addEventListener("click", async (e) => {
    if (e.target.closest("[data-share-close]")) return closeShare();
    if (!current) return;
    if (e.target.closest("[data-share-wa]")) { setTimeout(closeShare, 150); return; }
    if (e.target.closest("[data-share-copy]")) {
      const ok = await copyText(current.url);
      notify(ok ? "¡Enlace copiado correctamente!" : "No se pudo copiar. Mantén presionado el enlace para copiarlo.");
      if (ok) closeShare();
      return;
    }
    if (e.target.closest("[data-share-native]")) {
      try {
        await navigator.share({ title: `${current.p.n} · Tu Temporada Colombia`, text: shareMessage(current.p, ""), url: current.url });
        closeShare();
      } catch (err) { /* el cliente canceló */ }
    }
  });
  sheet.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.stopPropagation(); closeShare(); }
    if (e.key === "Tab") {
      const f = [...sheet.querySelectorAll("a[href], button:not([hidden])")].filter((x) => x.offsetParent);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  return sheet;
}

export async function openShare(i) {
  const p = PRODUCTS[i];
  if (!p) return;
  ensureSheet();
  lastFocus = document.activeElement;
  const img = productImages(p)[0];
  sheet.querySelector("[data-share-prod]").innerHTML = `${img ? `<img src="${small(img)}" alt="">` : ""}
    <div><b>${esc(p.n)}</b>${p.p != null ? `<span>${formatCOP(p.p)}</span>` : ""}</div>`;
  const wa = sheet.querySelector("[data-share-wa]");
  wa.removeAttribute("href");
  sheet.hidden = false;
  document.body.classList.add("has-share");
  requestAnimationFrame(() => sheet.classList.add("is-open"));

  const url = await productUrl(p);
  const text = shareMessage(p, url);
  current = { p, url, text };
  wa.href = whatsappShareLink(text);
  sheet.querySelector("[data-share-url]").textContent = url;
  sheet.querySelector("[data-share-native]").hidden = !(navigator.share && (!navigator.canShare || navigator.canShare({ url })));
  wa.focus({ preventScroll: true });
}

export function closeShare() {
  if (!sheet || sheet.hidden) return;
  sheet.classList.remove("is-open");
  document.body.classList.remove("has-share");
  current = null;
  setTimeout(() => { if (!sheet.classList.contains("is-open")) sheet.hidden = true; }, 200);
  lastFocus?.focus?.({ preventScroll: true });
}

export function initShare({ toast }) {
  notify = toast;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-share-product]");
    if (!b) return;
    e.preventDefault();
    openShare(+b.dataset.shareProduct);
  });
}
