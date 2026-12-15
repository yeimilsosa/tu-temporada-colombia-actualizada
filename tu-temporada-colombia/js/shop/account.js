/**
 * Cuentas de clientes con Supabase Auth: registro, ingreso, recuperación de contraseña, perfil
 * (datos, celular y dirección de entrega), pedidos, historial de compras y cierre de sesión.
 *
 * Rutas: #ingresar · #registro · #recuperar · #nueva-clave · #cuenta (mis datos) · #cuenta/pedidos
 * · #cuenta/historial · #cuenta/seguridad · #terminos · #privacidad.
 *
 * - Las contraseñas las guarda Supabase Auth cifradas (bcrypt); la tienda nunca las guarda. En este
 *   navegador solo queda la sesión (un token que vence y se renueva solo), en la clave "ttc-auth".
 * - La librería de Supabase (vendor/supabase.js) se descarga solo cuando hace falta: al abrir
 *   «Mi cuenta» o cuando el cliente ya tiene una sesión iniciada.
 * - Cada cliente solo puede leer y cambiar sus propios datos y pedidos (reglas RLS en
 *   supabase/schema.sql).
 * - Un pedido enviado por WhatsApp con la sesión iniciada queda guardado en «Mis pedidos». El
 *   estado (confirmado, en camino, entregado…) lo cambia la tienda desde Supabase.
 * - Sin configuración (js/core/config.js) la tienda funciona como siempre y estas páginas avisan
 *   que las cuentas todavía no están activas.
 */
import { AUTH_CONFIGURED, SUPABASE_URL, SUPABASE_ANON_KEY } from "../core/config.js";
import { t, lang, locale } from "../core/i18n.js";
import { PRODUCTS, esc, formatCOP, small, productImages, byId } from "./catalog.js";
import { addToCart } from "./store.js";
import { icon } from "./ui.js";
import { legalPage } from "./legal.js";

const STORAGE_KEY = "ttc-auth";
const AUTH_PAGES = ["ingresar", "registro", "recuperar", "nueva-clave"];
const LEGAL_PAGES = ["terminos", "privacidad"];
const TABS = [
  ["", "Mis datos"],
  ["pedidos", "Mis pedidos"],
  ["historial", "Historial de compras"],
  ["seguridad", "Seguridad"],
];
const DONE = ["entregado", "cancelado"];
const STATUS = { enviado: "Enviado por WhatsApp", confirmado: "Confirmado", en_camino: "En camino", entregado: "Entregado", cancelado: "Cancelado" };

/** ¿La ruta (sin #) es de cuentas? */
export const isAccountRoute = (h) => h === "cuenta" || h.startsWith("cuenta/") || AUTH_PAGES.includes(h) || LEGAL_PAGES.includes(h);
/** ¿El hash trae la respuesta de un enlace de correo de Supabase (confirmación o recuperación)? */
export const isAuthCallback = (h) => /(^|&)(access_token|error_description|error_code)=/.test(h);

let toast = () => {};
let sbP = null;
let session = null;
let profile = null;
let nextRoute = "";
let seq = 0;

const hasStoredSession = () => { try { return !!localStorage.getItem(STORAGE_KEY); } catch (e) { return false; } };
const signedIn = () => (sbP ? !!session : hasStoredSession());

/* ---------- Supabase (carga diferida) ---------- */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.supabase && window.supabase.createClient) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { s.remove(); reject(new Error("load")); };
    document.head.appendChild(s);
  });
}

export function getClient() {
  if (!AUTH_CONFIGURED) return Promise.resolve(null);
  if (!sbP) {
    sbP = loadScript("vendor/supabase.js")
      .then(async () => {
        const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: { storageKey: STORAGE_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
        });
        sb.auth.onAuthStateChange((event, s) => {
          session = s;
          if (!s) profile = null;
          syncHeader();
        });
        session = (await sb.auth.getSession()).data.session;
        syncHeader();
        return sb;
      })
      .catch((e) => { sbP = null; throw e; });
  }
  return sbP;
}

