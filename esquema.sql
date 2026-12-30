CREATE TABLE IF NOT EXISTS ajustes(clave TEXT PRIMARY KEY, valor TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS automatizaciones(
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  palabras TEXT NOT NULL,
  en_comentarios INTEGER NOT NULL DEFAULT 1 CHECK(en_comentarios IN(0,1)),
  en_mensajes INTEGER NOT NULL DEFAULT 1 CHECK(en_mensajes IN(0,1)),
  corta INTEGER NOT NULL DEFAULT 0 CHECK(corta IN(0,1)),
  mensaje TEXT NOT NULL,
  publicas TEXT NOT NULL DEFAULT '[]',
  activa INTEGER NOT NULL DEFAULT 0 CHECK(activa IN(0,1))
) STRICT;
CREATE TABLE IF NOT EXISTS eventos(
  id TEXT PRIMARY KEY,
  via TEXT NOT NULL CHECK(via IN('comentario','mensaje')),
  persona TEXT NOT NULL,
  usuario TEXT,
  texto TEXT NOT NULL,
  ocurrido INTEGER NOT NULL,
  estado TEXT NOT NULL CHECK(estado IN('recibido','enviando','enviado','ignorado','error','dudoso')),
  automatizacion INTEGER,
  detalle TEXT,
  intentos INTEGER NOT NULL DEFAULT 0,
  proximo INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE INDEX IF NOT EXISTS por_fecha ON eventos(ocurrido DESC);
CREATE INDEX IF NOT EXISTS por_persona ON eventos(persona,automatizacion,ocurrido);
CREATE INDEX IF NOT EXISTS por_hacer ON eventos(proximo) WHERE estado IN('recibido','enviando');
-- Nacen apagadas: tú las enciendes en el panel, y ese toque es tu ok a los textos.
INSERT OR IGNORE INTO automatizaciones(id,nombre,palabras,en_comentarios,en_mensajes,corta,mensaje,publicas,activa) VALUES
(1,'Rutina de 3 días','RUTINA, RUTINAS',1,1,0,
'¡Hola! Aquí tienes la rutina de 3 días en 45 minutos: https://example.com/guide

Para ajustarla a ti, una pregunta: ¿cuántos días a la semana puedes entrenar de verdad, y qué te frena hoy?',
'["¡Te la mandé por mensaje!","Listo, revisa tus mensajes","Ya te llegó, cuéntame cómo te va"]',0),
(2,'Quiero el programa','QUIERO',0,1,1,
'¡Genial! Para ver si te puedo ayudar, 3 preguntas rápidas:

1) ¿Cuánto pesas y cuánto mides?
2) ¿Cuántos días puedes entrenar?
3) ¿Qué te frenó las veces anteriores?','[]',0);
