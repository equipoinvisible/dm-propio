const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const marca = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="var(--marca)"/><path d="M10 13h20v12H19l-6 5v-5h-3z" fill="#15120a"/><path d="M15 19h10" stroke="var(--marca)" stroke-width="2.4" stroke-linecap="round"/></svg>';
const CSS = `:root{--marca:#ffc91f;--fondo:#faf8f2;--caja:#fff;--tinta:#1b1811;--suave:#6b6557;--linea:#e6e0d1;--bien:#17784a;--mal:#b3341f;color-scheme:light}
@media(prefers-color-scheme:dark){:root{--fondo:#14120d;--caja:#1e1b14;--tinta:#f6f1e4;--suave:#aaa28f;--linea:#37322680;--bien:#63d197;--mal:#ff8d76;color-scheme:dark}}
*{box-sizing:border-box}body{margin:0;background:var(--fondo);color:var(--tinta);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:760px;margin:auto;padding:24px 16px 80px;display:grid;gap:28px}header{display:flex;gap:12px;align-items:center;flex-wrap:wrap}header svg{width:44px}header div{flex:1;min-width:180px}
h1{font-size:22px;line-height:1.2;margin:0}h2{font-size:19px;margin:0}p{margin:0}a{color:inherit}main>*,section>*{min-width:0}.suave{color:var(--suave);font-size:14px}section{display:grid;gap:12px}
.caja{background:var(--caja);border:1px solid var(--linea);border-radius:18px;padding:18px;display:grid;gap:12px;min-width:0}.fila{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.fila>:first-child{flex:1;min-width:150px}
button,.boton{font-family:inherit;font-size:15px;font-weight:600;line-height:1.1;min-height:44px;padding:0 18px;border-radius:99px;border:1px solid var(--linea);background:transparent;color:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.fuerte{background:var(--marca);border-color:var(--marca);color:#15120a}.peligro{color:var(--mal)}:focus-visible{outline:3px solid var(--marca);outline-offset:2px}
label{display:grid;gap:6px;font-weight:600;font-size:14px}.marca{display:flex;align-items:center;gap:10px;font-weight:500;min-height:44px}input[type=checkbox],input[type=radio]{width:20px;height:20px;accent-color:var(--marca)}
input[type=text],textarea{width:100%;font-family:inherit;font-size:16px;line-height:1.45;padding:12px;border-radius:12px;border:1px solid var(--linea);background:var(--fondo);color:inherit}textarea{min-height:130px;resize:vertical}
.palabra{display:inline-block;background:color-mix(in srgb,var(--marca) 28%,transparent);border-radius:8px;padding:2px 9px;font-weight:700;font-size:14px;margin:0 4px 4px 0}
.dicho{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--fondo);border-radius:14px 14px 14px 4px;padding:12px 14px;font-size:15px}.aviso{border-color:var(--marca);background:color-mix(in srgb,var(--marca) 14%,var(--caja))}
.estado{font-weight:700;font-size:13px}.bien{color:var(--bien)}.mal{color:var(--mal)}ul{list-style:none;padding:0;margin:0;display:grid}li{padding:12px 0;border-top:1px solid var(--linea);overflow-wrap:anywhere}li:first-child{border:0}form{margin:0}summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}`;
function pagina(titulo, cuerpo, { status = 200, cookies = [] } = {}) {
  const r = new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(titulo)}</title><style>${CSS}</style></head><body><main>${cuerpo}</main></body></html>`, { status, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
    'Strict-Transport-Security': 'max-age=31536000', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
  for (const c of cookies) r.headers.append('Set-Cookie', c);
  return r;
}
const cabeza = (env, linea) => `<header>${marca}<div><h1>Mensajes automáticos</h1><p class="suave">${linea}</p></div>`;

export const paginaEntrar = (env, error, cookies) => pagina('Mensajes automáticos', `${cabeza(env, 'Instagram @' + e(env.CUENTA))}</header>
<div class="caja">${error ? `<p class="mal" role="alert">${e(error)}</p>` : ''}<h2>Entra con tu cuenta</h2><p>Comentan una palabra en tu reel y les llega tu mensaje al momento.</p>
<a class="boton fuerte" href="/entrar">Entrar con Facebook</a><p class="suave">Solo entra quien maneja @${e(env.CUENTA)}. Hazlo en la computadora la primera vez.</p></div>
<p class="suave"><a href="/privacidad">Privacidad</a></p>`, { cookies, status: error ? 400 : 200 });

const ESTADOS = { recibido: ['En cola', ''], enviando: ['Saliendo', ''], enviado: ['Contestado', 'bien'], ignorado: ['No tocaba contestar', ''], error: ['No salió', 'mal'], dudoso: ['Revísalo en Instagram', 'mal'] };
const hora = (t) => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Bogota' /* pon la tuya */, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(t);
const palabras = (t) => t.split(', ').map((p) => `<span class="palabra">${e(p)}</span>`).join('');
const donde = (a) => [a.en_comentarios && 'comentarios', a.en_mensajes && 'mensajes', a.en_whatsapp && 'WhatsApp'].filter(Boolean).join(' y ');

function formulario(a = {}, wa) {
  const publicas = a.publicas?.startsWith?.('[') ? JSON.parse(a.publicas).join('\n') : a.publicas;
  const marcado = (x, nuevo) => ((a.nombre === undefined ? nuevo : x) ? 'checked' : '');
  return `<form method="post" action="/guardar" class="caja"><input type="hidden" name="id" value="${e(a.id ?? '')}">
