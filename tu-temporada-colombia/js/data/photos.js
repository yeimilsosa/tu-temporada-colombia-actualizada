/**
 * Fotografías de estudio (fondo beige) del catálogo. Hay dos orígenes:
 *  - las imágenes del paquete nuevo que coinciden con el artículo real (primer bloque), y
 *  - las fotos originales del catálogo, recortadas y puestas sobre el mismo fondo (segundo bloque).
 *
 * No modifican js/data/catalog.js: se aplican al cargar. La foto beige pasa a ser la portada del
 * producto (o de la variante). Con SHOW_ORIGINALS = false (más abajo) solo se muestran las fotos
 * beige. Para revertir un producto basta con quitar su línea.
 *
 * Opción `extra: ["archivo", ...]`: fotos de estudio adicionales del producto, en su galería.
 *
 * Opción `all: true` en un producto: la foto de estudio queda de portada y se muestran también sus
 * fotos del catálogo (útil cuando el producto tiene varias fotos reales que se quieren conservar).
 * Clave: nombre exacto del producto en js/data/catalog.js. Valor: nombre del archivo en
 * assets/img/products/estudio/ (sin extensión). `v` relaciona cada variante por su nombre.
 * Revisión de cada imagen y motivos de descarte: docs/revision-fotos.md.
 */
