'use strict';

const path = require('path');
const express = require('express');
const cors = require('cors');
const { crearRouterApi } = require('./routes/api');
const { soloJson, cabecerasSeguras } = require('./middleware/seguridad');
const { noEncontrado, manejadorErrores } = require('./middleware/errores');
const { crearRepoCatalogo } = require('./repositories/catalogo');
const { crearRepoLecturas } = require('./repositories/lecturas');
const { crearRepoUsuarios } = require('./repositories/usuarios');
const { crearServicioDisponibilidad } = require('./services/disponibilidad');
const { crearAlmacenSesiones } = require('./services/sesiones');
const { version } = require('../package.json');

/**
 * Construye la aplicación con sus dependencias inyectadas (pool MySQL, adaptador de
 * biblioteca, sesiones) para poder probarla con adaptadores forzados a fallar.
 */
function crearApp({ pool, adaptador, sibib = {}, sesiones, sesionTtlMs = 8 * 3600 * 1000, corsOrigin = '' }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const repos = {
    catalogo: crearRepoCatalogo(pool),
    lecturas: crearRepoLecturas(pool),
    usuarios: crearRepoUsuarios(pool),
  };
  const disponibilidad = crearServicioDisponibilidad({
    adaptador,
    timeoutMs: sibib.timeoutMs ?? 3000,
    cacheTtlMs: sibib.cacheTtlMs ?? 60000,
  });
  const almacen = sesiones || crearAlmacenSesiones({ ttlMs: sesionTtlMs });

  app.use(cabecerasSeguras);
  // La interfaz se sirve desde el mismo origen; CORS solo si se configura otro origen explícito.
  if (corsOrigin) app.use('/api', cors({ origin: corsOrigin.split(',').map((s) => s.trim()) }));

  // Registro mínimo de peticiones, sin cuerpos ni cabeceras (no se registran contraseñas ni tokens).
  app.use('/api', (req, res, next) => {
    const t0 = Date.now();
    res.on('finish', () => {
      if (process.env.NODE_ENV !== 'test') console.log(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - t0}ms`);
    });
    next();
  });

  app.get('/api/health', async (req, res) => {
    let db = 'up';
    try {
      await pool.query('SELECT 1');
    } catch {
      db = 'down';
    }
    res.status(db === 'up' ? 200 : 503).json({ status: db === 'up' ? 'ok' : 'degradado', db, version, sibib: adaptador.origen });
  });

  app.use('/api', soloJson, express.json({ limit: '10kb' }));
  const api = crearRouterApi({ repos, disponibilidad, sesiones: almacen });
  app.use('/api/v1', api);
  app.use('/api', api); // alias compatible con las rutas del Inc. 1 (/api/login, /api/carreras...)
  app.use('/api', noEncontrado);

  app.use(express.static(path.join(__dirname, '..', 'public'), { index: 'index.html' }));
  app.use(noEncontrado);
  app.use(manejadorErrores);

  app.locals.disponibilidad = disponibilidad;
  return app;
}

module.exports = { crearApp };
