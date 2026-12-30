import { t } from './idioma.mjs';

const e = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const marca = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="var(--marca)"/><path d="M10 13h20v12H19l-6 5v-5h-3z" fill="#15120a"/><path d="M15 19h10" stroke="var(--marca)" stroke-width="2.4" stroke-linecap="round"/></svg>';
const CSS = `:root{--marca:#ffc91f;--fondo:#faf8f2;--caja:#fff;--tinta:#1b1811;--suave:#6b6557;--linea:#e6e0d1;--bien:#17784a;--mal:#b3341f;color-scheme:light}
@media(prefers-color-scheme:dark){:root{--fondo:#14120d;--caja:#1e1b14;--tinta:#f6f1e4;--suave:#aaa28f;--linea:#37322680;--bien:#63d197;--mal:#ff8d76;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--fondo);color:var(--tinta);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:760px;margin:auto;padding:24px 16px 80px;display:grid;gap:28px}.idioma{display:flex;justify-content:flex-end}header{display:flex;gap:12px;align-items:center;flex-wrap:wrap}header svg{width:44px}header div{flex:1;min-width:180px}
h1{font-size:22px;line-height:1.2;margin:0}h2{font-size:19px;margin:0}p{margin:0}a{color:inherit}main>*,section>*{min-width:0}.suave{color:var(--suave);font-size:14px}section{display:grid;gap:12px}
.caja{background:var(--caja);border:1px solid var(--linea);border-radius:18px;padding:18px;display:grid;gap:12px;min-width:0}.fila{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.fila>:first-child{flex:1;min-width:150px}
button,.boton{font-family:inherit;font-size:15px;font-weight:600;line-height:1.1;min-height:44px;padding:0 18px;border-radius:99px;border:1px solid var(--linea);background:transparent;color:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.fuerte{background:var(--marca);border-color:var(--marca);color:#15120a}.peligro{color:var(--mal)}:focus-visible{outline:3px solid var(--marca);outline-offset:2px}
label{display:grid;gap:6px;font-weight:600;font-size:14px}.marca{display:flex;align-items:center;gap:10px;font-weight:500;min-height:44px}input[type=checkbox],input[type=radio]{width:20px;height:20px;accent-color:var(--marca)}
input[type=text],textarea{width:100%;font-family:inherit;font-size:16px;line-height:1.45;padding:12px;border-radius:12px;border:1px solid var(--linea);background:var(--fondo);color:inherit}textarea{min-height:130px;resize:vertical}
.palabra{display:inline-block;background:color-mix(in srgb,var(--marca) 28%,transparent);border-radius:8px;padding:2px 9px;font-weight:700;font-size:14px;margin:0 4px 4px 0}
.dicho{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--fondo);border-radius:14px 14px 14px 4px;padding:12px 14px;font-size:15px}.aviso{border-color:var(--marca);background:color-mix(in srgb,var(--marca) 14%,var(--caja))}
.estado{font-weight:700;font-size:13px}.bien{color:var(--bien)}.mal{color:var(--mal)}ul{list-style:none;padding:0;margin:0;display:grid}li{padding:12px 0;border-top:1px solid var(--linea);overflow-wrap:anywhere}li:first-child{border:0}form{margin:0}summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}`;

const PREFIJOS = [
  'El mensaje salió; la respuesta pública no:',
  'Conectado, pero Meta no aceptó mandar los avisos:',
  'Instagram respondió',
];
function traducirMensaje(lang, texto) {
  for (const p of PREFIJOS) {
    if (texto.startsWith(p + ' ')) return `${t(lang, p)} ${texto.slice(p.length + 1)}`;
  }
  return t(lang, texto);
}

