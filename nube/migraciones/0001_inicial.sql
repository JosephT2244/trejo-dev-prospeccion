-- ════════════════════ Un código de: Joseph Ubaldo Trejo Hernandez, propiedad de Ferveeph, todos los derechos reservados © 2026 ════════════════════
-- Base compartida de La Lista. Cada cosa que anota el equipo es un registro: un dato de un negocio (campo), una nota,
-- una llamada o una objeción. Nunca se borra un registro: al subir uno que ya existe gana el de «ts» mayor,
-- y las notas y llamadas no cambian nunca, así que solo se suman.
-- «rev» crece con cada cambio y sirve de cursor para que cada equipo baje solo lo nuevo, por páginas.

CREATE TABLE registros (
  tipo  TEXT    NOT NULL,             -- campo | nota | llamada | objecion
  clave TEXT    NOT NULL,             -- «id|dato» del negocio, o huella de la nota / llamada / objeción
  datos TEXT    NOT NULL,             -- JSON del registro
  ts    INTEGER NOT NULL,             -- cuándo se editó (ms, reloj de quien lo anotó)
  rev   INTEGER NOT NULL,             -- orden de llegada a la base, único por registro
  PRIMARY KEY (tipo, clave)
);
CREATE INDEX registros_rev ON registros (rev);

CREATE TABLE meta (
  k TEXT PRIMARY KEY,
  v INTEGER NOT NULL
);
INSERT INTO meta (k, v) VALUES ('rev', 0);

-- Entradas fallidas con la clave del equipo, para frenar a quien intente adivinarla.
CREATE TABLE intentos (
  ip TEXT    NOT NULL,
  t  INTEGER NOT NULL
);
CREATE INDEX intentos_ip_t ON intentos (ip, t);
