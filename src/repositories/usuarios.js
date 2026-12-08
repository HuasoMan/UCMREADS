'use strict';

// Solo columnas explícitas: el hash nunca sale de esta capa salvo para autenticar (DEF-05).
function crearRepoUsuarios(pool) {
  return {
    async buscarCredenciales(correo) {
      const [rows] = await pool.query(
        `SELECT u.id, u.nombre, u.rol, u.contrasenia_hash, u.carrera_id, c.nombre AS carrera
           FROM usuarios u LEFT JOIN carreras c ON c.id = u.carrera_id
          WHERE u.correo = ?`,
        [correo],
      );
      return rows[0] || null;
    },
  };
}

module.exports = { crearRepoUsuarios };
