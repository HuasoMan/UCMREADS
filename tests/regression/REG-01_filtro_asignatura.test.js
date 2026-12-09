'use strict';

// @regresion · Búsqueda por filtros de carrera y asignatura del Incremento 1 (AC-01).
const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('REG-01 · Filtro por asignatura existente', () => {
  test('asignatura=INF-113 → solo lecturas de INF-113, incluida la del seed', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?asignatura=INF-113');
    expect(r.status).toBe(200);
    expect(r.body.items.length).toBeGreaterThan(0);
    r.body.items.forEach((i) => expect(i.codigo).toBe('INF-113'));
    expect(r.body.items.map((i) => i.titulo)).toContain('Introduction to the Theory of Computation');
  });

  test('carrera + semestre del Inc. 1 siguen filtrando', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?carreraId=2&semestre=I&pageSize=50');
    expect(r.status).toBe(200);
    expect(r.body.total).toBeGreaterThan(0);
    r.body.items.forEach((i) => expect(i.semestre).toBe('I'));
  });

  test('el alias /api/libros responde igual que /api/v1/libros', async () => {
    const a = await request(ctx.app).get('/api/libros?asignatura=INF-113');
    const b = await request(ctx.app).get('/api/v1/libros?asignatura=INF-113');
    expect(a.body).toEqual(b.body);
  });
});
