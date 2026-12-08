-- 004 · Índices para la búsqueda paginada (PBI-06, RNF-REN-01, DA-07).

ALTER TABLE carrera_asignatura
  ADD KEY idx_ca_asignatura_semestre (asignatura_codigo, carrera_id, semestre);

ALTER TABLE lecturas_ramo
  ADD KEY idx_lecturas_asignatura_libro (asignatura_codigo, libro_id);

ALTER TABLE libros
  ADD KEY idx_libros_titulo (titulo);