/* ---------- Encabezado y menú ---------- */
function syncHeader() {
  const on = signedIn();
  document.querySelectorAll("[data-account-label]").forEach((el) => (el.textContent = t(on ? "Mi cuenta" : "Ingresar")));
  document.querySelectorAll("[data-account-link]").forEach((a) => a.setAttribute("aria-label", t(on ? "Mi cuenta" : "Iniciar sesión")));
  document.querySelectorAll("[data-account-menu]").forEach((el) => {
    el.innerHTML = on
      ? `<li><a href="#cuenta">${t("Mi cuenta")}</a></li><li><a href="#cuenta/pedidos">${t("Mis pedidos")}</a></li>`
      : `<li><a href="#ingresar">${t("Iniciar sesión")}</a></li><li><a href="#registro">${t("Crear cuenta")}</a></li>`;
  });
  document.querySelectorAll("[data-account-foot]").forEach((el) => {
    el.innerHTML = on
      ? `<li><a href="#cuenta">${t("Mi cuenta")}</a></li><li><a href="#cuenta/pedidos">${t("Mis pedidos")}</a></li>`
      : `<li><a href="#ingresar">${t("Iniciar sesión")}</a></li><li><a href="#registro">${t("Registrarse")}</a></li>`;
  });
}

/* ---------- Plantillas ---------- */
const errSlot = (name) => `<small class="ofield__err" data-err="${name}" hidden></small>`;
function field(name, label, { type = "text", auto = "", value = "", extra = "", full = true, hint = "", optional = false } = {}) {
  return `<label class="ofield${full ? " ofield--full" : ""}"><span>${t(label)}${optional ? ` <em>${t("(opcional)")}</em>` : ""}</span>
    <input name="${name}" type="${type}"${auto ? ` autocomplete="${auto}"` : ""} value="${esc(value)}" ${extra}>
    ${hint ? `<small class="ofield__hint">${t(hint)}</small>` : ""}${errSlot(name)}</label>`;
}
function passwordField(name, label, auto, hint = "") {
  return `<label class="ofield ofield--full"><span>${t(label)}</span>
    <span class="pw"><input name="${name}" type="password" autocomplete="${auto}" required minlength="8">
    <button type="button" class="pw__toggle" data-pw-toggle aria-label="${t("Mostrar contraseña")}" aria-pressed="false">${t("Mostrar")}</button></span>
    ${hint ? `<small class="ofield__hint">${t(hint)}</small>` : ""}${errSlot(name)}</label>`;
}
const formMsg = `<p class="order__err" data-form-err role="alert" hidden></p><p class="auth__ok" data-form-ok role="status" hidden></p>`;
const submitBtn = (label) => `<button type="submit" class="btn btn--solid btn--block auth__submit" data-label="${esc(t(label))}">${t(label)}</button>`;

function authShell(title, text, body, foot = "") {
  return `<div class="wrap"><div class="auth">
    <header class="auth__head">
      <p class="eyebrow">Tu Temporada Colombia</p>
      <h1 class="auth__title" id="h-auth">${t(title)}</h1>
      ${text ? `<p class="auth__text">${t(text)}</p>` : ""}
    </header>
    ${body}
    ${foot ? `<div class="auth__foot">${foot}</div>` : ""}
  </div></div>`;
}

function notConfigured() {
  return authShell("Mi cuenta", "Las cuentas todavía no están activas en esta tienda.",
    `<p class="auth__text">${t("Mientras tanto, puedes comprar como siempre: arma tu pedido y envíalo por WhatsApp.")}</p>
     <a class="btn btn--solid btn--block" href="#catalogo">${t("Ir a la tienda")}</a>`);
}

function loginView(note = "") {
  return authShell("Bienvenido de nuevo", note || "Ingresa para ver tus pedidos y comprar más rápido.",
    `<form class="auth__form" data-auth-form="login" novalidate>
      ${field("email", "Correo electrónico", { type: "email", auto: "email", extra: 'inputmode="email" required' })}
      ${passwordField("password", "Contraseña", "current-password")}
      <a class="auth__link auth__forgot" href="#recuperar">${t("¿Olvidaste tu contraseña?")}</a>
      ${formMsg}
      ${submitBtn("Ingresar")}
    </form>`,
    `<span>${t("¿No tienes cuenta?")}</span> <a class="auth__link" href="#registro">${t("Crear una cuenta nueva")}</a>`);
}