export const STUDIO = {
  "Nivel Láser 16 Líneas": { main: "nivel-laser-16-lineas-v2" },
  "Guadaña Eléctrica": { main: "guadana-electrica", all: true },
  "Pulidora Inalámbrica 128VT ST10": { main: "pulidora-inalambrica-128vt-st10", all: true },
  "Cepillo y Secador para Mascotas 2 en 1": { main: "cepillo-secador-mascotas-2-en-1", extra: ["cepillo-secador-mascotas-2-en-1-cerdas-135", "cepillo-secador-mascotas-2-en-1-uso"] },
  "Purificador de Agua": { main: "purificador-agua-grifo" },
  "Filtro De Agua Bioenergético Biowater 14 Litros": { main: "filtro-biowater-14l", extra: ["filtro-biowater-14l-hogar", "filtro-biowater-14l-capas"] },
  "Combo Maleta + Lonchera + Cartuchera": { main: "combo-escolar-593401-1", extra: ["combo-escolar-593401-2", "combo-escolar-593401-3", "combo-escolar-593401-4", "combo-escolar-593401-5", "combo-escolar-593401-6", "combo-escolar-593401-7", "combo-escolar-593401-8"] },
  "Jabón Anticanas": { main: "jabon-anticanas-1821043-1", extra: ["jabon-anticanas-1821043-2"] },
  "Molino para Café": { main: "molino-para-cafe-2372825-portada", extra: ["molino-para-cafe-2372825-1", "molino-para-cafe-2372825-2", "molino-para-cafe-2372825-3", "molino-para-cafe-2372825-4"] },
  "Sopladora Inalámbrica 21V": { main: "sopladora-inalambrica-21v-2241869-1", extra: ["sopladora-inalambrica-21v-2241869-2"] },
  "Masajeador Cuello Cervical": { main: "masajeador-cuello-cervical-2185502-1", extra: ["masajeador-cuello-cervical-2185502-2"] },
  "Rallador Molino Cortador de Verduras HYU-806": { main: "rallador-molino-hyu-806-1", extra: ["rallador-molino-hyu-806-2"] },
  "Juego de Herramientas Mecánicas Raches 216 Pcs": { main: "juego-herramientas-raches-216-pcs" },
  "Dispensador de Agua XL 6,5 L": { main: "dispensador-agua-xl-6-5l", extra: ["dispensador-agua-xl-6-5l-estructura", "dispensador-agua-xl-6-5l-filtrado", "dispensador-agua-xl-6-5l-silencioso", "dispensador-agua-xl-6-5l-producto"] },
  "Hidrolavadora Inalámbrica 48V LCD 150 PSI": { main: "hidrolavadora-inalambrica-48v", extra: ["hidrolavadora-inalambrica-48v-baterias", "hidrolavadora-inalambrica-48v-maletin", "hidrolavadora-inalambrica-48v-filtro"] },
  "Combo Hidrolavadora Inalámbrica + Compresor de Aire Portátil LCD 150 PSI": { main: "combo-hidrolavadora-compresor-150-psi" },
  "Guantes Fox Protección Moto Lluvia Viaje": { main: "guantes-fox-proteccion-moto", extra: ["guantes-fox-proteccion-moto-detalles"] },
  "Compresor De Aire Portátil": { main: "compresor-de-aire-portatil", extra: ["compresor-de-aire-portatil-vistas", "compresor-de-aire-portatil-accesorios"] },
  "Motosierra Husqvarna 365": { main: "motosierra-husqvarna-365" },
  "Guadaña Shindaiwa A Gasolina": { main: "guadana-shindaiwa-a-gasolina" },
  "Teclado Gamer Alámbrico K3000 RGB USB": { main: "teclado-gamer-k3000-rgb-usb-k3000", extra: ["teclado-gamer-k3000-rgb-usb", "teclado-gamer-k3000-rgb-usb-anuncio"] },
  "Polichadora / Lijadora Eléctrica": { main: "polichadora-lijadora-electrica-kit", extra: ["polichadora-lijadora-electrica", "polichadora-lijadora-electrica-esponja", "polichadora-lijadora-electrica-partes"] },
  "Hidro Lavadora 2 Baterías Cinta Láser": { main: "hidro-lavadora-2-baterias-cinta-laser", extra: ["hidro-lavadora-2-baterias-cinta-laser-nivel"], all: true },
  "Soldador Inverter 3 en 1": { main: "soldador-inverter-3-en-1" },
  "Maleta Antirrobo Semipermeable Cuerina Alta Calidad": { main: "maleta-antirrobo" },
  "Intercomunicador para Moto": { main: "intercomunicador-moto" },
  "Set de Arte 208 Piezas": {
    main: "set-de-arte-208-piezas-rosado",
    // Rosado: imagen del paquete nuevo. Azul: foto original sobre el mismo fondo.
    v: { Rosado: "set-de-arte-208-piezas-rosado", Azul: "set-de-arte-208-piezas-azul" },
  },
  "Set Reloj, Correa, Billetera, Gorra y Llavero": {
    main: "set-reloj-correa-billetera-negro-v2",
    v: {
      Negro: "set-reloj-correa-billetera-negro-v2",
      "Café": "set-reloj-correa-billetera-cafe-v2",
      Azul: "set-reloj-correa-billetera-azul-v2",
      Miel: "set-reloj-correa-billetera-miel-v2",
    },
  },
  // Fotos originales del catálogo, recortadas y compuestas sobre el mismo fondo beige
  // (scripts/fondo-estudio/). El producto es la foto real: no se generó ni se retocó.
  "Kit Maleta, Lonchera y Cartuchera": {
    main: "kit-maleta-lonchera-y-cartuchera-naruto",
    v: {
      "Naruto": "kit-maleta-lonchera-y-cartuchera-naruto",
      "Cars Azul": "kit-maleta-lonchera-y-cartuchera-cars-azul-ia",
      "Cars Negro": "kit-maleta-lonchera-y-cartuchera-cars-negro",
      "Batman": "kit-maleta-lonchera-y-cartuchera-batman",
      "Sonic": "kit-maleta-lonchera-y-cartuchera-sonic-ia",
      "Buzz Lightyear": "kit-maleta-lonchera-y-cartuchera-buzz-lightyear",
      "Unicornio/arcoiris": "kit-maleta-lonchera-y-cartuchera-unicornio-arcoiris",
      "Frozen": "kit-maleta-lonchera-y-cartuchera-frozen",
      "Sofia": "kit-maleta-lonchera-y-cartuchera-sofia",
      "Paw Patrol": "kit-maleta-lonchera-y-cartuchera-paw-patrol-ia",
      "Encanto Rosada": "kit-maleta-lonchera-y-cartuchera-encanto-rosada-ia",
      "Encanto Azul": "kit-maleta-lonchera-y-cartuchera-encanto-azul",
      "Frozen Rosada": "kit-maleta-lonchera-y-cartuchera-frozen-rosada",
      "Frozen Morada": "kit-maleta-lonchera-y-cartuchera-frozen-morada-ia",
      "Unicornio": "kit-maleta-lonchera-y-cartuchera-unicornio-ia",
    },
  },
  "Pistola Burbuja 132 Huecos": {
    main: "pistola-burbuja-132-huecos",
    v: {
      "Verde": "pistola-burbuja-132-huecos-verde",
      "Azul": "pistola-burbuja-132-huecos-azul",
      "Rosada": "pistola-burbuja-132-huecos-rosada",
    },
  },
  "Licuadora Portátil Digital Inalámbrica": { main: "licuadora-portatil-digital-inalambrica", all: true },
  "Encendedor Electrónico": { main: "encendedor-electronico" },
  "Pistola Eléctrica de Chorro": { main: "pistola-electrica-de-chorro" },
  "Aceite de Magnesio": { main: "aceite-de-magnesio" },
  "Organizador de Baúl para Carro Plegable": { main: "organizador-de-baul-para-carro-plegable-collage", extra: ["organizador-de-baul-para-carro-plegable"] },
  "Vinagre de Manzana en Gomitas": { main: "vinagre-de-manzana-en-gomitas" },
  "Cargador Inalámbrico 3 en 1": { main: "cargador-inalambrico-3-en-1", all: true },
  "Ventilador Portátil de Cuello": { main: "ventilador-portatil-cuello-460880-1", extra: ["ventilador-portatil-cuello-460880-2", "ventilador-portatil-cuello-460880-3"] },
  "Scooter Eléctrico con Luces": {
    main: "scooter-electrica-con-luces-led-kidshop-rojo",
    v: {
      "Rojo": "scooter-electrica-con-luces-led-kidshop-rojo",
      "Azul": "scooter-electrica-con-luces-led-kidshop-azul",
    },
  },
  "Carro Antigravedad con Control Remoto": {
    main: "carro-antigravedad-con-control-remoto-rojo",
    v: {
      "Rojo": "carro-antigravedad-con-control-remoto-rojo",
      "Azul": "carro-antigravedad-con-control-remoto-azul",
    },
  },
  "Dron Doble Cámara 4K con Maletín": { main: "dron-doble-camara-4k-con-maletin" },
  "Mini Aspiradora Robot": { main: "mini-aspiradora-robot" },
};

