/**
 * Lógica del catálogo: etiquetas, imágenes, búsqueda, filtros y formato.
 * Mantiene el mismo comportamiento del HTML original (búsqueda por nombre, referencia,
 * categoría y variantes; filtros por categoría y precio; orden por precio).
 */
import { applyStudio } from "../data/photos.js";
import { PRODUCTS, CATEGORIES, WHATSAPP } from "../data/catalog.js";
import { asset } from "../core/env.js";
import { t, locale } from "../core/i18n.js";
import { applyCatalogLanguage } from "../i18n/applyCatalog.js";
import { TENDENCIAS, MENU, PROXIMAMENTE, SUBCATEGORIAS, NUEVOS } from "../data/tienda.js";

// Portadas de estudio (fondo beige): se aplican una vez, antes de pintar nada.
applyStudio(PRODUCTS);
// Idioma: en inglés, nombres, características y categorías se reemplazan aquí (js/i18n/catalog-en.js).
applyCatalogLanguage(PRODUCTS, CATEGORIES);

export { PRODUCTS, CATEGORIES, WHATSAPP };

export const LABEL = Object.fromEntries(CATEGORIES.map((c) => [c[0], c[1]]));
export const label = (code) => LABEL[code] || code;

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const formatCOP = (n) => (n == null ? "Consultar precio" : "$" + n.toLocaleString("es-CO"));

export const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

export const all = () => PRODUCTS.map((p, i) => [p, i]);

/** Conteo de productos por categoría (solo categorías con productos). */
export function categoryCounts() {
  const cn = {};
  PRODUCTS.forEach((p) => (cn[p.c] = (cn[p.c] || 0) + 1));
  return cn;
}
/**
 * Categorías visibles, en el orden de MENU (js/data/tienda.js): las que tienen productos y las
 * nuevas de PROXIMAMENTE (aún vacías). Una categoría con productos que falte en MENU va al final.
 */
export const catIndex = (code) => CATEGORIES.findIndex((c) => c[0] === code);
export const activeCategories = () => {
  const cn = categoryCounts();
  const codes = [...MENU, ...CATEGORIES.map((c) => c[0]).filter((c) => cn[c] && !MENU.includes(c))];
  return codes
    .map((code) => ({ code, name: label(code), index: catIndex(code), count: cn[code] || 0, soon: !cn[code] && !!PROXIMAMENTE[code] }))
    .filter((c) => c.index >= 0 && (c.count || c.soon));
};

/** Posición en el catálogo de un producto por su código ID (-1 si no existe). */
export const byId = (id) => PRODUCTS.findIndex((p) => String(p.id) === String(id));

/** Tendencias de temporada: pseudocategoría (#tendencias) con los productos de TENDENCIAS.ids. */
export const TREND = "TENDENCIAS";
export { TENDENCIAS, PROXIMAMENTE };
export const trendIndexes = () => TENDENCIAS.ids.map(byId).filter((i) => i >= 0);

/** Los últimos productos agregados: etiqueta «Nuevo» y sección «Recién llegados». */
export const isNew = (i) => i >= PRODUCTS.length - NUEVOS;
export const newIndexes = () => PRODUCTS.map((_, i) => i).slice(-NUEVOS).reverse();

/** Subcategorías de una categoría, con las posiciones de sus productos. */
export const subcats = (cat) =>
  (SUBCATEGORIAS[cat] || []).map((s) => ({ n: s.n, idx: s.ids.map(byId).filter((i) => i >= 0) })).filter((s) => s.idx.length);

/** Foto que representa una categoría: la del producto más reciente que tiene. */
export function categoryImage(code) {
  for (let i = PRODUCTS.length - 1; i >= 0; i--) if (PRODUCTS[i].c === code) return productImages(PRODUCTS[i])[0] || "";
  return "";
}

/** Todas las imágenes de un producto en orden: generales, adicionales y primera de cada variante. */
export function productImages(p) {
  const out = [...p.img, ...(p.s || [])];
  (p.v || []).forEach((v) => v.img && v.img[0] && out.push(v.img[0]));
  return [...new Set(out)];
}
export const small = (src) => asset(src.replace(/\.webp$/, "-sm.webp"));
/** Fotos de estudio (fondo beige a sangre): se muestran sin margen interior.
 * Son las de assets/img/products/estudio/ y las de ENGORILATE y el cargador, que no están en esa carpeta. */
export const isStudio = (src) => /\/estudio\/|\/engorilate-xx-|\/cargador-inalambrico-3-en-1-collage/.test(src || "");
export const studioClass = (src) => (isStudio(src) ? ' class="is-studio"' : "");
export const large = (src) => asset(src);

export function hasImage(p) {
  return productImages(p).length > 0;
}