<label>Nombre, solo para ti<input type="text" name="nombre" maxlength="60" required value="${e(a.nombre)}"></label>
<label>Palabras clave, separadas por comas<input type="text" name="palabras" maxlength="200" required value="${e(a.palabras)}" placeholder="RUTINA, RUTINAS"></label>
<div class="fila"><label class="marca"><input type="checkbox" name="en_comentarios" value="1" ${marcado(a.en_comentarios, 1)}>Cuando la comentan</label><label class="marca"><input type="checkbox" name="en_mensajes" value="1" ${marcado(a.en_mensajes, 1)}>Cuando la escriben por mensaje</label></div>
${wa ? `<input type="hidden" name="wa_form" value="1"><label class="marca"><input type="checkbox" name="en_whatsapp" value="1" ${marcado(a.en_whatsapp,0)}>WhatsApp</label>` : ''}
<label class="marca"><input type="checkbox" name="corta" value="1" ${marcado(a.corta, 0)}>Solo si escriben 4 palabras o menos</label>
<label>Mensaje que les llega<textarea name="mensaje" maxlength="1000" required>${e(a.mensaje)}</textarea></label>
<label>Respuestas a la vista de todos, una por línea (se turnan)<textarea name="publicas" maxlength="1800">${e(publicas)}</textarea></label>
<div><button class="fuerte">Guardar</button></div></form>`;
}
const tarjeta = (a, n) => `<div class="caja"><div class="fila"><h2>${e(a.nombre)}</h2><span class="estado ${a.activa ? 'bien' : ''}">${a.activa ? 'Encendida' : 'Apagada'}</span></div>
<div>${palabras(a.palabras)}<p class="suave">En ${donde(a)}${a.corta ? ', si es un texto corto' : ''} · ${n} ${n === 1 ? 'enviado' : 'enviados'} en 30 días</p></div><p class="dicho">${e(a.mensaje)}</p>
<div class="fila"><form method="post" action="/encender"><input type="hidden" name="id" value="${a.id}"><button class="${a.activa ? '' : 'fuerte'}">${a.activa ? 'Apagar' : 'Encender'}</button></form><a class="boton" href="/?editar=${a.id}#editar">Cambiar</a>${a.activa ? '' : `<form method="post" action="/eliminar"><input type="hidden" name="id" value="${a.id}"><button class="peligro">Eliminar</button></form>`}</div></div>`;

function whatsapp(w,resultado,control) {
  if (!w) return '<section><h2>WhatsApp</h2><p class="estado">sin conectar</p></section>';
  const lleno = w.n >= w.tope;
  return `<section id="whatsapp"><h2>WhatsApp</h2>
