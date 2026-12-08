# ADR-02 · Integración con SIBIB mediante adaptador conmutable

**Estado:** aceptado. El modo en uso es `SIBIB_MODE=mock`, porque SIBIB no tiene una API pública (SPIKE-02).

## Contexto (DA-04, DA-05)

Se pide mostrar la disponibilidad real de ejemplares, pero el acceso, el formato y la estabilidad de SIBIB no están garantizados.

## Alternativas

1. Llamar a SIBIB directamente desde el servicio de catálogo.
2. Leer el catálogo web de SIBIB (scraping).
3. Usar un adaptador conmutable (`mock | real`) con timeout, caché y fallback.

## Decisión

Se elige la alternativa 3. La 1 acopla la búsqueda a un servicio externo. La 2 se descarta salvo autorización escrita de la biblioteca: viola condiciones de uso, carga el servicio y se rompe ante cambios de la página.

## Implementación

- Contrato del adaptador: `consultar(isbn) → { registrado, total, disponibles }`. Lanza un error si falla.
- `MockAdapter` usa `src/adapters/biblioteca/fixtures/sibib-mock.json` y puede forzar `error` o `timeout`.
- `SibibAdapter` llama a `GET {SIBIB_BASE_URL}/disponibilidad?isbn=…` con un `AbortController`.
- `services/disponibilidad.js` hace un solo intento, corta a los 3 s y usa una caché de 60 s. Responde `verificada | sin_registro | no_verificada` con el `origen` (`simulado | sibib`).
- La disponibilidad se consulta solo al abrir la ficha, nunca en la lista.

## Consecuencias

La búsqueda nunca depende de SIBIB. El modo real se activa por configuración, sin cambiar el código del catálogo. Hay que mantener fixtures realistas para el mock.

## Condición de revisión

Se revisará si SIBIB publica un contrato estable, si cambian las condiciones de acceso o si el p95 real supera 3 s de forma sostenida.
