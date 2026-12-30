-- Ejecutar después de esquema.sql. Las tablas e índices se pueden repetir.
CREATE TABLE IF NOT EXISTS wa_contactos(
 numero TEXT NOT NULL, persona TEXT NOT NULL, telefono TEXT, nombre TEXT NOT NULL,
 ultimo INTEGER NOT NULL, persona_pide INTEGER NOT NULL DEFAULT 0,
 dia TEXT, usos INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(numero,persona)
) STRICT;
CREATE TABLE IF NOT EXISTS wa_mensajes(
 id INTEGER PRIMARY KEY, meta_id TEXT UNIQUE, numero TEXT NOT NULL, persona TEXT NOT NULL,
 direccion TEXT NOT NULL CHECK(direccion IN ('entrada','salida')),
 texto TEXT NOT NULL, estado TEXT NOT NULL, ocurrido INTEGER NOT NULL,
 mes TEXT -- Solo se asigna si se reservó un envío, incluso si luego falla.
) STRICT;
CREATE INDEX IF NOT EXISTS wa_mes ON wa_mensajes(numero,mes);
CREATE INDEX IF NOT EXISTS wa_chat ON wa_mensajes(numero,persona,ocurrido DESC,id DESC);
CREATE INDEX IF NOT EXISTS wa_fecha ON wa_mensajes(ocurrido);
-- Una sola vez en la base existente. Ninguna regla de Instagram se activa en WhatsApp.
ALTER TABLE automatizaciones ADD COLUMN en_whatsapp INTEGER NOT NULL DEFAULT 0 CHECK(en_whatsapp IN (0,1));
