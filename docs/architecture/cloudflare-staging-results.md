# Cloudflare staging — resultados de verificación

Fecha de ejecución: 2026-12-19
Repositorio: `martin44569539-art/genpilot-v2`
Rama: `feat/phase-13-runtime`
Entorno objetivo: staging únicamente

## Gate A — prerrequisito de lectura del checklist

| ID | Esperado | Actual | Evidencia | Veredicto | Responsable | Fecha |
|---|---|---|---|---|---|---|
| A-00 | Leer íntegramente `docs/architecture/cloudflare-staging-checklist.md` antes de ejecutar los checks de Gate A. | El archivo no existe en la rama indicada (y tampoco se encuentra en `main`); la API de contenidos de GitHub respondió HTTP 404 `NOT_FOUND`. | `GET contents/docs/architecture/cloudflare-staging-checklist.md?ref=feat/phase-13-runtime` → HTTP 404; repetido con `ref=main` → HTTP 404. | BLOQUEADO — no se ejecutan checks posteriores. | Agente de implementación | 2026-12-19 |

### Hallazgo bloqueante

- Código exacto: `NOT_FOUND` (HTTP 404, GitHub Contents API).
- Archivo afectado: `docs/architecture/cloudflare-staging-checklist.md`.
- Impacto: no hay criterios verificables ni secuencia autorizada para ejecutar Gate A contra staging. Por la regla de detenerse ante el primer fallo, no se realizaron llamadas de verificación al entorno Cloudflare ni se avanzó a Gate B.
- Cambios de código: ninguno.
- Producción/DNS de producción/Vercel: sin cambios.
- Secretos: no solicitados, leídos ni expuestos.

## Validación local

- `pnpm check`: NO EJECUTADO. La sesión de trabajo no dispone de un checkout/terminal del repositorio para instalar dependencias y ejecutar los scripts. No se declara como aprobado.

## Próximo paso requerido

Restaurar o agregar el checklist real en `docs/architecture/cloudflare-staging-checklist.md` en esta rama. Después, reanudar desde A-00 y ejecutar Gate A secuencialmente; Gate B debe permanecer separado y bloqueado hasta completar Gate A.


## Inventario de rutas necesarias (solo lectura)

Durante la localización del checklist se verificó además el árbol de la rama:

- `apps/web/wrangler.jsonc`: no aparece en el directorio `apps/web`; el archivo devuelve HTTP 404.
- `packages/deployments/`: no aparece en el directorio `packages`.
- `packages/runtime/`: sí existe, pero no sustituye automáticamente al paquete `deployments` ni justifica mover o reescribir código sin revisar el checklist.
- La rama `feat/phase-13-runtime` sí existe.

Estos puntos son evidencia de preparación incompleta, no checks de Gate A ni autorización para crear adaptadores. Se mantiene la detención en A-00 hasta recuperar el checklist real.


## Seguimiento solicitado: errores de inventario 1 y 2

Fecha: 2026-12-19. Responsable: GenPilot engineering agent.

| ID | Esperado | Actual | Evidencia | Veredicto | Responsable | Fecha |
|---|---|---|---|---|---|---|
| INV-01 | Existencia de `apps/web/wrangler.jsonc` para configuración de staging. | El directorio `apps/web` fue enumerado por GitHub Contents API y el archivo no figura; la lectura directa devuelve 404. | API Contents `/contents/apps/web?ref=feat/phase-13-runtime`: lista de archivos sin `wrangler.jsonc`; HTTP 404 al consultar el archivo. | ABIERTO — no se creó una configuración ficticia porque falta el checklist autoritativo y no se conocen el nombre/ID del Worker, bindings, vars, rutas y entornos que debe declarar. | GenPilot engineering agent | 2026-12-19 |
| INV-02 | Existencia de `packages/deployments/src/cloudflare.ts` y `publication.ts` para el adaptador de despliegue. | No existe `packages/deployments/` en el árbol actual. El workspace contiene otros paquetes, pero no un paquete de deployments. | API Contents `/contents/packages?ref=feat/phase-13-runtime`: no contiene `deployments`; HTTP 404 en rutas consultadas anteriormente. | ABIERTO — no se creó el paquete porque no se puede establecer el contrato real de Gate A ni las reglas de DNS/Worker domains/KV/rollback sin el checklist. | GenPilot engineering agent | 2026-12-19 |

