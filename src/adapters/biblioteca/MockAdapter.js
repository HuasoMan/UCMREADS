'use strict';

const fixtureBase = require('./fixtures/sibib-mock.json');

// unref: una espera simulada no debe mantener vivo el proceso (pruebas, apagado).
const esperar = (ms) => new Promise((r) => setTimeout(r, ms).unref());

/**
 * Adaptador simulado de SIBIB (ADR-02). Contrato común a todos los adaptadores:
 *   consultar(isbn) -> Promise<{ registrado: boolean, total?: number, disponibles?: number }>
 * Lanza un error si el servicio "falla". `falla` permite forzar error o lentitud para
 * demostrar y probar el fallback (AC-04, AC-06, F-06).
 */
class MockAdapter {
  constructor({ ejemplares = fixtureBase.ejemplares, falla = '', demoraMs = 0 } = {}) {
    this.ejemplares = ejemplares;
    this.falla = falla;
    this.demoraMs = demoraMs;
    this.origen = 'simulado';
    this.llamadas = 0;
  }

  async consultar(isbn) {
    this.llamadas += 1;
    if (this.falla === 'error') throw new Error('Servicio de biblioteca no disponible (simulado)');
    if (this.falla === 'timeout') await esperar(10_000);
    if (this.demoraMs) await esperar(this.demoraMs);
    const dato = this.ejemplares[isbn];
    if (!dato) return { registrado: false };
    return { registrado: true, total: dato.total, disponibles: dato.disponibles };
  }
}

module.exports = MockAdapter;
