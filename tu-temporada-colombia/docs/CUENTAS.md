# Cuentas de clientes e idioma (ES / EN)

## Qué hay

- **Crear cuenta** (`#registro`): nombres, apellidos, correo, celular, contraseña, confirmación y
  aceptación de términos y política de privacidad. Valida el formato del correo, el celular
  (10 dígitos, o `+` y el indicativo para números de otro país), la contraseña (mínimo 8
  caracteres, con letras y números), que las dos contraseñas coincidan y que el correo no esté
  registrado.
- **Iniciar sesión** (`#ingresar`), **¿Olvidaste tu contraseña?** (`#recuperar` → correo con enlace →
  `#nueva-clave`) y **Cerrar sesión**.
- **Mi cuenta** (`#cuenta`): datos personales, celular y dirección de entrega principal;
  **Mis pedidos** (`#cuenta/pedidos`), **Historial de compras** (`#cuenta/historial`, los entregados y
  cancelados) con «Volver a pedir», y **Seguridad** (`#cuenta/seguridad`, cambiar contraseña).
- Con la sesión iniciada, el formulario de pedido se llena solo con los datos de la cuenta y cada
  pedido enviado por WhatsApp queda guardado en «Mis pedidos». Sin cuenta se sigue comprando
  igual que antes.
- **Términos y condiciones** (`#terminos`) y **Política de privacidad** (`#privacidad`), en los dos
  idiomas: `js/shop/legal.js`. Es un texto base: revísalo antes de publicar.
- **Idioma**: selector 🇨🇴 ES / 🇺🇸 EN en el encabezado (en el celular, arriba en el menú). Traduce la
  interfaz, las categorías, las fichas de los 40 productos, los formularios, los avisos y los
  mensajes de WhatsApp. El idioma queda guardado en el navegador.

Las contraseñas las guarda **Supabase Auth**, cifradas. La tienda nunca las guarda ni las ve. En el
navegador solo queda la sesión (un token que vence y se renueva solo).

## Activar las cuentas (una sola vez)

Mientras no se configure Supabase, la tienda funciona exactamente igual que antes y «Mi cuenta»
avisa que las cuentas todavía no están activas.

1. **Crear el proyecto.** En [supabase.com](https://supabase.com) crea una cuenta y un proyecto
   nuevo (región *South America (São Paulo)*). Guarda la contraseña de la base de datos.
2. **Crear las tablas.** *SQL Editor → New query*: pega todo `supabase/schema.sql` y pulsa *Run*.
   Crea `profiles` (datos y dirección) y `orders` (pedidos), con reglas para que cada cliente solo
   vea lo suyo.
3. **Direcciones permitidas.** *Authentication → URL Configuration*:
   - *Site URL*: la dirección de la tienda, por ejemplo `https://tu-dominio.vercel.app`.
   - *Redirect URLs*: agrega `https://tu-dominio.vercel.app/**` (y tu dominio propio si tienes uno).
     Para probar en tu computador: `http://localhost:5173/**`.
4. **Correo y contraseña.** *Authentication → Sign In / Providers → Email*: deja *Confirm email*
   activado (recomendado: cada cliente confirma su correo). En *Password requirements* pon
   longitud mínima 8 y «letras y números».
5. **Correos en español (opcional).** *Authentication → Emails → Templates*: cambia el asunto y el
   texto de *Confirm signup* y *Reset password*. Deja el enlace `{{ .ConfirmationURL }}` tal cual.
6. **Servidor de correo (antes de abrir al público).** El correo de prueba de Supabase solo deja
   enviar unos pocos correos por hora. Para la tienda real configura un SMTP propio en
   *Authentication → Emails → SMTP Settings* (Resend, Brevo, Zoho, etc.).
7. **Conectar la tienda.** En *Project Settings → API* copia *Project URL* y la clave
   *anon / publishable*, y elige una de estas dos opciones:
   - **Vercel (recomendado):** *Settings → Environment Variables*: `SUPABASE_URL` y
     `SUPABASE_ANON_KEY`. Luego *Deployments → Redeploy*.
   - O escríbelas en `js/core/config.js` (`URL_HERE` y `ANON_KEY_HERE`).

   La clave *anon* está hecha para ir en la página. **Nunca uses la clave `service_role`.**

## Atender los pedidos

En *Table Editor → orders* ves todos los pedidos guardados, con el cliente, los productos, el
total y las observaciones. Cambia la columna `status` para que el cliente vea el avance en
«Mis pedidos»: `enviado` → `confirmado` → `en_camino` → `entregado` (o `cancelado`). Los
entregados y cancelados pasan a «Historial de compras».

Para borrar la cuenta de un cliente que lo pida: *Authentication → Users → … → Delete user*
(borra también su perfil y sus pedidos).

## Traducciones

- Interfaz: `js/i18n/en.js` (texto en español → texto en inglés). Si agregas un texto nuevo a la
  tienda, agrega aquí su traducción; un texto sin traducción se ve en español.
- Productos, categorías, Tendencias, banners y pop-up: `js/i18n/catalog-en.js`. **Al agregar un
  producto nuevo al catálogo, agrega su traducción con el mismo ID**; si no, en inglés se ve en
  español.
- Las palabras dibujadas dentro de las fotos y los banners no se traducen (son imágenes).
- Se puede abrir la tienda directamente en un idioma con `?lang=en` o `?lang=es`.
