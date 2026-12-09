'use strict';

// @regresion · Mensaje sin resultados (AC-03).
const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('REG-03 · Sin resultados', () => {
  test('q="zzzz" → lista vacía, total 0', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?q=zzzz');
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(0);
    expect(r.body.items).toEqual([]);
  });
});