function pagina(titulo, cuerpo, { status = 200, cookies = [], lang = 'es', ruta = '' } = {}) {
  const htmlLang = lang === 'en' ? 'en' : 'es';
  const otro = htmlLang === 'en' ? 'es' : 'en';
  const barraIdioma = `<nav class="idioma"><a class="boton" href="${ruta}?lang=${otro}" hreflang="${otro}">Español / English</a></nav>`;
  const r = new Response(`<!doctype html><html lang="${htmlLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(titulo)}</title><style>${CSS}</style></head><body><main>${barraIdioma}${cuerpo}</main></body></html>`, { status, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
    'Strict-Transport-Security': 'max-age=31536000', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
  for (const c of cookies) r.headers.append('Set-Cookie', c);
  return r;
}
const cabeza = (env, linea, lang) => `<header>${marca}<div><h1>${e(t(lang, 'Mensajes automáticos'))}</h1><p class="suave">${linea}</p></div>`;

export const paginaEntrar = (env, error, cookies, lang = 'es') => pagina(t(lang, 'Mensajes automáticos'), `${cabeza(env, 'Instagram @' + e(env.CUENTA), lang)}</header>
<div class="caja">${error ? `<p class="mal" role="alert">${e(error)}</p>` : ''}<h2>${e(t(lang, 'Entra con tu cuenta'))}</h2><p>${e(t(lang, 'Comentan una palabra en tu reel y les llega tu mensaje al momento.'))}</p>
<a class="boton fuerte" href="/entrar">${e(t(lang, 'Entrar con Facebook'))}</a><p class="suave">${e(t(lang, 'Solo entra quien maneja @{cuenta}. Hazlo en la computadora la primera vez.', { cuenta: env.CUENTA }))}</p></div>
<p class="suave"><a href="/privacidad">${e(t(lang, 'Privacidad'))}</a></p>`, { cookies, status: error ? 400 : 200, lang, ruta: '/' });

const ESTADOS = { recibido: ['En cola', ''], enviando: ['Saliendo', ''], enviado: ['Contestado', 'bien'], ignorado: ['No tocaba contestar', ''], error: ['No salió', 'mal'], dudoso: ['Revísalo en Instagram', 'mal'] };
const hora = (ms, lang = 'es') => new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-PE', { timeZone: 'America/Bogota' /* pon la tuya */, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(ms);
const palabras = (s) => s.split(', ').map((p) => `<span class="palabra">${e(p)}</span>`).join('');
const donde = (a, lang) => [a.en_comentarios && t(lang, 'comentarios'), a.en_mensajes && t(lang, 'mensajes'), a.en_whatsapp && 'WhatsApp'].filter(Boolean).join(t(lang, ' y '));

function formulario(a = {}, wa, lang = 'es') {
  const publicas = a.publicas?.startsWith?.('[') ? JSON.parse(a.publicas).join('\n') : a.publicas;
  const marcado = (x, nuevo) => ((a.nombre === undefined ? nuevo : x) ? 'checked' : '');
  return `<form method="post" action="/guardar" class="caja"><input type="hidden" name="id" value="${e(a.id ?? '')}">
<label>${e(t(lang, 'Nombre, solo para ti'))}<input type="text" name="nombre" maxlength="60" required value="${e(a.nombre)}"></label>
<label>${e(t(lang, 'Palabras clave, separadas por comas'))}<input type="text" name="palabras" maxlength="200" required value="${e(a.palabras)}" placeholder="${e(t(lang, 'RUTINA, RUTINAS'))}"></label>
<div class="fila"><label class="marca"><input type="checkbox" name="en_comentarios" value="1" ${marcado(a.en_comentarios, 1)}>${e(t(lang, 'Cuando la comentan'))}</label><label class="marca"><input type="checkbox" name="en_mensajes" value="1" ${marcado(a.en_mensajes, 1)}>${e(t(lang, 'Cuando la escriben por mensaje'))}</label></div>
${wa ? `<input type="hidden" name="wa_form" value="1"><label class="marca"><input type="checkbox" name="en_whatsapp" value="1" ${marcado(a.en_whatsapp, 0)}>WhatsApp</label>` : ''}
<label class="marca"><input type="checkbox" name="corta" value="1" ${marcado(a.corta, 0)}>${e(t(lang, 'Solo si escriben 4 palabras o menos'))}</label>
<label>${e(t(lang, 'Mensaje que les llega'))}<textarea name="mensaje" maxlength="1000" required>${e(a.mensaje)}</textarea></label>
<label>${e(t(lang, 'Respuestas a la vista de todos, una por línea (se turnan)'))}<textarea name="publicas" maxlength="1800">${e(publicas)}</textarea></label>
<div><button class="fuerte">${e(t(lang, 'Guardar'))}</button></div></form>`;
}
const tarjeta = (a, n, lang = 'es') => `<div class="caja"><div class="fila"><h2>${e(a.nombre)}</h2><span class="estado ${a.activa ? 'bien' : ''}">${a.activa ? e(t(lang, 'Encendida')) : e(t(lang, 'Apagada'))}</span></div>
<div>${palabras(a.palabras)}<p class="suave">${e(t(lang, 'En {donde}', { donde: donde(a, lang) }))}${a.corta ? e(t(lang, ', si es un texto corto')) : ''} · ${n} ${n === 1 ? e(t(lang, 'enviado en 30 días')) : e(t(lang, 'enviados en 30 días'))}</p></div><p class="dicho">${e(a.mensaje)}</p>
<div class="fila"><form method="post" action="/encender"><input type="hidden" name="id" value="${a.id}"><button class="${a.activa ? '' : 'fuerte'}">${a.activa ? e(t(lang, 'Apagar')) : e(t(lang, 'Encender'))}</button></form><a class="boton" href="/?editar=${a.id}#editar">${e(t(lang, 'Cambiar'))}</a>${a.activa ? '' : `<form method="post" action="/eliminar"><input type="hidden" name="id" value="${a.id}"><button class="peligro">${e(t(lang, 'Eliminar'))}</button></form>`}</div></div>`;

function whatsapp(w, resultado, control, lang = 'es') {
  if (!w) return `<section><h2>WhatsApp</h2><p class="estado">${e(t(lang, 'sin conectar'))}</p></section>`;
  const lleno = w.n >= w.tope;
  return `<section id="whatsapp"><h2>WhatsApp</h2>
<div class="caja"><div class="fila"><span class="estado ${w.activo ? 'bien' : ''}">${w.activo ? e(t(lang, 'encendido')) : e(t(lang, 'apagado'))}</span>
<form method="post" action="/wa/canal"><button>${w.activo ? e(t(lang, 'Apagar WhatsApp')) : e(t(lang, 'Encender WhatsApp'))}</button></form>
<form method="post" action="/wa/ia"><button>${w.ia ? e(t(lang, 'Apagar asistente de IA')) : e(t(lang, 'Encender asistente de IA'))}</button></form></div>
<p>${e(t(lang, '{n} de 1.000 gratis este mes · Tope preventivo de {tope}', { n: w.n, tope: w.tope }))}</p>
${lleno ? `<p class="mal" role="alert">${e(t(lang, 'Tope alcanzado. Las respuestas quedan pendientes, sin envío automático posterior.'))}</p>` : ''}
<details ${control ? 'open' : ''}><summary>${e(t(lang, 'Conectar el webhook de Meta'))}</summary>
${control ? `<p class="dicho">${e(control)}</p>` : `<form method="post" action="/wa/verificar"><button>${e(t(lang, 'Ver código de verificación'))}</button></form>`}</details>
<form method="post" action="/wa/ficha"><label>${e(t(lang, 'Ficha del negocio · Una respuesta aprobada por línea, hasta 600 letras por respuesta'))}
<textarea name="ficha" maxlength="6000" rows="6">${e(w.ficha)}</textarea></label><button>${e(t(lang, 'Guardar ficha'))}</button></form>
<form method="post" action="/wa/probar"><label>${e(t(lang, 'Simular con la ficha guardada, sin enviar'))}<input type="text" name="texto" required maxlength="4096"></label><button>${e(t(lang, 'Probar'))}</button></form>
${resultado ? `<p class="dicho" role="status">${e(resultado)}</p>` : ''}</div>
<h3>${e(t(lang, 'Últimas conversaciones'))}</h3>
${w.chats.map((m) => `<details class="caja"><summary>${m.persona_pide ? `${e(t(lang, 'Pide una persona'))} · ` : ''}${e(m.nombre || m.persona)} · ${hora(m.ultimo, lang)} · ${m.mensajes.at(-1)?.estado ? e(t(lang, m.mensajes.at(-1).estado)) : ''}</summary>
${m.mensajes.map((x) => `<p class="dicho"><b>${x.direccion === 'entrada' ? e(t(lang, 'Cliente')) : e(t(lang, 'Equipo'))} · ${hora(x.ocurrido, lang)} · ${e(t(lang, x.estado))}</b><br>${e(x.texto === '[Otro formato]' ? t(lang, '[Otro formato]') : x.texto)}</p>`).join('')}
${Date.now() - m.ultimo >= 86400000 ? `<p>${e(t(lang, 'Pasaron 24 h. Espera otro mensaje.'))}</p>` : w.activo ? `<form method="post" action="/wa/enviar"><input type="hidden" name="persona" value="${e(m.persona)}"><label>${e(t(lang, 'Respuesta manual'))}<textarea name="texto" maxlength="4096" required></textarea></label><button class="fuerte">${lleno ? e(t(lang, 'Dejar pendiente')) : e(t(lang, 'Enviar'))}</button></form>` : ''}</details>`).join('') || `<p class="suave">${e(t(lang, 'Sin conversaciones todavía.'))}</p>`}</section>`;
}

export function paginaPanel(env, d, lang = 'es') {
  const a = d.ajustes, pausa = a.pausa === '1', n = (id) => d.cuentas.find((c) => c.id === id)?.n ?? 0;
  const edita = d.borrador ?? d.autos.find((x) => String(x.id) === d.editar);
  const linea = d.conectado ? `@${e(env.CUENTA)} · ${pausa ? e(t(lang, 'en pausa')) : e(t(lang, 'contestando'))}` : `@${e(env.CUENTA)} · ${e(t(lang, 'sin conectar'))}`;
  const p = d.prueba;
  return pagina(t(lang, 'Mensajes automáticos'), `${cabeza(env, linea, lang)}<form method="post" action="/pausa"><button>${pausa ? e(t(lang, 'Volver a contestar')) : e(t(lang, 'Pausar Instagram'))}</button></form></header>
${!d.conectado ? `<div class="caja aviso"><p>${e(t(lang, 'Instagram no está conectado.'))}</p><div><a class="boton fuerte" href="/entrar">${e(t(lang, 'Conectar Instagram'))}</a></div></div>` : ''}
${d.conectado && !a.pagina ? `<div class="caja aviso"><p>${e(t(lang, 'Meta no compartió tu página de Facebook. Los comentarios funcionan, pero los mensajes que te escriben no llegan. Conecta otra vez y marca también la página.'))}</p><div><a class="boton" href="/entrar">${e(t(lang, 'Conectar otra vez'))}</a></div></div>` : ''}
${a.aviso ? `<div class="caja aviso"><p>${e(traducirMensaje(lang, a.aviso))}</p></div>` : ''}${d.listo ? `<p class="bien" role="status">${d.listo === 'eliminada' ? e(t(lang, 'Lista: eliminada.')) : e(t(lang, 'Lista: guardada.'))}</p>` : ''}
<section><h2>${e(t(lang, 'Tus automatizaciones'))}</h2>${d.autos.map((x) => tarjeta(x, n(x.id), lang)).join('') || `<p class="suave">${e(t(lang, 'Todavía no hay ninguna.'))}</p>`}</section>
<section id="editar"><details ${edita ? 'open' : ''}><summary>${edita?.id ? e(t(lang, 'Cambiar «{nombre}»', { nombre: edita.nombre })) : e(t(lang, 'Crear una nueva'))}</summary>${d.error ? `<p class="mal" role="alert">${e(d.error)}</p>` : ''}${formulario(edita, d.wa, lang)}</details></section>
<section><h2>${e(t(lang, 'Prueba sin mandar nada'))}</h2><form method="post" action="/probar" class="caja"><label>${e(t(lang, 'Alguien escribe'))}<input type="text" name="texto" maxlength="300" required value="${e(p?.dicho ?? '')}" placeholder="${e(t(lang, 'quiero la rutina 🙏'))}"></label>
<div class="fila"><label class="marca"><input type="radio" name="via" value="comentario" ${p?.via === 'mensaje' ? '' : 'checked'}>${e(t(lang, 'En un reel'))}</label><label class="marca"><input type="radio" name="via" value="mensaje" ${p?.via === 'mensaje' ? 'checked' : ''}>${e(t(lang, 'Por mensaje'))}</label><button>${e(t(lang, 'Ver qué contesta'))}</button></div>
${p ? (p.auto ? `<p>${e(t(lang, 'Contesta'))} <b>${e(p.auto.nombre)}</b>${p.auto.prendida ? '' : e(t(lang, ', pero hoy está apagada'))}:</p><p class="dicho">${e(p.auto.mensaje)}</p>` : `<p>${e(t(lang, 'No contesta nada: ninguna palabra clave coincide.'))}</p>`) : ''}</form></section>
${whatsapp(d.wa, d.resultadoWA, d.controlWA, lang)}
<section><h2>${e(t(lang, 'Lo último que llegó'))}</h2><div class="caja">${d.eventos.length ? `<ul>${d.eventos.map((v) => `<li><div class="fila"><b>${v.usuario ? '@' + e(v.usuario) : e(t(lang, 'Alguien'))} <span class="suave">${v.via === 'comentario' ? e(t(lang, 'comentó')) : e(t(lang, 'escribió'))} · ${hora(v.ocurrido, lang)}</span></b><span class="estado ${ESTADOS[v.estado][1]}">${e(t(lang, ESTADOS[v.estado][0]))}</span></div><p>${e(v.texto)}</p>${v.detalle ? `<p class="suave">${e(traducirMensaje(lang, v.detalle))}</p>` : ''}</li>`).join('')}</ul>` : `<p class="suave">${a.ultimo_aviso ? e(t(lang, 'Instagram ya avisó una vez; todavía no hay mensajes de otras personas.')) : e(t(lang, 'Nada todavía. Pide a alguien que comente tu palabra clave.'))}</p>`}</div></section>
<section><h2>${e(t(lang, 'Tu celular'))}</h2>${d.celular ? `<div class="caja aviso"><p>${e(t(lang, 'Abre este enlace en tu celular. Sirve una vez y dura 10 minutos.'))}</p><p class="dicho">${e(d.celular)}</p></div>` : `<form method="post" action="/celular"><button>${e(t(lang, 'Crear enlace para el celular'))}</button></form>`}
<form method="post" action="/salir"><button>${e(t(lang, 'Cerrar sesión en todos lados'))}</button></form></section>`, { status: d.error ? 400 : 200, lang });
}

const contacto = (env) => `<a href="https://www.instagram.com/${e(env.CUENTA)}/">@${e(env.CUENTA)}</a>`;
export const privacidad = (env, lang = 'es') => pagina(t(lang, 'Privacidad'), `<h1>${e(t(lang, 'Privacidad de los mensajes automáticos'))}</h1>
<p>${contacto(env)} ${e(t(lang, 'usa esta herramienta para mandarte el recurso que pides cuando comentas o escribes una palabra clave.'))}</p>
<h2>${e(t(lang, 'Qué se guarda'))}</h2><p>${e(t(lang, 'Tu nombre de usuario si Instagram lo comparte, tu identificador, el texto que escribiste, la fecha y si la respuesta salió. No se pide tu contraseña ni se lee tu perfil.'))}</p>
<h2>${e(t(lang, 'Para qué y cuánto tiempo'))}</h2><p>${e(t(lang, 'Para contestarte una vez y saber que llegó. Se borra solo a los 90 días. No se vende, no se usa para anuncios y los mensajes de Instagram no se envían a la IA.'))}</p>
<h2>WhatsApp</h2><p>${e(t(lang, 'Si escribes al número conectado, guardamos tu nombre, número o identificador, conversación y estado de entrega durante 90 días. Si el asistente está activo, Workers AI de Cloudflare puede procesar tu texto y hasta seis mensajes anteriores. Puedes pedir hablar con una persona.'))}</p>
<h2>${e(t(lang, 'Quién interviene'))}</h2><p>${e(t(lang, 'Meta y Cloudflare, donde corre y se guarda la herramienta.'))}</p>
<h2>${e(t(lang, 'Borrar tus datos'))}</h2><p>${e(t(lang, 'Mira'))} <a href="/borrar-datos">${e(t(lang, 'cómo borrarlos'))}</a>. ${e(t(lang, 'No escribas datos médicos por este canal.'))}</p>`, { lang });
export const borrarDatos = (env, lang = 'es') => pagina(t(lang, 'Borrar tus datos'), `<h1>${e(t(lang, 'Borrar tus datos'))}</h1><p>${e(t(lang, 'Escribe «borrar mis datos» por mensaje a'))} ${contacto(env)} ${e(t(lang, 'desde tu cuenta. Se borra todo lo que hay de ti en un máximo de 7 días. Si no escribes, se borra solo a los 90 días.'))}</p>
<p>${e(t(lang, 'Si conectaste tu propia cuenta de Instagram y quitas el permiso en Facebook, las llaves se borran en el momento.'))}</p>`, { lang });
