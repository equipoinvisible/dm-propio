import { elegir, revisar } from './reglas.mjs';
import * as wa from './canal-wa.mjs';
import * as meta from './meta.mjs';
import { paginaEntrar, paginaPanel, privacidad, borrarDatos } from './panel.mjs';
import { idioma, t } from './idioma.mjs';

const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA;
const SESION = '__Host-sesion', ESTADO = '__Secure-estado';

const sql = (env, texto, ...v) => env.DB.prepare(texto).bind(...v);
const todos = async (env, texto, ...v) => (await sql(env, texto, ...v).all()).results;
const guardar = (env, clave, valor) => sql(env, 'INSERT INTO ajustes VALUES(?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', clave, valor);
const borrar = (env, ...claves) => sql(env, `DELETE FROM ajustes WHERE clave IN(${claves.map(() => '?')})`, ...claves).run();
const ajustes = async (env) => Object.fromEntries((await todos(env, 'SELECT clave,valor FROM ajustes')).map((f) => [f.clave, f.valor]));
const LLAVES = ['token', 'tokenPagina', 'pagina'];

async function conexion(env, a) {
  if (!env.APP_SECRET || !a.cuenta || !a.token) return null;
  try {
    return { cuenta: a.cuenta, pagina: a.pagina ?? null, token: await meta.descifrar(env, a.token), tokenPagina: a.tokenPagina ? await meta.descifrar(env, a.tokenPagina) : null };
  } catch {
    return null; // cambió el secreto de la app: hay que conectar otra vez
  }
}

// ------------------------------------------------------------------ contestar

async function procesar(env, c, autos, ev, ahora = Date.now()) {
  const lang = idioma(null, env);
  const auto = elegir(autos, ev.via, ev.texto);
  const cerrar = (estado, detalle = null, proximo = 0) =>
    sql(env, 'UPDATE eventos SET estado=?,detalle=?,proximo=?,automatizacion=coalesce(?,automatizacion) WHERE id=?', estado, detalle, proximo, auto?.id ?? null, ev.id).run();
  if (!auto) return cerrar('ignorado');
  if (ahora - ev.ocurrido > (ev.via === 'comentario' ? 6.5 * DIA : 23 * HORA)) return cerrar('error', t(lang, 'Llegó tarde: Instagram ya no deja contestar.'));
  // Nadie recibe lo mismo más de 3 veces al día, aunque comente en todos los reels.
  const [{ n }] = await todos(env, "SELECT count(*) n FROM eventos WHERE persona=? AND automatizacion=? AND estado IN('enviado','enviando') AND ocurrido>?", ev.persona, auto.id, ahora - DIA);
  if (n >= 3) return cerrar('ignorado', t(lang, 'Ya se le mandó 3 veces hoy.'));
  // Solo un intento gana, aunque Meta repita el aviso o coincida con la revisión de cada 5 minutos.
  const [mio] = await todos(env, "UPDATE eventos SET estado='enviando',automatizacion=?,intentos=intentos+1,proximo=? WHERE id=? AND estado='recibido' RETURNING intentos", auto.id, ahora + 5 * MIN, ev.id);
  if (!mio) return;
  const comentario = ev.via === 'comentario' ? ev.id.slice(2) : null;
  try {
    await meta.mandarPrivado(env, c, comentario ? { comment_id: comentario } : { id: ev.persona }, auto.mensaje, lang);
  } catch (e) {
    if (e.reconectar) await guardar(env, 'aviso', t(lang, 'Instagram pide conectar la cuenta otra vez.')).run();
    if (e.limite && mio.intentos < 5) return cerrar('recibido', t(lang, 'Instagram pidió esperar.'), ahora + 10 * MIN * mio.intentos);
    return cerrar(e.dudoso ? 'dudoso' : 'error', e.message);
  }
  let detalle = null;
  const publicas = JSON.parse(auto.publicas);
  if (comentario && publicas.length) {
    try {
      await meta.responderPublico(env, c, comentario, publicas[Math.floor(Math.random() * publicas.length)], lang);
    } catch (e) {
      detalle = `${t(lang, 'El mensaje salió; la respuesta pública no:')} ${e.message}`;
    }
  }
  await cerrar('enviado', detalle);
}

