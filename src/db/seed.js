'use strict';

// Carga datos ficticios de demostración. Es idempotente: se puede ejecutar varias
// veces sin duplicar filas (RSK-06). Uso: npm run db:seed
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const config = require('../config');
const datos = require('../../db/seed/data.json');

async function sembrar({ silencioso = false, password = config.seedDemoPassword } = {}) {
  const log = silencioso ? () => {} : console.log;
  if (!password || password.length < 8) {
    throw new Error('Defina SEED_DEMO_PASSWORD (mínimo 8 caracteres) en .env para las cuentas de demostración.');
  }
  const hash = await bcrypt.hash(password, 10);
  const conn = await mysql.createConnection(config.db);
  try {
    await conn.beginTransaction();
    const lote = async (sql, filas) => {
      if (filas.length) await conn.query(sql, [filas]);
    };
    await lote('INSERT INTO carreras (id, nombre) VALUES ? ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)',
      datos.carreras.map((c) => [c.id, c.nombre]));
    await lote('INSERT INTO asignaturas (codigo, nombre) VALUES ? ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)',
      datos.asignaturas.map((a) => [a.codigo, a.nombre]));
    await lote('INSERT INTO carrera_asignatura (carrera_id, asignatura_codigo, semestre) VALUES ? ON DUPLICATE KEY UPDATE semestre = VALUES(semestre)',
      datos.carrera_asignatura.map((r) => [r.carrera_id, r.asignatura_codigo, r.semestre]));
    await lote(`INSERT INTO libros (id, titulo, autor, isbn, editorial, edicion, anio) VALUES ?
      ON DUPLICATE KEY UPDATE titulo = VALUES(titulo), autor = VALUES(autor), isbn = VALUES(isbn),
      editorial = VALUES(editorial), edicion = VALUES(edicion), anio = VALUES(anio)`,
    datos.libros.map((l) => [l.id, l.titulo, l.autor, l.isbn, l.editorial, l.edicion, l.anio]));
    await lote(`INSERT INTO usuarios (id, nombre, correo, rol, contrasenia_hash, carrera_id) VALUES ?
      ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), rol = VALUES(rol), contrasenia_hash = VALUES(contrasenia_hash), carrera_id = VALUES(carrera_id)`,
    datos.usuarios.map((u) => [u.id, u.nombre, u.correo, u.rol, hash, u.carrera_id]));
    await lote(`INSERT INTO lecturas_ramo (id, asignatura_codigo, profesor_id, libro_id, es_obligatorio) VALUES ?
      ON DUPLICATE KEY UPDATE asignatura_codigo = VALUES(asignatura_codigo), profesor_id = VALUES(profesor_id),
      libro_id = VALUES(libro_id), es_obligatorio = VALUES(es_obligatorio)`,
    datos.lecturas_ramo.map((l) => [l.id, l.asignatura_codigo, l.profesor_id, l.libro_id, l.es_obligatorio]));
    await lote(`INSERT INTO votaciones (lectura_id, usuario_id, puntuacion, comentario) VALUES ?
      ON DUPLICATE KEY UPDATE puntuacion = VALUES(puntuacion), comentario = VALUES(comentario)`,
    datos.votaciones.map((v) => [v.lectura_id, v.usuario_id, v.puntuacion, v.comentario]));
    await conn.commit();
    log(`Seed cargado: ${datos.carreras.length} carreras, ${datos.asignaturas.length} asignaturas, ${datos.libros.length} libros, ${datos.lecturas_ramo.length} lecturas, ${datos.usuarios.length} usuarios demo.`);
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    await conn.end();
  }
}

if (require.main === module) {
  sembrar().catch((e) => {
    console.error('Error al cargar el seed:', e.message);
    process.exit(1);
  });
}

module.exports = { sembrar };
