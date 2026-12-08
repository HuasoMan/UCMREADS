'use strict';

const crypto = require('crypto');

// Sesiones en memoria con expiración. Limitación conocida (RSK-11): se pierden al
// reiniciar el servidor; el usuario solo debe volver a iniciar sesión.
function crearAlmacenSesiones({ ttlMs, ahora = Date.now } = {}) {
  const sesiones = new Map();
  return {
    crear(usuario) {
      const token = crypto.randomBytes(32).toString('hex');
      sesiones.set(token, { usuario, expira: ahora() + ttlMs });
      return token;
    },
    obtener(token) {
      const s = token && sesiones.get(token);
      if (!s) return null;
      if (s.expira <= ahora()) {
        sesiones.delete(token);
        return null;
      }
      return s.usuario;
    },
    eliminar(token) {
      sesiones.delete(token);
    },
  };
}

module.exports = { crearAlmacenSesiones };
