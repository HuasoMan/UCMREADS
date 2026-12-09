'use strict';

require('dotenv').config({ quiet: true });

const num = (v, def) => (v === undefined || v === '' ? def : Number(v));

// Toda la configuración sale de variables de entorno (.env en local, variables del
// servicio en la nube). Railway entrega MYSQLHOST, MYSQLUSER, etc.; se aceptan ambas.
const config = {
  env: process.env.NODE_ENV || 'development',
  port: num(process.env.PORT, 3000),
  db: {
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    port: num(process.env.DB_PORT || process.env.MYSQLPORT, 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || 'ucmreads',
    password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'ucmreads_db',
  },
  sibib: {
    mode: process.env.SIBIB_MODE || 'mock', // mock | real (ADR-02)
    baseUrl: process.env.SIBIB_BASE_URL || '',
    timeoutMs: num(process.env.SIBIB_TIMEOUT_MS, 3000),
    cacheTtlMs: num(process.env.SIBIB_CACHE_TTL_MS, 60000),
    mockFalla: process.env.SIBIB_MOCK_FALLA || '', // '' | error | timeout (para demostrar F-06)
  },
  sesionTtlMs: num(process.env.SESION_TTL_MS, 8 * 60 * 60 * 1000),
  corsOrigin: process.env.CORS_ORIGIN || '',
  seedDemoPassword: process.env.SEED_DEMO_PASSWORD || '',
};

module.exports = config;
