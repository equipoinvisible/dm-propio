import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';
import * as meta from './meta.mjs';
import { elegir, revisar } from './reglas.mjs';

const SECRETO = 'secreto-de-prueba', CUENTA = '17841400000000001', WEB = 'https://dm.test';
function d1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('./esquema.sql', import.meta.url), 'utf8'));
  const st = (sql, v = []) => ({ bind: (...x) => st(sql, x), all: async () => ({ results: db.prepare(sql).all(...v) }), run: async () => { db.prepare(sql).all(...v); }, sql, v });
  return { db, prepare: (s) => st(s), batch: async (l) => { db.exec('BEGIN'); try { const r = l.map((x) => ({ results: db.prepare(x.sql).all(...x.v) })); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
}
async function crear({ conectada = true, encendidas = true } = {}) {
  const DB = d1(), env = { DB, APP_SECRET: SECRETO, APP_ID: '111', CONFIG_ID: '222', CUENTA: 'mi_cuenta', IDIOMA: 'es' };
  if (conectada) for (const [k, v] of [['cuenta', CUENTA], ['token', await meta.cifrar(env, 'LLAVE-IG')], ['pagina', '900'], ['tokenPagina', await meta.cifrar(env, 'LLAVE-PAG')]]) DB.db.prepare('INSERT INTO ajustes VALUES(?,?)').run(k, v);
  if (encendidas) DB.db.exec('UPDATE automatizaciones SET activa=1');
  const llamadas = [], pendientes = [];
  env.responder = () => ({ message_id: 'x', id: 'y' });
  globalThis.fetch = async (url, o = {}) => {
    const c = { url: String(url).replace('https://graph.facebook.com/v26.0', ''), metodo: o.method, llave: o.headers?.Authorization, cuerpo: o.body instanceof URLSearchParams ? Object.fromEntries(o.body) : o.body && JSON.parse(o.body) };
    llamadas.push(c);
    const r = env.responder(c);
    if (r instanceof Error) throw r;
    return Response.json(r, { status: r.error ? 400 : 200 });
  };
  const pedir = async (ruta, o = {}) => { const r = await worker.fetch(new Request(WEB + ruta, { redirect: 'manual', ...o }), env, { waitUntil: (p) => pendientes.push(p) }); await Promise.all(pendientes.splice(0)); return r; };
  const avisar = (aviso, firma) => { const body = JSON.stringify(aviso); return pedir('/webhook', { method: 'POST', body, headers: { 'X-Hub-Signature-256': firma ?? 'sha256=' + createHmac('sha256', SECRETO).update(body).digest('hex') } }); };
  const eventos = () => DB.db.prepare('SELECT * FROM eventos').all();
  return { env, DB, llamadas, pedir, avisar, eventos };
}
const ahora = () => Math.floor(Date.now() / 1000);
const comento = (texto, { id = '501', de = '77', usuario = 'ana.fit', campo = 'id', time = ahora() } = {}) => ({ object: 'instagram', entry: [{ id: CUENTA, time, changes: [{ field: 'comments', value: { [campo]: id, text: texto, from: { id: de, username: usuario }, media: { id: '9', media_product_type: 'REELS' } } }] }] });
const escribio = (texto, { mid = 'm_1', de = '77', cuando = Date.now(), extra = {}, por = 'messaging' } = {}) => ({ object: 'instagram', entry: [{ id: CUENTA, time: Date.now(), [por]: [{ sender: { id: de }, recipient: { id: CUENTA }, timestamp: cuando, message: { mid, text: texto, ...extra } }] }] });

test('comentan RUTINA: llega el privado y se contesta en público', async () => {
  const x = await crear();
  assert.equal((await x.avisar(comento('Quiero la rutina 🙏'))).status, 200);
  assert.equal(x.llamadas.length, 2);
  assert.deepEqual(x.llamadas[0], { url: '/me/messages', metodo: 'POST', llave: 'Bearer LLAVE-PAG', cuerpo: { recipient: { comment_id: '501' }, message: { text: x.DB.db.prepare('SELECT mensaje FROM automatizaciones WHERE id=1').get().mensaje } } });
  assert.equal(x.llamadas[1].url, '/501/replies');
  assert.equal(x.llamadas[1].llave, 'Bearer LLAVE-IG');
  assert.match(x.llamadas[1].cuerpo.message, /mensaje|mensajes|llegó/);
  assert.equal(x.eventos()[0].estado, 'enviado');
});
test('la conexión nueva llama comment_id al comentario', async () => {
  const x = await crear();
  await x.avisar(comento('RUTINA', { campo: 'comment_id' }));
  assert.equal(x.llamadas[0].cuerpo.recipient.comment_id, '501');
});
test('el mismo aviso repetido no manda dos veces', async () => {
  const x = await crear();
  await x.avisar(comento('rutina')); await x.avisar(comento('rutina'));
  assert.equal(x.llamadas.filter((c) => c.url === '/me/messages').length, 1);
});
test('QUIERO por mensaje contesta; una frase larga con «quiero» no', async () => {
  const x = await crear();
  await x.avisar(escribio('Quiero!'));
  assert.deepEqual(x.llamadas[0].cuerpo.recipient, { id: '77' });
  await x.avisar(escribio('hola, quiero saber si atiendes a personas mayores', { mid: 'm_2' }));
  assert.equal(x.llamadas.length, 1);
  await x.avisar(escribio('quiero', { mid: 'm_3', de: '78', por: 'standby' }));
  assert.equal(x.llamadas.length, 2);
});
test('no se contesta a sí misma ni a sus ecos, ni a otra cuenta', async () => {
  const x = await crear();
  await x.avisar(comento('rutina', { de: CUENTA })); await x.avisar(comento('rutina', { usuario: 'Mi_Cuenta' }));
  await x.avisar(escribio('rutina', { extra: { is_echo: true } }));
  const otra = comento('rutina'); otra.entry[0].id = '999'; await x.avisar(otra);
  assert.equal(x.llamadas.length, 0); assert.equal(x.eventos().length, 0);
});
test('firma falsa, sin firma o cuerpo cambiado: rechazado y sin guardar', async () => {
  const x = await crear();
  assert.equal((await x.avisar(comento('rutina'), 'sha256=' + '0'.repeat(64))).status, 401);
  assert.equal((await x.avisar(comento('rutina'), 'x')).status, 401);
  assert.equal((await x.pedir('/webhook', { method: 'POST', body: 'a'.repeat(300000) })).status, 413);
  assert.equal(x.eventos().length, 0);
});
test('apagada, en pausa o sin conectar: no sale nada', async () => {
  let x = await crear({ encendidas: false }); await x.avisar(comento('rutina')); assert.equal(x.llamadas.length, 0); assert.equal(x.eventos()[0].estado, 'ignorado');
  x = await crear(); x.DB.db.exec("INSERT INTO ajustes VALUES('pausa','1')"); await x.avisar(comento('rutina')); assert.equal(x.llamadas.length, 0);
  x.DB.db.exec("DELETE FROM ajustes WHERE clave='pausa'; UPDATE eventos SET proximo=0"); await worker.scheduled({}, x.env); assert.equal(x.eventos()[0].estado, 'enviado');
  x = await crear({ conectada: false }); await x.avisar(comento('rutina')); assert.equal(x.llamadas.length, 0);
});
test('si el privado falla, no dice en público que lo mandó', async () => {
  const x = await crear(); x.env.responder = () => ({ error: { code: 10, message: 'Sin permiso' } });
  await x.avisar(comento('rutina'));
  assert.equal(x.llamadas.length, 1); assert.equal(x.eventos()[0].estado, 'error'); assert.match(x.eventos()[0].detalle, /Sin permiso/);
});
test('límite de Meta: espera y lo manda después; corte de red: no repite', async () => {
  let x = await crear(); x.env.responder = () => ({ error: { code: 4, message: 'límite' } });
  await x.avisar(comento('rutina')); assert.equal(x.eventos()[0].estado, 'recibido');
  x.env.responder = () => ({ message_id: 'ok' }); await worker.scheduled({}, x.env); assert.equal(x.eventos()[0].estado, 'recibido', 'todavía no toca');
  x.DB.db.exec('UPDATE eventos SET proximo=0'); await worker.scheduled({}, x.env); assert.equal(x.eventos()[0].estado, 'enviado');
  x = await crear(); x.env.responder = () => new Error('red'); await x.avisar(comento('rutina'));
  x.DB.db.exec('UPDATE eventos SET proximo=0'); await worker.scheduled({}, x.env);
  assert.equal(x.llamadas.length, 1); assert.equal(x.eventos()[0].estado, 'dudoso');
});
test('máximo 3 al día por persona, y nada fuera del plazo de Instagram', async () => {
  const x = await crear();
  for (let i = 0; i < 5; i++) await x.avisar(comento('rutina', { id: String(600 + i) }));
  assert.equal(x.llamadas.filter((c) => c.url === '/me/messages').length, 3);
  await x.avisar(escribio('quiero', { mid: 'viejo', de: '80', cuando: Date.now() - 30 * 3600000 }));
  assert.match(x.eventos().find((e) => e.id === 'm:viejo').detalle, /tarde/);
});
test('verificación del webhook: solo con la palabra que sale del secreto', async () => {
  const x = await crear(), bien = await meta.palabraControl(x.env);
  const q = (t) => `/webhook?hub.mode=subscribe&hub.challenge=123&hub.verify_token=${t}`;
  assert.equal(await (await x.pedir(q(bien))).text(), '123');
  assert.equal((await x.pedir(q('otra'))).status, 403);
  assert.equal((await x.pedir('/webhook')).status, 403);
});

async function ingresar(x, usuario = 'mi_cuenta', id = CUENTA) {
  x.env.responder = (c) => c.url.startsWith('/oauth') ? { access_token: 'NUEVA' } : c.url.includes('instagram_accounts') ? { data: [{ id, username: usuario }] } : c.url.includes('assigned_pages') ? { data: [{ id: '900', access_token: 'PAG', instagram_business_account: { id } }] } : { success: true };
  const ida = await x.pedir('/entrar'), galleta = ida.headers.get('set-cookie').split(';')[0], estado = new URL(ida.headers.get('location')).searchParams.get('state');
  return { ida, r: await x.pedir(`/entrar/listo?code=abc&state=${estado}`, { headers: { Cookie: galleta } }) };
}
const sesionDe = (r) => r.headers.getSetCookie().find((c) => c.startsWith('__Host-sesion')).split(';')[0];
test('entrar conecta la cuenta, pide los avisos y guarda las llaves cifradas', async () => {
  const x = await crear({ conectada: false }), { ida, r } = await ingresar(x);
  assert.match(ida.headers.get('location'), /^https:\/\/www\.facebook\.com\/dialog\/oauth\?client_id=111&config_id=222/);
  assert.equal(r.status, 303);
  const alta = x.llamadas.find((c) => c.url === '/111/subscriptions').cuerpo;
  assert.equal(alta.callback_url, WEB + '/webhook'); assert.equal(alta.verify_token, await meta.palabraControl(x.env)); assert.match(alta.fields, /comments/);
  assert.ok(x.llamadas.some((c) => c.url === `/${CUENTA}/subscribed_apps`));
  assert.ok(!JSON.stringify(x.DB.db.prepare('SELECT * FROM ajustes').all()).includes('NUEVA'));
  const html = await (await x.pedir('/', { headers: { Cookie: sesionDe(r) } })).text();
  assert.match(html, /contestando/); assert.ok(!/NUEVA|PAG\b|secreto-de-prueba/.test(html));
});
test('otra cuenta no entra, ni con el estado cambiado', async () => {
  let x = await crear({ conectada: false }); assert.equal((await ingresar(x, 'otra')).r.status, 400);
  x = await crear(); assert.equal((await ingresar(x, 'mi_cuenta', '555')).r.status, 400);
  assert.equal((await x.pedir('/entrar/listo?code=a&state=b', { headers: { Cookie: '__Secure-estado=c' } })).status, 400);
});
test('panel: sin sesión no se ve ni se cambia nada; con otra página tampoco', async () => {
  const x = await crear({ conectada: false, encendidas: false }), cookie = sesionDe((await ingresar(x)).r);
  const post = (ruta, datos, h = {}) => x.pedir(ruta, { method: 'POST', body: new URLSearchParams(datos), headers: { Cookie: cookie, Origin: WEB, ...h } });
  assert.equal((await post('/encender', { id: 1 }, { Cookie: '' })).status, 401);
  assert.equal((await post('/encender', { id: 1 }, { Origin: 'https://malo.test' })).status, 403);
  assert.equal((await post('/encender', { id: 1 }, { Cookie: cookie.replace(/.$/, (c) => (c === '0' ? '1' : '0')) })).status, 401);
  assert.equal(x.DB.db.prepare('SELECT activa FROM automatizaciones WHERE id=1').get().activa, 0);
  assert.equal((await post('/encender', { id: 1 })).status, 303);
  assert.equal(x.DB.db.prepare('SELECT activa FROM automatizaciones WHERE id=1').get().activa, 1);
  assert.match(await (await post('/probar', { texto: 'quiero la rutina', via: 'comentario' })).text(), /Contesta <b>Rutina/);
  await post('/guardar', { nombre: '<img src=x onerror=1>', palabras: 'Guía, guia', mensaje: 'Hola </p><script>', en_comentarios: 1 });
  const html = await (await x.pedir('/', { headers: { Cookie: cookie } })).text();
  assert.ok(!html.includes('<img src=x') && !html.includes('<script>')); assert.match(html, /GUIA/);
  const enlace = /celular\/([\w-]{72})/.exec(await (await post('/celular', {})).text())[0];
  assert.equal((await x.pedir('/' + enlace)).status, 303); assert.equal((await x.pedir('/' + enlace)).status, 400, 'sirve una vez');
  await post('/salir', {}); assert.match(await (await x.pedir('/', { headers: { Cookie: cookie } })).text(), /Entrar con Facebook/);
});
test('reglas y textos', () => {
  const autos = [{ activa: 1, en_comentarios: 1, en_mensajes: 0, corta: 0, palabras: 'GUIA, PLAN DE COMIDAS' }];
  assert.ok(elegir(autos, 'comentario', '¡¡La GUÍA!!')); assert.ok(elegir(autos, 'comentario', 'dame el plan de comidas'));
  assert.equal(elegir(autos, 'comentario', 'guiame'), null); assert.equal(elegir(autos, 'mensaje', 'guia'), null);
  assert.ok(revisar({ nombre: 'a', palabras: '!!', mensaje: 'x', en_mensajes: 1 }).error);
  assert.ok(revisar({ nombre: 'a', palabras: 'x', mensaje: 'á'.repeat(600), en_mensajes: 1 }).error);
});