const haystack = (p) =>
  [p.n, p.n0 || "", p.id, label(p.c), p.k || "", ...(p.v || []).map((v) => v.n + " " + (v.n0 || "") + " " + (v.id || ""))].join(" ").toLowerCase(); // k: palabras clave opcionales

/** Filtra y ordena según el estado {q, cat, sub, min, max, sort}. */
export function query({ q = "", cat = "", sub = "", min = "", max = "", sort = "" }) {
  const term = q.toLowerCase().trim();
  const trend = cat === TREND ? trendIndexes() : null;
  const inSub = sub ? (subcats(cat).find((s) => s.n === sub) || { idx: [] }).idx : null;
  const r = all().filter(
    ([p, i]) =>
      (trend ? trend.includes(i) : !cat || p.c === cat) &&
      (!inSub || inSub.includes(i)) &&
      (!term || haystack(p).includes(term)) &&
      (min === "" || (p.p != null && p.p >= +min)) &&
      (max === "" || (p.p != null && p.p <= +max))
  );
  // Orden por precio (los productos sin precio quedan al final) o por nombre.
  if (sort === "a" || sort === "d") r.sort((a, b) => (a[0].p == null) - (b[0].p == null) || (a[0].p - b[0].p) * (sort === "d" ? -1 : 1));
  else if (sort === "n") r.sort((a, b) => a[0].n.localeCompare(b[0].n, locale));
  else if (trend) r.sort((a, b) => trend.indexOf(a[1]) - trend.indexOf(b[1])); // el orden de TENDENCIAS.ids
  return r;
}

/** ¿Las opciones del producto no tienen fotos propias (tallas, por ejemplo)? */
export const plainOptions = (p) => !!(p.v && p.v.length && !p.v.some((v) => v.img && v.img.length));

/** Mensaje de WhatsApp para consultar una talla: el del producto ("ms", con {talla}) o uno general. */
export function sizeMessage(p, v) {
  const talla = v ? v.n : "";
  if (p.ms) return p.ms.replace(/\{talla\}/g, talla);
  return t("Hola, estoy interesado en: {name}. Quisiera consultar la disponibilidad de la talla {talla}. ¿Me pueden brindar información para realizar mi compra?", { name: `${p.n}${p.id ? `, ID ${p.id}` : ""}`, talla });
}

/**
 * Diapositivas de la galería de detalle (misma estructura que el original):
 * vistas generales y luego las imágenes de cada variante con su referencia.
 */
export function slides(p) {
  const out = [];
  const at = new Map(); // foto -> índice del slide
  [...p.img, ...(p.s || [])].forEach((s) => {
    if (at.has(s)) return;
    at.set(s, out.length);
    out.push({ s, vi: -1, l: "Vista general", r: p.id });
  });
  // Opciones sin fotos propias (p. ej. tallas): no agregan diapositivas; se eligen en la ficha.
  if (!plainOptions(p)) (p.v || []).forEach((v, k) => {
    (v.img && v.img.length ? v.img : [null]).forEach((s) => {
      // Si la foto ya está en la galería no se repite: ese slide también representa a la variante.
      if (s && at.has(s)) {
        const x = out[at.get(s)];
        (x.also ||= []).push(k);
        return;
      }
      if (s) at.set(s, out.length);
      out.push({ s, vi: k, l: v.n, r: v.id });
    });
  });
  return out;
}
/** ¿El slide corresponde a la variante k? */
export const slideIs = (x, k) => x.vi === k || (x.also || []).includes(k);

/** Características: las líneas que empiezan con "## " son subtítulos. */
export function features(p) {
  return p.f.map((x) => (x.startsWith("##") ? { h: x.replace(/^##\s*/, "") } : { t: x }));
}

/** Metadatos SEO del original: descripción y JSON-LD de producto. */
export function seo(p) {
  const m = document.querySelector("meta[name=description]");
  const d0 = "Los productos que necesitas cuando los necesitas. Envíos a nivel nacional.";
  const plain = p ? p.f.filter((x) => !x.startsWith("##")) : [];
  if (m) m.content = p ? `${p.n} – ${label(p.c)}. ${plain.slice(0, 3).join(", ")}. Envíos a nivel nacional.`.slice(0, 300) : d0;
  let s = document.getElementById("ld");
  if (!p) { s && s.remove(); return; }
  if (!s) {
    s = document.createElement("script");
    s.id = "ld";
    s.type = "application/ld+json";
    document.head.appendChild(s);
  }
  s.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.n,
    sku: p.id,
    category: label(p.c),
    description: plain.join(". "),
    ...(p.p != null ? { offers: { "@type": "Offer", priceCurrency: "COP", price: p.p } } : {}),
  }).replace(/</g, "\\u003c");
}
