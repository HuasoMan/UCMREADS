'use strict';

// @regresion · Búsqueda textual por docente o código (F-02).
const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('REG-02 · Búsqueda por docente y por texto', () => {
  test('profesor="Jerman Espindola" → todos los resultados son de ese docente', async () => {
    const r = await request(ctx.app).get(`/api/v1/libros?profesor=${encodeURIComponent('Jerman Espindola')}&pageSize=50`);
    expect(r.body.total).toBeGreaterThan(0);
    r.body.items.forEach((i) => expect(i.profesor).toMatch(/Jerman Espindola/));
  });

  test('q por docente, por código y por título encuentra resultados', async () => {
    for (const q of ['Jerman Espindola', 'INF-113', 'Clean Code']) {
      const r = await request(ctx.app).get(`/api/v1/libros?q=${encodeURIComponent(q)}`);
      expect(r.body.total).toBeGreaterThan(0);
    }
  });

  test('cada resultado trae libroId para abrir su ficha', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?q=Clean%20Code');
    const f = await request(ctx.app).get(`/api/v1/libros/${r.body.items[0].libroId}`);
    expect(f.status).toBe(200);
  });
});