async function atender(env, eventos) {
  const a = await ajustes(env);
  const c = await conexion(env, a);
  if (!c || a.pausa === '1') return;
  const autos = await todos(env, 'SELECT * FROM automatizaciones ORDER BY id');
  for (const ev of eventos) await procesar(env, c, autos, ev).catch(() => console.error('No se pudo terminar un evento'));
}

async function leer(req, max) {
  const datos = new Uint8Array(await new Response(req.body?.pipeThrough(new TransformStream({
    total: 0,
    transform(parte, salida) { this.total += parte.length; if (this.total > max) salida.error(new Error('grande')); else salida.enqueue(parte); },
  }))).arrayBuffer());
  return datos;
}

async function webhook(req, env, ctx, url, lang) {
  if (req.method === 'GET') {
    const reto = url.searchParams.get('hub.challenge') ?? '', control = url.searchParams.get('hub.verify_token') ?? '';
    const bien = env.APP_SECRET && url.searchParams.get('hub.mode') === 'subscribe' && /^[\w-]{1,100}$/.test(reto) && (await meta.comprobar(env.APP_SECRET, 'webhook', control, 'control'));
    return bien ? texto(reto) : texto(t(lang, 'no'), 403);
  }
  if (req.method !== 'POST') return texto(t(lang, 'no'), 405);
  const datos = await leer(req, 262_144).catch(() => null);
  if (!datos) return texto(t(lang, 'muy grande'), 413);
  if (!(await meta.firmaMeta(env.APP_SECRET, req.headers.get('X-Hub-Signature-256'), datos))) return texto(t(lang, 'firma inválida'), 401);
  let aviso;
  try { aviso = JSON.parse(new TextDecoder().decode(datos)); } catch { return texto(t(lang, 'json inválido'), 400); }
  const a = await ajustes(env);
  if (aviso?.object === 'whatsapp_business_account') {
    await wa.recibir(env, wa.configurar(env, a), aviso, ctx);
    return texto('ok');
  }
  const eventos = meta.leerAviso(aviso, a.cuenta).filter((e) => e.usuario !== env.CUENTA).slice(0, 50);
  const filas = [guardar(env, 'ultimo_aviso', String(Date.now()))];
  // Si algo falla aquí, la respuesta es 503 y Meta vuelve a mandar el aviso: no se pierde.
  for (const e of eventos) filas.push(sql(env, "INSERT OR IGNORE INTO eventos(id,via,persona,usuario,texto,ocurrido,estado,proximo) VALUES(?,?,?,?,?,?,'recibido',?) RETURNING id", e.id, e.via, e.persona, e.usuario, e.texto, e.ocurrido, Date.now() + 2 * MIN));
  const hechas = await env.DB.batch(filas);
  const nuevos = eventos.filter((_, i) => hechas[i + 1].results.length);
  if (nuevos.length) ctx.waitUntil(atender(env, nuevos));
  return texto('ok');
}

// --------------------------------------------------------------------- entrar

