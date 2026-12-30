// Qué automatización responde a un texto. Sin red ni base: se prueba sola y la usa también el botón «Probar».
export const normalizar = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const partir = (t) => normalizar(t).match(/[\p{L}\p{N}]+/gu) ?? [];
export const palabrasDe = (t) => [...new Set(t.split(/[,\n]/).map((p) => partir(p).join(' ')).filter(Boolean))].slice(0, 12);

export function elegir(automatizaciones, via, texto) {
  const dichas = partir(texto);
  const frase = ` ${dichas.join(' ')} `;
  return automatizaciones.find((a) =>
    a.activa && (via === 'comentario' ? a.en_comentarios : a.en_mensajes) &&
    (!a.corta || dichas.length <= 4) &&
    palabrasDe(a.palabras).some((p) => frase.includes(` ${p} `))) ?? null;
}

/** Revisa lo que llega del formulario. Devuelve { ok } o { error } en palabras simples. */
export function revisar(d) {
  const texto = (x) => (typeof x === 'string' ? x.replace(/\r\n/g, '\n').trim() : '');
  const nombre = texto(d.nombre), mensaje = texto(d.mensaje), palabras = palabrasDe(texto(d.palabras));
  const publicas = texto(d.publicas).split('\n').map((x) => x.trim()).filter(Boolean);
  if (!nombre || nombre.length > 60) return { error: 'Ponle un nombre de hasta 60 letras.' };
  if (!palabras.length) return { error: 'Escribe al menos una palabra clave.' };
  if (!mensaje) return { error: 'Falta el mensaje que se manda.' };
  if (new TextEncoder().encode(mensaje).length > 1000) return { error: 'El mensaje es muy largo: Instagram acepta unas 900 letras.' };
  if (publicas.length > 6 || publicas.some((p) => p.length > 300)) return { error: 'Hasta 6 respuestas públicas, de 300 letras cada una.' };
  const si = (x) => (x ? 1 : 0);
  if (!d.en_comentarios && !d.en_mensajes && !d.en_whatsapp) return { error: 'Elige dónde escucha: comentarios, mensajes o los dos.' };
  return { ok: { nombre, palabras: palabras.join(', ').toUpperCase(), mensaje, publicas: JSON.stringify(publicas),
    en_comentarios: si(d.en_comentarios), en_mensajes: si(d.en_mensajes), corta: si(d.corta) } };
}
