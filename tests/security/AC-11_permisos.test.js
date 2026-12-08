'use strict';

const { crearAppPrueba, login, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

const contar = async () => (await ctx.pool.query('SELECT COUNT(*) AS n FROM lecturas_ramo'))[0][0].n;
const nueva = { titulo: 'Intruso', autor: 'X', asignaturaCodigo: 'INF-113' };

describe('AC-11 · Permisos en la gestión de lecturas (DEF-06)', () => {
  test('POST sin sesión → 401 y el conteo no cambia', async () => {
    const antes = await contar();
    const r = await request(ctx.app).post('/api/v1/lecturas').send(nueva);
    expect(r.status).toBe(401);
    expect(await contar()).toBe(antes);
  });

  test('POST con token falso → 401', async () => {
    const r = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', 'Bearer inventado').send(nueva);
    expect(r.status).toBe(401);
  });

  test('POST y DELETE con rol estudiante → 403 y el conteo no cambia', async () => {
    const token = await login(ctx.app, 'estudianteInf');
    const antes = await contar();
    expect((await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`).send(nueva)).status).toBe(403);
    expect((await request(ctx.app).delete('/api/v1/lecturas/1').set('Authorization', `Bearer ${token}`)).status).toBe(403);
    expect(await contar()).toBe(antes);
  });

  test('DELETE sin sesión → 401 (también por la ruta antigua /api)', async () => {
    const antes = await contar();
    expect((await request(ctx.app).delete('/api/v1/lecturas/1')).status).toBe(401);
    expect((await request(ctx.app).delete('/api/lecturas/1')).status).toBe(401);
    expect(await contar()).toBe(antes);
  });

  test('votar: la identidad sale de la sesión; un id_usuario en el body se ignora', async () => {
    expect((await request(ctx.app).post('/api/v1/votos').send({ lecturaId: 1, puntuacion: 1, id_usuario: 1001 })).status).toBe(401);
    const tokenProf = await login(ctx.app, 'profesor');
    expect((await request(ctx.app).post('/api/v1/votos').set('Authorization', `Bearer ${tokenProf}`).send({ lecturaId: 1, puntuacion: 1 })).status).toBe(403);
  });

  test('logout invalida el token', async () => {
    const token = await login(ctx.app, 'profesor');
    expect((await request(ctx.app).post('/api/v1/logout').set('Authorization', `Bearer ${token}`)).status).toBe(200);
    expect((await request(ctx.app).get('/api/v1/sesion').set('Authorization', `Bearer ${token}`)).status).toBe(401);
  });
});
