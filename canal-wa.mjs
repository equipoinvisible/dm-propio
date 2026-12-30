import { leerWhatsApp, leerEstados, mandarWhatsApp } from './whatsapp.mjs';
import { armarPedido, elegida, derivar, fijo } from './asistente.mjs';
import { elegir } from './reglas.mjs';
import { idioma, t } from './idioma.mjs';

const MODELO = '@cf/mistralai/mistral-small-3.1-24b-instruct';
const dia = 86400000;
const fecha = () => new Date().toISOString().slice(0,10);
const mes = (ahora = Date.now()) => new Date(ahora).toISOString().slice(0,7);
const sql = (env,q,...v) => env.DB.prepare(q).bind(...v);
const filas = async (...args) => (await sql(...args).all()).results;
export function configurar(env,a) {
  if (!env.WA_NUMERO_ID?.trim() || !env.WA_TOKEN?.trim()) return null;
  const tope = Number(env.TOPE_WA ?? 900);
  return {numero:env.WA_NUMERO_ID, activo:a.wa_activo === '1', ia:a.wa_ia === '1',
    ficha:a.wa_ficha ?? '', tope:Number.isInteger(tope) ? Math.max(0, Math.min(1000,tope)) : 900};
}

async function consultar(env,c,historial,texto,lang) {
  let reloj;
  try {
    const r = await Promise.race([
      env.AI.run(MODELO, {messages:armarPedido(c.ficha,historial,texto,lang), max_tokens:8, temperature:0}),
      new Promise(resolve => { reloj = setTimeout(resolve,20000); })
    ]);
    return elegida(c.ficha,r?.response,lang);
  } catch { return t(lang, fijo); }
  finally { clearTimeout(reloj); }
}

export async function decidir(env,c,texto,m,lang = idioma(null, env)) {
  const urgente = derivar(texto,lang);
  if (urgente) return {texto:urgente, persona:true};
  if (m?.persona_pide) return null;
  const reglas = await filas(env,'SELECT palabras,corta,mensaje,activa,1 AS en_mensajes FROM automatizaciones WHERE en_whatsapp=1 ORDER BY id');
  const regla = elegir(reglas,'mensaje',texto);
  if (regla) return {texto:regla.mensaje};
  if (!c.ia) return null;
  const respFijo = t(lang, fijo);
  if (!env.AI?.run) return {texto:respFijo, persona:true};
  let historial = [];
  if (m) {
    const hoy = fecha();
    const permiso = await filas(env,`UPDATE wa_contactos SET dia=?, usos=CASE WHEN dia=? THEN usos+1 ELSE 1 END
      WHERE numero=? AND persona=? AND (dia IS NOT ? OR usos<20) RETURNING usos`,hoy,hoy,c.numero,m.persona,hoy);
    if (!permiso.length) return {texto:respFijo,persona:true};
    historial = (await filas(env,`SELECT direccion,texto FROM wa_mensajes WHERE numero=? AND persona=? AND id<?
      AND estado NOT IN ('pendiente','failed','dudoso','enviando') ORDER BY ocurrido DESC,id DESC LIMIT 6`,
      c.numero,m.persona,m.id)).reverse();
  }
  const respuesta = await consultar(env,c,historial,texto,lang);
  return {texto:respuesta, persona:respuesta === respFijo};
}

export async function enviar(env,c,persona,texto,manual=false,lang = idioma(null, env)) {
  const claves = [c.numero,persona];
  const ahora = Date.now();
  // La lectura del cupo y la escritura se serializan dentro del mismo INSERT en D1.
  const periodo = mes(ahora);
  const [r] = await filas(env,`INSERT INTO wa_mensajes(numero,persona,direccion,texto,estado,ocurrido,mes)
    SELECT numero,persona,'salida',?,'pendiente',?,
      CASE WHEN (SELECT count(*) FROM wa_mensajes WHERE numero=? AND mes=?) < ? THEN ? END
    FROM wa_contactos WHERE numero=? AND persona=? AND ultimo>? AND ultimo<=?
      AND EXISTS(SELECT 1 FROM ajustes WHERE clave='wa_activo' AND valor='1')
    RETURNING id,mes`, texto,ahora,c.numero,periodo,c.tope,periodo,...claves,ahora-dia,ahora);
  if (!r) return t(lang, 'Canal apagado o ventana de 24 h cerrada.');
  if (!r.mes) return t(lang, 'Tope alcanzado. Quedó pendiente.');
  const [contacto] = await filas(env,'SELECT * FROM wa_contactos WHERE numero=? AND persona=?',...claves);
  await sql(env,"UPDATE wa_mensajes SET estado='enviando' WHERE id=?",r.id).run();
  let id;
  try { id = await mandarWhatsApp(env,c,contacto,texto,lang); }
  catch (error) {
    await sql(env,'UPDATE wa_mensajes SET estado=? WHERE id=?',error.dudoso ? 'dudoso':'failed',r.id).run();
    await sql(env,'UPDATE wa_contactos SET persona_pide=1 WHERE numero=? AND persona=?',...claves).run();
    return t(lang, 'No se pudo verificar el envío. Revisa la conversación.');
  }
  await sql(env,"UPDATE wa_mensajes SET meta_id=?,estado='enviado' WHERE id=?",id,r.id).run();
  if (manual) await sql(env,'UPDATE wa_contactos SET persona_pide=0 WHERE numero=? AND persona=? AND ultimo<=?',...claves,ahora).run();
}

