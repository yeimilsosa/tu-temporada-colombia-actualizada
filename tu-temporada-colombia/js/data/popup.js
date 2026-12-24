/**
 * Ventana promocional (pop-up) que aparece una vez por sesión. Lógica: js/shop/popup.js.
 *
 * Para cambiar de producto promocionado:
 *  1. Pon la imagen en popup-fuente/ y genera los WebP de 768, 1280 y 1536 px en assets/img/promo/
 *     (mismo procedimiento que scripts/prepare_banners.py).
 *  2. Cambia `product` (nombre exacto en js/data/catalog.js), `image` y los textos.
 *  3. Cambia `id`: así la ventana vuelve a mostrarse a quienes ya cerraron la anterior.
 * Para apagarla: enabled: false.
 */
export const POPUP = {
  enabled: true,
  id: "masajeador-tortuga-2026-12",
  /** Nombre exacto del producto en el catálogo: de ahí salen el precio y el enlace «Ver producto». */
  product: "Masajeador Cuello Cervical",
  /** Segundos que espera, contados desde que la página termina de cargar. */
  delay: 8,
  image: {
    file: "assets/img/promo/popup-masajeador-tortuga",
    widths: [768, 1280], // el de 1280 es la imagen original (1254 px), sin ampliar
    width: 1254,
    height: 1254,
    alt: "Masajeador Cervical Cuello Tortuga: masaje con calor, vibración relajante, compacto y portátil. Ref. 2185502, $80.000, envíos a nivel nacional.",
    /** Esta imagen no trae una X dibujada: solo cierra el botón de la ventana. */
    closeHotspot: null,
  },
  eyebrow: "Producto destacado",
  title: "Relaja, alivia y recupera tu bienestar",
  text: "Escríbenos y te enviamos información, cotización y tiempo de entrega a cualquier ciudad de Colombia.",
  cta: "COTIZAR POR WHATSAPP",
  message: "Hola, estoy interesado(a) en este producto que vi en Tu Temporada Colombia: {product}. Me gustaría recibir información y una cotización. ¡Gracias!",
};
