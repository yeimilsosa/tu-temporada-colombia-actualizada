/**
 * Organización de la tienda: menú, categorías, Tendencias de temporada, subcategorías y textos.
 * Se edita aquí sin tocar el código. Los productos siguen en js/data/catalog.js.
 *
 * - Las categorías se nombran por su código de CATEGORIES (js/data/catalog.js).
 * - Los productos se nombran por su código ID (el campo "id" de cada producto).
 */

/**
 * Temporadas comerciales dentro de «Tendencias de temporada». Para sumar una temporada nueva
 * (Día de la Madre, Amor y Amistad...) basta con agregar un bloque aquí con los ID de sus productos:
 * aparece sola en la vitrina, en los filtros y en el enlace #tendencias/<slug>.
 * Un producto puede estar en más de una temporada sin duplicarse en el catálogo.
 */
export const TEMPORADAS = [
  {
    n: "Navidad",
    slug: "navidad",
    titulo: "Lo que más se regala esta Navidad",
    texto: "Juguetes y regalos que se piden mucho en diciembre. Pide con tiempo y te confirmamos la entrega antes de Navidad.",
    corto: "Regalos y juguetes para diciembre",
    ids: ["2289247", "398360", "809534", "2185502"], // Carro Antigravedad, Set de Arte 208 Piezas, Dron Doble Cámara 4K, Masajeador Cuello Cervical
  },
  {
    n: "Escolar",
    slug: "escolar",
    titulo: "Todo para el regreso a clases",
    texto: "Artículos para empezar la temporada escolar con estilo. Te confirmamos disponibilidad y entrega por WhatsApp.",
    corto: "Combo escolar y set de arte",
    ids: ["593401", "1621311", "398360"], // Combo Maleta + Lonchera + Cartuchera, Kit Maleta, Lonchera y Cartuchera, Set de Arte 208 Piezas
  },
];

/** Tendencias de temporada: una vitrina con todas las temporadas. Los productos siguen en su propia categoría. */
export const TENDENCIAS = {
  etiqueta: "Tendencias de temporada",
  corto: "Navidad y regreso a clases",
  resumen: "Regalos para Navidad y artículos para la temporada escolar.",
  titulo: "Lo que se pide esta temporada",
  texto: "Elige tu temporada: regalos para Navidad o todo para el regreso a clases. Pide con tiempo y te confirmamos la entrega.",
  ids: [...new Set(TEMPORADAS.flatMap((t) => t.ids))], // unión de las temporadas, sin repetir
};

/** Orden de las categorías en el menú, la portada y el pie de página. */
export const MENU = [
  "EQUIPOS",
  "HERRAMIENTAS",
  "TECNOLOGIA",
  "HOGAR",
  "BELLEZA",
  "SALUD",
  "VEHICULOS",
  "JUGUETERIA",
  "MASCOTAS",
  "BOLSOS, MORRALES, MALETAS",
  "Marroquinería",
];

/** Cuántas categorías del MENU van en la barra del computador (el resto, en «Todas las categorías»). */
export const EN_BARRA = 8;

/** Grupos del panel «Todas las categorías» (computador). */
export const GRUPOS = [
  { t: "Trabajo y movilidad", c: ["EQUIPOS", "HERRAMIENTAS", "VEHICULOS"] },
  { t: "Casa y familia", c: ["HOGAR", "TECNOLOGIA", "JUGUETERIA", "MASCOTAS"] },
  { t: "Para ti", c: ["BELLEZA", "SALUD", "BOLSOS, MORRALES, MALETAS", "Marroquinería"] },
];

/** Texto corto bajo el título de cada categoría. */
export const DESCRIPCIONES = {
  EQUIPOS: "Equipos eléctricos y a gasolina para jardín, limpieza, pulido, soldadura y medición.",
  HERRAMIENTAS: "Herramientas manuales y eléctricas, accesorios y productos para construcción, reparación y mantenimiento.",
  TECNOLOGIA: "Accesorios de tecnología para el trabajo, el estudio y el día a día.",
  HOGAR: "Productos prácticos para la casa y la cocina.",
  BELLEZA: "Cuidado personal, accesorios de belleza, productos para el cabello, cuidado facial y cosmética.",
  SALUD: "Suplementos y productos de bienestar.",
  VEHICULOS: "Accesorios para tu carro y tu moto.",
  JUGUETERIA: "Juguetes, juegos y regalos para niños.",
  MASCOTAS: "Accesorios para tus mascotas.",
  "BOLSOS, MORRALES, MALETAS": "Maletas, morrales y kits escolares.",
  Marroquinería: "Relojes, correas, billeteras y accesorios.",
};

/**
 * Categorías nuevas que todavía no tienen productos: se muestran en el menú con el mensaje
 * para cotizar por WhatsApp y esta lista de lo que van a tener. Cuando una categoría tenga
 * productos, el mensaje desaparece solo.
 */
export const PROXIMAMENTE = {
  HERRAMIENTAS: ["Herramientas manuales", "Herramientas eléctricas", "Accesorios", "Construcción y reparación", "Mantenimiento"],
  BELLEZA: ["Cuidado del cabello", "Cuidado facial", "Cosmética", "Accesorios de belleza", "Cuidado personal"],
};

/** Subcategorías (filtros dentro de una categoría), por código ID de producto. */
export const SUBCATEGORIAS = {
  EQUIPOS: [
    { n: "Jardín y corte", ids: ["963485", "2279408", "2136364"] },
    { n: "Pulido y lijado", ids: ["2275150", "2267130"] },
    { n: "Limpieza a presión", ids: ["1967654"] },
    { n: "Medición", ids: ["2148020"] },
    { n: "Soldadura", ids: ["2113507"] },
  ],
};

/** Los últimos N productos agregados al catálogo llevan la etiqueta «Nuevo» y salen en «Recién llegados». */
export const NUEVOS = 4;

/** Razones para comprar (portada). Solo hechos que la tienda cumple. */
export const BENEFICIOS = [
  { t: "Envíos a toda Colombia", d: "Confirmamos el costo y el tiempo de entrega para tu ciudad." },
  { t: "Pide por WhatsApp", d: "Arma tu pedido en la página y lo envías en un mensaje." },
  { t: "Atención de personas", d: "Te respondemos nosotros, con disponibilidad real." },
  { t: "Cotiza lo que no ves", d: "Si no está en el catálogo, te lo buscamos." },
];
