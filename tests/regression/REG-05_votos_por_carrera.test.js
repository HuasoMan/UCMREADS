'use strict';

// @regresion · Calificar solo lecturas de la propia carrera (regla del Inc. 1),
// ahora con la identidad tomada de la sesión.
const { crearAppPrueba, login, request } = require('../helpers/app');

let ctx; let tokenElec;
beforeAll(async () => { ctx = crearAppPrueba(); tokenElec = await login(ctx.app, 'estudianteElec'); });
afterAll(() => ctx.cerrar());

const votar = (body) => request(ctx.app).post('/api/v1/votos').set('Authorization', `Bearer ${tokenElec}`).send(body);

describe('REG-05 · Votación restringida por carrera', () => {
  test('estudiante de Electrónica no puede calificar una lectura solo de Informática (INF-113) → 403', async () => {
    const r = await votar({ lecturaId: 1, puntuacion: 4 });
    expect(r.status).toBe(403);
  });

  test('sí puede calificar una lectura de su carrera y una de asignatura compartida', async () => {
    expect((await votar({ lecturaId: 25, puntuacion: 4 })).status).toBe(200);
    expect((await votar({ lecturaId: 29, puntuacion: 5 })).status).toBe(200); // IFG-100 compartida
  });

  test('el promedio se refleja en la búsqueda', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?asignatura=ICE111&carreraId=1');
    const item = r.body.items.find((i) => i.lecturaId === 25);
    expect(item.totalVotos).toBeGreaterThanOrEqual(1);
    expect(item.promedioVotos).toBeGreaterThan(0);
  });
});
