'use strict';

const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('AC-09 · Parámetros inválidos', () => {
  test.each([
    ['carreraId=abc'], ['carreraId=1%20OR%201%3D1'], ['page=0'], ['page=-1'], ['pageSize=500'], ['semestre=13'],
  ])('GET /api/v1/libros?%s → 400 sin ejecutar la consulta', async (qs) => {
    const espia = jest.spyOn(ctx.pool, 'query');
    const r = await request(ctx.app).get(`/api/v1/libros?${qs}`);
    expect(r.status).toBe(400);
    expect(r.body.error).toEqual(expect.any(String));
    expect(espia).not.toHaveBeenCalled();
    espia.mockRestore();
  });
});

describe('AC-10 · Libro inexistente', () => {
  test('GET /api/v1/libros/999999 → 404 { error: "Libro inexistente" }', async () => {
    const r = await request(ctx.app).get('/api/v1/libros/999999');
    expect(r.status).toBe(404);
    expect(r.body).toEqual({ error: 'Libro inexistente' });
  });
});
