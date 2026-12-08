'use strict';

const fs = require('fs');
const path = require('path');
const { crearAppPrueba, login, request } = require('../helpers/app');

let ctx;
beforeAll(() => { ctx = crearAppPrueba(); });
afterAll(() => ctx.cerrar());

// ADR-01 / DEF-01: UCM Reads es un catálogo descriptivo; no aloja ni enlaza descargas.
describe('DEF-01 · Sin enlaces de descarga', () => {
  test('la tabla libros no tiene columnas de enlace o archivo', async () => {
    const [cols] = await ctx.pool.query(
      "SELECT column_name AS c FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'libros'");
    expect(cols.map((r) => r.c).join(',')).not.toMatch(/enlace|descarga|url|archivo|pdf/i);
  });

  test('la búsqueda y la ficha no devuelven URLs ni archivos', async () => {
    const lista = await request(ctx.app).get('/api/v1/libros?pageSize=50');
    const ficha = await request(ctx.app).get('/api/v1/libros/1');
    const texto = JSON.stringify([lista.body, ficha.body]);
    expect(texto).not.toMatch(/enlace|descarga|https?:\/\/|\.pdf/i);
  });

  test('un enlace_descarga enviado al crear se ignora', async () => {
    const token = await login(ctx.app, 'profesor');
    const r = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .send({ titulo: `Sin descarga ${Date.now()}`, autor: 'X', asignaturaCodigo: 'INF-113', enlace_descarga: 'https://x.test/a.pdf' });
    expect(r.status).toBe(201);
    const ficha = await request(ctx.app).get(`/api/v1/libros/${r.body.libroId}`);
    expect(JSON.stringify(ficha.body)).not.toMatch(/x\.test|\.pdf/);
    await ctx.pool.query('DELETE FROM lecturas_ramo WHERE id = ?', [r.body.lecturaId]);
  });

  test('la interfaz no ofrece botones ni campos de descarga', () => {
    const dir = path.join(__dirname, '../../public');
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    const js = fs.readFileSync(path.join(dir, 'js/app.js'), 'utf8');
    expect(html + js).not.toMatch(/descargar|enlace_descarga|addEnlace|type="file"/i);
  });
});
