'use strict';

const { crearAppPrueba, login, request } = require('../helpers/app');

let ctx; let token;
beforeAll(async () => { ctx = crearAppPrueba(); token = await login(ctx.app, 'profesor'); });
afterAll(() => ctx.cerrar());

describe('AC-14 · Docente indexa y retira una lectura', () => {
  test('la lectura aparece en la búsqueda y desaparece al eliminarla', async () => {
    const titulo = `Libro AC-14 ${Date.now()}`;
    const crear = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .send({ titulo, autor: 'Autora Prueba', asignaturaCodigo: 'INF-113', esObligatorio: false, isbn: '978-1-234-56789-7', anio: 2020 });
    expect(crear.status).toBe(201);
    const { lecturaId, libroId } = crear.body;

    const buscar = await request(ctx.app).get(`/api/v1/libros?q=${encodeURIComponent(titulo)}`);
    expect(buscar.body.items).toHaveLength(1);
    expect(buscar.body.items[0]).toEqual(expect.objectContaining({ lecturaId, profesor: 'Jerman Espindola Sandoval', esObligatorio: false }));

    const ficha = await request(ctx.app).get(`/api/v1/libros/${libroId}`);
    expect(ficha.body.isbn).toBe('9781234567897');

    const del = await request(ctx.app).delete(`/api/v1/lecturas/${lecturaId}`).set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
    const otra = await request(ctx.app).get(`/api/v1/libros?q=${encodeURIComponent(titulo)}`);
    expect(otra.body.total).toBe(0);
  });

  test('el profesor registrado es el de la sesión, aunque el body indique otro', async () => {
    const titulo = `Libro suplantación ${Date.now()}`;
    const r = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .send({ titulo, autor: 'X', asignaturaCodigo: 'INF-113', profesorId: 4, id_profesor: 4 });
    expect(r.status).toBe(201);
    const [[fila]] = await ctx.pool.query('SELECT profesor_id FROM lecturas_ramo WHERE id = ?', [r.body.lecturaId]);
    expect(fila.profesor_id).toBe(3);
    await ctx.pool.query('DELETE FROM lecturas_ramo WHERE id = ?', [r.body.lecturaId]);
  });

  test('valida campos obligatorios y asignatura existente', async () => {
    const sinTitulo = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .send({ autor: 'X', asignaturaCodigo: 'INF-113' });
    expect(sinTitulo.status).toBe(400);
    const noExiste = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .send({ titulo: 'T', autor: 'X', asignaturaCodigo: 'NOPE-1' });
    expect(noExiste.status).toBe(400);
  });

  test('eliminar una lectura inexistente → 404', async () => {
    const r = await request(ctx.app).delete('/api/v1/lecturas/999999').set('Authorization', `Bearer ${token}`);
    expect(r.status).toBe(404);
  });
});
