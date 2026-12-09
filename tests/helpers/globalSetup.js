'use strict';

require('./env');
const mysql = require('mysql2/promise');

// Deja la base de pruebas limpia, migrada y con el seed antes de toda la suite.
module.exports = async () => {
  const config = require('../../src/config');
  const conn = await mysql.createConnection({ ...config.db, multipleStatements: true });
  const [tablas] = await conn.query(
    'SELECT table_name AS t FROM information_schema.tables WHERE table_schema = ?', [config.db.database]);
  if (tablas.length) {
    await conn.query(`SET FOREIGN_KEY_CHECKS = 0; ${tablas.map((r) => `DROP TABLE \`${r.t}\`;`).join(' ')} SET FOREIGN_KEY_CHECKS = 1;`);
  }
  await conn.end();
  await require('../../src/db/migrate').migrar({ silencioso: true });
  await require('../../src/db/seed').sembrar({ silencioso: true });
};
