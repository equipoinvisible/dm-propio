import { idioma, t } from './idioma.mjs';

// Todo lo que habla con Meta. Conexión «Unified login»: la única que Meta da a las apps nuevas desde octubre de 2026.
const VERSION = 'v26.0';
const base = (env) => env.META_PRUEBA || 'https://graph.facebook.com/' + VERSION; // META_PRUEBA solo existe en las pruebas locales
export const CAMPOS = 'messages,messaging_postbacks,comments,live_comments,standby';

const bytes = (t) => new TextEncoder().encode(t);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function clave(secreto, uso, permisos) {
  return crypto.subtle.importKey('raw', bytes(secreto + (uso ? ':' + uso : '')), { name: 'HMAC', hash: 'SHA-256' }, false, permisos);
}
export const firmar = async (secreto, uso, texto) => hex(await crypto.subtle.sign('HMAC', await clave(secreto, uso, ['sign']), bytes(texto)));
export async function comprobar(secreto, uso, firmaHex, datos) {
  if (!secreto || !/^[0-9a-f]{64}$/i.test(firmaHex ?? '')) return false;
  const mac = Uint8Array.from(firmaHex.match(/../g), (x) => parseInt(x, 16));
  return crypto.subtle.verify('HMAC', await clave(secreto, uso, ['verify']), mac, typeof datos === 'string' ? bytes(datos) : datos);
}
export const firmaMeta = (secreto, cabecera, datos) => comprobar(secreto, '', /^sha256=([0-9a-f]{64})$/i.exec(cabecera ?? '')?.[1], datos);
/** La palabra de control del webhook sale del secreto: nadie tiene que inventarla, verla ni pegarla. */
export const palabraControl = (env) => firmar(env.APP_SECRET, 'webhook', 'control');

// Las llaves de Instagram se guardan cifradas en la base: quien lea la base sin el secreto no puede usarlas.
async function llave(env) {
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', bytes(env.APP_SECRET + ':llaves')), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export async function cifrar(env, texto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await llave(env), bytes(texto)));
}
export async function descifrar(env, texto) {
  const [iv, dato] = texto.split('.').map(deB64);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await llave(env), dato));
}

export class FalloMeta extends Error {
  constructor(mensaje, codigo, dudoso = false) {
    super(mensaje);
    this.codigo = codigo;
    /** No sabemos si salió: no se repite solo, para no mandar dos veces. */
    this.dudoso = dudoso;
    this.limite = [4, 17, 32, 613, 80002, 80006].includes(codigo);
    this.reconectar = codigo === 190;
  }
}
export async function pedir(env, metodo, ruta, { token, datos, json, lang } = {}) {
  const l = lang ?? idioma(null, env);
  let res;
  try {
    res = await fetch(base(env) + ruta, {
      method: metodo, redirect: 'manual', signal: AbortSignal.timeout(12_000),
      headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(json && { 'Content-Type': 'application/json' }) },
      body: json ? JSON.stringify(json) : datos ? new URLSearchParams(datos) : undefined,
    });
  } catch {
    throw new FalloMeta(t(l, 'Instagram no contestó a tiempo'), 0, metodo === 'POST');
  }
  const r = await res.json().catch(() => null);
  if (!res.ok || !r || r.error) {
    throw new FalloMeta(String(r?.error?.message ?? `${t(l, 'Instagram respondió')} ${res.status}`).slice(0, 200), Number(r?.error?.code) || 0, res.status >= 500 && metodo === 'POST');
  }
  return r;
}

export const urlEntrar = (env, vuelta, estado) =>
  'https://www.facebook.com/dialog/oauth?' + new URLSearchParams({ client_id: env.APP_ID, config_id: env.CONFIG_ID, redirect_uri: vuelta, response_type: 'code', state: estado });