### Comprobación Cloudflare de solo lectura

- Workers: la cuenta conectada devolvió `count: 0`.
- KV namespaces: la cuenta conectada devolvió `count: 0`.
- No se encontró un Worker o namespace KV de staging en el inventario disponible.
- No se creó ni modificó ningún recurso.
- Esto no prueba que no existan recursos en otra cuenta o cuenta/perfil Cloudflare; solo refleja la cuenta accesible por la conexión actual.

### Decisión de seguridad

No es correcto "arreglar" INV-01 e INV-02 agregando un `wrangler.jsonc` o un paquete de despliegue con valores inventados. El pedido original condiciona cambios de código a que el checklist real los exija y exige ejecutar Gate A secuencialmente. El checklist sigue ausente (BLOCKER-PRE-01), por lo que ambos cambios permanecen bloqueados hasta recuperar esa especificación.


## Actualización de inventario externo — 2026-12-19

### Cloudflare (conexiones verificadas)

- La conexión administrativa `genpilot-cloudflare-admin` figura ACTIVE y permite listar la cuenta Cloudflare `8ead3c15ad1a19b33ff927c6c637d850`.
- La consulta de zonas con esa conexión devolvió HTTP 403, error Cloudflare 9109: `Invalid access token`. Por lo tanto, no se pudo verificar ninguna zona ni dominio disponible con esa conexión.
- La conexión API-key separada `genpilot-cloudflare` pudo listar zonas correctamente, pero devolvió `total_count: 0`.
- La misma conexión devolvió `result: []` al listar Workers para la cuenta identificada; no hay Workers visibles en esa cuenta.
- El namespace KV `genpilot-staging` fue creado y luego verificado mediante listado: existe exactamente un namespace con ese título. Aún no está vinculado a un Worker.
- No se creó token adicional, zona, DNS, Worker, ruta ni custom domain. No se modificó DNS de producción.

### Supabase staging

- Proyecto existente `genpilot-staging`, ref `mqvcbbmgeuzyyzldqqkf`, estado `ACTIVE_HEALTHY`, región São Paulo.
- No se creó un proyecto duplicado.
- La activación de leaked-password protection devolvió HTTP 402 `entitlement_required`; Supabase indica que esa función requiere plan Pro o superior. No se cambió la configuración de Auth.
- El usuario de prueba no se creó: falta un correo de prueba confirmado. El registro público permanece deshabilitado.

### Estado de Gates

- Gate A: BLOQUEADO en A-00 porque el checklist autoritativo sigue ausente. No se ejecutó ningún curl de aceptación.
- Gate B: BLOQUEADO. No hay zona/dominio verificable, Worker ni URL de staging; tampoco se desplegó `genpilot-web-staging`.
- `pnpm check`: NO EJECUTADO; no se dispone de checkout/terminal de ejecución en esta sesión.
- Producción: SIN CAMBIOS. No se realizó corte ni despliegue productivo.

### Datos pendientes para continuar

1. Dominio propio que el operador autoriza usar para staging (no se debe inferir ni inventar).
2. Corregir/autorizar el acceso Cloudflare que permita consultar zonas y gestionar Workers en la cuenta correcta.
3. Restaurar el checklist autoritativo en `docs/architecture/cloudflare-staging-checklist.md` antes de Gate A.
4. Correo de prueba confirmado para crear/invitar al usuario de staging.

La existencia del KV y del proyecto Supabase no equivale a un entorno staging desplegado ni a Gates aprobados.


## Seguimiento de dominio y verificación KV — 2026-12-19

- El operador propuso `staging.tudominio.com` como nombre de staging.
- Ese valor contiene el marcador genérico `tudominio.com`; no identifica un dominio registrado/controlado confirmado. No se creó zona, DNS ni custom hostname con ese valor.
- Se volvió a consultar el inventario KV de la conexión Cloudflare disponible: se encontró exactamente un namespace, `genpilot-staging`. Esto confirma la existencia del namespace en esa cuenta/conexión; no confirma que esté vinculado a un Worker ni que pertenezca a la cuenta definitiva para el despliegue.
- No se ejecutaron llamadas curl de aceptación, no se creó Worker y no se desplegó `genpilot-web-staging`.
- Gate A continúa BLOQUEADO por ausencia del checklist autoritativo. Gate B continúa BLOQUEADO por falta de dominio real, Worker/URL de staging y configuración de despliegue.
- Producción, DNS productivo y Vercel permanecen SIN CAMBIOS.

