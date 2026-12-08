'use strict';

const { crearAppPrueba, request } = require('../helpers/app');

describe('DEF-10 · Errores sin detalle interno', () => {
  test('si la base falla, la API no expone el mensaje de MySQL', async () => {
    const poolRoto = {
      query: async () => { const e = new Error("ER_NO_SUCH_TABLE: Table 'ucmreads.libros' doesn't exist"); e.code = 'ER_NO_SUCH_TABLE'; throw e; },
    };
    const espia = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { app } = crearAppPrueba({ pool: poolRoto });
    const r = await request(app).get('/api/v1/libros');
    expect(r.status).toBe(500);
    expect(r.body).toEqual({ error: 'Error interno del servidor.' });
    expect(JSON.stringify(r.body)).not.toMatch(/ER_|Table|ucmreads/);
    espia.mockRestore();
  });

  test('si la base no está disponible: 503 y /api/health informa db down', async () => {
    const poolCaido = { query: async () => { const e = new Error('connect ECONNREFUSED'); e.code = 'ECONNREFUSED'; throw e; } };
    const espia = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { app } = crearAppPrueba({ pool: poolCaido });
    expect((await request(app).get('/api/v1/carreras')).status).toBe(503);
    const h = await request(app).get('/api/health');
    expect(h.status).toBe(503);
    expect(h.body.db).toBe('down');
    espia.mockRestore();
  });

  test('cabeceras de seguridad y sin X-Powered-By', async () => {
    const ctx = crearAppPrueba();
    const r = await request(ctx.app).get('/api/health');
    await ctx.cerrar();
    expect(r.headers['x-powered-by']).toBeUndefined();
    expect(r.headers['x-content-type-options']).toBe('nosniff');
  });
});
