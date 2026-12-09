'use strict';

const { crearAppPrueba, login, request } = require('../helpers/app');

let ctx; let tokenInf;
beforeAll(async () => { ctx = crearAppPrueba(); tokenInf = await login(ctx.app, 'estudianteInf'); });
afterAll(() => ctx.cerrar());

const votar = (token, body) => request(ctx.app).post('/api/v1/votos').set('Authorization', `Bearer ${token}`).send(body);

describe('AC-15 · Votaciones y comentarios (Inc. 1)', () => {
  test('el estudiante califica una lectura de su carrera y un segundo voto actualiza sin duplicar', async () => {
    expect((await votar(tokenInf, { lecturaId: 2, puntuacion: 3, comentario: 'Primera' })).status).toBe(200);
    expect((await votar(tokenInf, { lecturaId: 2, puntuacion: 5, comentario: 'Actualizado' })).status).toBe(200);
    const [filas] = await ctx.pool.query('SELECT puntuacion, comentario FROM votaciones WHERE lectura_id = 2 AND usuario_id = 1001');
    expect(filas).toEqual([{ puntuacion: 5, comentario: 'Actualizado' }]);
  });

  test('puntuación fuera de 1–5 → 400', async () => {
    expect((await votar(tokenInf, { lecturaId: 2, puntuacion: 9 })).status).toBe(400);
  });

  test('lectura inexistente → 404', async () => {
    expect((await votar(tokenInf, { lecturaId: 999999, puntuacion: 4 })).status).toBe(404);
  });
});
