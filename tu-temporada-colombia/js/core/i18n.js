/**
 * Idioma de la tienda: español (predeterminado) o inglés.
 *
 * - El idioma elegido se guarda en este navegador (clave "ttc-lang") y se mantiene al navegar y
 *   al recargar. También se puede abrir la tienda con ?lang=en o ?lang=es.
 * - t("texto en español") devuelve el texto en el idioma actual (diccionario en js/i18n/en.js).
 * - En inglés, translateDOM() traduce los textos y atributos que aparecen en la página, incluidos
 *   los que la tienda pinta después (catálogo, fichas, carrito, avisos). Así el código de las vistas
 *   sigue escribiendo en español y la traducción vive en un solo lugar.
 * - Las fichas de los productos se traducen antes de pintar nada (applyCatalogLanguage, en
 *   js/shop/catalog.js).
 *
 * Este módulo también se importa desde Node al compilar: no toca window al cargarse.
 */
import { EN, PATTERNS } from "../i18n/en.js";

const KEY = "ttc-lang";
export const LANGS = ["es", "en"];

function detect() {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (LANGS.includes(q)) { try { localStorage.setItem(KEY, q); } catch (e) { /* sin almacenamiento */ } return q; }
    const s = localStorage.getItem(KEY);
    if (LANGS.includes(s)) return s;
  } catch (e) { /* Node o almacenamiento bloqueado */ }
  return "es";
}

export const lang = detect();
export const isEN = lang === "en";
export const locale = isEN ? "en-US" : "es-CO";

/** Traduce un texto en español. Las partes {nombre} se reemplazan con params. */
export function t(es, params) {
  let out = isEN ? translate(es) ?? es : es;
  if (params) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m));
  return out;
}

/** Traducción de un texto completo (exacto o por regla); null si no hay. */
export function translate(s) {
  if (!s) return null;
  if (Object.prototype.hasOwnProperty.call(EN, s)) return EN[s];
  for (const [re, rep] of PATTERNS) {
    const m = s.match(re);
    if (!m) continue;
    if (typeof rep === "function") return rep(m);
    return rep
      .replace(/\{\{(\d)\}\}/g, (_, n) => translate(m[n]) ?? m[n])
      .replace(/\$(\d)/g, (_, n) => m[n] ?? "");
  }
  return null;
}

/** Cambia el idioma: se guarda y la página se recarga en el idioma nuevo (el carrito y los guardados se conservan). */
export function setLang(l) {
  if (!LANGS.includes(l) || l === lang) return;
  try { localStorage.setItem(KEY, l); } catch (e) { /* sin almacenamiento */ }
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) { url.searchParams.delete("lang"); window.location.replace(url.toString()); }
  else window.location.reload(); // misma dirección: hay que recargar a la fuerza
}

/* ---------- Traducción de la página ---------- */
const ATTRS = ["aria-label", "placeholder", "title", "alt", "aria-roledescription"];
const SKIP = "script, style, textarea, [data-no-i18n]";

function trText(node) {
  const v = node.nodeValue;
  const s = v.trim();
  if (!s || s.length > 400) return;
  if (node.parentElement && node.parentElement.closest(SKIP)) return;
  const tr = translate(s);
  if (tr != null && tr !== s) node.nodeValue = v.replace(s, tr);
}
function trAttrs(el) {
  if (el.closest(SKIP)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const tr = translate(v.trim());
    if (tr != null && tr !== v) el.setAttribute(a, tr);
  }
}
function walk(root) {
  if (root.nodeType === 3) return trText(root);
  if (root.nodeType !== 1) return;
  trAttrs(root);
  const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while ((n = it.nextNode())) (n.nodeType === 3 ? trText(n) : trAttrs(n));
}

/** En inglés: traduce la página y todo lo que se pinte después. En español no hace nada. */
export function initLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (b) { e.preventDefault(); setLang(b.dataset.lang); }
  });
  if (!isEN) return;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.content = t(meta.content);
  walk(document.head.querySelector("title"));
  walk(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "childList") m.addedNodes.forEach(walk);
      else if (m.type === "characterData") trText(m.target);
      else if (m.type === "attributes") trAttrs(m.target);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
