'use strict';

const MockAdapter = require('./MockAdapter');
const SibibAdapter = require('./SibibAdapter');

// Selecciona el adaptador según SIBIB_MODE (mock | real) sin tocar el servicio de catálogo.
function crearAdaptadorBiblioteca(sibib) {
  if (sibib.mode === 'real') return new SibibAdapter({ baseUrl: sibib.baseUrl, timeoutMs: sibib.timeoutMs });
  return new MockAdapter({ falla: sibib.mockFalla });
}

module.exports = { crearAdaptadorBiblioteca, MockAdapter, SibibAdapter };
