'use strict';

// @regresion · Consultas parametrizadas contra inyección SQL.
const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('REG-04 · Inyección SQL', () => {
  test.each([
    ['q', "' OR 1=1 --"], ['q', "'; DROP TABLE libros; --"], ['profesor', "' OR '1'='1"], ['asignatura', '%" OR 1=1 #'],
  ])('%s=%s → 0 resultados y sin error 500', async (campo, valor) => {
    const r = await request(ctx.app).get(`/api/v1/libros?${campo}=${encodeURIComponent(valor)}`);
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(0);
  });

  test('la tabla libros sigue intacta', async () => {
    const [[{ n }]] = await ctx.pool.query('SELECT COUNT(*) AS n FROM libros');
    expect(n).toBeGreaterThan(100);
  });

  test('login con inyección no autentica', async () => {
    const r = await request(ctx.app).post('/api/v1/login').send({ correo: "' OR 1=1 --", contrasenia: "' OR 1=1 --" });
    expect(r.status).toBe(401);
  });
});
