'use strict';

const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('AC-01 / AC-05 · Búsqueda por carrera y asignatura', () => {
  test('AC-05: carrera Electrónica + asignatura → solo lecturas de esa asignatura, con total y página', async () => {
    const carreras = (await request(ctx.app).get('/api/v1/carreras')).body;
    const elec = carreras.find((c) => c.nombre === 'Ingeniería Civil Electrónica');
    const r = await request(ctx.app).get(`/api/v1/libros?carreraId=${elec.id}&asignatura=ICE111`);
    expect(r.status).toBe(200);
    expect(r.body).toEqual(expect.objectContaining({ page: 1, pageSize: 20 }));
    expect(r.body.total).toBeGreaterThan(0);
    for (const it of r.body.items) {
      expect(it.codigo).toBe('ICE111');
      expect(it).toEqual(expect.objectContaining({ titulo: expect.any(String), autor: expect.any(String), esObligatorio: expect.any(Boolean) }));
    }
  });

  test('AC-01: filtrar por carrera devuelve solo asignaturas de esa carrera', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?carreraId=1&pageSize=50');
    expect(r.status).toBe(200);
    for (const it of r.body.items) expect(it.carreras).toContain('Ingeniería Civil Electrónica');
  });

  test('PBI-06: la paginación respeta pageSize y no repite elementos entre páginas', async () => {
    const p1 = await request(ctx.app).get('/api/v1/libros?pageSize=5&page=1');
    const p2 = await request(ctx.app).get('/api/v1/libros?pageSize=5&page=2');
    expect(p1.body.items).toHaveLength(5);
    const ids1 = p1.body.items.map((i) => i.lecturaId);
    expect(p2.body.items.some((i) => ids1.includes(i.lecturaId))).toBe(false);
    expect(p1.body.total).toBe(p2.body.total);
  });

  test('listado de asignaturas filtrado por carrera', async () => {
    const r = await request(ctx.app).get('/api/v1/asignaturas?carreraId=2');
    expect(r.status).toBe(200);
    expect(r.body.find((a) => a.codigo === 'INF-113')).toBeDefined();
    expect(r.body.find((a) => a.codigo === 'ICE111')).toBeUndefined();
  });
});