async function atender(env,c,m) {
  const lang = idioma(null, env);
  const respuesta = await decidir(env,c,m.texto,m,lang);
  if (!respuesta) return;
  // Una derivación que llegó mientras el modelo pensaba tiene prioridad.
  if (!respuesta.persona && (await filas(env,'SELECT 1 FROM wa_contactos WHERE numero=? AND persona=? AND persona_pide=1',c.numero,m.persona)).length) return;
  if (respuesta.persona) await sql(env,'UPDATE wa_contactos SET persona_pide=1 WHERE numero=? AND persona=?',c.numero,m.persona).run();
  await enviar(env,c,m.persona,respuesta.texto,false,lang);
}

export async function recibir(env,c,aviso,ctx) {
  if (!c) return;
  for (const s of leerEstados(aviso,c.numero)) {
    await sql(env,`UPDATE wa_mensajes SET estado=? WHERE numero=? AND meta_id=? AND direccion='salida'
      AND estado NOT IN ('failed','read') AND (estado!='delivered' OR ?='read')`,s.estado,c.numero,s.id,s.estado).run();
  }
  if (!c.activo) return;
  for (const m of leerWhatsApp(aviso,c.numero)) {
    if (m.ocurrido > Date.now()+60000 || m.ocurrido < Date.now()-90*dia) continue;
    const claves = [c.numero,m.persona];
    const [,nuevo,contacto] = await env.DB.batch([
      sql(env,`INSERT INTO wa_contactos(numero,persona,telefono,nombre,ultimo)
        SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM wa_mensajes WHERE meta_id=?)
        ON CONFLICT(numero,persona) DO UPDATE SET ultimo=excluded.ultimo,telefono=excluded.telefono,
        nombre=coalesce(nullif(excluded.nombre,''),nombre) WHERE ultimo<=excluded.ultimo`,...claves,m.telefono,m.nombre,m.ocurrido,m.id),
      sql(env,`INSERT OR IGNORE INTO wa_mensajes(numero,persona,meta_id,direccion,texto,estado,ocurrido)
        VALUES(?,?,?,'entrada',?,'recibido',?) RETURNING id`,...claves,m.id,m.texto || '[Otro formato]',m.ocurrido),
      sql(env,'SELECT persona_pide FROM wa_contactos WHERE numero=? AND persona=?',...claves)
    ]);
    if (nuevo.results.length && m.tipo==='texto' && m.ocurrido>Date.now()-dia)
      ctx.waitUntil(atender(env,c,{...m,...nuevo.results[0],...contacto.results[0]}));
  }
}

export async function bandeja(env,c) {
  if (!c) return null;
  const [cuenta] = await filas(env,'SELECT count(*) n FROM wa_mensajes WHERE numero=? AND mes=?',c.numero,mes());
  const chats = await filas(env,`SELECT * FROM (SELECT * FROM wa_contactos WHERE numero=? ORDER BY ultimo DESC LIMIT 30)
    ORDER BY persona_pide DESC,ultimo DESC`,c.numero);
  if (chats.length) {
    const mensajes = await env.DB.batch(chats.map(m=>sql(env,`SELECT direccion,texto,estado,ocurrido FROM wa_mensajes
      WHERE numero=? AND persona=? ORDER BY ocurrido DESC,id DESC LIMIT 6`,c.numero,m.persona)));
    chats.forEach((m,i)=>{ m.mensajes=mensajes[i].results.reverse(); });
  }
  return {...c,chats,n:cuenta.n};
}

export async function limpiar(env,ahora) {
  if (!(await filas(env,"SELECT 1 FROM sqlite_master WHERE type='table' AND name='wa_mensajes'")).length) return;
  await env.DB.batch([
    sql(env,'DELETE FROM wa_mensajes WHERE ocurrido<?',ahora-90*dia),
    sql(env,'DELETE FROM wa_contactos WHERE ultimo<?',ahora-90*dia)
  ]);
}
