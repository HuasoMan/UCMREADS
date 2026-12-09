'use strict';

// Todas las consultas usan parámetros (?) y nunca concatenan entradas del usuario (REG-04).
function crearRepoCatalogo(pool) {
  function filtros({ carreraId, semestre, asignatura, profesor, q }) {
    const where = [];
    const params = [];
    if (carreraId || semestre) {
      let sub = 'EXISTS (SELECT 1 FROM carrera_asignatura ca WHERE ca.asignatura_codigo = a.codigo';
      if (carreraId) { sub += ' AND ca.carrera_id = ?'; params.push(carreraId); }
      if (semestre) { sub += ' AND ca.semestre = ?'; params.push(semestre); }
      where.push(`${sub})`);
    }
    if (asignatura) {
      where.push('(a.nombre LIKE ? OR a.codigo LIKE ?)');
      params.push(`%${asignatura}%`, `%${asignatura}%`);
    }
    if (profesor) {
      where.push('u.nombre LIKE ?');
      params.push(`%${profesor}%`);
    }
    if (q) {
      where.push('(l.titulo LIKE ? OR l.autor LIKE ? OR a.nombre LIKE ? OR a.codigo LIKE ? OR u.nombre LIKE ?)');
      params.push(...Array(5).fill(`%${q}%`));
    }
    return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
  }

  const FROM = `FROM lecturas_ramo lr
    JOIN libros l ON l.id = lr.libro_id
    JOIN asignaturas a ON a.codigo = lr.asignatura_codigo
    JOIN usuarios u ON u.id = lr.profesor_id`;

  return {
    async listarCarreras() {
      const [rows] = await pool.query('SELECT id, nombre FROM carreras ORDER BY nombre');
      return rows;
    },

    async listarAsignaturas({ carreraId } = {}) {
      const params = [];
      let where = '';
      if (carreraId) { where = 'WHERE ca.carrera_id = ?'; params.push(carreraId); }
      const [rows] = await pool.query(
        `SELECT a.codigo, a.nombre,
                GROUP_CONCAT(DISTINCT c.nombre ORDER BY c.nombre SEPARATOR ', ') AS carreras,
                GROUP_CONCAT(DISTINCT ca.semestre ORDER BY ca.semestre SEPARATOR ', ') AS semestres
           FROM asignaturas a
           JOIN carrera_asignatura ca ON ca.asignatura_codigo = a.codigo
           JOIN carreras c ON c.id = ca.carrera_id
           ${where}
          GROUP BY a.codigo, a.nombre
          ORDER BY a.nombre`,
        params,
      );
      return rows;
    },

    async existeAsignatura(codigo) {
      const [rows] = await pool.query('SELECT 1 FROM asignaturas WHERE codigo = ?', [codigo]);
      return rows.length > 0;
    },

    async buscarLecturas(criterios, { page, pageSize }) {
      const f = filtros(criterios);
      const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${FROM} ${f.sql}`, f.params);
      const semestreParams = criterios.carreraId ? [criterios.carreraId] : [];
      const [rows] = await pool.query(
        `SELECT lr.id AS lecturaId, l.id AS libroId, l.titulo, l.autor, u.nombre AS profesor,
                a.codigo, a.nombre AS asignatura, lr.es_obligatorio AS esObligatorio,
                (SELECT GROUP_CONCAT(c.nombre ORDER BY c.nombre SEPARATOR ', ')
                   FROM carrera_asignatura ca JOIN carreras c ON c.id = ca.carrera_id
                  WHERE ca.asignatura_codigo = a.codigo) AS carreras,
                (SELECT GROUP_CONCAT(DISTINCT ca.semestre SEPARATOR ', ') FROM carrera_asignatura ca
                  WHERE ca.asignatura_codigo = a.codigo ${criterios.carreraId ? 'AND ca.carrera_id = ?' : ''}) AS semestre,
                (SELECT ROUND(AVG(v.puntuacion), 1) FROM votaciones v WHERE v.lectura_id = lr.id) AS promedioVotos,
                (SELECT COUNT(*) FROM votaciones v WHERE v.lectura_id = lr.id) AS totalVotos
           ${FROM} ${f.sql}
          ORDER BY a.nombre, l.titulo, lr.id
          LIMIT ? OFFSET ?`,
        [...semestreParams, ...f.params, pageSize, (page - 1) * pageSize],
      );
      return {
        total,
        items: rows.map((r) => ({
          ...r,
          esObligatorio: Boolean(r.esObligatorio),
          promedioVotos: r.promedioVotos === null ? null : Number(r.promedioVotos),
        })),
      };
    },

    async obtenerLibro(id) {
      const [libros] = await pool.query(
        'SELECT id, titulo, autor, isbn, editorial, edicion, anio FROM libros WHERE id = ?',
        [id],
      );
      if (!libros.length) return null;
      const [usos] = await pool.query(
        `SELECT lr.id AS lecturaId, a.codigo, a.nombre AS asignatura, u.nombre AS profesor,
                lr.es_obligatorio AS esObligatorio,
                (SELECT GROUP_CONCAT(c.nombre ORDER BY c.nombre SEPARATOR ', ')
                   FROM carrera_asignatura ca JOIN carreras c ON c.id = ca.carrera_id
                  WHERE ca.asignatura_codigo = a.codigo) AS carreras,
                (SELECT ROUND(AVG(v.puntuacion), 1) FROM votaciones v WHERE v.lectura_id = lr.id) AS promedioVotos,
                (SELECT COUNT(*) FROM votaciones v WHERE v.lectura_id = lr.id) AS totalVotos
           FROM lecturas_ramo lr
           JOIN asignaturas a ON a.codigo = lr.asignatura_codigo
           JOIN usuarios u ON u.id = lr.profesor_id
          WHERE lr.libro_id = ?
          ORDER BY a.nombre`,
        [id],
      );
      return {
        ...libros[0],
        usos: usos.map((u) => ({
          ...u,
          esObligatorio: Boolean(u.esObligatorio),
          promedioVotos: u.promedioVotos === null ? null : Number(u.promedioVotos),
        })),
      };
    },
  };
}

module.exports = { crearRepoCatalogo };
