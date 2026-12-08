'use strict';

function crearRepoLecturas(pool) {
  return {
    async crear({ titulo, autor, isbn, editorial, edicion, anio, asignaturaCodigo, profesorId, esObligatorio }) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        let libroId = null;
        if (isbn) {
          const [ex] = await conn.query('SELECT id FROM libros WHERE isbn = ? LIMIT 1', [isbn]);
          if (ex.length) libroId = ex[0].id;
        }
        if (!libroId) {
          const [r] = await conn.query(
            'INSERT INTO libros (titulo, autor, isbn, editorial, edicion, anio) VALUES (?, ?, ?, ?, ?, ?)',
            [titulo, autor, isbn || null, editorial || null, edicion || null, anio || null],
          );
          libroId = r.insertId;
        }
        const [r2] = await conn.query(
          'INSERT INTO lecturas_ramo (asignatura_codigo, profesor_id, libro_id, es_obligatorio) VALUES (?, ?, ?, ?)',
          [asignaturaCodigo, profesorId, libroId, esObligatorio ? 1 : 0],
        );
        await conn.commit();
        return { lecturaId: r2.insertId, libroId };
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
    },

    async eliminar(id) {
      const [r] = await pool.query('DELETE FROM lecturas_ramo WHERE id = ?', [id]);
      return r.affectedRows > 0;
    },

    async carrerasDeLectura(id) {
      const [rows] = await pool.query(
        `SELECT ca.carrera_id AS carreraId FROM lecturas_ramo lr
           JOIN carrera_asignatura ca ON ca.asignatura_codigo = lr.asignatura_codigo
          WHERE lr.id = ?`,
        [id],
      );
      return rows.map((r) => r.carreraId);
    },

    async existe(id) {
      const [rows] = await pool.query('SELECT 1 FROM lecturas_ramo WHERE id = ?', [id]);
      return rows.length > 0;
    },

    async registrarVoto({ lecturaId, usuarioId, puntuacion, comentario }) {
      await pool.query(
        `INSERT INTO votaciones (lectura_id, usuario_id, puntuacion, comentario) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE puntuacion = VALUES(puntuacion), comentario = VALUES(comentario)`,
        [lecturaId, usuarioId, puntuacion, comentario || null],
      );
    },
  };
}

module.exports = { crearRepoLecturas };
