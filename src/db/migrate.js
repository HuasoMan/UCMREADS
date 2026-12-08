'use strict';

// Aplica en orden los archivos de db/migrations que aún no se han ejecutado.
// Uso: npm run db:migrate
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config');

const DIR = path.join(__dirname, '..', '..', 'db', 'migrations');

async function migrar({ silencioso = false } = {}) {
  const log = silencioso ? () => {} : console.log;
  // Crea la base si no existe (útil en local; en Docker ya la crea MySQL).
  const raiz = await mysql.createConnection({ ...config.db, database: undefined });
  await raiz.query(`CREATE DATABASE IF NOT EXISTS \`${config.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await raiz.end();

  const conn = await mysql.createConnection({ ...config.db, multipleStatements: true });
  try {
    await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      nombre VARCHAR(100) NOT NULL PRIMARY KEY,
      aplicada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
    const [filas] = await conn.query('SELECT nombre FROM schema_migrations');
    const aplicadas = new Set(filas.map((f) => f.nombre));
    const archivos = fs.readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
    for (const archivo of archivos) {
      if (aplicadas.has(archivo)) continue;
      log(`Aplicando migración ${archivo}`);
      await conn.query(fs.readFileSync(path.join(DIR, archivo), 'utf8'));
      await conn.query('INSERT INTO schema_migrations (nombre) VALUES (?)', [archivo]);
    }
    log('Migraciones al día.');
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  migrar().catch((e) => {
    console.error('Error al migrar:', e.message);
    process.exit(1);
  });
}

module.exports = { migrar };