### Próximo dato operativo
Se requiere el dominio real registrado y bajo control del operador (por ejemplo, `genpilot.app`, si efectivamente le pertenece), o autorización para usar un hostname temporal `workers.dev` si el proyecto y la política de staging lo permiten. No se asumirá titularidad de ningún dominio de ejemplo.


## Decisión de hostname temporal workers.dev — 2026-12-19

El operador autorizó usar la segunda alternativa: hostname temporal `workers.dev`, sin dominio propio ni cambios DNS.

### Comprobaciones realizadas

- Cuenta Cloudflare confirmada mediante listado de cuentas: `8ead3c15ad1a19b33ff927c6c637d850`.
- Intento de listar zonas con la conexión administrativa: HTTP 403, error 9109 `Invalid access token`. No se modificó ninguna zona.
- Consulta de `genpilot-web-staging` para workers.dev: HTTP 404, error 10007 `This Worker does not exist on your account`. El hostname aún no puede existir porque el Worker no está desplegado.
- KV `genpilot-staging`: listado confirmado con un namespace.
- No se subió código Worker ni se habilitó un hostname workers.dev todavía. Tampoco se creó un Worker vacío, porque no equivaldría a desplegar la aplicación real.
- Gate A permanece bloqueado por la ausencia de `docs/architecture/cloudflare-staging-checklist.md`.
- Gate B permanece pendiente: falta corregir el acceso de Cloudflare para las operaciones de despliegue y completar la configuración real de la aplicación/Worker.
- Producción, Vercel y DNS permanecen sin cambios.

### Siguiente paso técnico

Resolver el token de la conexión administrativa Cloudflare (el listado de cuentas funciona, pero los endpoints de zonas devuelven 9109) y recuperar el checklist autoritativo. Después se podrá desplegar el Worker real y habilitar `workers.dev`; no se debe marcar el hostname como listo antes de una respuesta satisfactoria de Cloudflare.


## Inspección adicional de Workers y compatibilidad de la aplicación — 2026-12-19

### Cuenta Workers

- El subdominio de cuenta `workers.dev` está configurado: `martin44569539`.
- Hostname previsto para el Worker, una vez desplegado y habilitado: `genpilot-web-staging.martin44569539.workers.dev`. Este hostname es una previsión derivada del nombre del script y del subdominio de cuenta; todavía NO responde como aplicación desplegada.
- El listado de Workers scripts devolvió `result: []`: no hay scripts desplegados visibles.
- No se creó un Worker de prueba ni se publicó código placeholder.

### Aplicación y adaptación requerida

- `apps/web` es una aplicación Next.js App Router (Next 16.5.1) con Server Actions, rutas API y streaming SSE.
- En la rama inspeccionada no existe `apps/web/wrangler.jsonc`, ni se encontró una configuración de OpenNext/Cloudflare o workflow de despliegue Workers.
- `packages/runtime` es el runtime de ejecución de aplicaciones/agentes de GenPilot; no es un adaptador de hosting Next.js para Cloudflare Workers.
- `next.config.ts` configura Server Actions y `SERVER_ACTIONS_ALLOWED_ORIGINS`; para el hostname staging deberá definirse y verificarse el origen permitido sin debilitar la validación de producción.
- Antes de desplegar hay que seleccionar e integrar un adaptador compatible con la versión concreta de Next.js, configurar bindings/variables del entorno staging y comprobar compatibilidad de rutas, Server Actions, SSE, adjuntos y runtime.
- No se instaló dependencia ni se modificó código: faltan el checklist autoritativo y la validación del camino de despliegue, por lo que no se presume compatibilidad.

### Estado actualizado

