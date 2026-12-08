'use strict';

function noEncontrado(req, res) {
  res.status(404).json({ error: 'Recurso no encontrado.' });
}

// Nunca devuelve detalles internos (mensajes SQL, stack) al cliente (DEF-10).
// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Cuerpo demasiado grande.' });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(`[error] ${req.method} ${req.originalUrl}: ${err.code || ''} ${err.message}`);
  const sinBase = ['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ETIMEDOUT'].includes(err.code);
  if (sinBase) return res.status(503).json({ error: 'Servicio temporalmente no disponible.' });
  return res.status(500).json({ error: 'Error interno del servidor.' });
}

module.exports = { noEncontrado, manejadorErrores };
