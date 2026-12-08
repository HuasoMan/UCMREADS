'use strict';

require('./env');
const request = require('supertest');
const { crearPool } = require('../../src/db/pool');
const { crearApp } = require('../../src/app');
const { MockAdapter } = require('../../src/adapters/biblioteca');

const PASSWORD = process.env.SEED_DEMO_PASSWORD;
const CUENTAS = {
  profesor: 'jerman.espindola@docentes.ucmreads.test',
  estudianteInf: 'estudiante.informatica@ucmreads.test',
  estudianteElec: 'estudiante.electronica@ucmreads.test',
};

function crearAppPrueba({ adaptador = new MockAdapter(), sibib = {}, pool } = {}) {
  const p = pool || crearPool({ connectionLimit: 5 });
  const app = crearApp({ pool: p, adaptador, sibib });
  return { app, pool: p, adaptador, cerrar: () => (pool ? Promise.resolve() : p.end()) };
}

async function login(app, cuenta) {
  const r = await request(app).post('/api/v1/login').send({ correo: CUENTAS[cuenta], contrasenia: PASSWORD });
  if (r.status !== 200) throw new Error(`login ${cuenta} falló: ${r.status}`);
  return r.body.token;
}

module.exports = { crearAppPrueba, login, CUENTAS, PASSWORD, request };
