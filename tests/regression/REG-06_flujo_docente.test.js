'use strict';

// @regresion · Flujo de extremo a extremo de la API: buscar → ficha → buscar en otra carrera,
// y docente indexar → buscar → eliminar (REG-05 de la Semana 13 + REG-06 de la Semana 16).
const { crearAppPrueba, login, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('REG-06 · Flujos integrados', () => {
  test('estudiante: buscar en Informática → ficha → buscar en Electrónica', async () => {
    const inf = await request(ctx.app).get('/api/v1/libros?carreraId=2&asignatura=INF-113');
    const ficha = await request(ctx.app).get(`/api/v1/libros/${inf.body.items[0].libroId}`);
    expect(ficha.status).toBe(200);
    expect(ficha.body.disponibilidad).toBeDefined();
    const elec = await request(ctx.app).get('/api/v1/libros?carreraId=1');
    expect(elec.body.total).toBeGreaterThan(0);
  });

  test('docente legítimo: indexar → buscar → eliminar', async () => {
    const token = await login(ctx.app, 'profesor');
    const titulo = `REG-06 ${Date.now()}`;
    const c = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .send({ titulo, autor: 'Autor', asignaturaCodigo: 'IFG-100' });
    expect(c.status).toBe(201);
    const b = await request(ctx.app).get(`/api/v1/libros?carreraId=1&q=${encodeURIComponent(titulo)}`);
    expect(b.body.total).toBe(1); // aparece también desde la otra carrera (compartida)
    expect((await request(ctx.app).delete(`/api/v1/lecturas/${c.body.lecturaId}`).set('Authorization', `Bearer ${token}`)).status).toBe(200);
  });

  test('la interfaz se sirve desde Express (DEF-09)', async () => {
    const r = await request(ctx.app).get('/');
    expect(r.status).toBe(200);
    expect(r.text).toContain('UCM');
    expect((await request(ctx.app).get('/js/app.js')).status).toBe(200);
  });
});