/** Cambia el código por la llave y devuelve la cuenta pedida con su página de Facebook. */
export async function conectar(env, vuelta, codigo, lang) {
  const { access_token: token } = await pedir(env, 'POST', '/oauth/access_token', { datos: { client_id: env.APP_ID, client_secret: env.APP_SECRET, redirect_uri: vuelta, code: codigo }, lang });
  const cuentas = (await pedir(env, 'GET', '/me/assigned_instagram_accounts?fields=id,username', { token, lang })).data ?? [];
  const cuenta = cuentas.find((c) => c.username?.toLowerCase() === env.CUENTA);
  if (!cuenta) return { token, cuenta: null };
  const paginas = (await pedir(env, 'GET', '/me/assigned_pages?fields=id,access_token,instagram_business_account&limit=100', { token, lang })).data ?? [];
  const pagina = paginas.find((p) => p.instagram_business_account?.id === cuenta.id && p.access_token) ?? null;
  return { token, cuenta, pagina };
}
/** Le dice a Meta a dónde avisar (con la llave de la app) y suscribe la cuenta. */
export async function suscribir(env, origen, token, cuentaId, lang) {
  await pedir(env, 'POST', `/${env.APP_ID}/subscriptions`, { datos: { object: 'instagram', callback_url: origen + '/webhook', verify_token: await palabraControl(env), fields: CAMPOS, access_token: `${env.APP_ID}|${env.APP_SECRET}` }, lang });
  await pedir(env, 'POST', `/${cuentaId}/subscribed_apps`, { token, datos: { subscribed_fields: CAMPOS }, lang });
}
/** Mensaje privado: a quien escribió, o a quien comentó (una sola vez por comentario, hasta 7 días). */
export const mandarPrivado = (env, c, destino, texto, lang) =>
  pedir(env, 'POST', c.pagina ? '/me/messages' : `/${c.cuenta}/messages`, { token: c.pagina ? c.tokenPagina : c.token, json: { recipient: destino, message: { text: texto } }, lang });
export const responderPublico = (env, c, comentario, texto, lang) => pedir(env, 'POST', `/${comentario}/replies`, { token: c.token, datos: { message: texto }, lang });
export const nombreDe = async (env, c, persona, lang) =>
  (await pedir(env, 'GET', `/${persona}?fields=username`, { token: c.pagina ? c.tokenPagina : c.token, lang }).catch(() => null))?.username ?? null;

/** Lee un aviso de Meta y devuelve solo comentarios y mensajes de otras personas a nuestra cuenta. */
export function leerAviso(p, cuenta) {
  const salida = [], id = (x) => typeof x === 'string' && /^\d{1,40}$/.test(x), lista = (x) => (Array.isArray(x) ? x : []);
  if (p?.object !== 'instagram') return salida;
  for (const e of lista(p.entry)) {
    if (e?.id !== cuenta) continue;
    for (const m of [...lista(e.messaging), ...lista(e.standby)]) {
      const msg = m?.message, persona = m?.sender?.id;
      if (!id(persona) || persona === cuenta || !msg || msg.is_echo || msg.is_deleted || msg.is_self || typeof msg.text !== 'string' || !/^[\w.:+/=-]{1,1024}$/.test(msg.mid ?? '')) continue;
      salida.push({ id: 'm:' + msg.mid, via: 'mensaje', persona, usuario: null, texto: msg.text.slice(0, 1000), ocurrido: Number(m.timestamp) || Date.now() });
    }
    for (const c of lista(e.changes)) {
      const v = c?.value, comentario = v?.id ?? v?.comment_id, persona = v?.from?.id;
      if (!['comments', 'live_comments'].includes(c?.field) || !id(comentario) || !id(persona) || persona === cuenta || typeof v.text !== 'string') continue;
      const usuario = /^[\w.]{1,30}$/.test(v.from.username ?? '') ? v.from.username.toLowerCase() : null;
      const t = Number(e.time) || 0;
      salida.push({ id: 'c:' + comentario, via: 'comentario', persona, usuario, texto: v.text.slice(0, 1000), ocurrido: t > 1e12 ? t : t > 1e9 ? t * 1000 : Date.now() });
    }
  }
  return salida;
}

/** Pedido firmado de Meta para desconectar o borrar datos. */
export async function pedidoFirmado(env, sr) {
  const [firma, dato] = String(sr ?? '').split('.');
  if (!firma || !dato) return null;
  try {
    const url = (t) => deB64(t.replace(/-/g, '+').replace(/_/g, '/'));
    return (await comprobar(env.APP_SECRET, '', hex(url(firma)), dato)) ? JSON.parse(new TextDecoder().decode(url(dato))) : null;
  } catch {
    return null;
  }
}
