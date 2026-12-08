# Arquitectura vigente de UCM Reads

Se documenta la arquitectura **real** del código (OBS2-03): un monolito Node.js/Express con MySQL que sirve también la interfaz web. No se migró a SPA ni a PostgreSQL, porque ningún driver lo exige.

```
Navegador ──HTTP──▶ Express (server.js → src/app.js)
                     ├─ public/            interfaz HTML + JS (sin innerHTML)
                     ├─ middleware/        cabeceras seguras, solo JSON (415), errores genéricos
                     ├─ routes/api.js      validación de entradas, sesión y rol
                     ├─ services/          disponibilidad (timeout 3 s, caché, fallback), sesiones
                     ├─ repositories/      SQL parametrizado ──▶ MySQL 8
                     └─ adapters/biblioteca MockAdapter | SibibAdapter  (SIBIB_MODE)
```

## Capas

| Capa | Responsabilidad | Archivos |
|---|---|---|
| Rutas | Contrato HTTP, validación (400), autorización (401/403) | `src/routes/api.js` |
| Servicios | Reglas: disponibilidad con fallback, sesiones con expiración | `src/services/*.js` |
| Repositorios | Acceso a datos, solo columnas explícitas y parámetros `?` | `src/repositories/*.js` |
| Adaptadores | Integración externa conmutable (ADR-02) | `src/adapters/biblioteca/*.js` |

`crearApp({ pool, adaptador, ... })` recibe sus dependencias. Así las pruebas pueden forzar un adaptador que falla (AC-04, AC-06) o una base caída (DEF-10).

## Modelo de datos

```
carreras 1─N carrera_asignatura N─1 asignaturas 1─N lecturas_ramo N─1 libros
                (semestre)                            │  N─1 usuarios (profesor)
usuarios N─1 carreras                                 └─ 1─N votaciones N─1 usuarios (estudiante)
```

- Una asignatura compartida existe una sola vez y se relaciona con varias carreras (AC-08). El semestre está en la relación.
- `votaciones` tiene la restricción `UNIQUE (lectura_id, usuario_id)`: un voto por estudiante y lectura.
- `usuarios.contrasenia_hash` guarda un hash bcrypt (costo 10).
- `libros` no tiene columnas de enlace ni de archivo (ADR-01).

## Decisiones

- [ADR-01](adr/ADR-01-catalogo-sin-descargas.md): catálogo descriptivo sin descargas.
- [ADR-02](adr/ADR-02-adaptador-sibib.md): integración con SIBIB mediante un adaptador conmutable.
- [SPIKE-02](spikes/SPIKE-02.md): acceso a SIBIB real.

## Atributos de calidad

| ID | Mecanismo | Verificación |
|---|---|---|
| RNF-REN-01 | Paginación obligatoria (máx. 50) e índices (migración 004) | `perf/catalogo.yml` |
| RNF-CON-01 | Un intento, timeout de 3 s, caché de 60 s y respuesta `no_verificada` | `tests/unit/disponibilidad.test.js`, AC-04/AC-06 |
| RNF-SEG-01 | `soloJson` → 415 | `tests/security/AC-12_binarios.test.js` |
| RNF-SEG-02 | Columnas explícitas y bcrypt | `tests/security/login.test.js` |

## Límites

Las sesiones viven en memoria (una sola instancia). La disponibilidad es simulada y no hay SSO.
