'use strict';

// Exige sesión válida. La identidad SIEMPRE sale del token, nunca del body (DEF-06).
function requiereSesion(sesiones) {
  return (req, res, next) => {
    const auth = req.get('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : null;
    const usuario = sesiones.obtener(token);
    if (!usuario) return res.status(401).json({ error: 'Debes iniciar sesión.' });
    req.usuario = usuario;
    req.token = token;
    return next();
  };
}

function requiereRol(rol) {
  return (req, res, next) => {
    if (!req.usuario || req.usuario.rol !== rol) {
      return res.status(403).json({ error: `Esta acción es solo para el perfil ${rol}.` });
    }
    return next();
  };
}

// Solo se aceptan cuerpos JSON: rechaza multipart y binarios (AC-12, RNF-SEG-01, ADR-01).
function soloJson(req, res, next) {
  const tieneCuerpo = Number(req.get('content-length') || 0) > 0 || req.get('transfer-encoding');
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && tieneCuerpo && !req.is('application/json')) {
    return res.status(415).json({ error: 'Unsupported Media Type: solo se acepta application/json.' });
  }
  return next();
}

// Cabeceras básicas de seguridad para la interfaz servida por Express.
function cabecerasSeguras(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'",
  });
  next();
}

module.exports = { requiereSesion, requiereRol, soloJson, cabecerasSeguras };
