'use strict';

const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('AC-02 · Ficha del libro', () => {
  test('muestra ISBN, editorial, edición, año, docente, tipo y disponibilidad con su origen', async () => {
    const antes = ctx.adaptador.llamadas;
    const r = await request(ctx.app).get('/api/v1/libros/1');
    expect(r.status).toBe(200);
    expect(r.body).toEqual(expect.objectContaining({
      id: 1, isbn: '9781133187790', editorial: expect.any(String), edicion: expect.any(String), anio: 2012,
    }));
    expect(r.body.usos[0]).toEqual(expect.objectContaining({ profesor: expect.any(String), esObligatorio: true, asignatura: expect.any(String) }));
    expect(r.body.disponibilidad).toEqual(expect.objectContaining({ estado: 'verificada', origen: 'simulado', total: expect.any(Number) }));
    expect(ctx.adaptador.llamadas - antes).toBe(1); // una sola llamada al adaptador
  });

  test('la lista de resultados no consulta disponibilidad (solo la ficha)', async () => {
    const antes = ctx.adaptador.llamadas;
    await request(ctx.app).get('/api/v1/libros?pageSize=20');
    expect(ctx.adaptador.llamadas).toBe(antes);
  });
});
