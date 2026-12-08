'use strict';

const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('AC-08 · Asignatura compartida entre carreras', () => {
  test('las mismas lecturas aparecen desde ambas carreras', async () => {
    const elec = await request(ctx.app).get('/api/v1/libros?carreraId=1&asignatura=IFG-100');
    const inf = await request(ctx.app).get('/api/v1/libros?carreraId=2&asignatura=IFG-100');
    expect(elec.body.total).toBeGreaterThan(0);
    expect(elec.body.items.map((i) => i.lecturaId)).toEqual(inf.body.items.map((i) => i.lecturaId));
  });

  test('en la base existe una sola fila de la asignatura y dos relaciones de carrera', async () => {
    const [[{ n }]] = await ctx.pool.query("SELECT COUNT(*) AS n FROM asignaturas WHERE codigo = 'IFG-100'");
    const [[{ m }]] = await ctx.pool.query("SELECT COUNT(*) AS m FROM carrera_asignatura WHERE asignatura_codigo = 'IFG-100'");
    expect(n).toBe(1);
    expect(m).toBe(2);
  });

  test('sin filtro de carrera la lectura compartida no se duplica', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?asignatura=IFG-100');
    const ids = r.body.items.map((i) => i.lecturaId);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