- Workers.dev de cuenta: DISPONIBLE (`martin44569539`).
- Worker de aplicación: NO DESPLEGADO.
- URL final: PENDIENTE de despliegue y prueba HTTP.
- Gate A: BLOQUEADO en A-00 por checklist ausente.
- Gate B: BLOQUEADO por falta de adaptador/configuración de despliegue y Worker real.
- Acceso a zonas: sigue devolviendo HTTP 403 / 9109 en la conexión administrativa; no es necesario para un hostname workers.dev, pero sigue impidiendo comprobar zonas y cualquier operación que las requiera.
- Producción/Vercel/DNS: SIN CAMBIOS.


## Evaluación de adaptador Next.js → Cloudflare — 2026-12-19

### Resultado de investigación técnica

- Se inspeccionó el monorepo y la app `apps/web`: Next.js `16.5.1`, React `19.3.1`, pnpm `9.15.4`.
- La aplicación usa App Router, Server Actions, Route Handlers, streaming SSE y adjuntos multipart de hasta 25 MiB.
- `apps/web/proxy.ts` no es decorativo: renueva cookies de Supabase Auth y aplica la política de navegación. No se puede quitar ni reemplazar por una página estática para conseguir un deploy.
- El adaptador `@opennextjs/cloudflare` versión `1.21.2` declara soporte para Next.js 16. Su documentación incluye Server Actions y response streaming. El soporte de Node middleware/Next 16 `proxy.ts` existe desde la línea 1.20.3 y se mantiene como experimental.
- La documentación de Cloudflare recomienda vinext como ruta por defecto para apps nuevas, pero para este proyecto existente se prioriza probar OpenNext primero para conservar la aplicación Next.js y sus APIs, sin una migración de framework beta.
- La configuración OpenNext/Workers deberá vivir en el workspace de la aplicación y conservar el monorepo pnpm; no se debe instalar ni ejecutar comandos npm/yarn.
- Se verificó que la versión actual de la app no incluye OpenNext, Wrangler, `wrangler.jsonc` ni `open-next.config.ts`.

### Decisión técnica provisional

Probar OpenNext en una rama aislada y sólo en staging, fijando versiones compatibles y habilitando `nodejs_compat`. Mantener intacto el despliegue Vercel existente. El primer criterio de aceptación será que el build OpenNext compile la app real con `proxy.ts`; después se probarán login/cookies, Server Actions, SSE y adjuntos en un Worker de staging.

### No ejecutado todavía

- No se modificó `package.json` ni `pnpm-lock.yaml`.
- No se instaló el adaptador ni Wrangler.
- No se ejecutó `pnpm check` ni build OpenNext.
- No se creó ni desplegó el Worker.
- No se cargaron variables, claves o credenciales.
- No se ejecutaron Gate A/B ni curl contra un endpoint de staging.
- No se cambió producción, Vercel ni DNS.

### Bloqueos siguientes

1. El checklist autoritativo Gate A sigue ausente de la rama inspeccionada.
2. La integración del adaptador requiere modificar dependencias y lockfile y ejecutar build/tests reales; no se debe marcar como lista basándose sólo en documentación.
3. Para desplegar, hace falta resolver el acceso API de Cloudflare para subir el Worker y establecer los secretos/bindings de staging.
4. El proyecto Supabase staging ya existe, pero hay que conectar sus valores públicos y secretos server-side al entorno staging, nunca a producción.


## Inicio de implementación aislada — 2026-12-19

- Se creó la rama `feat/cloudflare-staging-opennext` desde `feat/phase-13-runtime`; no modifica la rama base ni producción.
- Se revalidó el inventario: Cloudflare muestra cero Workers y un KV `genpilot-staging`; Supabase `genpilot-staging` continúa `ACTIVE_HEALTHY`.
- Se inspeccionaron los workflows existentes: sólo build/lint/test/typecheck; no hay workflow de deploy Cloudflare ni workflow de instalación/generación de lockfile para OpenNext.
- No se incorporó todavía `@opennextjs/cloudflare` ni Wrangler. La herramienta GitHub disponible permite commits de archivos pero no ejecutar pnpm/Node ni regenerar y validar `pnpm-lock.yaml`. Modificar a mano el manifiesto sin regenerar el lockfile dejaría el monorepo en estado inconsistente y fallaría con instalaciones frozen.
- Por seguridad, no se agregó una acción que instale dependencias sin lockfile, no se introdujo un workflow que escriba commits automáticamente y no se hizo deploy sin build reproducible.
- Próximo requisito para implementar correctamente: disponer de un runner de CI que pueda ejecutar pnpm 9.15.4 y generar el lockfile, o habilitar una ejecución de terminal/checkout autenticada. Una vez generado, se podrá validar build, tests y publicar únicamente en staging.
- Estado: rama aislada CREADA; cambios funcionales OpenNext NO aplicados; build NO ejecutado; Gate A/B NO ejecutados; producción SIN CAMBIOS.


