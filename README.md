# dm-propio

**Tu propio ManyChat: comentan una palabra en tu reel y les llega el mensaje. Gratis, en tu Cloudflare.**

*Self-hosted Instagram comment-to-DM automation on the Cloudflare free plan. Official Meta API, no scraping, no password sharing. Optional WhatsApp channel where the AI can only pick one of your own answers. The panel is in Spanish.*

![Comentan GUIA y les llega el mensaje](docs/dm-propio.gif)

*El panel es el de verdad, con datos inventados. El celular está dibujado.*

- Comentan **GUIA** → les llega tu mensaje privado y una respuesta pública.
- También contesta palabras clave por mensaje.
- Panel para el celular: crear, probar, encender y ver a cuántas personas llegó.
- Todo nace **apagado**. Encender una automatización es aprobar ese texto.
- Solo manda lo que tú escribiste. No hay IA que improvise con tus clientes.
- **WhatsApp, opcional:** tus palabras clave y un asistente que elige entre tus respuestas. Ver abajo.

## Cómo cuida tu cuenta

- Usa la API oficial de Meta. Nadie te pide la contraseña de Instagram.
- Máximo 3 mensajes al día por persona y automatización, y una respuesta por comentario.
- Si el mensaje privado falla, no dice en público que lo mandó. Si no sabe si salió, no lo repite.
- Las llaves se guardan cifradas y cada aviso de Meta se comprueba con su firma.
- Los datos de quien escribe se borran solos a los 90 días. Trae página de privacidad y de borrado, que Meta exige.

## Instalarlo

Necesitas una cuenta profesional de Instagram unida a una página de Facebook, una cuenta de Cloudflare (alcanza la gratis) y Node 20 o más.

```bash
git clone https://github.com/equipoinvisible/dm-propio && cd dm-propio
node --test                                                  # las pruebas, sin red
npx wrangler d1 create dm-propio                             # copia el id en wrangler.jsonc
npx wrangler d1 execute dm-propio --remote --file esquema.sql
npx wrangler deploy
```

En [Meta for Developers](https://developers.facebook.com/):

1. Crea una app con el caso de uso «Administrar mensajes y contenido en Instagram» y elige **API setup with Unified login**.
2. Permisos: `business_management`, `pages_show_list`, `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`.
3. Dirección de regreso: `https://<tu-worker>/entrar/listo`. Privacidad: `/privacidad`. Borrado de datos: `/borrar-datos`.
4. Pon tu usuario, `APP_ID` y `CONFIG_ID` en `wrangler.jsonc` (no son secretos). El secreto va aparte y lo pegas tú: `npx wrangler secret put APP_SECRET`.
5. Entra a tu panel desde la computadora y comparte la página y la cuenta de Instagram.

## WhatsApp, si lo quieres

Meta no cobra las primeras **1.000 respuestas al mes** por número cuando la persona escribió primero ([sus precios](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)). El servidor cuenta y se detiene en 900.

- **La IA no escribe.** Recibe tus respuestas numeradas y devuelve un número. No puede inventar un precio ni prometer nada.
- Si nada contesta la pregunta, si piden un consejo de salud o si escriben «persona», avisa y responde una persona desde el panel.
- Usa un número aparte: el de tu WhatsApp de siempre no se puede compartir con la API sin un proveedor.

```bash
npx wrangler d1 execute dm-propio --remote --file esquema-wa.sql   # una sola vez
npx wrangler secret put WA_TOKEN                                    # lo pegas tú
```

Pon el identificador del número en `WA_NUMERO_ID` (`wrangler.jsonc`), publica, pide en el panel el código de verificación y úsalo en el webhook de WhatsApp de Meta, con el campo `messages`. Nace apagado.

## Lo que falta saber

- Es joven: las pruebas simulan a Meta. Pruébalo con una cuenta tuya antes de confiarle una campaña.
- Meta cambia sus permisos. Si algo deja de andar, revisa primero la versión de la API en `meta.mjs`.
- El plan gratis de Cloudflare tiene límites diarios. Míralos antes de un reel que esperas viral.

## Archivos

`worker.mjs` recibe y contesta · `meta.mjs` habla con Meta · `reglas.mjs` decide qué responde a cada texto · `panel.mjs` son las pantallas · `esquema.sql` es la base.

## Licencia

MIT