/**
 * Imágenes preparadas que esperan confirmación (no se muestran). Estos productos no tienen
 * foto original con la que comparar. Para publicarlas, muévelas a STUDIO con la misma forma.
 * Archivos: assets/img/products/pendientes/
 */
export const PENDING = {
  // Kit Maleta «Princesas»: el catálogo no tiene esa variante. Archivo: kit-maleta-lonchera-y-cartuchera-princesas
};

/**
 * false: los productos con foto beige muestran solo sus fotos beige (portada y variantes) en las
 * tarjetas, la ficha y el visor; las fotos originales con fondo blanco o de aviso no se muestran.
 * Los archivos originales siguen en assets/img/products/. true: vuelven a la galería, detrás de la beige.
 */
export const SHOW_ORIGINALS = false;

const path = (name) => `assets/img/products/estudio/${name}.webp`;

/** Antepone las fotos de estudio. Avisa en consola si un nombre no coincide con el catálogo. */
export function applyStudio(products) {
  for (const [name, cfg] of Object.entries(STUDIO)) {
    const p = products.find((x) => x.n === name);
    if (!p) { console.warn("[fotos] Producto no encontrado:", name); continue; }
    // all: true → la foto de estudio es la portada y las fotos del catálogo se muestran detrás de ella.
    const showAll = SHOW_ORIGINALS || cfg.all;
    const keep = (list, first) => (showAll ? [first, ...(list || []).filter((s) => s !== first)] : [first]);
    if (cfg.main) { p.img = keep(p.img, path(cfg.main)); if (!showAll) p.s = []; }
    // extra: más fotos de estudio del mismo producto, en la galería detrás de la portada.
    if (cfg.extra) p.img = [p.img[0], ...cfg.extra.map(path), ...p.img.slice(1)];
    for (const [vn, file] of Object.entries(cfg.v || {})) {
      const v = (p.v || []).find((x) => x.n === vn);
      if (!v) { console.warn("[fotos] Variante no encontrada:", name, vn); continue; }
      v.img = keep(v.img, path(file));
    }
  }
}
