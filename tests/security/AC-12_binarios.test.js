'use strict';

const { crearAppPrueba, login, request } = require('../helpers/app');

let ctx; let token;
beforeAll(async () => { ctx = crearAppPrueba(); token = await login(ctx.app, 'profesor'); });
afterAll(() => ctx.cerrar());

describe('AC-12 / RNF-SEG-01 · Solo JSON: sin subida de archivos', () => {
  test('multipart/form-data → 415 y no se guarda nada', async () => {
    const [[{ n: antes }]] = await ctx.pool.query('SELECT COUNT(*) AS n FROM libros');
    const r = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .field('titulo', 'PDF').field('autor', 'X').field('asignaturaCodigo', 'INF-113')
      .attach('archivo', Buffer.from('%PDF-1.4 falso'), 'libro.pdf');
    expect(r.status).toBe(415);
    const [[{ n: despues }]] = await ctx.pool.query('SELECT COUNT(*) AS n FROM libros');
    expect(despues).toBe(antes);
  });

  test.each(['/api/v1/login', '/api/v1/votos', '/api/v1/lecturas'])('payload binario en %s → 415', async (ruta) => {
    const r = await request(ctx.app).post(ruta).set('Content-Type', 'application/octet-stream').send(Buffer.from([1, 2, 3]));
    expect(r.status).toBe(415);
  });

  test('JSON mal formado → 400 controlado', async () => {
    const r = await request(ctx.app).post('/api/v1/login').set('Content-Type', 'application/json').send('{"correo":');
    expect(r.status).toBe(400);
  });
});