const texto = (s, status = 200) => new Response(s, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const ir = (a, cookies = []) => {
  const r = new Response(null, { status: 303, headers: { Location: a, 'Cache-Control': 'no-store' } });
  for (const c of cookies) r.headers.append('Set-Cookie', c);
  return r;
};
const cookie = (req, nombre) => new RegExp(`(?:^|;\\s*)${nombre}=([^;]+)`).exec(req.headers.get('Cookie') ?? '')?.[1];
async function abrirSesion(env, a) {
  const hasta = Math.floor((Date.now() + 90 * DIA) / 1000);
  return `${SESION}=${hasta}.${await meta.firmar(env.APP_SECRET, 'sesion', hasta + '.' + (a.vuelta ?? '0'))}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${90 * 86400}`;
}
async function haySesion(req, env, a) {
  const [hasta, firma] = (cookie(req, SESION) ?? '').split('.');
  return /^\d{10}$/.test(hasta) && Number(hasta) * 1000 > Date.now() && meta.comprobar(env.APP_SECRET, 'sesion', firma, hasta + '.' + (a.vuelta ?? '0'));
}

async function entrar(req, env, url, lang) {
  const falta = !env.APP_SECRET || !env.APP_ID || !env.CONFIG_ID;
  if (url.pathname === '/entrar') {
    if (falta) return paginaEntrar(env, t(lang, 'Todavía faltan los datos de la app de Meta.'), [], lang);
    const estado = crypto.randomUUID();
    return ir(meta.urlEntrar(env, url.origin + '/entrar/listo', estado), [`${ESTADO}=${estado}; Path=/entrar; HttpOnly; Secure; SameSite=Lax; Max-Age=900`]);
  }
  const limpiar = `${ESTADO}=; Path=/entrar; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  const codigo = url.searchParams.get('code'), estado = url.searchParams.get('state');
  if (falta || !codigo || !estado || estado !== cookie(req, ESTADO)) return paginaEntrar(env, t(lang, 'El ingreso venció o se canceló. Prueba otra vez.'), [limpiar], lang);
  let r;
  try {
    r = await meta.conectar(env, url.origin + '/entrar/listo', codigo, lang);
  } catch (e) {
    return paginaEntrar(env, `${t(lang, 'Meta no terminó el ingreso:')} ${e.message}`, [limpiar], lang);
  }
  const a = await ajustes(env);
  // Solo entra la cuenta para la que se hizo esto. Nadie más, aunque tenga su propia cuenta de Facebook.
  if (!r.cuenta || (a.cuenta && a.cuenta !== r.cuenta.id)) return paginaEntrar(env, t(lang, 'Meta no compartió la cuenta @{cuenta}. Entra otra vez y márcala.', { cuenta: env.CUENTA }), [limpiar], lang);
  await env.DB.batch([
    guardar(env, 'cuenta', r.cuenta.id),
    guardar(env, 'token', await meta.cifrar(env, r.token)),
    ...(r.pagina ? [guardar(env, 'pagina', r.pagina.id), guardar(env, 'tokenPagina', await meta.cifrar(env, r.pagina.access_token))] : [sql(env, "DELETE FROM ajustes WHERE clave IN('pagina','tokenPagina')")]),
  ]);
  try {
    await meta.suscribir(env, url.origin, r.token, r.cuenta.id, lang);
    await borrar(env, 'aviso');
  } catch (e) {
    await guardar(env, 'aviso', `${t(lang, 'Conectado, pero Meta no aceptó mandar los avisos:')} ${e.message}`).run();
  }
  return ir('/', [limpiar, await abrirSesion(env, a)]);
}

// ---------------------------------------------------------------------- panel

async function accion(req, env, url, a, lang) {
  if (req.headers.get('Origin') !== url.origin) return texto(t(lang, 'no'), 403);
  const crudo = await leer(req, url.pathname === '/wa/ficha' ? 65536 : 16_384).catch(() => null);
  if (!crudo) return texto(t(lang, 'muy grande'), 413);
  const d = Object.fromEntries(new URLSearchParams(new TextDecoder().decode(crudo)));
  const id = /^\d{1,9}$/.test(d.id ?? '') ? Number(d.id) : null;
  const c = wa.configurar(env, a);
  if (url.pathname.startsWith('/wa/')) {
    if (!c) return texto(t(lang, 'Sin conectar'), 409);
    const mensaje = (d.texto ?? '').trim();
    switch (url.pathname) {
      case '/wa/canal': await guardar(env, 'wa_activo', c.activo ? '0' : '1').run(); break;
      case '/wa/ia': await guardar(env, 'wa_ia', c.ia ? '0' : '1').run(); break;
      case '/wa/ficha': {
        const ficha = (d.ficha ?? '').replace(/\r\n/g, '\n');
        if (ficha.length > 6000) return texto(t(lang, 'Máximo 6000 letras'), 400);
        await guardar(env, 'wa_ficha', ficha).run();
        break;
      }
      case '/wa/verificar':
        return panel(env, a, url, { controlWA: await meta.palabraControl(env) }, lang);
      case '/wa/probar':
        if (!mensaje || mensaje.length > 4096) return texto(t(lang, 'Texto inválido'), 400);
        return panel(env, a, url, { resultadoWA: (await wa.decidir(env, c, mensaje, undefined, lang))?.texto ?? t(lang, 'Sin respuesta automática.') }, lang);
      case '/wa/enviar': {
        if (!c.activo || !d.persona || !mensaje || mensaje.length > 4096) return texto(t(lang, 'Envío no disponible'), 400);
        const aviso = await wa.enviar(env, c, d.persona, mensaje, true, lang);
        if (aviso) return panel(env, a, url, { resultadoWA: aviso }, lang);
        break;
      }
      default: return texto(t(lang, 'no existe'), 404);
    }
    return ir('/#whatsapp');
  }
  switch (url.pathname) {
    case '/guardar': {
      const incluir = c && d.wa_form === '1';
      if (!incluir) delete d.en_whatsapp;
      const r = revisar(d);
      if (r.error) return panel(env, a, url, { error: t(lang, r.error), borrador: { ...d, id } }, lang);
      const v = [r.ok.nombre, r.ok.palabras, r.ok.en_comentarios, r.ok.en_mensajes, r.ok.corta, r.ok.mensaje, r.ok.publicas];
      if (incluir) v.push(d.en_whatsapp ? 1 : 0);
      if (id) await sql(env, `UPDATE automatizaciones SET nombre=?,palabras=?,en_comentarios=?,en_mensajes=?,corta=?,mensaje=?,publicas=?${incluir ? ',en_whatsapp=?' : ''} WHERE id=?`, ...v, id).run();
      else await sql(env, `INSERT INTO automatizaciones(nombre,palabras,en_comentarios,en_mensajes,corta,mensaje,publicas${incluir ? ',en_whatsapp' : ''}) SELECT ${v.map(() => '?').join(',')} WHERE (SELECT count(*) FROM automatizaciones)<50`, ...v).run();
      return ir('/?listo=guardada');
    }
    case '/encender':
      if (id) await sql(env, 'UPDATE automatizaciones SET activa=1-activa WHERE id=?', id).run();
      return ir('/');
    case '/eliminar':
      if (id) await sql(env, 'DELETE FROM automatizaciones WHERE id=? AND activa=0', id).run();
      return ir('/?listo=eliminada');
    case '/pausa':
      await guardar(env, 'pausa', a.pausa === '1' ? '0' : '1').run();
      return ir('/');
    case '/probar': {
      const via = d.via === 'mensaje' ? 'mensaje' : 'comentario', dicho = String(d.texto ?? '').slice(0, 300);
      const autos = (await todos(env, 'SELECT * FROM automatizaciones ORDER BY id')).map((x) => ({ ...x, prendida: x.activa, activa: 1 }));
      return panel(env, a, url, { prueba: { via, dicho, auto: elegir(autos, via, dicho) } }, lang);
    }
    case '/celular': {
      const clave = crypto.randomUUID() + crypto.randomUUID();
      await guardar(env, 'celular', Date.now() + 10 * MIN + '.' + (await meta.firmar(env.APP_SECRET, 'celular', clave))).run();
      return panel(env, a, url, { celular: url.origin + '/celular/' + clave }, lang);
    }
    case '/salir':
      await guardar(env, 'vuelta', String(Number(a.vuelta ?? 0) + 1)).run(); // cierra todas las sesiones, también la del celular
      return ir('/', [`${SESION}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`]);
  }
  return texto(t(lang, 'no existe'), 404);
}

async function panel(env, a, url, extra = {}, lang = 'es') {
  const [autos, eventos, cuentas] = (await env.DB.batch([
    sql(env, 'SELECT * FROM automatizaciones ORDER BY id'),
    sql(env, 'SELECT * FROM eventos ORDER BY ocurrido DESC LIMIT 40'),
    sql(env, "SELECT automatizacion id,count(*) n FROM eventos WHERE estado='enviado' AND ocurrido>? GROUP BY automatizacion", Date.now() - 30 * DIA),
  ])).map((r) => r.results);
  return paginaPanel(env, { wa: await wa.bandeja(env, wa.configurar(env, a)), ajustes: a, conectado: !!(await conexion(env, a)), autos, eventos, cuentas, listo: url.searchParams.get('listo'), editar: url.searchParams.get('editar'), ...extra }, lang);
}

async function ruta(req, env, ctx, lang) {
  const url = new URL(req.url), p = url.pathname;
  if (p === '/webhook') return webhook(req, env, ctx, url, lang);
  if (p === '/privacidad' && req.method === 'GET') return privacidad(env, lang);
  if (p === '/borrar-datos' || p === '/desautorizar') {
    if (req.method === 'GET') return borrarDatos(env, lang);
    const forma = new URLSearchParams(new TextDecoder().decode(await leer(req, 16_384)));
    const dato = await meta.pedidoFirmado(env, forma.get('signed_request'));
    if (!dato) return texto(t(lang, 'pedido inválido'), 400);
    await borrar(env, ...LLAVES);
    const codigo = crypto.randomUUID().slice(0, 8);
    return Response.json({ url: `${url.origin}/borrar-datos`, confirmation_code: codigo });
  }
  if (req.method === 'GET' && (p === '/entrar' || p === '/entrar/listo')) return entrar(req, env, url, lang);
  const a = env.APP_SECRET ? await ajustes(env) : {};
  const llega = /^\/celular\/([\w-]{72})$/.exec(p)?.[1];
  if (llega && req.method === 'GET' && env.APP_SECRET) {
    const [hasta, firma] = (a.celular ?? '').split('.');
    if (Number(hasta) > Date.now() && (await meta.comprobar(env.APP_SECRET, 'celular', firma, llega))) {
      await borrar(env, 'celular');
      return ir('/', [await abrirSesion(env, a)]);
    }
    return paginaEntrar(env, t(lang, 'Ese enlace ya se usó o venció. Crea otro desde la computadora.'), [], lang);
  }
  if (!env.APP_SECRET || !(await haySesion(req, env, a))) return req.method === 'GET' ? paginaEntrar(env, undefined, [], lang) : texto(t(lang, 'entra primero'), 401);
  if (req.method === 'POST') return accion(req, env, url, a, lang);
  return p === '/' ? panel(env, a, url, {}, lang) : texto(t(lang, 'no existe'), 404);
}

export default {
  async fetch(req, env, ctx) {
    try {
      const lang = idioma(req, env);
      const res = await ruta(req, env, ctx, lang);
      const q = new URL(req.url).searchParams.get('lang')?.trim().toLowerCase();
      if (req.method === 'GET' && (q === 'es' || q === 'en')) {
        res.headers.append('Set-Cookie', `lang=${q}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`);
      }
      return res;
    } catch (e) {
      console.error('Fallo', e?.name);
      const l = idioma(req, env);
      return texto(t(l, 'Algo falló. Vuelve a intentarlo en un minuto.'), 503);
    }
  },
  /** Cada 5 minutos: termina lo que quedó a medias y borra lo que tiene más de 90 días. */
  async scheduled(_, env) {
    const ahora = Date.now(), lang = idioma(null, env);
    await env.DB.batch([
      sql(env, "UPDATE eventos SET estado='dudoso',detalle=? WHERE estado='enviando' AND proximo<?", t(lang, 'Se cortó mientras salía: míralo en Instagram.'), ahora),
      sql(env, 'DELETE FROM eventos WHERE ocurrido<?', ahora - 90 * DIA),
    ]);
    await wa.limpiar(env, ahora);
    const pendientes = await todos(env, "SELECT * FROM eventos WHERE estado='recibido' AND proximo<? ORDER BY proximo LIMIT 10", ahora);
    if (pendientes.length) await atender(env, pendientes);
  },
};
