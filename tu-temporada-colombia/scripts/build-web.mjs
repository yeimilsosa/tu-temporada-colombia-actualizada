// Versión para publicar: dist/web/
//  - Un solo archivo JS (js/app.js) y uno CSS (css/app.css), minificados.
//  - Fotos, texturas y fuentes como archivos aparte: el navegador las cachea y las tarjetas
//    fuera de pantalla se cargan de forma diferida (loading="lazy"). Nada en Base64.
//  - No copia assets/img/products/pendientes/ (imágenes sin aprobar).
// Se sube la carpeta dist/web/ completa a cualquier hosting estático.
import { build, transform } from "esbuild";
import { readFile, writeFile, mkdir, cp, rm, stat, readdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist/web");
await rm(out, { recursive: true, force: true });
await mkdir(join(out, "js"), { recursive: true });
await mkdir(join(out, "css"), { recursive: true });

// JS
await build({
  entryPoints: [join(root, "js/main.js")], outfile: join(out, "js/app.js"),
  bundle: true, format: "iife", minify: true, target: "es2020", legalComments: "none",
  // Cuentas (Supabase): las variables de entorno de Vercel SUPABASE_URL y SUPABASE_ANON_KEY, si existen,
  // se escriben en el JS al compilar. Si no, se usan las de js/core/config.js.
  define: {
    __SUPABASE_URL__: JSON.stringify(process.env.SUPABASE_URL || ""),
    __SUPABASE_ANON_KEY__: JSON.stringify(process.env.SUPABASE_ANON_KEY || ""),
  },
});
// Contador de visitas (GoatCounter): el index.html lo carga como módulo aparte, así que hay que publicarlo.
await cp(join(root, "js/visitor-counter.js"), join(out, "js/visitor-counter.js"));
// CSS (las rutas ../assets siguen siendo válidas desde css/)
let css = "";
for (const f of ["css/base.css", "css/intro.css", "css/shop.css"]) css += (await readFile(join(root, f), "utf8")) + "\n";
await writeFile(join(out, "css/app.css"), (await transform(css, { loader: "css", minify: true })).code);
// Archivos estáticos
await cp(join(root, "vendor"), join(out, "vendor"), { recursive: true });
await cp(join(root, "assets"), join(out, "assets"), {
  recursive: true,
  filter: (src) => !src.includes(join("img", "products", "pendientes")),
});
// HTML
let html = await readFile(join(root, "index.html"), "utf8");
html = html.replace(/<link rel="stylesheet" href="css\/base.css">\s*<link rel="stylesheet" href="css\/intro.css">\s*<link rel="stylesheet" href="css\/shop.css">/, () => '<link rel="stylesheet" href="css/app.css">');
html = html.replace('<script type="module" src="js/main.js"></script>', () => '<script src="js/app.js" defer></script>');
await writeFile(join(out, "index.html"), html);

// Páginas para compartir: /p/<código>/ (una por producto). Llevan la foto, el nombre y el precio para la
// vista previa de WhatsApp, Facebook, etc., y llevan al cliente a la ficha del producto (#ref-<código>).
// La foto de la vista previa necesita la dirección completa: se toma del dominio de producción de Vercel
// (o de SITE_URL si se define); sin ella, la ruta queda relativa.
{
  const { PRODUCTS, productImages, formatCOP, label } = await import("../js/shop/catalog.js");
  const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) || "";
  const site = host.replace(/\/+$/, "");
  const at = (path) => (site ? `${site}/${path}` : `../../${path}`);
  const attr = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  let n = 0;
  for (const p of PRODUCTS) {
    if (!p.id) continue;
    const slug = String(p.id).toLowerCase();
    const shareImg = `assets/img/share/${slug}.jpg`;
    const img = await stat(join(root, shareImg)).then(() => shareImg, () => productImages(p)[0]);
    const feats = p.f.filter((x) => !x.startsWith("##")).slice(0, 3).join(", ");
    const desc = [p.p != null ? formatCOP(p.p) : "", feats, "Envíos a toda Colombia."].filter(Boolean).join(" · ");
    const title = `${p.n} · Tu Temporada Colombia`;
    const to = `../../#ref-${encodeURIComponent(slug)}`;
    const page = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attr(title)}</title>
<meta name="description" content="${attr(desc)}">
<meta property="og:site_name" content="Tu Temporada Colombia">
<meta property="og:type" content="product">
<meta property="og:locale" content="es_CO">
<meta property="og:title" content="${attr(p.n)}">
<meta property="og:description" content="${attr(desc)}">
${img ? `<meta property="og:image" content="${attr(at(img))}">\n<meta property="og:image:alt" content="${attr(p.n)}">` : ""}
${site ? `<meta property="og:url" content="${site}/p/${encodeURIComponent(slug)}/">\n<link rel="canonical" href="${site}/p/${encodeURIComponent(slug)}/">` : ""}
${p.p != null ? `<meta property="product:price:amount" content="${p.p}">\n<meta property="product:price:currency" content="COP">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex, follow">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace(${JSON.stringify(to)})</script>
</head><body style="font-family:system-ui,sans-serif;padding:40px;text-align:center">
<p>${attr(p.n)} · ${attr(label(p.c))}</p><p><a href="${to}">Ver el producto en Tu Temporada Colombia</a></p>
</body></html>
`;
    await mkdir(join(out, "p", slug), { recursive: true });
    await writeFile(join(out, "p", slug, "index.html"), page);
    n++;
  }
  console.log(`Páginas para compartir: ${n} en dist/web/p/ ${site ? `(${site})` : "(sin dominio: rutas relativas)"}`);
}

const size = async (d) => { let t = 0; for (const f of await readdir(d, { recursive: true, withFileTypes: true })) if (f.isFile()) t += (await stat(join(f.parentPath, f.name))).size; return t; };
console.log(`Listo: dist/web/ (${((await size(out)) / 1048576).toFixed(1)} MB en archivos; index.html ${((await stat(join(out, "index.html"))).size / 1024).toFixed(0)} KB)`);
