import { pedir, FalloMeta } from './meta.mjs';
import { idioma, t } from './idioma.mjs';

function* cambios(aviso, numeroId) {
  if (!numeroId || aviso?.object !== 'whatsapp_business_account') return;
  for (const entrada of aviso.entry ?? []) for (const {field,value} of entrada.changes ?? []) {
    if (field === 'messages' && value?.metadata?.phone_number_id === numeroId) yield value;
  }
}

export function leerWhatsApp(aviso, numeroId) {
  const lista = [];
  for (const v of cambios(aviso, numeroId)) for (const m of v.messages ?? []) {
    const telefono = m.from || null, persona = m.from_user_id || telefono;
    const ocurrido = Number(m.timestamp) * 1000;
    if (!persona || !m.id || !Number.isSafeInteger(ocurrido) || ocurrido <= 0 ||
        m.is_echo || m.echo || ['system','echo','message_echo'].includes(m.type) ||
        persona === numeroId || telefono === numeroId ||
        (telefono && telefono === v.metadata.display_phone_number?.replace(/\D/g,''))) continue;
    const contacto = v.contacts?.find(c => (telefono && c.wa_id === telefono) || c.user_id === persona)
      ?? (v.contacts?.length === 1 ? v.contacts[0] : null);
    const texto = m.type === 'text' ? m.text?.body : '';
    lista.push({id:m.id, persona, telefono, nombre:contacto?.profile?.name ?? '',
      ocurrido, tipo: texto ? 'texto' : 'otro', texto:texto || ''});
  }
  return lista;
}

export function leerEstados(aviso, numeroId) {
  const lista = [];
  for (const v of cambios(aviso, numeroId)) for (const s of v.statuses ?? []) {
    if (s.id && ['sent','delivered','read','failed'].includes(s.status)) lista.push({id:s.id, estado:s.status});
  }
  return lista;
}

export async function mandarWhatsApp(env, c, persona, texto, lang = idioma(null, env)) {
  const destino = persona.telefono ? {to:persona.telefono} : {recipient:persona.persona};
  const r = await pedir(env, 'POST', '/' + c.numero + '/messages', {
    token:env.WA_TOKEN, lang, json:{messaging_product:'whatsapp', recipient_type:'individual',
      ...destino, type:'text', text:{body:texto}}
  });
  if (!r.messages?.[0]?.id) throw new FalloMeta(t(lang, 'Falta el identificador de WhatsApp'), 0, true);
  return r.messages[0].id;
}