function signupView() {
  return authShell("Crea tu cuenta", "Guarda tus datos de entrega y consulta tus pedidos cuando quieras.",
    `<form class="auth__form order__grid" data-auth-form="signup" novalidate>
      ${field("nombres", "Nombres", { auto: "given-name", full: false, extra: "required" })}
      ${field("apellidos", "Apellidos", { auto: "family-name", full: false, extra: "required" })}
      ${field("email", "Correo electrónico", { type: "email", auto: "email", extra: 'inputmode="email" required' })}
      ${field("celular", "Número de celular", { type: "tel", auto: "tel", extra: 'inputmode="tel" required placeholder="300 123 4567"' })}
      ${passwordField("password", "Contraseña", "new-password", "Mínimo 8 caracteres, con letras y números.")}
      ${passwordField("password2", "Confirmar contraseña", "new-password")}
      <label class="check ofield--full"><input type="checkbox" name="terms" required>
        <span>${t("Acepto los")} <a href="#terminos" target="_blank">${t("términos y condiciones")}</a> ${t("y la")} <a href="#privacidad" target="_blank">${t("política de privacidad")}</a>.</span></label>
      <div class="ofield--full">${errSlot("terms")}</div>
      <div class="ofield--full">${formMsg}</div>
      <div class="ofield--full">${submitBtn("Crear cuenta")}</div>
    </form>`,
    `<span>${t("¿Ya tienes cuenta?")}</span> <a class="auth__link" href="#ingresar">${t("Inicia sesión")}</a>`);
}

function recoverView(note = "") {
  return authShell("Recupera tu contraseña", "Escribe el correo de tu cuenta y te enviamos un enlace para crear una contraseña nueva.",
    `<form class="auth__form" data-auth-form="recover" novalidate>
      ${note ? `<p class="order__err" role="alert">${t(note)}</p>` : ""}
      ${field("email", "Correo electrónico", { type: "email", auto: "email", extra: 'inputmode="email" required' })}
      ${formMsg}
      ${submitBtn("Enviar enlace")}
    </form>`,
    `<a class="auth__link" href="#ingresar">${t("Volver a iniciar sesión")}</a>`);
}

function resetView() {
  return authShell("Crea una contraseña nueva", "Escribe tu contraseña nueva. Debe tener al menos 8 caracteres.",
    `<form class="auth__form" data-auth-form="reset" novalidate>
      ${passwordField("password", "Nueva contraseña", "new-password", "Mínimo 8 caracteres, con letras y números.")}
      ${passwordField("password2", "Confirmar nueva contraseña", "new-password")}
      ${formMsg}
      ${submitBtn("Guardar contraseña")}
    </form>`);
}

function checkEmailView(email) {
  return authShell("Revisa tu correo", "",
    `<div class="auth__mail">${icon("chat")}<p>${t("Te enviamos un enlace para confirmar tu cuenta. Ábrelo para terminar el registro.")}</p><p class="auth__email" data-no-i18n>${esc(email)}</p></div>`,
    `<a class="auth__link" href="#ingresar">${t("Volver a iniciar sesión")}</a>`);
}

/* ---------- Cuenta ---------- */
function accountShell(tab, body) {
  const first = (profile && profile.first_name) || (session && session.user.user_metadata && session.user.user_metadata.first_name) || "";
  return `<div class="wrap">
    <header class="page-head">
      <nav class="crumbs" aria-label="${t("Ruta")}"><a href="#catalogo">${t("Tienda")}</a><span aria-hidden="true">/</span><span>${t("Mi cuenta")}</span></nav>
      <h1>${first ? `${t("Hola")}, <span data-no-i18n>${esc(first)}</span>` : t("Mi cuenta")}</h1>
      <p class="account__email" data-no-i18n>${esc(session.user.email || "")}</p>
    </header>
    <div class="account">
      <nav class="account__tabs" aria-label="${t("Opciones de cuenta")}">
        ${TABS.map(([k, l]) => `<a class="account__tab" href="#cuenta${k ? "/" + k : ""}"${k === tab ? ' aria-current="page"' : ""}>${t(l)}</a>`).join("")}
        <button type="button" class="account__tab account__signout" data-signout>${t("Cerrar sesión")}</button>
      </nav>
      <section class="account__body">${body}</section>
    </div>
  </div>`;
}

