# Evidencias

| ID | Evidencia | Resultado |
|---|---|---|
| RNF-REN-01 | `artillery.json` (`perf/catalogo.yml`, 30 usuarios/s durante 60 s, 2 carreras, equipo local de desarrollo con Windows y MySQL 8 en Docker, 08-12-2026) | 3600 peticiones, 0 errores, p95 = 5 ms, p99 = 6 ms (umbral: p95 ≤ 1,5 s) |
| Suite automatizada | `npm test` en local, 08-12-2026 | 23 suites y 87 pruebas en verde |

Repita las mediciones sobre la versión etiquetada y el entorno de la demo antes de citarlas en la defensa.