## Primera ejecución real del build OpenNext — 2026-12-19

- GitHub Actions run `50547370393` terminó en FAILURE.
- Pasos correctos: checkout de rama aislada, instalación pnpm 9.15.4/Node 22, resolución de dependencias y comprobación de instalación reproducible con `pnpm install --frozen-lockfile`.
- El workflow se detuvo en `pnpm format:check`: Prettier señaló `apps/web/wrangler.jsonc` y este informe.
- El build OpenNext fue omitido por la condición fail-fast. No hay todavía resultado de compilación de la app.
- La instalación reveló peers incompatibles: OpenNext 1.21.2 requiere Next `>=16.5.2` y Wrangler `^4.160.1`; el repo tenía Next 16.5.1 y el workflow había solicitado Wrangler 4.56.0.
- Se ajustó el workflow en commit `d862f99c5d1e8fb5b1fc53e3b2308669be5ab0d8` para usar Next 16.5.2, Wrangler 4.176.0 y normalizar Prettier en los dos archivos antes del check.
- La corrección está guardada, pero aún no tiene una ejecución confirmada de Actions. No se declara corregida hasta revisar su resultado.
- No se desplegó Worker ni se ejecutaron pruebas HTTP. Gate A/B continúan pendientes; producción sigue sin cambios.


## Segunda ejecución CI y revisión de compatibilidad de proxy — 2026-12-19

- El commit `d862f99c5d1e8fb5b1fc53e3b2308669be5ab0d8` disparó una nueva ejecución de GitHub Actions: run `50547555585` (run number 4).
- Al consultar su estado, checkout, pnpm, Node 22, resolución de dependencias, instalación frozen y normalización Prettier estaban correctos. El job seguía ejecutando `Check formatting, types and tests`; el paso OpenNext build todavía no había comenzado. Resultado final aún no disponible en esta revisión.
- La ejecución no se disparó con el commit posterior de documentación porque el workflow limita los eventos push a rutas de aplicación, paquetes, lockfile/workspace y el propio workflow.
- Revisión de la documentación oficial actual de Cloudflare/OpenNext: Node.js middleware (el nuevo `proxy.ts` de Next 16) figura como NO soportado en el adaptador, mientras que middleware Edge sí está soportado. La documentación OpenNext enumera `proxy.ts` como experimental, pero la matriz oficial de Cloudflare advierte que Node middleware no está soportado. No se debe afirmar que el `proxy.ts` actual funciona en producción Cloudflare.
- Se inspeccionó `apps/web/proxy.ts`: realiza renovación de cookies Supabase Auth y decide navegación con `@genpilot/security`; un reemplazo incorrecto podría dejar rutas privadas abiertas o romper sesiones. No se modificó.
- La salida segura es esperar el resultado del run actual. Si el build falla por Node middleware, probar una conversión aislada a Edge Middleware en esta rama sólo después de comprobar que todas las dependencias usadas en `proxy.ts` son compatibles con Edge y que los tests de seguridad cubren allow/deny/redirect y refresh cookies. Si no puede preservarse el comportamiento, detener la migración y mantener Vercel.
- No se hizo deploy, no se ejecutó Gate A/B, no se tocaron variables/secrets de producción ni el proyecto productivo.


## Build OpenNext completado y persistencia de dependencias — 2026-12-19

### Evidencia confirmada

