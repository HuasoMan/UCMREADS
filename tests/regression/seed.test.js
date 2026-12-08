'use strict';

// RSK-06 · El seed es idempotente y no duplica asignaturas ni lecturas.
const { crearAppPrueba } = require('../helpers/app');
const { sembrar } = require('../../src/db/seed');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

const conteos = async () => {
  const q = async (t) => (await ctx.pool.query(`SELECT COUNT(*) AS n FROM ${t}`))[0][0].n;
  return { asignaturas: await q('asignaturas'), ca: await q('carrera_asignatura'), usuarios: await q('usuarios'), carreras: await q('carreras') };
};

describe('Seed idempotente', () => {
  test('ejecutar el seed dos veces deja los mismos conteos', async () => {
    const antes = await conteos();
    await sembrar({ silencioso: true });
    expect(await conteos()).toEqual(antes);
  });

  test('una misma asignatura no se repite dentro de una carrera', async () => {
    const [rep] = await ctx.pool.query(
      'SELECT carrera_id, asignatura_codigo, COUNT(*) n FROM carrera_asignatura GROUP BY carrera_id, asignatura_codigo HAVING n > 1');
    expect(rep).toEqual([]);
  });

  test('el seed exige una contraseña de demostración', async () => {
    await expect(sembrar({ silencioso: true, password: '' })).rejects.toThrow(/SEED_DEMO_PASSWORD/);
  });
});
