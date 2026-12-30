# dm-propio

**English** · [Español](README.es.md)

**Your own ManyChat: they comment a keyword on your reel and get your DM. Free, on your Cloudflare.**

The panel is in English and Spanish. It follows your browser, or add `?lang=en` or `?lang=es`.

![They comment GUIA and receive the message](docs/dm-propio-en.gif)

*The panel is real, with made-up data. The phone is drawn.*

- They comment **GUIA** → they receive your private message and a public reply.
- Also replies to keywords sent via direct message.
- Mobile-friendly panel: create, test, turn on, and see how many people it reached.
- Everything starts **off**. Turning an automation on means approving that text.
- Only sends what you wrote. No AI improvising with your customers.
- **WhatsApp, optional:** your keywords and an assistant that picks from your own answers. See below.

## How it protects your account

- Uses Meta's official API. Nobody asks for your Instagram password.
- Maximum of 3 messages per day per person and automation, and one reply per comment.
- If the DM fails, it does not reply publicly saying it was sent. If it is unsure whether it went through, it does not repeat it.
- Keys are stored encrypted and every Meta notification is verified with its signature.
- Data from people who message you is deleted automatically after 90 days. Includes privacy and data-deletion pages required by Meta.

## Install it

You need an Instagram professional account linked to a Facebook Page, a Cloudflare account (the free plan is enough), and Node 20+.

```bash
git clone https://github.com/equipoinvisible/dm-propio && cd dm-propio
node --test                                                  # tests, no network
npx wrangler d1 create dm-propio                             # paste the id into wrangler.jsonc
npx wrangler d1 execute dm-propio --remote --file esquema.sql
npx wrangler deploy
```

In [Meta for Developers](https://developers.facebook.com/):

1. Create an app with the use case "Manage messaging & content on Instagram" and choose **API setup with Unified login**.
2. Permissions: `business_management`, `pages_show_list`, `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`.
3. Redirect URL: `https://<your-worker>/entrar/listo`. Privacy: `/privacidad`. Data deletion: `/borrar-datos`.
4. Put your username, `APP_ID`, `CONFIG_ID`, and `IDIOMA` (`en` or `es`, the language of the ready-made WhatsApp replies) in `wrangler.jsonc` (they are not secrets). The secret goes separately and you paste it yourself: `npx wrangler secret put APP_SECRET`.
5. Open your panel from your computer and share the Facebook Page and Instagram account.

## WhatsApp, if you want it

Meta does not charge for the first **1,000 replies per month** per number when the person messaged first ([their pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)). The server counts and stops at 900.

- **The AI does not write.** It receives your numbered answers and returns a number. It cannot make up a price or promise anything.
- If none of your answers fit the question, if they ask for health advice, or if they write "persona", it alerts you and a human replies from the panel.
- Use a separate number: your regular WhatsApp number cannot be shared with the API without a provider.

```bash
npx wrangler d1 execute dm-propio --remote --file esquema-wa.sql   # one time only
npx wrangler secret put WA_TOKEN                                    # you paste it yourself
```

Put the phone number ID in `WA_NUMERO_ID` (`wrangler.jsonc`), deploy, request the verification token in the panel, and use it in Meta's WhatsApp webhook with the `messages` field. It starts off.

## Good to know

- It is young: the tests mock Meta. Test it on your own account before trusting it with a campaign.
- Meta changes its permissions. If something stops working, check the API version in `meta.mjs` first.
- Cloudflare's free plan has daily limits. Check them before a reel you expect to go viral.

## Files

`worker.mjs` receives and replies · `meta.mjs` talks to Meta · `reglas.mjs` decides what replies to each text · `panel.mjs` is the screens · `esquema.sql` is the database.

## License

MIT