- GitHub Actions run 50547555585 finalizó SUCCESS.
- pnpm format:check, pnpm typecheck y pnpm test finalizaron correctamente.
- Vitest: 32 archivos y 247 tests aprobados.
- OpenNext compiló Next.js 16.5.2 con @opennextjs/cloudflare 1.21.2, generó el worker.js dentro de .open-next y completó el bundle.
- La salida de build reportó rutas API/App Router, incluyendo /api/v1/attachments, /api/v1/health y endpoints de conversaciones.
- Se advirtió explícitamente: soporte de Node.js middleware en Cloudflare es experimental y no está mantenido oficialmente por OpenNext. El build exitoso NO prueba aún que proxy.ts funcione correctamente en runtime Workers.
- Artefacto de build guardado por Actions por 14 días: genpilot-cloudflare-staging-build-50547555585 (incluye pnpm-lock.yaml y salida .open-next). El workflow informó upload correcto.

### Correcciones de repositorio

- Se cambió apps/web/package.json para fijar Next.js 16.5.2, alineado con los peer requirements del adaptador.
- Se modificó el workflow para generar y verificar el lockfile con pnpm; después se ajustó para persistir el lockfile generado en la rama aislada con GitHub Actions.
- Workflow actualizado en commit 4853c49a25c4bd8d2e3820076f13eb0eaa664c42.
- Ejecución de validación de manifest en curso: 50547933298; nueva ejecución del workflow actualizado: 50547968916 (pendiente al momento de registrar).

### No desplegado / no probado

- No se ha ejecutado wrangler deploy; no existe Worker de aplicación desplegado.
- No se ha asociado KV binding genpilot-staging al Worker.
- No se han configurado secretos reales de Supabase staging ni Cloudflare en Actions/Worker.
- No se ha verificado login real, refresh cookies/proxy en workerd, Server Actions, SSE ni upload de adjuntos en URL pública.
- Gate A sigue bloqueado por checklist autoritativo ausente. Gate B todavía pendiente de runtime integration y pruebas.
- Producción/Vercel/DNS permanecen sin cambios.


## Seguimiento de CI y corrección de persistencia del lockfile — 2026-12-19

### Revalidación de la ejecución de build
- Se consultaron los jobs y artefactos del run `50547555585`: job `build` finalizó `SUCCESS`; todos los pasos, incluidos format/typecheck/tests y OpenNext build, finalizaron correctamente.
- El artefacto `genpilot-cloudflare-staging-build-50547555585` existe, no está expirado y contiene el bundle de build y lockfile. Su retención informada es hasta 2027-01-02.
- La afirmación anterior de build aprobado queda respaldada por esta consulta de GitHub Actions.

### Ejecuciones posteriores y fallo de persistencia
- Run `50547933298`: cancelado durante la resolución/persistencia del lockfile; los pasos siguientes quedaron omitidos.
- Run `50547968916`: instalación normal y frozen-lockfile finalizaron correctamente, pero falló el paso que intentaba hacer `git push` del lockfile generado. Git rechazó el push como `fetch first` porque la rama remota tenía commits que el checkout del runner no incorporaba.
- El artefacto `genpilot-cloudflare-staging-build-50547968916` fue subido, pero este run NO ejecutó formato, typecheck, tests ni OpenNext build después del fallo del push. No debe contarse como build exitoso.

### Corrección aplicada
- En commit `765ecaf3001c199afb71b734f8a370d29f7168db`, en la rama `feat/cloudflare-staging-opennext`, se eliminó la escritura/push automático del lockfile desde CI y se redujeron permisos del workflow a `contents: read`. Esto evita que un runner compita con commits de la rama y evita permisos de escritura innecesarios.
- Se debe volver a ejecutar el workflow y comprobar todos los pasos desde instalación frozen hasta build antes de dar por estabilizado el pipeline.
- La consulta de Workers sigue devolviendo cero scripts y la de KV devuelve un namespace `genpilot-staging`. El KV no está vinculado a ningún Worker.
- No se ejecutó despliegue ni curl de staging. Gate A sigue bloqueado por falta del checklist autoritativo; Gate B no iniciado. No se modificó producción, Vercel ni DNS.


## CI corregido — ejecución #7 — 2026-12-19

