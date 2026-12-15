/**
 * Términos y condiciones y política de privacidad (#terminos, #privacidad), en español e inglés.
 * Es un texto base para una tienda que vende por catálogo y confirma los pedidos por WhatsApp.
 * Revísalo (idealmente con un abogado) y ajústalo a cómo opera la tienda antes de publicarlo.
 */
import { lang } from "../core/i18n.js";

const UPDATED = { es: "Última actualización: 14 de diciembre de 2026", en: "Last updated: December 14, 2026" };
const CONTACT = "WhatsApp +57 316 529 8792";

const DOCS = {
  terminos: {
    es: {
      title: "Términos y condiciones",
      body: [
        ["Quiénes somos", `Tu Temporada Colombia es una tienda en línea multimarca que vende sus productos en Colombia. Puedes contactarnos por ${CONTACT}.`],
        ["Catálogo y precios", "Los precios están en pesos colombianos (COP) e incluyen los impuestos que correspondan. El costo del envío no está incluido: te lo confirmamos según tu ciudad antes de que pagues. Las fotos son de referencia; las características de cada producto están en su ficha."],
        ["Cómo se hace un pedido", "Armas tu pedido en la página y lo envías por WhatsApp. El pedido queda confirmado cuando te respondemos con la disponibilidad, el valor del envío, el medio de pago y el tiempo de entrega, y tú aceptas. Si un producto no está disponible, te lo avisamos y no se cobra."],
        ["Pagos y envíos", "Los medios de pago y la entrega se acuerdan por WhatsApp al confirmar el pedido. Enviamos a todo el país con transportadoras; el tiempo de entrega depende de la ciudad."],
        ["Garantía y retracto", "Los productos tienen la garantía legal que establece el Estatuto del Consumidor (Ley 1480 de 2011). En las compras a distancia puedes ejercer el derecho de retracto dentro de los cinco (5) días hábiles siguientes a la entrega, con el producto sin usar y en su empaque, salvo las excepciones de la ley (por ejemplo, productos de uso personal o perecederos)."],
        ["Tu cuenta", "Crear una cuenta es opcional. Eres responsable de mantener tu contraseña en reserva y de que tus datos estén actualizados. Puedes cerrar sesión cuando quieras y pedir que eliminemos tu cuenta escribiéndonos."],
        ["Cambios", "Podemos actualizar estos términos. La versión vigente es la publicada en esta página."],
      ],
    },
    en: {
      title: "Terms and conditions",
      body: [
        ["Who we are", `Tu Temporada Colombia is a multi-brand online store that sells its products in Colombia. You can contact us on ${CONTACT}.`],
        ["Catalog and prices", "Prices are in Colombian pesos (COP) and include any applicable taxes. Shipping is not included: we confirm it for your city before you pay. Photos are for reference; each product's features are on its page."],
        ["How to order", "You build your order on the site and send it on WhatsApp. Your order is confirmed when we reply with availability, the shipping cost, the payment method and the delivery time, and you accept. If a product isn't available, we'll let you know and you won't be charged."],
        ["Payment and shipping", "Payment methods and delivery are agreed on WhatsApp when we confirm your order. We ship nationwide with courier companies; delivery time depends on the city."],
        ["Warranty and right of withdrawal", "Products carry the legal warranty set by the Colombian Consumer Statute (Law 1480 of 2011). For distance purchases you may withdraw within five (5) business days after delivery, with the product unused and in its packaging, except where the law excludes it (for example, personal-use or perishable products)."],
        ["Your account", "Creating an account is optional. You are responsible for keeping your password private and your details up to date. You can sign out at any time and ask us to delete your account by messaging us."],
        ["Changes", "We may update these terms. The current version is the one published on this page."],
      ],
    },
  },
  privacidad: {
    es: {
      title: "Política de privacidad",
      body: [
        ["Responsable", `Tu Temporada Colombia es responsable del tratamiento de tus datos personales, conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013. Contacto: ${CONTACT}.`],
        ["Qué datos tratamos", "Nombre y apellido, correo electrónico, número de celular, dirección de entrega y los pedidos que haces con tu cuenta. Tu contraseña la guarda cifrada nuestro proveedor de autenticación; nosotros no podemos verla."],
        ["Para qué los usamos", "Para crear y administrar tu cuenta, preparar y entregar tus pedidos, comunicarnos contigo sobre ellos y atender tus solicitudes. No vendemos tus datos."],
        ["Dónde se guardan", "En los servidores de Supabase, nuestro proveedor de bases de datos y autenticación, que pueden estar fuera de Colombia. Al registrarte autorizas esa transferencia, con las medidas de seguridad del proveedor."],
        ["Tus derechos", "Puedes conocer, actualizar y rectificar tus datos desde «Mi cuenta», y pedirnos que los eliminemos o que dejemos de usarlos escribiéndonos. También puedes presentar quejas ante la Superintendencia de Industria y Comercio."],
        ["Cuánto tiempo", "Conservamos tus datos mientras tengas una cuenta o mientras sean necesarios para atender garantías y obligaciones legales de tus compras."],
      ],
    },
    en: {
      title: "Privacy policy",
      body: [
        ["Data controller", `Tu Temporada Colombia is responsible for processing your personal data under Colombian Law 1581 of 2012 and Decree 1377 of 2013. Contact: ${CONTACT}.`],
        ["Data we process", "First and last name, email, mobile number, delivery address and the orders you place with your account. Your password is stored encrypted by our authentication provider; we can't see it."],
        ["How we use it", "To create and manage your account, prepare and deliver your orders, contact you about them and handle your requests. We don't sell your data."],
        ["Where it is stored", "On the servers of Supabase, our database and authentication provider, which may be outside Colombia. By signing up you authorize that transfer, under the provider's security measures."],
        ["Your rights", "You can view, update and correct your data in “My account”, and ask us to delete it or stop using it by messaging us. You can also file complaints with Colombia's Superintendence of Industry and Commerce (SIC)."],
        ["How long", "We keep your data while you have an account or while it's needed for warranties and legal obligations related to your purchases."],
      ],
    },
  },
};

export function legalPage(key) {
  const d = DOCS[key][lang] || DOCS[key].es;
  const other = key === "terminos" ? "privacidad" : "terminos";
  const otherTitle = (DOCS[other][lang] || DOCS[other].es).title;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  return `<div class="wrap"><article class="legal" data-no-i18n>
    <header class="page-head"><h1>${esc(d.title)}</h1><p class="legal__date">${UPDATED[lang] || UPDATED.es}</p></header>
    ${d.body.map(([h, p]) => `<section><h2>${esc(h)}</h2><p>${esc(p)}</p></section>`).join("")}
    <p class="legal__more"><a href="#${other}">${esc(otherTitle)}</a> · <a href="#registro">${lang === "en" ? "Create account" : "Crear cuenta"}</a></p>
  </article></div>`;
}
