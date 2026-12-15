/**
 * Conexión con Supabase (cuentas de clientes). Guía completa: docs/CUENTAS.md.
 *
 * Los dos datos salen de Supabase → Project Settings → API:
 *  - SUPABASE_URL: «Project URL», por ejemplo https://abcdefghijkl.supabase.co
 *  - SUPABASE_ANON_KEY: la clave «anon» / «publishable». Está hecha para ir en la página web:
 *    lo que cada cliente puede ver o cambiar lo limitan las reglas de la base de datos
 *    (supabase/schema.sql). NUNCA pongas aquí la clave «service_role».
 *
 * Se pueden escribir aquí o definir en Vercel (Settings → Environment Variables) como
 * SUPABASE_URL y SUPABASE_ANON_KEY; las variables de Vercel se usan al compilar y tienen prioridad.
 * Mientras estén vacías, la tienda funciona igual que siempre y la sección «Mi cuenta» avisa que
 * las cuentas todavía no están activas.
 */
const URL_HERE = "";
const ANON_KEY_HERE = "";

/* global __SUPABASE_URL__, __SUPABASE_ANON_KEY__ */
const fromBuild = (v) => (typeof v === "string" ? v.trim() : "");
export const SUPABASE_URL = (fromBuild(typeof __SUPABASE_URL__ !== "undefined" ? __SUPABASE_URL__ : "") || URL_HERE).replace(/\/+$/, "");
export const SUPABASE_ANON_KEY = fromBuild(typeof __SUPABASE_ANON_KEY__ !== "undefined" ? __SUPABASE_ANON_KEY__ : "") || ANON_KEY_HERE;
export const AUTH_CONFIGURED = /^https:\/\/[^/]+$/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20;
