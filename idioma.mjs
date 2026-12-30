// Selección de idioma (es/en) y diccionario inglés para el panel, avisos y errores.

const valido = (x) => {
  const v = String(x ?? '').trim().toLowerCase();
  return v === 'es' || v === 'en' ? v : null;
};

export function idioma(peticion, env = {}) {
  const q = peticion?.url ? new URL(peticion.url).searchParams.get('lang') : null;
  const c = /(?:^|;\s*)lang=([^;]+)/.exec(peticion?.headers?.get?.('Cookie') ?? '')?.[1];
  const elegido = valido(q) ?? valido(c) ?? valido(env?.IDIOMA);
  if (elegido) return elegido;
  const al = (peticion?.headers?.get?.('Accept-Language') ?? '').trim().toLowerCase();
  return /^es(?=$|[-,;\s])/.test(al) ? 'es' : 'en';
}

export const EN = {
  // panel.mjs
  'Mensajes automáticos': 'Automatic messages',
  'Entra con tu cuenta': 'Sign in with your account',
  'Comentan una palabra en tu reel y les llega tu mensaje al momento.': 'They comment a keyword on your reel and receive your message right away.',
  'Entrar con Facebook': 'Sign in with Facebook',
  'Solo entra quien maneja @{cuenta}. Hazlo en la computadora la primera vez.': 'Only the person managing @{cuenta} can sign in. Do it on a computer the first time.',
  'Privacidad': 'Privacy',
  'En cola': 'Queued',
  'Saliendo': 'Sending',
  'Contestado': 'Replied',
  'No tocaba contestar': 'No reply needed',
  'No salió': 'Failed',
  'Revísalo en Instagram': 'Check on Instagram',
  'comentarios': 'comments',
  'mensajes': 'messages',
  ' y ': ' and ',
  'Nombre, solo para ti': 'Name, just for you',
  'Palabras clave, separadas por comas': 'Keywords, separated by commas',
  'RUTINA, RUTINAS': 'GUIDE, WORKOUT',
  'Cuando la comentan': 'When they comment it',
  'Cuando la escriben por mensaje': 'When they send it by message',
  'Solo si escriben 4 palabras o menos': 'Only if they write 4 words or fewer',
  'Mensaje que les llega': 'Message they receive',
  'Respuestas a la vista de todos, una por línea (se turnan)': 'Public replies, one per line (rotated)',
  'Guardar': 'Save',
  'Encendida': 'On',
  'Apagada': 'Off',
  'En {donde}': 'In {donde}',
  ', si es un texto corto': ', if it is a short text',
  'enviado en 30 días': 'sent in 30 days',
  'enviados en 30 días': 'sent in 30 days',
  'Apagar': 'Turn off',
  'Encender': 'Turn on',
  'Cambiar': 'Edit',
  'Eliminar': 'Delete',
  'sin conectar': 'not connected',
  'encendido': 'on',
  'apagado': 'off',
  'Apagar WhatsApp': 'Turn off WhatsApp',
  'Encender WhatsApp': 'Turn on WhatsApp',
  'Apagar asistente de IA': 'Turn off AI assistant',
  'Encender asistente de IA': 'Turn on AI assistant',
  '{n} de 1.000 gratis este mes · Tope preventivo de {tope}': '{n} of 1,000 free this month · Safety limit of {tope}',
  'Tope alcanzado. Las respuestas quedan pendientes, sin envío automático posterior.': 'Limit reached. Replies stay pending with no automatic retry later.',
  'Conectar el webhook de Meta': 'Connect Meta webhook',
  'Ver código de verificación': 'Show verification code',
  'Ficha del negocio · Una respuesta aprobada por línea, hasta 600 letras por respuesta': 'Business sheet · One approved reply per line, up to 600 characters each',
  'Guardar ficha': 'Save sheet',
  'Simular con la ficha guardada, sin enviar': 'Simulate with the saved sheet, without sending',
  'Probar': 'Test',
  'Últimas conversaciones': 'Recent conversations',
  'Pide una persona': 'Requests a person',
  'Cliente': 'Customer',
  'Equipo': 'Team',
  '[Otro formato]': '[Other format]',
  'recibido': 'received',
  'pendiente': 'pending',
  'enviando': 'sending',
  'enviado': 'sent',
  'dudoso': 'uncertain',
  'Pasaron 24 h. Espera otro mensaje.': '24 h passed. Wait for another message.',
  'Respuesta manual': 'Manual reply',
  'Dejar pendiente': 'Leave pending',
  'Enviar': 'Send',
  'Sin conversaciones todavía.': 'No conversations yet.',
  'en pausa': 'paused',
  'contestando': 'replying',
  'Volver a contestar': 'Resume replying',
  'Pausar Instagram': 'Pause Instagram',
  'Instagram no está conectado.': 'Instagram is not connected.',
  'Conectar Instagram': 'Connect Instagram',
  'Meta no compartió tu página de Facebook. Los comentarios funcionan, pero los mensajes que te escriben no llegan. Conecta otra vez y marca también la página.': 'Meta did not share your Facebook page. Comments work, but direct messages will not arrive. Connect again and select the page as well.',
  'Conectar otra vez': 'Connect again',
  'Lista: eliminada.': 'Done: deleted.',
  'Lista: guardada.': 'Done: saved.',
  'Tus automatizaciones': 'Your automations',
  'Todavía no hay ninguna.': 'None yet.',
  'Cambiar «{nombre}»': 'Edit "{nombre}"',
  'Crear una nueva': 'Create a new one',
  'Prueba sin mandar nada': 'Test without sending anything',
  'Alguien escribe': 'Someone writes',
  'quiero la rutina 🙏': 'I want the guide 🙏',
  'En un reel': 'On a reel',
  'Por mensaje': 'By message',
  'Ver qué contesta': 'See what it replies',
  'Contesta': 'Replies with',
  ', pero hoy está apagada': ', but it is turned off right now',
  'No contesta nada: ninguna palabra clave coincide.': 'No reply: no keyword matches.',
  'Lo último que llegó': 'Latest activity',
  'Alguien': 'Someone',
  'comentó': 'commented',
  'escribió': 'messaged',
  'Instagram ya avisó una vez; todavía no hay mensajes de otras personas.': 'Instagram already sent one webhook; no messages from other people yet.',
  'Nada todavía. Pide a alguien que comente tu palabra clave.': 'Nothing yet. Ask someone to comment your keyword.',
  'Tu celular': 'Your phone',
  'Abre este enlace en tu celular. Sirve una vez y dura 10 minutos.': 'Open this link on your phone. It works once and lasts 10 minutes.',
  'Crear enlace para el celular': 'Create phone link',
  'Cerrar sesión en todos lados': 'Sign out everywhere',
  'Privacidad de los mensajes automáticos': 'Privacy policy for automatic messages',
  'usa esta herramienta para mandarte el recurso que pides cuando comentas o escribes una palabra clave.': 'uses this tool to send you the resource you request when you comment or message a keyword.',
  'Qué se guarda': 'What is stored',
  'Tu nombre de usuario si Instagram lo comparte, tu identificador, el texto que escribiste, la fecha y si la respuesta salió. No se pide tu contraseña ni se lee tu perfil.': 'Your username if Instagram shares it, your ID, the text you wrote, the date, and whether the reply was sent. Your password is never asked for and your profile is not read.',
  'Para qué y cuánto tiempo': 'Why and for how long',
  'Para contestarte una vez y saber que llegó. Se borra solo a los 90 días. No se vende, no se usa para anuncios y los mensajes de Instagram no se envían a la IA.': 'To reply once and know it was delivered. It is automatically deleted after 90 days. It is not sold, not used for ads, and Instagram messages are not sent to AI.',
  'Si escribes al número conectado, guardamos tu nombre, número o identificador, conversación y estado de entrega durante 90 días. Si el asistente está activo, Workers AI de Cloudflare puede procesar tu texto y hasta seis mensajes anteriores. Puedes pedir hablar con una persona.': 'If you message the connected number, we store your name, number or ID, conversation, and delivery status for 90 days. If the assistant is enabled, Cloudflare Workers AI may process your message and up to six previous messages. You can ask to speak with a person.',
  'Quién interviene': 'Who is involved',
  'Meta y Cloudflare, donde corre y se guarda la herramienta.': 'Meta and Cloudflare, where this tool runs and stores data.',
  'Borrar tus datos': 'Delete your data',
  'Mira': 'See',
  'cómo borrarlos': 'how to delete them',
  'No escribas datos médicos por este canal.': 'Do not share medical information through this channel.',
  'Escribe «borrar mis datos» por mensaje a': 'Send "delete my data" by message to',
  'desde tu cuenta. Se borra todo lo que hay de ti en un máximo de 7 días. Si no escribes, se borra solo a los 90 días.': 'from your account. Everything stored about you is deleted within 7 days. If you do not write, it is deleted automatically after 90 days.',
  'Si conectaste tu propia cuenta de Instagram y quitas el permiso en Facebook, las llaves se borran en el momento.': 'If you connected your own Instagram account and remove the permission on Facebook, the keys are deleted immediately.',

  // worker.mjs
  'Llegó tarde: Instagram ya no deja contestar.': 'Arrived too late: Instagram no longer allows replying.',
  'Ya se le mandó 3 veces hoy.': 'Already sent 3 times today.',
  'Instagram pide conectar la cuenta otra vez.': 'Instagram requires connecting the account again.',
  'Instagram pidió esperar.': 'Instagram asked to wait.',
  'El mensaje salió; la respuesta pública no:': 'The message was sent; the public reply failed:',
  'no': 'no',
  'muy grande': 'too large',
  'firma inválida': 'invalid signature',
  'json inválido': 'invalid JSON',
  'Todavía faltan los datos de la app de Meta.': 'Meta app details are still missing.',
  'El ingreso venció o se canceló. Prueba otra vez.': 'Sign-in expired or was canceled. Try again.',
  'Meta no terminó el ingreso:': 'Meta did not complete sign-in:',
  'Meta no compartió la cuenta @{cuenta}. Entra otra vez y márcala.': 'Meta did not share the account @{cuenta}. Sign in again and select it.',
  'Conectado, pero Meta no aceptó mandar los avisos:': 'Connected, but Meta did not accept sending webhooks:',
  'Sin conectar': 'Not connected',
  'Máximo 6000 letras': 'Maximum 6,000 characters',
  'Texto inválido': 'Invalid text',
  'Sin respuesta automática.': 'No automatic reply.',
  'Envío no disponible': 'Sending not available',
  'no existe': 'not found',
  'pedido inválido': 'invalid request',
  'Ese enlace ya se usó o venció. Crea otro desde la computadora.': 'That link was already used or expired. Create another one from a computer.',
  'entra primero': 'sign in first',
  'Algo falló. Vuelve a intentarlo en un minuto.': 'Something went wrong. Try again in a minute.',
  'Se cortó mientras salía: míralo en Instagram.': 'Interrupted while sending: check Instagram.',

  // reglas.mjs
  'Ponle un nombre de hasta 60 letras.': 'Enter a name of up to 60 characters.',
  'Escribe al menos una palabra clave.': 'Enter at least one keyword.',
  'Falta el mensaje que se manda.': 'The reply message is missing.',
  'El mensaje es muy largo: Instagram acepta unas 900 letras.': 'The message is too long: Instagram accepts around 900 characters.',
  'Hasta 6 respuestas públicas, de 300 letras cada una.': 'Up to 6 public replies, 300 characters each.',
  'Elige dónde escucha: comentarios, mensajes o los dos.': 'Choose where it listens: comments, messages, or both.',

  // meta.mjs
  'Instagram no contestó a tiempo': 'Instagram did not respond in time',
  'Instagram respondió': 'Instagram responded',

  // canal-wa.mjs
  'Canal apagado o ventana de 24 h cerrada.': 'Channel is off or the 24 h window is closed.',
  'Tope alcanzado. Quedó pendiente.': 'Limit reached. Left pending.',
  'No se pudo verificar el envío. Revisa la conversación.': 'Could not verify delivery. Check the conversation.',

  // asistente.mjs
  'Eso te lo confirma una persona del equipo. Ya le avisé.': 'Someone from the team will confirm that for you. I already let them know.',
  'Si estás en peligro, llama ahora a emergencias de tu zona. No esperes una respuesta por aquí. Avisé al equipo.': 'If you are in danger, call local emergency services now. Do not wait for a reply here. I notified the team.',
  '¡Hola! ¿En qué puedo ayudarte?': 'Hi! How can I help you?',
  'Soy un asistente virtual. Si prefieres hablar con el equipo, escribe «persona».': 'I am a virtual assistant. If you prefer to talk to the team, reply "human".',
  'Que conteste una persona': 'Have a person reply',

  // whatsapp.mjs
  'Falta el identificador de WhatsApp': 'Missing WhatsApp message ID',
};

export function t(lang, texto, datos) {
  let salida = lang === 'en' && Object.hasOwn(EN, texto) ? EN[texto] : texto;
  if (datos) {
    for (const [clave, valor] of Object.entries(datos)) {
      salida = salida.replaceAll(`{${clave}}`, String(valor ?? ''));
    }
  }
  return salida;
}
