'use strict';

const fs = require('fs');
const path = require('path');
const { crearAppPrueba, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

describe('AC-03 · Búsqueda sin coincidencias', () => {
  test('responde 200 con lista vacía', async () => {
    const r = await request(ctx.app).get('/api/v1/libros?q=zzzzqqq');
    expect(r.status).toBe(200);
    expect(r.body).toEqual(expect.objectContaining({ total: 0, items: [] }));
  });

  test('la interfaz muestra el mensaje y el botón "Limpiar filtros"', () => {
    const js = fs.readFileSync(path.join(__dirname, '../../public/js/app.js'), 'utf8');
    expect(js).toContain('No se encontraron lecturas para este criterio.');
    expect(js).toContain('Limpiar filtros');
  });
});
