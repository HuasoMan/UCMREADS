-- 002 · Campos de la ficha del libro (PBI-02). El ISBN es la llave para consultar disponibilidad (ADR-02).

ALTER TABLE libros
  ADD COLUMN isbn VARCHAR(13) NULL AFTER autor,
  ADD COLUMN editorial VARCHAR(120) NULL AFTER isbn,
  ADD COLUMN edicion VARCHAR(20) NULL AFTER editorial,
  ADD COLUMN anio SMALLINT NULL AFTER edicion,
  ADD KEY idx_libros_isbn (isbn);