function profileForm() {
  const p = profile || {};
  return `<form class="account__form" data-auth-form="profile" novalidate>
    <h2 class="account__h">${t("Datos personales")}</h2>
    <div class="order__grid">
      ${field("nombres", "Nombres", { auto: "given-name", value: p.first_name || "", full: false, extra: "required" })}
      ${field("apellidos", "Apellidos", { auto: "family-name", value: p.last_name || "", full: false, extra: "required" })}
      <label class="ofield"><span>${t("Correo")}</span><input type="email" value="${esc(session.user.email || "")}" readonly aria-readonly="true" data-no-i18n><small class="ofield__hint">${t("El correo no se puede cambiar desde aquí.")}</small></label>
      ${field("celular", "Número de celular", { type: "tel", auto: "tel", value: p.phone || "", full: false, extra: 'inputmode="tel" required' })}
    </div>
    <h2 class="account__h">${t("Dirección de entrega principal")}</h2>
    <div class="order__grid">
      ${field("direccion", "Dirección", { auto: "street-address", value: p.address || "" })}
      ${field("barrio", "Barrio", { value: p.neighborhood || "", full: false, optional: true })}
      ${field("ciudad", "Ciudad", { auto: "address-level2", value: p.city || "", full: false })}
      ${field("departamento", "Departamento", { auto: "address-level1", value: p.department || "", full: false })}
      ${field("indicaciones", "Indicaciones de entrega", { value: p.delivery_notes || "", full: false, optional: true })}
    </div>
    ${formMsg}
    <div class="account__actions">${submitBtn("Guardar cambios")}</div>
  </form>`;
}

function passwordForm() {
  return `<form class="account__form account__form--narrow" data-auth-form="password" novalidate>
    <h2 class="account__h">${t("Cambiar contraseña")}</h2>
    ${passwordField("password", "Nueva contraseña", "new-password", "Mínimo 8 caracteres, con letras y números.")}
    ${passwordField("password2", "Confirmar nueva contraseña", "new-password")}
    ${formMsg}
    <div class="account__actions">${submitBtn("Guardar contraseña")}</div>
  </form>`;
}

function itemName(it) {
  const i = it.product_id ? byId(it.product_id) : -1;
  const p = i >= 0 ? PRODUCTS[i] : null;
  let v = null;
  if (p && p.v && it.variant) v = p.v.find((x) => (x.n0 || x.n) === it.variant);
  return { i, p, name: p ? p.n : it.name, variant: v ? v.n : it.variant };
}

function orderCard(o) {
  const items = Array.isArray(o.items) ? o.items : [];
  const date = new Date(o.created_at).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
  const st = STATUS[o.status] || o.status || STATUS.enviado;
  return `<article class="ocard">
    <header class="ocard__head">
      <div><h3 class="ocard__title">${t("Pedido")} #${esc(o.id)}</h3><p class="ocard__date">${esc(date)}</p></div>
      <span class="ocard__status ocard__status--${esc(o.status || "enviado")}">${t(st)}</span>
    </header>
    <ul class="ocard__items">${items.map((it) => {
      const x = itemName(it);
      const img = x.p ? productImages(x.p)[0] : "";
      return `<li>${img ? `<img src="${small(img)}" alt="" loading="lazy">` : `<span class="ocard__ph"></span>`}
        <span class="ocard__name">${x.i >= 0 ? `<a href="#producto-${x.i}">${esc(x.name)}</a>` : esc(x.name)}${x.variant ? ` <small>· ${esc(x.variant)}</small>` : ""}<small>Ref. ${esc(it.id || it.product_id || "")} · ${t("Cantidad")}: ${esc(it.qty)}</small></span>
        <b>${formatCOP(it.total ?? (it.unit_price || 0) * (it.qty || 1))}</b></li>`;
    }).join("")}</ul>
    <footer class="ocard__foot">
      <span>${t("Total")} <b>${formatCOP(o.total || 0)}</b></span>
      ${items.some((it) => it.product_id && byId(it.product_id) >= 0) ? `<button type="button" class="btn btn--ghost" data-reorder="${esc(o.id)}">${icon("cart")}${t("Volver a pedir")}</button>` : ""}
    </footer>
  </article>`;
}

function ordersView(orders, history) {
  const list = orders.filter((o) => (history ? DONE.includes(o.status) : !DONE.includes(o.status)));
  const title = history ? "Historial de compras" : "Mis pedidos";
  if (!list.length) {
    return `<h2 class="account__h">${t(title)}</h2><div class="empty empty--left"><h2>${t(history ? "Aún no hay compras entregadas." : orders.length ? "No tienes pedidos en curso." : "Aún no tienes pedidos")}</h2>
      ${history ? "" : `<p>${t("Cuando envíes un pedido por WhatsApp con tu sesión iniciada, aparecerá aquí.")}</p>`}
      <a class="btn btn--solid" href="#catalogo">${t("Ir a la tienda")}</a></div>`;
  }
  return `<h2 class="account__h">${t(title)}</h2><div class="ocards">${list.map(orderCard).join("")}</div>`;
}

