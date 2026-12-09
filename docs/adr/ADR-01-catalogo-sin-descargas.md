# ADR-01 · Catálogo descriptivo sin descargas

**Estado:** vigente (reforzado en el Incremento 2 con DEF-01).

## Contexto

UCM Reads centraliza qué bibliografía usa cada asignatura. Alojar archivos o enlazar copias digitales expone a la universidad a infracciones de derechos de autor.

## Decisión

El sistema solo describe las lecturas (título, autor, ISBN, editorial, edición, año, docente y tipo) y remite a la biblioteca. No se suben archivos ni se guardan URLs de descarga.

## Consecuencias

- Se eliminó la columna `enlace_descarga`, el campo del formulario docente y el botón “Descargar” del Inc. 1.
- La API solo acepta `application/json` y rechaza multipart o binarios con 415 (AC-12).
- `tests/legal/no-download.test.js` falla si reaparece un enlace de descarga.

## Condición de revisión

Se revisará si la Dirección de Bibliotecas formaliza un repositorio digital con licencias que permitan enlazar recursos.
