'use strict';

// Punto de entrada: npm start
const config = require('./src/config');
const { crearPool } = require('./src/db/pool');
const { crearApp } = require('./src/app');
const { crearAdaptadorBiblioteca } = require('./src/adapters/biblioteca');

const pool = crearPool();
const app = crearApp({
  pool,
  adaptador: crearAdaptadorBiblioteca(config.sibib),
  sibib: config.sibib,
  sesionTtlMs: config.sesionTtlMs,
  corsOrigin: config.corsOrigin,
});

const server = app.listen(config.port, () => {
  console.log(`UCM Reads escuchando en http://localhost:${config.port} (SIBIB_MODE=${config.sibib.mode})`);
});

function apagar(senal) {
  console.log(`${senal} recibido: cerrando servidor.`);
  server.close(() => pool.end().finally(() => process.exit(0)));
}
process.on('SIGTERM', () => apagar('SIGTERM'));
process.on('SIGINT', () => apagar('SIGINT'));
