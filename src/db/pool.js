'use strict';

const mysql = require('mysql2/promise');
const config = require('../config');

function crearPool(opciones = {}) {
  return mysql.createPool({
    ...config.db,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
    ...opciones,
  });
}

module.exports = { crearPool };
