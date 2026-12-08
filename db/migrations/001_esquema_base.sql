-- 001 · Esquema base del Incremento 1 sin enlaces de descarga (ADR-01, DEF-01)
-- y sin contraseñas en texto plano (DEF-04).

CREATE TABLE usuarios (
  id INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(100) NOT NULL,
  rol ENUM('estudiante', 'profesor') NOT NULL DEFAULT 'estudiante',
  contrasenia_hash CHAR(60) NOT NULL,
  carrera_id INT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_correo (correo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE libros (
  id INT NOT NULL AUTO_INCREMENT,
  titulo VARCHAR(255) NOT NULL,
  autor VARCHAR(150) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE asignaturas (
  codigo VARCHAR(15) NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  PRIMARY KEY (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE lecturas_ramo (
  id INT NOT NULL AUTO_INCREMENT,
  asignatura_codigo VARCHAR(15) NOT NULL,
  profesor_id INT NOT NULL,
  libro_id INT NOT NULL,
  es_obligatorio TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  CONSTRAINT fk_lectura_asignatura FOREIGN KEY (asignatura_codigo) REFERENCES asignaturas (codigo) ON DELETE CASCADE,
  CONSTRAINT fk_lectura_profesor FOREIGN KEY (profesor_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT fk_lectura_libro FOREIGN KEY (libro_id) REFERENCES libros (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE votaciones (
  id INT NOT NULL AUTO_INCREMENT,
  lectura_id INT NOT NULL,
  usuario_id INT NOT NULL,
  puntuacion TINYINT NOT NULL,
  comentario VARCHAR(500) NULL,
  fecha_voto TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_voto_unico (lectura_id, usuario_id),
  CONSTRAINT ck_puntuacion CHECK (puntuacion BETWEEN 1 AND 5),
  CONSTRAINT fk_voto_lectura FOREIGN KEY (lectura_id) REFERENCES lecturas_ramo (id) ON DELETE CASCADE,
  CONSTRAINT fk_voto_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
