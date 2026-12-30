import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { idioma, t, EN } from './idioma.mjs';
import { paginaEntrar, paginaPanel, privacidad, borrarDatos } from './panel.mjs';
import { fijo, saludo, presentacion } from './asistente.mjs';
import worker from './worker.mjs';

const req = (ruta = '/', headers = {}) => new Request('https://dm.test' + ruta, { headers });

test('elección del idioma respeta el orden ?lang=, cookie, env.IDIOMA y Accept-Language', () => {
  assert.equal(idioma(req('/?lang=en', { Cookie: 'lang=es', 'Accept-Language': 'es-PE,es;q=0.9' }), { IDIOMA: 'es' }), 'en');
  assert.equal(idioma(req('/?lang=es', { Cookie: 'lang=en', 'Accept-Language': 'en-US,en;q=0.9' }), { IDIOMA: 'en' }), 'es');
  assert.equal(idioma(req('/?lang=fr', { Cookie: 'lang=es', 'Accept-Language': 'en-US' }), { IDIOMA: 'en' }), 'es');
  assert.equal(idioma(req('/', { Cookie: 'otra=1; lang=en; mas=2', 'Accept-Language': 'es-PE' }), { IDIOMA: 'es' }), 'en');
  assert.equal(idioma(req('/', { Cookie: 'lang=es', 'Accept-Language': 'en-US' }), { IDIOMA: 'en' }), 'es');
  assert.equal(idioma(req('/', { 'Accept-Language': 'en-US' }), { IDIOMA: 'es' }), 'es');
  assert.equal(idioma(req('/', { 'Accept-Language': 'es-PE' }), { IDIOMA: 'en' }), 'en');
  assert.equal(idioma(req('/', { 'Accept-Language': 'es-MX,es;q=0.9' }), { IDIOMA: 'pt' }), 'es');
  assert.equal(idioma(req('/', { 'Accept-Language': 'fr-FR' }), { IDIOMA: 'pt' }), 'en');
  assert.equal(idioma(req('/', { 'Accept-Language': 'es' }), {}), 'es');
  assert.equal(idioma(req('/', { 'Accept-Language': 'es-PE,en;q=0.8' }), {}), 'es');
  assert.equal(idioma(req('/', { 'Accept-Language': 'en-US,es;q=0.9' }), {}), 'en');
  assert.equal(idioma(req('/'), {}), 'en');
});

test('t devuelve inglés si existe y español si falta o el idioma es es', () => {
  assert.equal(t('es', 'Guardar'), 'Guardar');
  assert.equal(t('en', 'Guardar'), 'Save');
  assert.equal(t('en', 'Texto sin entrada en el diccionario'), 'Texto sin entrada en el diccionario');
  assert.equal(t('en', 'Cambiar «{nombre}»', { nombre: 'Rutina' }), 'Edit "Rutina"');
  assert.equal(t('es', 'Cambiar «{nombre}»', { nombre: 'Rutina' }), 'Cambiar «Rutina»');
});