/* ---------- Datos ---------- */
async function loadProfile(sb) {
  if (!session) return null;
  const { data, error } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
  if (error) throw error;
  if (data) return (profile = data);
  // Cuentas creadas antes de la regla que crea el perfil: se crea con los datos del registro.
  const m = session.user.user_metadata || {};
  const row = { id: session.user.id, first_name: m.first_name || "", last_name: m.last_name || "", phone: m.phone || "" };
  const ins = await sb.from("profiles").upsert(row).select().maybeSingle();
  if (ins.error) throw ins.error;
  return (profile = ins.data || row);
}
let ordersCache = null;
async function loadOrders(sb) {
  const { data, error } = await sb.from("orders").select("id, created_at, status, items, total").order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (ordersCache = data || []);
}

/** Datos del perfil para completar el formulario de pedido (vacío si no hay sesión o no ha cargado). */
export function customerDefaults() {
  if (!profile || !session) return {};
  const p = profile;
  const ciudad = [p.city, p.department].filter(Boolean).join(", ");
  const direccion = [p.address, p.neighborhood, p.delivery_notes].filter(Boolean).join(" · ");
  return { nombre: [p.first_name, p.last_name].filter(Boolean).join(" "), telefono: p.phone || "", ciudad, direccion };
}

/**
 * Guarda en «Mis pedidos» un pedido enviado por WhatsApp (solo con sesión iniciada).
 * lines: [{ p, v, q, ref }] ya resueltos por js/shop/order.js. Devuelve true si quedó guardado.
 */
export async function recordOrder(lines, total, c) {
  if (!AUTH_CONFIGURED || !signedIn()) return false;
  try {
    const sb = await getClient();
    if (!session) return false;
    const items = lines.map(({ p, v, q, ref }) => ({
      id: ref || p.id || "", product_id: p.id || "", name: p.n0 || p.n, variant: v ? v.n0 || v.n : null,
      qty: q, unit_price: p.p ?? null, total: (p.p || 0) * q,
    }));
    const { error } = await sb.from("orders").insert({
      user_id: session.user.id, items, total, lang,
      customer: { nombre: c.nombre, telefono: c.telefono, ciudad: c.ciudad, direccion: c.direccion },
      notes: c.obs || null,
    });
    if (!error) ordersCache = null;
    return !error;
  } catch (e) {
    return false;
  }
}

/* ---------- Render ---------- */
const loading = () => `<div class="wrap"><div class="auth auth--loading" aria-busy="true"><p>${t("Cargando…")}</p></div></div>`;

/** Pinta la ruta de cuentas `h` (sin #) en `root`. */
export async function renderAccount(root, h) {
  const my = ++seq;
  const stale = () => my !== seq;
  if (LEGAL_PAGES.includes(h)) { document.title = `${t(h === "terminos" ? "Términos y condiciones" : "Política de privacidad")} · Tu Temporada Colombia`; root.innerHTML = legalPage(h); return; }
  document.title = `${t("Mi cuenta")} · Tu Temporada Colombia`;
  if (!AUTH_CONFIGURED) { root.innerHTML = notConfigured(); return; }
  root.innerHTML = loading();
  let sb;
  try { sb = await getClient(); } catch (e) { if (!stale()) root.innerHTML = authShell("Mi cuenta", "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."); return; }
  if (stale()) return;

  if (h === "nueva-clave") { root.innerHTML = session ? resetView() : recoverView("El enlace no es válido o ya venció. Pide uno nuevo."); return focusFirst(root); }
  if (AUTH_PAGES.includes(h)) {
    if (session) { location.replace("#cuenta"); return; }
    root.innerHTML = h === "registro" ? signupView() : h === "recuperar" ? recoverView() : loginView();
    return focusFirst(root);
  }
  // #cuenta…
  const tab = h.split("/")[1] || "";
  if (!session) {
    nextRoute = h;
    root.innerHTML = loginView(hasStoredSession() ? "Tu sesión expiró. Inicia sesión de nuevo." : "Inicia sesión para ver tu cuenta.");
    return focusFirst(root);
  }
  try {
    if (!profile) await loadProfile(sb);
    let body;
    if (tab === "pedidos" || tab === "historial") body = ordersView(await loadOrders(sb), tab === "historial"); // siempre al día: el estado lo cambia la tienda
    else if (tab === "seguridad") body = passwordForm();
    else body = profileForm();
    if (stale()) return;
    root.innerHTML = accountShell(TABS.some(([k]) => k === tab) ? tab : "", body);
  } catch (e) {
    if (stale()) return;
    root.innerHTML = accountShell(tab, `<p class="order__err" role="alert">${t(e && e.message === "Failed to fetch" ? "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo." : "Algo salió mal. Inténtalo de nuevo.")}</p>`);
  }
}

