# UCM Reads

Catálogo de la bibliografía de las asignaturas de la UCM, por carrera, semestre, asignatura y docente. El estudiante encuentra la lectura y abre la ficha del libro (ISBN, editorial, edición, año, docente y si es obligatoria o complementaria) con la disponibilidad en biblioteca. El docente publica y retira lecturas. El estudiante califica las lecturas de su carrera.

> **Alcance (ADR-01).** UCM Reads es un catálogo descriptivo: no aloja ni enlaza archivos para su descarga.
> La disponibilidad se obtiene de un **adaptador simulado de SIBIB**, porque SIBIB no ofrece una API pública (SPIKE-02). Cada ficha indica el origen del dato.

Carreras incorporadas: Ingeniería Civil Informática e Ingeniería Civil Electrónica. Inglés I–III, Introducción a la Fe y Ética Cristiana son asignaturas compartidas.

## Requisitos

| Herramienta | Versión |
|---|---|
| Docker Desktop (o Docker Engine + Compose v2) | reciente |
| Node.js (solo para desarrollo y pruebas sin Docker) | 20 LTS (`.nvmrc`) |
| MySQL (lo provee Docker) | 8.0 |

## Instalación rápida con Docker (recomendada)

```bash
git clone https://github.com/HuasoMan/ucmreads.git
cd ucmreads
cp .env.example .env          # en Windows PowerShell: Copy-Item .env.example .env
# edite .env: DB_PASSWORD, DB_ROOT_PASSWORD y SEED_DEMO_PASSWORD con valores de prueba
docker compose up -d --build
docker compose ps             # app y db deben quedar "healthy"
```

Abra <http://localhost:3000>. Al iniciar, el contenedor `app` aplica las migraciones y carga el seed. Ambos pasos son idempotentes.

Comprobación rápida:

```bash
curl http://localhost:3000/api/health                 # {"status":"ok","db":"up",...}
curl "http://localhost:3000/api/v1/libros?q=Clean%20Code"
```

## Desarrollo local (Node en el equipo, MySQL en Docker)

```bash
npm ci
cp .env.example .env                 # DB_HOST=localhost, DB_PORT=3307
docker compose up -d db              # solo la base de datos
npm run setup                        # migraciones + seed
npm run dev                          # http://localhost:3000 (se reinicia al guardar)
```

Si el puerto 3000 está ocupado, cambie `PORT` en `.env`.

## Cuentas de demostración

Todas usan la contraseña definida en `SEED_DEMO_PASSWORD` dentro de `.env`. Los datos son ficticios.

| Perfil | Correo |
|---|---|
| Docente (Informática) | `jerman.espindola@docentes.ucmreads.test` |
| Docente (Electrónica) | `docente.electronica@docentes.ucmreads.test` |
| Estudiante Informática | `estudiante.informatica@ucmreads.test` |
| Estudiante Electrónica | `estudiante.electronica@ucmreads.test` |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm start` | Inicia el servidor (API + interfaz). |
| `npm run setup` | `db:migrate` + `db:seed`. |
| `npm test` | Suite completa con Jest + Supertest. Usa la base aislada `ucmreads_test`. |
| `npm run test:regression` | Solo la regresión REG-01 a REG-06. |
| `npm run lint` | ESLint. |
| `npm run perf` | Prueba de carga RNF-REN-01 con Artillery (servidor en ejecución). |

Las pruebas necesitan MySQL en marcha (`docker compose up -d db`). Al crear el volumen por primera vez, `db/docker-init/01-base-pruebas.sql` crea la base `ucmreads_test`.

## Variables de entorno

Ver `.env.example`. Las principales:

| Variable | Uso |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a MySQL (en Railway también se aceptan `MYSQLHOST`, `MYSQLUSER`, etc.). |
| `SEED_DEMO_PASSWORD` | Contraseña de las cuentas demo (mínimo 8 caracteres). |
| `SIBIB_MODE` | `mock` (por defecto) o `real` (requiere `SIBIB_BASE_URL`). |
| `SIBIB_MOCK_FALLA` | `error` o `timeout`: fuerza la falla del adaptador para demostrar el fallback (F-06). |
| `PORT` | Puerto HTTP (3000). |

`.env` está en `.gitignore`: nunca se sube al repositorio.

## API

El contrato completo está en [`docs/openapi.yaml`](docs/openapi.yaml). Resumen (prefijo `/api/v1`; `/api` es un alias):

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/health` | público |
| POST | `/login`, `/logout` | público / con sesión |
| GET | `/carreras`, `/asignaturas?carreraId=` | público |
| GET | `/libros?carreraId&semestre&asignatura&profesor&q&page&pageSize` | público |
| GET | `/libros/:id` (ficha + disponibilidad) | público |
| POST / DELETE | `/lecturas`, `/lecturas/:id` | rol profesor |
| POST | `/votos` | rol estudiante (solo lecturas de su carrera) |

## Estructura

```
server.js                 punto de entrada
src/app.js                composición de la app (inyección de dependencias)
src/routes/               rutas HTTP y validación de entradas
src/services/             disponibilidad (timeout, caché, fallback), sesiones, validación
src/repositories/         consultas SQL parametrizadas
src/adapters/biblioteca/  MockAdapter y SibibAdapter (ADR-02)
src/db/                   pool, migraciones y seed
db/migrations/            esquema versionado (001–004)
db/seed/data.json         datos ficticios de demostración
public/                   interfaz web (HTML + JS sin innerHTML)
tests/                    unit, acceptance (AC-*), security, legal, regression (REG-*)
perf/catalogo.yml         escenario de Artillery
docs/                     arquitectura, OpenAPI, ADR, spike, usabilidad, evidencias
```

## Solución de problemas

| Síntoma | Acción |
|---|---|
| `/api/health` responde `db: "down"` | `docker compose ps`; `docker compose restart db`; revise `DB_*` en `.env`. |
| La ficha muestra “Disponibilidad no verificada” | El adaptador falló o tardó más de 3 s; revise `SIBIB_MOCK_FALLA` y los logs. |
| `Defina SEED_DEMO_PASSWORD` | Complete la variable en `.env` (mínimo 8 caracteres). |
| Datos de demostración inconsistentes | `docker compose down -v && docker compose up -d --build` (borra solo datos ficticios). |
| Error `caching_sha2_password` al conectar | Use el MySQL de `compose.yaml`, que ya viene configurado con `mysql_native_password`. |

## Limitaciones conocidas

- La disponibilidad es simulada; no hay conexión real con SIBIB (PBI-05 postergado).
- Las sesiones viven en memoria: al reiniciar el servidor hay que volver a iniciar sesión.
- Sin SSO institucional; los roles se asignan en el seed.
- Los metadatos bibliográficos del seed (ISBN, editorial, edición, año) son referenciales y están incompletos. Hay que verificarlos con biblioteca antes de cualquier uso real.