test('cada texto usado con t tiene traducción al inglés en idioma.mjs', () => {
  const archivos = ['panel.mjs', 'worker.mjs', 'meta.mjs', 'canal-wa.mjs', 'asistente.mjs', 'whatsapp.mjs'];
  const encontrados = new Set();
  const rx = /\bt\(\s*[\w.]+\s*,\s*(['"])((?:\\.|(?!\1)[^\\])*)\1/g;
  for (const archivo of archivos) {
    const codigo = readFileSync(new URL('./' + archivo, import.meta.url), 'utf8');
    for (const m of codigo.matchAll(rx)) encontrados.add(m[2]);
  }
  const reglas = readFileSync(new URL('./reglas.mjs', import.meta.url), 'utf8');
  for (const m of reglas.matchAll(/\{\s*error:\s*'([^']+)'\s*\}/g)) encontrados.add(m[1]);
  for (const extra of [
    fijo, saludo, presentacion,
    'Si estás en peligro, llama ahora a emergencias de tu zona. No esperes una respuesta por aquí. Avisé al equipo.',
    'En cola', 'Saliendo', 'Contestado', 'No tocaba contestar', 'No salió', 'Revísalo en Instagram',
    'recibido', 'pendiente', 'enviando', 'enviado', 'dudoso',
    'El mensaje salió; la respuesta pública no:',
    'Conectado, pero Meta no aceptó mandar los avisos:',
    'Instagram respondió',
  ]) encontrados.add(extra);

  assert.ok(encontrados.size > 50, `pocos textos encontrados: ${encontrados.size}`);
  const faltan = [...encontrados].filter((s) => !Object.hasOwn(EN, s) || typeof EN[s] !== 'string' || !EN[s].length);
  assert.deepEqual(faltan, [], `faltan traducciones al inglés: ${faltan.join(' | ')}`);
});

test('un texto con < sale escapado igual que hoy en español e inglés', async () => {
  const env = { CUENTA: 'cuenta<x>' };
  for (const lang of ['es', 'en']) {
    const rEntrar = paginaEntrar(env, 'Fallo <script>alert(1)</script>', [], lang);
    assert.ok(rEntrar.headers.get('Content-Security-Policy'));
    const entrarHtml = await rEntrar.text();
    assert.match(entrarHtml, new RegExp(`<html lang="${lang}">`));
    assert.ok(entrarHtml.includes('Español / English'));
    assert.ok(entrarHtml.includes('&#60;script&#62;alert(1)&#60;/script&#62;'));
    assert.ok(!entrarHtml.includes('<script>'));
    assert.ok(!entrarHtml.includes('cuenta<x>'));

    const rPanel = paginaPanel(env, {
      ajustes: { aviso: 'Aviso <img src=x>' },
      conectado: true,
      autos: [{ id: 1, nombre: '<b>Auto</b>', palabras: 'A<B', en_comentarios: 1, en_mensajes: 0, en_whatsapp: 0, corta: 0, mensaje: 'Hola <script>', publicas: '[]', activa: 0 }],
      eventos: [{ id: 'c:1', via: 'comentario', persona: '1', usuario: 'u<1>', texto: 't<2>', ocurrido: Date.now(), estado: 'error', detalle: 'd<3>' }],
      cuentas: [],
      wa: { activo: true, ia: false, ficha: '<ficha>', tope: 900, n: 0, chats: [{ persona: '555', nombre: '<cli>', persona_pide: 1, ultimo: Date.now(), mensajes: [{ direccion: 'entrada', texto: '<msg>', estado: 'recibido', ocurrido: Date.now() }] }] },
      resultadoWA: '<res>',
      controlWA: '<ctrl>',
      error: '<err>',
    }, lang);
    assert.ok(rPanel.headers.get('Content-Security-Policy'));
    const panelHtml = await rPanel.text();
    assert.match(panelHtml, new RegExp(`<html lang="${lang}">`));
    assert.ok(panelHtml.includes('Español / English'));
    for (const malo of ['<script>', '<img src=x>', '<b>Auto</b>', '<ficha>', '<cli>', '<msg>', '<res>', '<ctrl>', '<err>', 'u<1>', 't<2>', 'd<3>', 'A<B']) {
      assert.ok(!panelHtml.includes(malo), `sin escapar en ${lang}: ${malo}`);
    }
    assert.ok(panelHtml.includes('&#60;script&#62;'));

    const privHtml = await privacidad(env, lang).text();
    assert.match(privHtml, new RegExp(`<html lang="${lang}">`));
    assert.ok(privHtml.includes('Español / English'));
    assert.ok(!privHtml.includes('cuenta<x>'));

    const borrarHtml = await borrarDatos(env, lang).text();
    assert.match(borrarHtml, new RegExp(`<html lang="${lang}">`));
    assert.ok(borrarHtml.includes('Español / English'));
    assert.ok(!borrarHtml.includes('cuenta<x>'));
  }
});

test('worker responde en inglés con ?lang=en, guarda cookie lang y respeta env.IDIOMA', async () => {
  const env = { CUENTA: 'mi_cuenta', IDIOMA: 'es' };
  const r1 = await worker.fetch(req('/privacidad?lang=en'), env, {});
  assert.equal(r1.status, 200);
  assert.match(r1.headers.get('Set-Cookie') ?? '', /^lang=en;.*HttpOnly.*Secure.*SameSite=Lax/);
  const h1 = await r1.text();
  assert.match(h1, /<html lang="en">/);
  assert.match(h1, /Privacy policy for automatic messages/);

  const r2 = await worker.fetch(req('/privacidad', { Cookie: 'lang=en' }), env, {});
  assert.match(await r2.text(), /<html lang="en">/);

  const r3 = await worker.fetch(req('/privacidad'), env, {});
  const h3 = await r3.text();
  assert.match(h3, /<html lang="es">/);
  assert.match(h3, /Privacidad de los mensajes automáticos/);
});