<div class="caja"><div class="fila"><span class="estado ${w.activo?'bien':''}">${w.activo?'encendido':'apagado'}</span>
<form method="post" action="/wa/canal"><button>${w.activo?'Apagar':'Encender'} WhatsApp</button></form>
<form method="post" action="/wa/ia"><button>${w.ia?'Apagar':'Encender'} asistente de IA</button></form></div>
<p>${w.n} de 1.000 gratis este mes · Tope preventivo de ${w.tope}</p>
${lleno?'<p class="mal" role="alert">Tope alcanzado. Las respuestas quedan pendientes, sin envío automático posterior.</p>':''}
<details ${control?'open':''}><summary>Conectar el webhook de Meta</summary>
${control?`<p class="dicho">${e(control)}</p>`:'<form method="post" action="/wa/verificar"><button>Ver código de verificación</button></form>'}</details>
<form method="post" action="/wa/ficha"><label>Ficha del negocio · Una respuesta aprobada por línea, hasta 600 letras por respuesta
<textarea name="ficha" maxlength="6000" rows="6">${e(w.ficha)}</textarea></label><button>Guardar ficha</button></form>
<form method="post" action="/wa/probar"><label>Simular con la ficha guardada, sin enviar<input type="text" name="texto" required maxlength="4096"></label><button>Probar</button></form>
${resultado?`<p class="dicho" role="status">${e(resultado)}</p>`:''}</div>
<h3>Últimas conversaciones</h3>
${w.chats.map(m=>`<details class="caja"><summary>${m.persona_pide?'Pide una persona · ':''}${e(m.nombre || m.persona)} · ${hora(m.ultimo)} · ${e(m.mensajes.at(-1)?.estado)}</summary>
${m.mensajes.map(x=>`<p class="dicho"><b>${x.direccion==='entrada'?'Cliente':'Equipo'} · ${hora(x.ocurrido)} · ${e(x.estado)}</b><br>${e(x.texto)}</p>`).join('')}
${Date.now()-m.ultimo>=86400000?'<p>Pasaron 24 h. Espera otro mensaje.</p>':w.activo?`<form method="post" action="/wa/enviar"><input type="hidden" name="persona" value="${e(m.persona)}"><label>Respuesta manual<textarea name="texto" maxlength="4096" required></textarea></label><button class="fuerte">${lleno?'Dejar pendiente':'Enviar'}</button></form>`:''}</details>`).join('') || '<p class="suave">Sin conversaciones todavía.</p>'}</section>`;
}

export function paginaPanel(env, d) {
  const a = d.ajustes, pausa = a.pausa === '1', n = (id) => d.cuentas.find((c) => c.id === id)?.n ?? 0;
  const edita = d.borrador ?? d.autos.find((x) => String(x.id) === d.editar);
  const linea = d.conectado ? `@${e(env.CUENTA)} · ${pausa ? 'en pausa' : 'contestando'}` : `@${e(env.CUENTA)} · sin conectar`;
  const p = d.prueba;
  return pagina('Mensajes automáticos', `${cabeza(env, linea)}<form method="post" action="/pausa"><button>${pausa ? 'Volver a contestar' : 'Pausar Instagram'}</button></form></header>
