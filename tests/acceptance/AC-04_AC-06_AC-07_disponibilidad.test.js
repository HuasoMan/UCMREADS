'use strict';

const { crearAppPrueba, request } = require('../helpers/app');
const { MockAdapter } = require('../../src/adapters/biblioteca');

describe('Disponibilidad en la ficha (F-06, F-07)', () => {
  test('AC-04: adaptador con error 5xx → 200 con metadatos y "no_verificada"', async () => {
    const ctx = crearAppPrueba({ adaptador: new MockAdapter({ falla: 'error' }) });
    const r = await request(ctx.app).get('/api/v1/libros/1');
    await ctx.cerrar();
    expect(r.status).toBe(200);
    expect(r.body.titulo).toBeTruthy();
    expect(r.body.disponibilidad).toEqual(expect.objectContaining({
      estado: 'no_verificada', mensaje: 'Disponibilidad no verificada; intente más tarde',
    }));
  });

  test('AC-06: adaptador lento (> 3 s) → respuesta total < 3,5 s con fallback', async () => {
    const ctx = crearAppPrueba({ adaptador: new MockAdapter({ falla: 'timeout' }), sibib: { timeoutMs: 3000 } });
    const t0 = Date.now();
    const r = await request(ctx.app).get('/api/v1/libros/3');
    const ms = Date.now() - t0;
    await ctx.cerrar();
    expect(r.status).toBe(200);
    expect(r.body.disponibilidad.estado).toBe('no_verificada');
    expect(ms).toBeLessThan(3500);
  });

  test('AC-07: ISBN que no existe en SIBIB → "sin_registro" y ficha completa', async () => {
    const ctx = crearAppPrueba();
    const r = await request(ctx.app).get('/api/v1/libros/99');
    await ctx.cerrar();
    expect(r.status).toBe(200);
    expect(r.body.isbn).toBe('9780471241959');
    expect(r.body.disponibilidad.estado).toBe('sin_registro');
    expect(r.body.disponibilidad.mensaje).toBe('Sin registro en biblioteca');
  });
});