function focusFirst(root) {
  const f = root.querySelector("input:not([readonly])");
  if (f && window.matchMedia("(hover: hover)").matches) f.focus({ preventScroll: true });
}

/* ---------- Formularios ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASS_RE = /^(?=.*[A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(?=.*\d).{8,}$/;
function phoneOK(s) {
  const d = s.replace(/\D/g, "");
  if (s.trim().startsWith("+")) return d.length >= 8 && d.length <= 15;
  return d.length === 10 || (d.length === 12 && d.startsWith("57"));
}

function values(form) {
  const o = {};
  for (const el of form.elements) if (el.name) o[el.name] = el.type === "checkbox" ? el.checked : String(el.value).trim();
  return o;
}
function showErrors(form, errs) {
  form.querySelectorAll("[data-err]").forEach((s) => { s.hidden = true; s.textContent = ""; });
  form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  const keys = Object.keys(errs);
  keys.forEach((k) => {
    const s = form.querySelector(`[data-err="${k}"]`);
    if (s) { s.textContent = t(errs[k]); s.hidden = false; }
    const el = form.elements[k];
    if (el) { el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", `err-${k}`); if (s) s.id = `err-${k}`; }
  });
  if (keys.length) {
    message(form, "Revisa los campos marcados.");
    const el = form.elements[keys[0]];
    if (el && el.focus) el.focus();
  }
  return keys.length === 0;
}
function message(form, err, ok) {
  const e = form.querySelector("[data-form-err]");
  const o = form.querySelector("[data-form-ok]");
  if (e) { e.hidden = !err; e.textContent = err ? t(err) : ""; }
  if (o) { o.hidden = !ok; o.textContent = ok ? t(ok) : ""; }
}
function busy(form, label) {
  const b = form.querySelector('[type="submit"]');
  if (!b) return;
  b.disabled = !!label;
  b.textContent = label ? t(label) : b.dataset.label;
  form.setAttribute("aria-busy", String(!!label));
}

/** Mensaje claro para los errores de Supabase. */
function authError(err) {
  const code = (err && (err.code || "")) + " " + ((err && err.message) || "");
  if (/user_already_exists|already registered|already been registered/i.test(code)) return "Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.";
  if (/invalid_credentials|Invalid login credentials/i.test(code)) return "Correo o contraseña incorrectos.";
  if (/email_not_confirmed|Email not confirmed/i.test(code)) return "Confirma tu correo antes de ingresar. Te enviamos un enlace al registrarte.";
  if ((err && err.status === 429) || /rate limit|over_email_send_rate_limit|over_request_rate_limit/i.test(code)) return "Hiciste demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
  if (/weak_password|weak|pwned/i.test(code)) return "Esa contraseña es muy débil o muy común. Elige otra.";
  if (/same_password|should be different/i.test(code)) return "La contraseña nueva debe ser distinta de la anterior.";
  if (/Failed to fetch|NetworkError|fetch/i.test(code)) return "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
  if (/session|jwt|not authenticated|Auth session missing/i.test(code)) return "Tu sesión expiró. Inicia sesión de nuevo.";
  return "Algo salió mal. Inténtalo de nuevo.";
}

const redirectURL = () => location.origin + location.pathname;