${!d.conectado ? '<div class="caja aviso"><p>Instagram no está conectado.</p><div><a class="boton fuerte" href="/entrar">Conectar Instagram</a></div></div>' : ''}
${d.conectado && !a.pagina ? '<div class="caja aviso"><p>Meta no compartió tu página de Facebook. Los comentarios funcionan, pero los mensajes que te escriben no llegan. Conecta otra vez y marca también la página.</p><div><a class="boton" href="/entrar">Conectar otra vez</a></div></div>' : ''}
${a.aviso ? `<div class="caja aviso"><p>${e(a.aviso)}</p></div>` : ''}${d.listo ? `<p class="bien" role="status">Lista: ${d.listo === 'eliminada' ? 'eliminada' : 'guardada'}.</p>` : ''}
<section><h2>Tus automatizaciones</h2>${d.autos.map((x) => tarjeta(x, n(x.id))).join('') || '<p class="suave">Todavía no hay ninguna.</p>'}</section>
<section id="editar"><details ${edita ? 'open' : ''}><summary>${edita?.id ? 'Cambiar «' + e(edita.nombre) + '»' : 'Crear una nueva'}</summary>${d.error ? `<p class="mal" role="alert">${e(d.error)}</p>` : ''}${formulario(edita,d.wa)}</details></section>
<section><h2>Prueba sin mandar nada</h2><form method="post" action="/probar" class="caja"><label>Alguien escribe<input type="text" name="texto" maxlength="300" required value="${e(p?.dicho ?? '')}" placeholder="quiero la rutina 🙏"></label>
<div class="fila"><label class="marca"><input type="radio" name="via" value="comentario" ${p?.via === 'mensaje' ? '' : 'checked'}>En un reel</label><label class="marca"><input type="radio" name="via" value="mensaje" ${p?.via === 'mensaje' ? 'checked' : ''}>Por mensaje</label><button>Ver qué contesta</button></div>
${p ? (p.auto ? `<p>Contesta <b>${e(p.auto.nombre)}</b>${p.auto.prendida ? '' : ', pero hoy está apagada'}:</p><p class="dicho">${e(p.auto.mensaje)}</p>` : '<p>No contesta nada: ninguna palabra clave coincide.</p>') : ''}</form></section>
${whatsapp(d.wa,d.resultadoWA,d.controlWA)}
<section><h2>Lo último que llegó</h2><div class="caja">${d.eventos.length ? `<ul>${d.eventos.map((v) => `<li><div class="fila"><b>${v.usuario ? '@' + e(v.usuario) : 'Alguien'} <span class="suave">${v.via === 'comentario' ? 'comentó' : 'escribió'} · ${hora(v.ocurrido)}</span></b><span class="estado ${ESTADOS[v.estado][1]}">${ESTADOS[v.estado][0]}</span></div><p>${e(v.texto)}</p>${v.detalle ? `<p class="suave">${e(v.detalle)}</p>` : ''}</li>`).join('')}</ul>` : `<p class="suave">${a.ultimo_aviso ? 'Instagram ya avisó una vez; todavía no hay mensajes de otras personas.' : 'Nada todavía. Pide a alguien que comente tu palabra clave.'}</p>`}</div></section>
<section><h2>Tu celular</h2>${d.celular ? `<div class="caja aviso"><p>Abre este enlace en tu celular. Sirve una vez y dura 10 minutos.</p><p class="dicho">${e(d.celular)}</p></div>` : '<form method="post" action="/celular"><button>Crear enlace para el celular</button></form>'}
<form method="post" action="/salir"><button>Cerrar sesión en todos lados</button></form></section>`, { status: d.error ? 400 : 200 });
}

const contacto = (env) => `<a href="https://www.instagram.com/${e(env.CUENTA)}/">@${e(env.CUENTA)}</a>`;
export const privacidad = (env) => pagina('Privacidad', `<h1>Privacidad de los mensajes automáticos</h1>
<p>${contacto(env)} usa esta herramienta para mandarte el recurso que pides cuando comentas o escribes una palabra clave.</p>
<h2>Qué se guarda</h2><p>Tu nombre de usuario si Instagram lo comparte, tu identificador, el texto que escribiste, la fecha y si la respuesta salió. No se pide tu contraseña ni se lee tu perfil.</p>
<h2>Para qué y cuánto tiempo</h2><p>Para contestarte una vez y saber que llegó. Se borra solo a los 90 días. No se vende, no se usa para anuncios y los mensajes de Instagram no se envían a la IA.</p>
<h2>WhatsApp</h2><p>Si escribes al número conectado, guardamos tu nombre, número o identificador, conversación y estado de entrega durante 90 días. Si el asistente está activo, Workers AI de Cloudflare puede procesar tu texto y hasta seis mensajes anteriores. Puedes pedir hablar con una persona.</p>
<h2>Quién interviene</h2><p>Meta y Cloudflare, donde corre y se guarda la herramienta.</p>
<h2>Borrar tus datos</h2><p>Mira <a href="/borrar-datos">cómo borrarlos</a>. No escribas datos médicos por este canal.</p>`);
export const borrarDatos = (env) => pagina('Borrar tus datos', `<h1>Borrar tus datos</h1><p>Escribe «borrar mis datos» por mensaje a ${contacto(env)} desde tu cuenta. Se borra todo lo que hay de ti en un máximo de 7 días. Si no escribes, se borra solo a los 90 días.</p>
<p>Si conectaste tu propia cuenta de Instagram y quitas el permiso en Facebook, las llaves se borran en el momento.</p>`);
