/**
 * Pone en inglés los datos de la tienda (productos, categorías, textos de js/data/tienda.js,
 * banners, ventana promocional y carruseles) antes de pintar la página.
 * En español no cambia nada. Los precios, códigos ID, fotos y categorías (códigos) no se tocan.
 * El nombre original en español queda en p.n0 (y v.n0 en las opciones): se usa para buscar.
 */
import { isEN } from "../core/i18n.js";
import { CATEGORIES_EN, PRODUCTS_EN, TIENDA_EN, BANNERS_ALT_EN, POPUP_EN, SHOWCASES_EN } from "./catalog-en.js";
import { TENDENCIAS, GRUPOS, DESCRIPCIONES, PROXIMAMENTE, SUBCATEGORIAS, BENEFICIOS } from "../data/tienda.js";
import { BANNERS } from "../data/banners.js";
import { POPUP } from "../data/popup.js";
import { SHOWCASES } from "../data/showcases.js";

let done = false;
export function applyCatalogLanguage(PRODUCTS, CATEGORIES) {
  if (!isEN || done) return;
  done = true;
  for (const p of PRODUCTS) {
    p.n0 = p.n;
    const en = PRODUCTS_EN[p.id];
    if (!en) continue;
    if (en.n) p.n = en.n;
    if (en.f) p.f = en.f;
    if (en.pr && p.pr) p.pr = en.pr;
    if (en.ms && p.ms) p.ms = en.ms;
    if (en.v && p.v) p.v.forEach((v, k) => { v.n0 = v.n; if (en.v[k]) v.n = en.v[k]; });
  }
  for (const c of CATEGORIES) if (CATEGORIES_EN[c[0]]) c[1] = CATEGORIES_EN[c[0]];

  Object.assign(TENDENCIAS, TIENDA_EN.TENDENCIAS);
  GRUPOS.forEach((g, k) => { if (TIENDA_EN.GRUPOS[k]) g.t = TIENDA_EN.GRUPOS[k]; });
  Object.assign(DESCRIPCIONES, TIENDA_EN.DESCRIPCIONES);
  Object.assign(PROXIMAMENTE, TIENDA_EN.PROXIMAMENTE);
  for (const [cat, names] of Object.entries(TIENDA_EN.SUBCATEGORIAS)) (SUBCATEGORIAS[cat] || []).forEach((s, k) => { if (names[k]) s.n = names[k]; });
  BENEFICIOS.forEach((b, k) => { if (TIENDA_EN.BENEFICIOS[k]) Object.assign(b, TIENDA_EN.BENEFICIOS[k]); });

  BANNERS.forEach((b, k) => { if (BANNERS_ALT_EN[k]) b.alt = BANNERS_ALT_EN[k]; });
  const { alt, ...popupText } = POPUP_EN;
  POPUP.product0 = POPUP.product;
  Object.assign(POPUP, popupText);
  if (POPUP.image) POPUP.image.alt = alt;
  for (const [cat, s] of Object.entries(SHOWCASES_EN)) if (SHOWCASES[cat]) Object.assign(SHOWCASES[cat], s);
}
