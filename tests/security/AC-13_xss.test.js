'use strict';

const fs = require('fs');
const path = require('path');
const { crearAppPrueba, login, request } = require('../helpers/app');

describe('AC-13 · Un título con HTML se muestra como texto (DEF-07)', () => {
  test('la API devuelve el título tal cual, como dato JSON (no HTML)', async () => {
    const ctx = crearAppPrueba();
    const token = await login(ctx.app, 'profesor');
    const titulo = `<script>alert("xss")</script> ${Date.now()}`;
    const r = await request(ctx.app).post('/api/v1/lecturas').set('Authorization', `Bearer ${token}`)
      .send({ titulo, autor: '<img src=x onerror=alert(1)>', asignaturaCodigo: 'INF-113' });
    const ficha = await request(ctx.app).get(`/api/v1/libros/${r.body.libroId}`);
    expect(ficha.headers['content-type']).toMatch(/application\/json/);
    expect(ficha.body.titulo).toBe(titulo);
    await ctx.pool.query('DELETE FROM lecturas_ramo WHERE id = ?', [r.body.lecturaId]);
    await ctx.cerrar();
  });

  test('la interfaz nunca usa innerHTML/outerHTML/insertAdjacentHTML ni document.write', () => {
    const dir = path.join(__dirname, '../../public');
    const archivos = fs.readdirSync(path.join(dir, 'js')).map((f) => path.join(dir, 'js', f));
    for (const f of archivos) {
      const codigo = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(codigo).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    }
  });

  test('la página declara una Content-Security-Policy sin scripts en línea', async () => {
    const ctx = crearAppPrueba();
    const r = await request(ctx.app).get('/');
    await ctx.cerrar();
    expect(r.headers['content-security-policy']).toContain("script-src 'self'");
    expect(r.text).not.toMatch(/onclick=|oninput=|onchange=/);
  });
});
