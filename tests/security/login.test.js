'use strict';

const { crearAppPrueba, request, CUENTAS, PASSWORD } = require('../helpers/app');
const datos = require('../../db/seed/data.json');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('RNF-SEG-02 · Login y datos sensibles (DEF-04, DEF-05, DEF-08)', () => {
  test('login válido devuelve solo id, nombre, rol y carrera, sin contraseña ni hash', async () => {
    const r = await request(ctx.app).post('/api/v1/login').send({ correo: CUENTAS.profesor, contrasenia: PASSWORD });
    expect(r.status).toBe(200);
    expect(Object.keys(r.body.usuario).sort()).toEqual(['carrera', 'carreraId', 'id', 'nombre', 'rol']);
    expect(JSON.stringify(r.body)).not.toMatch(/contrasenia|hash|\$2[aby]\$/);
  });

  test('credenciales inválidas → 401 con el mismo mensaje si el correo no existe', async () => {
    const a = await request(ctx.app).post('/api/v1/login').send({ correo: CUENTAS.profesor, contrasenia: 'incorrecta' });
    const b = await request(ctx.app).post('/api/v1/login').send({ correo: 'nadie@ucmreads.test', contrasenia: 'incorrecta' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body).toEqual(b.body);
  });

  test('faltan credenciales → 400', async () => {
    expect((await request(ctx.app).post('/api/v1/login').send({})).status).toBe(400);
  });

  test('las contraseñas se guardan con bcrypt', async () => {
    const [filas] = await ctx.pool.query('SELECT contrasenia_hash AS h FROM usuarios');
    for (const f of filas) expect(f.h).toMatch(/^\$2[aby]\$10\$/);
  });

  test('el seed versionado no contiene contraseñas ni correos institucionales reales', () => {
    const texto = JSON.stringify(datos);
    expect(texto).not.toMatch(/contrasenia|password/i);
    expect(texto).not.toMatch(/@(alumnos\.)?ucm\.cl/);
  });

  test('DEF-08: no existe un endpoint que exponga usuarios', async () => {
    expect((await request(ctx.app).get('/api/usuarios/1')).status).toBe(404);
    expect((await request(ctx.app).get('/api/v1/usuarios/1')).status).toBe(404);
  });
});