async function onSubmit(form) {
  const kind = form.dataset.authForm;
  const v = values(form);
  message(form);
  let sb;
  try { sb = await getClient(); } catch (e) { return message(form, "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."); }
  if (!sb) return;

  if (kind === "login") {
    const errs = {};
    if (!EMAIL_RE.test(v.email)) errs.email = "Escribe un correo válido, por ejemplo nombre@correo.com.";
    if (!v.password) errs.password = "Escribe tu contraseña.";
    if (!showErrors(form, errs)) return;
    busy(form, "Ingresando…");
    const { error } = await sb.auth.signInWithPassword({ email: v.email, password: v.password });
    busy(form);
    if (error) return message(form, authError(error));
    profile = null;
    ordersCache = null;
    toast(t("Ingresaste a tu cuenta."));
    const to = nextRoute || "cuenta";
    nextRoute = "";
    location.hash = to;
    return;
  }

  if (kind === "signup") {
    const errs = {};
    if (v.nombres.length < 2) errs.nombres = "Escribe tu nombre y apellido.";
    if (v.apellidos.length < 2) errs.apellidos = "Escribe tu nombre y apellido.";
    if (!EMAIL_RE.test(v.email)) errs.email = "Escribe un correo válido, por ejemplo nombre@correo.com.";
    if (!phoneOK(v.celular)) errs.celular = "Escribe un número de celular válido (10 dígitos).";
    if (!PASS_RE.test(v.password)) errs.password = "La contraseña debe tener al menos 8 caracteres, con letras y números.";
    if (v.password2 !== v.password) errs.password2 = "Las contraseñas no coinciden.";
    if (!v.terms) errs.terms = "Debes aceptar los términos y condiciones y la política de privacidad.";
    if (!showErrors(form, errs)) return;
    busy(form, "Creando tu cuenta…");
    const { data, error } = await sb.auth.signUp({
      email: v.email,
      password: v.password,
      options: {
        emailRedirectTo: redirectURL(),
        data: { first_name: v.nombres, last_name: v.apellidos, full_name: `${v.nombres} ${v.apellidos}`, phone: v.celular, lang, terms_accepted_at: new Date().toISOString() },
      },
    });
    busy(form);
    if (error) return message(form, authError(error));
    // Con la confirmación por correo activa, un correo ya registrado no da error: vuelve sin identidades.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return message(form, "Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.");
    }
    if (data.session) {
      toast(t("Tu cuenta quedó creada."));
      location.hash = "cuenta";
    } else {
      document.querySelector("#app").innerHTML = checkEmailView(v.email);
      window.scrollTo(0, 0);
    }
    return;
  }

  if (kind === "recover") {
    if (!showErrors(form, EMAIL_RE.test(v.email) ? {} : { email: "Escribe un correo válido, por ejemplo nombre@correo.com." })) return;
    busy(form, "Enviando…");
    const { error } = await sb.auth.resetPasswordForEmail(v.email, { redirectTo: redirectURL() });
    busy(form);
    // Por seguridad, el mensaje no dice si el correo tiene cuenta.
    if (error && (error.status === 429 || /fetch/i.test(error.message || ""))) return message(form, authError(error));
    return message(form, "", "Si existe una cuenta con ese correo, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.");
  }

  if (kind === "reset" || kind === "password") {
    const errs = {};
    if (!PASS_RE.test(v.password)) errs.password = "La contraseña debe tener al menos 8 caracteres, con letras y números.";
    if (v.password2 !== v.password) errs.password2 = "Las contraseñas no coinciden.";
    if (!showErrors(form, errs)) return;
    busy(form, "Guardando…");
    const { error } = await sb.auth.updateUser({ password: v.password });
    busy(form);
    if (error) return message(form, authError(error));
    form.reset();
    if (kind === "reset") { toast(t("Contraseña actualizada.")); location.hash = "cuenta"; }
    else message(form, "", "Contraseña actualizada.");
    return;
  }

  if (kind === "profile") {
    const errs = {};
    if (v.nombres.length < 2) errs.nombres = "Escribe tu nombre y apellido.";
    if (v.apellidos.length < 2) errs.apellidos = "Escribe tu nombre y apellido.";
    if (!phoneOK(v.celular)) errs.celular = "Escribe un número de celular válido (10 dígitos).";
    if (!showErrors(form, errs)) return;
    if (!session) return message(form, "Tu sesión expiró. Inicia sesión de nuevo.");
    busy(form, "Guardando…");
    const row = {
      id: session.user.id, first_name: v.nombres, last_name: v.apellidos, phone: v.celular,
      address: v.direccion, neighborhood: v.barrio, city: v.ciudad, department: v.departamento, delivery_notes: v.indicaciones,
    };
    const { data, error } = await sb.from("profiles").upsert(row).select().maybeSingle();
    busy(form);
    if (error) return message(form, authError(error));
    profile = data || row;
    message(form, "", "Datos guardados.");
    const h1 = document.querySelector(".page-head h1");
    if (h1) h1.innerHTML = `${t("Hola")}, <span data-no-i18n>${esc(profile.first_name)}</span>`;
  }
}

