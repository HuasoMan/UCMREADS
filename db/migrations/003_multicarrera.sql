-- 003 · Catálogo multicarrera (PBI-04, DA-06): relación N:M carrera <-> asignatura.
-- Una asignatura compartida existe una sola vez en `asignaturas` y aparece en varias carreras.
-- El semestre depende de la carrera, por eso vive en la relación.

CREATE TABLE carreras (
  id INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_carreras_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE carrera_asignatura (
  carrera_id INT NOT NULL,
  asignatura_codigo VARCHAR(15) NOT NULL,
  semestre VARCHAR(5) NOT NULL,
  PRIMARY KEY (carrera_id, asignatura_codigo),
  CONSTRAINT fk_ca_carrera FOREIGN KEY (carrera_id) REFERENCES carreras (id) ON DELETE CASCADE,
  CONSTRAINT fk_ca_asignatura FOREIGN KEY (asignatura_codigo) REFERENCES asignaturas (codigo) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE usuarios
  ADD CONSTRAINT fk_usuario_carrera FOREIGN KEY (carrera_id) REFERENCES carreras (id) ON DELETE SET NULL;
