# SPIKE-02 · Disponibilidad real desde SIBIB

| Campo | Contenido |
|---|---|
| Pregunta | ¿Se puede obtener la disponibilidad real de ejemplares por ISBN desde SIBIB, de forma autorizada, estable y en menos de 3 s? |
| Límite | 6 horas. Responsables: Cristian Canales y Gonzalo Arancibia. Fecha límite: 09-11. |
| Alternativas | A) API o servicio oficial con autorización de la Dirección de Bibliotecas. B) Sin acceso autorizado: continuar con el mock. |
| Escenarios | 10 ISBN reales del seed, un ISBN inexistente y una caída simulada. |
| Resultado | Acceso no obtenido. SIBIB (SirsiDynix Enterprise) no ofrece una API pública. |
| Decisión | PBI-05 se posterga. La demo usa `SIBIB_MODE=mock` y H-03 queda no validada. |

## Evidencia por adjuntar

<!-- Completar con la evidencia real del equipo; no inventar. -->
- Solicitud enviada a biblioteca (fecha, destinatario):
- Respuesta recibida:
- Tiempos medidos o motivo por el que no se midieron:

## Qué queda listo para retomar

`SibibAdapter` implementa el contrato esperado. Para activarlo: `SIBIB_MODE=real` y `SIBIB_BASE_URL=<servicio autorizado>`. El fallback ya está cubierto por AC-04 y AC-06.
