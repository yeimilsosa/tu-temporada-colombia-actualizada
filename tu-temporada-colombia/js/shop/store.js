/**
 * Estado persistente del visitante. Usa las mismas claves de localStorage del sitio original
 * ("fav" para guardados, "rec" para vistos recientemente, "gm" para el modo de galería),
 * así nadie pierde lo que ya tenía guardado.
 *
 * El carrito va en la clave "cart": [{ i, v, q }] = posición del producto, variante (-1 si el
 * producto no tiene o aún no se eligió) y cantidad.
 */
export const FEATURES = Object.freeze({ cart: true });

const read = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; }
};
const write = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* almacenamiento no disponible */ }
};

/**
 * Guardados y vistos se guardan por posición en el catálogo. Cuando se retira un producto, las
 * posiciones siguientes bajan; esta lista corrige lo que el visitante ya tenía guardado.
 * Cada entrada: [versión, posiciones retiradas en el catálogo de la versión anterior].
 * Al retirar más productos, agregar una entrada nueva con la versión siguiente.
 */
const REMOVALS = [
  [2, [3, 7]], // 2026-11: Luces Cortina LED Inteligente 3x3 (3) y Closet de Tela Ref. 2 (7)
  [3, [4]], // 2026-12: Comedero para Mascotas de Rodillo (ID 631293)
];
const CATALOG_VERSION = REMOVALS.length ? REMOVALS[REMOVALS.length - 1][0] : 1;

function migrate(list, from) {
  let out = Array.isArray(list) ? list.filter(Number.isInteger) : [];
  REMOVALS.filter(([v]) => v > from).forEach(([, gone]) => {
    out = out.filter((i) => !gone.includes(i)).map((i) => i - gone.filter((g) => g < i).length);
  });
  return [...new Set(out)];
}
const fromVersion = read("cv", 1);
const savedList = migrate(read("fav", []), fromVersion);
const recentList = migrate(read("rec", []), fromVersion);
/** Líneas del carrito: misma corrección de posiciones que Guardados (las de productos retirados se quitan). */
function migrateCart(lines, from) {
  return (Array.isArray(lines) ? lines : [])
    .filter((l) => l && Number.isInteger(l.i) && Number.isInteger(l.q) && l.q > 0)
    .map((l) => ({ i: migrate([l.i], from)[0], v: Number.isInteger(l.v) ? l.v : -1, q: Math.min(99, l.q) }))
    .filter((l) => l.i !== undefined);
}
const cartList = migrateCart(read("cart", []), fromVersion);
if (fromVersion !== CATALOG_VERSION) {
  write("fav", savedList);
  write("rec", recentList);
  write("cart", cartList);
  write("cv", CATALOG_VERSION);
}

const listeners = new Set();
export const state = {
  saved: savedList,
  recent: recentList,
  cart: cartList,
  galleryMode: read("gm", "c"),
  galleryCols: read("gc", 3),
  filters: { q: "", cat: "", sub: "", min: "", max: "", sort: "" },
};

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const emit = () => listeners.forEach((fn) => fn(state));

export const isSaved = (i) => state.saved.includes(i);
export function toggleSaved(i) {
  state.saved = isSaved(i) ? state.saved.filter((x) => x !== i) : [...state.saved, i];
  write("fav", state.saved);
  emit();
  return isSaved(i);
}
export function pushRecent(i) {
  state.recent = [i, ...state.recent.filter((x) => x !== i)].slice(0, 8);
  write("rec", state.recent);
}
export function setGalleryMode(m) {
  state.galleryMode = m;
  write("gm", m);
}
export function setGalleryCols(n) {
  state.galleryCols = n;
  write("gc", n);
}

/* ---------- Carrito ---------- */
const MAXQ = 99;
const saveCart = () => { write("cart", state.cart); emit(); };
const findLine = (i, v) => state.cart.findIndex((l) => l.i === i && l.v === v);
export const cartCount = () => state.cart.reduce((n, l) => n + l.q, 0);
/** Agrega q unidades (si el producto y la variante ya están, suma). Devuelve la cantidad final. */
export function addToCart(i, v = -1, q = 1) {
  const k = findLine(i, v);
  if (k >= 0) state.cart[k].q = Math.min(MAXQ, state.cart[k].q + q);
  else state.cart.push({ i, v, q: Math.min(MAXQ, q) });
  saveCart();
  return state.cart[k >= 0 ? k : state.cart.length - 1].q;
}
export function setCartQty(k, q) {
  if (!state.cart[k]) return;
  if (q <= 0) state.cart.splice(k, 1);
  else state.cart[k].q = Math.min(MAXQ, q);
  saveCart();
}
/** Cambia la variante de una línea; si ya existía esa variante, las une. */
export function setCartVariant(k, v) {
  const line = state.cart[k];
  if (!line || line.v === v) return;
  const other = findLine(line.i, v);
  if (other >= 0) { state.cart[other].q = Math.min(MAXQ, state.cart[other].q + line.q); state.cart.splice(k, 1); }
  else line.v = v;
  saveCart();
}
export function removeFromCart(k) { state.cart.splice(k, 1); saveCart(); }
export function clearCart() { state.cart = []; saveCart(); }
/** Reemplaza todas las líneas (cuando el formulario de pedido edita el carrito). */
export function replaceCart(lines) { state.cart = lines.map((l) => ({ i: l.i, v: l.v, q: l.q })); saveCart(); }
