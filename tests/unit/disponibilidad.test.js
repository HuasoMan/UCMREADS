'use strict';

const { crearServicioDisponibilidad } = require('../../src/services/disponibilidad');
const { MockAdapter } = require('../../src/adapters/biblioteca');

const ejemplares = { '9780000000001': { total: 3, disponibles: 1 } };

describe('Servicio de disponibilidad (ADR-02, RNF-CON-01)', () => {
  test('ISBN registrado → verificada con N de M y origen simulado', async () => {
    const s = crearServicioDisponibilidad({ adaptador: new MockAdapter({ ejemplares }) });
    await expect(s.consultar('9780000000001')).resolves.toMatchObject({
      estado: 'verificada', origen: 'simulado', total: 3, disponibles: 1, mensaje: '1 de 3 ejemplares disponibles',
    });
  });

  test('AC-07: ISBN sin registro o libro sin ISBN → sin_registro', async () => {
    const s = crearServicioDisponibilidad({ adaptador: new MockAdapter({ ejemplares }) });
    expect((await s.consultar('9789999999999')).estado).toBe('sin_registro');
    expect((await s.consultar(null)).estado).toBe('sin_registro');
  });

  test('AC-04: el adaptador falla → no_verificada, sin lanzar', async () => {
    const s = crearServicioDisponibilidad({ adaptador: new MockAdapter({ falla: 'error' }) });
    await expect(s.consultar('9780000000001')).resolves.toMatchObject({
      estado: 'no_verificada', mensaje: 'Disponibilidad no verificada; intente más tarde',
    });
  });

  test('AC-06: adaptador lento → corta en el timeout, un solo intento y < 3,5 s', async () => {
    const adaptador = new MockAdapter({ falla: 'timeout' });
    const s = crearServicioDisponibilidad({ adaptador, timeoutMs: 3000 });
    const t0 = Date.now();
    const r = await s.consultar('9780000000001');
    const ms = Date.now() - t0;
    expect(r.estado).toBe('no_verificada');
    expect(ms).toBeLessThan(3500);
    expect(adaptador.llamadas).toBe(1); // sin reintentos (RC-04)
  });

  test('usa caché con TTL: la segunda consulta no llama al adaptador', async () => {
    let t = 0;
    const adaptador = new MockAdapter({ ejemplares });
    const s = crearServicioDisponibilidad({ adaptador, cacheTtlMs: 1000, ahora: () => t });
    await s.consultar('9780000000001');
    await s.consultar('9780000000001');
    expect(adaptador.llamadas).toBe(1);
    t = 2000;
    await s.consultar('9780000000001');
    expect(adaptador.llamadas).toBe(2);
  });

  test('los fallos no se guardan en caché', async () => {
    const adaptador = new MockAdapter({ ejemplares, falla: 'error' });
    const s = crearServicioDisponibilidad({ adaptador });
    await s.consultar('9780000000001');
    adaptador.falla = '';
    expect((await s.consultar('9780000000001')).estado).toBe('verificada');
  });
});