- Run GitHub Actions: `50548239313` (evento push, commit `765ecaf3001c199afb71b734f8a370d29f7168db`).
- Resultado del job `build`: `SUCCESS`.
- Pasos completados correctamente: checkout, pnpm 9.15.4, Node 22, resolución de lockfile, instalación frozen, Prettier, typecheck, tests, OpenNext Cloudflare build y subida de artefacto.
- Artefacto: `genpilot-cloudflare-staging-build-50548239313`, tamaño 64,650 bytes, SHA-256 `8e173cbaa623ee0926d70ab1923b09ca6f07a4ff8ab00892c785181c1641a161`, disponible hasta 2027-01-02.
- Cloudflare continúa mostrando cero Workers y un namespace KV `genpilot-staging`.
- La compilación usa valores placeholder para las variables públicas de Supabase; esto acredita compilación, no conexión ni autenticación runtime.
- No se ejecutó despliegue, no existe todavía URL workers.dev verificada y no se han probado login, Server Actions, SSE, adjuntos ni rollback.
- Gate A continúa sin poder ejecutarse por ausencia del checklist autoritativo y del endpoint de staging; Gate B pendiente.
- Sin cambios en producción, Vercel ni DNS.


## Actual staging evidence — 2026-12-20 (supersedes earlier historical status)

The earlier entries in this file describe the state before the OpenNext branch was integrated. They are retained as historical audit notes and must not be read as the current deployment status.

### Repository and CI evidence

- Readiness branch: `fix/phase-11-14-production-readiness`.
- Readiness branch HEAD at this update: `01a6f8e25bf31252ad1036cd141ad8a88539fab3`.
- `main` remains at `5b49114f32d45e227f8c48445261dbca3dd3e59c`; no merge or production cutover was performed.
- Cloudflare staging build run [50625286311](https://github.com/martin44569539-art/genpilot-v2/actions/runs/50625286311): SUCCESS. Formatting, lint, typecheck, test suite and OpenNext build all passed.
- Cloudflare staging deploy run [50625183855](https://github.com/martin44569539-art/genpilot-v2/actions/runs/50625183855): SUCCESS. Wrangler deployed Worker `genpilot-web-staging`.
- Deployed Worker version reported by Wrangler: `7871d4c9-9c50-4379-a55c-a45bc9a8b20e`.
- Deployment run used commit `9b9475f1187b38582918766d8ce78d81050fa178`. The later HEAD update `01a6f8e` changed CI formatting configuration only; it did not change application runtime code.
- Build output warns that Node.js middleware support in Cloudflare is experimental. Treat this as a compatibility risk requiring authenticated browser tests, not as a clean bill of health.

### Live read-only HTTP smoke checks

Performed against `https://genpilot-web-staging.martin44569539.workers.dev`:

- `GET /api/v1/health`: HTTP success; response `{"data":{"status":"ok","service":"genpilot-web"}}`.
- `GET /login`: HTTP success; private operator login page rendered.
- `GET /chat` without a session: login required, as expected for a protected route.
- `GET /api/v1/me` without a session: HTTP 401, as expected for a protected endpoint.

These checks prove the deployed Worker serves the health and login routes and rejects unauthenticated access. They do NOT prove authenticated login, conversation persistence, streaming, attachments, builder, agents, MCP or rollback.

### Current gate status

- Gate A: build/deploy and public HTTP smoke checks have evidence. The remaining checks should be repeated and recorded against the current deployed version using the checklist.
- Gate B: NOT PASSED — no authenticated browser session or full user-flow evidence has been recorded.
- Gate C: BLOCKED — runtime still contains in-memory state and Node child-process assumptions; MCP and agent execution need production-grade adapters and authorization.
- Gate D: NOT RUN — no rollback rehearsal evidence.
- Production/Vercel: unchanged; no cutover.

### Supabase Storage follow-up — 2026-12-20

- Read-only inventory of staging buckets found `artifacts` (private, 50 MiB) and `library` (private, 10 MiB), but the `attachments` bucket was absent even though migration 13 declares it.
- Restored only the missing staging bucket using migration `restore_attachments_storage_bucket`: private bucket `attachments`, 25 MiB limit, unrestricted MIME list matching the repository migration.
- Re-queried Supabase and confirmed all three private buckets now exist with the expected size limits.
- Confirmed all four workspace-scoped Storage object policies exist (SELECT, INSERT, UPDATE, DELETE). No files or user data were modified.
- Migration history now includes `restore_attachments_storage_bucket` after migration 16.