async function signOut() {
  try {
    const sb = await getClient();
    await sb.auth.signOut();
  } catch (e) { /* la sesión local se borra igual */ }
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* sin almacenamiento */ }
  session = null;
  profile = null;
  ordersCache = null;
  syncHeader();
  toast(t("Sesión cerrada."));
  location.hash = "ingresar";
}

function reorder(id) {
  const o = (ordersCache || []).find((x) => String(x.id) === String(id));
  if (!o) return;
  let n = 0;
  for (const it of o.items || []) {
    const i = it.product_id ? byId(it.product_id) : -1;
    if (i < 0) continue;
    const p = PRODUCTS[i];
    const vi = p.v && it.variant ? p.v.findIndex((x) => (x.n0 || x.n) === it.variant) : -1;
    addToCart(i, vi, Math.max(1, Math.min(99, +it.qty || 1)));
    n++;
  }
  if (n) location.hash = "carrito";
}

/* ---------- Respuesta de los enlaces del correo ---------- */
async function handleCallback() {
  const params = new URLSearchParams(location.hash.slice(1));
  const type = params.get("type");
  const failed = params.get("error_description") || params.get("error_code") || params.get("error");
  let to = "cuenta";
  try {
    const sb = await getClient(); // al cargar la página, la librería lee el token del enlace y abre la sesión
    // Si la tienda ya estaba abierta (el enlace solo cambió el #), la sesión se abre con el token del enlace.
    if (!failed && params.get("access_token") && params.get("refresh_token")) {
      const cur = session && session.access_token === params.get("access_token");
      if (!cur) {
        const { data, error } = await sb.auth.setSession({ access_token: params.get("access_token"), refresh_token: params.get("refresh_token") });
        if (!error) session = data.session;
      }
    }
    if (failed || (!session && type)) to = "recuperar-error";
    else if (type === "recovery") to = "nueva-clave";
    else if (type === "signup" || type === "email" || type === "invite" || type === "magiclink") toast(t("Tu correo quedó confirmado."));
  } catch (e) { to = "ingresar"; }
  if (to === "recuperar-error") {
    history.replaceState(null, "", location.pathname + location.search + "#recuperar");
    document.querySelector("#app").innerHTML = recoverView("El enlace no es válido o ya venció. Pide uno nuevo.");
    return;
  }
  history.replaceState(null, "", location.pathname + location.search);
  location.hash = to;
}

/* ---------- Arranque ---------- */
export function initAccount(opts = {}) {
  toast = opts.toast || toast;
  syncHeader();
  document.addEventListener("submit", (e) => {
    const form = e.target.closest("[data-auth-form]");
    if (!form) return;
    e.preventDefault();
    if (form.getAttribute("aria-busy") === "true") return;
    onSubmit(form).catch((err) => { busy(form); message(form, authError(err)); });
  });
  document.addEventListener("input", (e) => {
    const el = e.target.closest("[data-auth-form] [aria-invalid]");
    if (!el) return;
    el.removeAttribute("aria-invalid");
    const s = el.form && el.form.querySelector(`[data-err="${el.name}"]`);
    if (s) s.hidden = true;
  });
  document.addEventListener("click", (e) => {
    const pw = e.target.closest("[data-pw-toggle]");
    if (pw) {
      const input = pw.parentElement.querySelector("input");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      pw.textContent = t(show ? "Ocultar" : "Mostrar");
      pw.setAttribute("aria-pressed", String(show));
      pw.setAttribute("aria-label", t(show ? "Ocultar contraseña" : "Mostrar contraseña"));
      return;
    }
    if (e.target.closest("[data-signout]")) { e.preventDefault(); signOut(); return; }
    const ro = e.target.closest("[data-reorder]");
    if (ro) { e.preventDefault(); reorder(ro.dataset.reorder); }
  });
  if (!AUTH_CONFIGURED) return;
  // Sesión guardada: se conecta en segundo plano para renovar el token y tener los datos de entrega listos.
  if (hasStoredSession() && !isAuthCallback(location.hash.slice(1))) {
    const go = () => getClient().then((sb) => (session ? loadProfile(sb) : null)).catch(() => {});
    "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 1200);
  }
}

/** El enrutador llama esto cuando el hash trae la respuesta de un enlace del correo. */
export function renderCallback(root) {
  root.innerHTML = loading();
  if (!AUTH_CONFIGURED) { root.innerHTML = notConfigured(); return; }
  handleCallback();
}

