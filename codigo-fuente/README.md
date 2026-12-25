# Código fuente: suite de pruebas y prototipo local

Esta carpeta contiene todo lo necesario para ejecutar contra el **prototipo local** del SGSI las pruebas de humo, de regresión y E2E, las pruebas de API y las pruebas unitarias, y para medir si la suite detecta defectos (sección 4.1). No requiere acceso al sistema real ni credenciales reales.

## 1. Requisitos

| Requisito | Cómo comprobarlo |
|---|---|
| Node.js 22 o superior (incluye npm) | `node --version` |
| Google Chrome instalado | Abrir Chrome una vez |
| Conexión a internet | Solo para `npm install` |

## 2. Instalación

Desde la raíz del repositorio:

```bash
cd codigo-fuente
npm install
```

Todos los comandos siguientes se ejecutan **dentro de `codigo-fuente/`**. Si aparece `MODULE_NOT_FOUND`, la terminal está en otra carpeta.

## 3. Ejecutar las pruebas de humo (36 pruebas)

```bash
npm run mock:smoke
```

Este único comando levanta el prototipo en `http://localhost:4173/esgsi/`, ejecuta las pruebas `@smoke` con Playwright y apaga el prototipo al terminar. Usa credenciales ficticias definidas en el propio ejecutor.

**Resultado esperado:** la última línea indica `36 passed`.

Cada corrida **genera** el reporte HTML en `playwright-report-mock/` y **reemplaza** el de la corrida anterior (por ejemplo, `mock:all` sobrescribe el de `mock:smoke`). Para **abrirlo**:

```bash
npm run mock:report
```

`mock:report` no genera nada: solo publica el último reporte en `http://localhost:9323` y deja la terminal ocupada hasta que se cierre con `Ctrl + C`.

### 3.1 Pruebas de regresión y E2E sobre el prototipo

```bash
npm run mock:regression   # 25 pruebas @regression (inventario de activos, riesgos, planificación, SoA, flujo documental)
npm run mock:e2e          # 2 pruebas @e2e (recorridos: cadena de riesgos y cadena de KPIs hasta el dashboard)
npm run mock:all          # humo + regresión + E2E (63 pruebas)
```

**Resultado esperado de `mock:all`:** `63 passed`. Ejecución sobre el prototipo; no es evidencia del SGSI real.

### 3.2 Trazabilidad con el backlog

Cada prueba está escrita como un criterio de aceptación de alto nivel («Dado…, cuando…, entonces…», el mismo formato de los requerimientos de EA1) y lleva la etiqueta de la historia de usuario que valida. Para ejecutar solo una historia: `npm run mock:story -- --tag=US-001`.

| Historia | Requerimiento | Pruebas del prototipo | Qué verifican (desde la perspectiva de la persona usuaria) | Archivo |
|---|---|---|---|---|
| US-001 Gestionar activos | RF-001 | 9 | Ver, buscar, filtrar, ordenar y agregar activos; ver los dados de baja | `tests/regression/assets.spec.ts` |
| US-002 Evaluar riesgos | RF-002 | 5 | Acceder a los módulos de riesgos, ver la matriz y recorrer la cadena activos → amenazas → matriz → tratamiento | `tests/regression/risks-full.spec.ts`, `tests/e2e/risk-chain.spec.ts` |
| US-003 Roles y control de acceso | RF-003 | 6 | Acceso de 4 pasos con segundo factor, rechazo de credenciales o códigos inválidos, selección de empresa y reutilización de sesión | `tests/smoke/login.spec.ts` |
| US-006 Versionado de documentos | RF-006 | 7 | Bandeja del aprobador, mis documentos, documentos vigentes (todos «Publicado») y secciones del flujo | `tests/regression/approval-flow.spec.ts` |
| US-008 Catálogo de controles | RF-008 | 2 | Catálogo de controles del Anexo A en la SoA y vínculo entre riesgos y controles | `tests/regression/risks-full.spec.ts` |
| US-009 Validar API REST | RF-009 | 10 solicitudes, 21 aserciones | Contrato de la API (códigos HTTP, token, estructura) con Newman: `npm run mock:api` | `postman/` |
| US-010 Suite de regresión | RF-010 | 34 | Dashboard, Gobierno, Wizard, Contexto y Alcance, Planificación y recorrido de KPIs hasta el dashboard | `tests/smoke/`, `tests/regression/risks-full.spec.ts`, `tests/e2e/risk-chain.spec.ts` |

Las historias US-004 (historial y trazabilidad), US-005 (incidentes) y US-007 (reportes PDF) se implementaron y se ejecutan en el ambiente de la empresa; su detalle no se publica por confidencialidad y el prototipo no las reproduce.

### 3.1.1 Usar el prototipo a mano (demostración o sesión con usuario)

```bash
npm run mock:demo
```

Levanta el prototipo en `http://localhost:4173/esgsi/` y muestra en la terminal las credenciales ficticias y el código 2FA vigente, que cambia cada 30 segundos.

### 3.2 Pruebas unitarias (no necesitan el prototipo)

```bash
npm run test:unit            # 43 pruebas con node:test y tsx
npm run test:unit:coverage   # con informe de cobertura
```

Cubren la lógica pura de los helpers del framework en cinco archivos: `totp.test.ts` (9), `testData.test.ts` (4), `incidentTestData.test.ts` (12: datos de incidentes, valores límite y roles), `soaTestData.test.ts` (10) y `defectMatrix.test.ts` (8). Resultado esperado: `43 pass` y una cobertura total de líneas cercana al 99 % en los 12 archivos que reporta Node (7 helpers y 5 archivos de prueba): 99,24 % con Node 22.23.5; otra ejecución con Node 22.24.0 informó 99,53 %, de modo que el valor exacto varía levemente según la versión de Node. No es cobertura del SGSI ni de toda la suite.

## 4. Ejecutar las pruebas de API (Postman + Newman)

```bash
npm run mock:api
```

Levanta el prototipo, calcula el código TOTP y ejecuta la colección `postman/SGSI_API_maqueta.postman_collection.json` (10 solicitudes, 21 aserciones). **Resultado esperado:** `assertions 21, failed 0`. Los resultados quedan en `newman-report-mock/`. Usa el puerto definido en `MOCK_PORT` (4173 por defecto). La colección también puede importarse en Postman, con el prototipo en ejecución.

### 4.1 Medir si la suite detecta defectos

Un resultado `63 passed` solo afirma que la suite no encontró fallos; no dice por sí solo si habría encontrado alguno. Para comprobarlo, el prototipo puede reproducir 12 defectos conocidos (variable `MOCK_DEFECT`, uno por vez) y el siguiente comando ejecuta la suite completa con cada uno:

```bash
npm run mock:defects              # referencia sin defecto + D01 a D12 (unos 17 minutos)
npm run mock:defects -- D03 D08   # solo los defectos indicados
```

Un defecto cuenta como **detectado** si al menos una prueba falla. La corrida de referencia, sin defecto, debe quedar en verde.

| ID | Defecto introducido en el prototipo |
|---|---|
| D01 | El login acepta cualquier contraseña |
| D02 | El 2FA acepta cualquier código de 6 dígitos |
| D03 | El buscador de activos no filtra |
| D04 | "Agregar activo" no abre el formulario |
| D05 | Guardar un activo no lo agrega a la tabla |
| D06 | Ordenar por Código no ordena |
| D07 | La pestaña "No Vigentes" no cambia la lista |
| D08 | Un documento vigente aparece como "Borrador" |
| D09 | La matriz de riesgos muestra una pantalla de error (500) |
| D10 | La bandeja de entrada muestra una pantalla de error (500) |
| D11 | La Declaración de Aplicabilidad no muestra ningún control |
| D12 | El listado de Personas aparece vacío |

**Resultados medidos (22-12-2026):** con las aserciones originales la suite detectó 2 de los 12 defectos (D01 y D02); tras reforzar las aserciones detecta 12 de 12, con la referencia sin defecto en `63 passed`. La medición con las aserciones originales se hizo sobre la suite anterior de 86 pruebas; después se eliminaron las pruebas duplicadas (cada módulo se verifica una sola vez por capa) y la medición se repitió con la suite de 63, con el mismo resultado. Los 12 defectos son los inyectados en la maqueta y las pruebas se reforzaron a partir de ellos, por lo que 12 de 12 no es una medida independiente: la suite aún contiene pruebas que solo comprueban que la pantalla cargue (ruta correcta y ausencia de errores), y otros defectos fuera de esta lista podrían no detectarse. Es una medición sobre el prototipo, no sobre el SGSI real.

## 5. Verificar los tipos (opcional)

```bash
npm run typecheck
```

## 6. Qué hay en cada carpeta

| Ruta | Descripción |
|---|---|
| `pages/` | `BasePage` y los Page Objects (uno por módulo). Concentran rutas, selectores y la navegación; las pruebas no deben escribirlos |
| `fixtures/` | Fixtures multirol de Playwright (administrador, revisor, aprobador, autor) |
| `helpers/` | Utilidades: TOTP (RFC 6238), datos de prueba, autenticación de API |
| `data/` | Datos de prueba centralizados (leen variables de entorno) |
| `tests/smoke/` | Pruebas de humo: login con 2FA, panel, gobierno, wizard y contexto/alcance |
| `tests/regression/` | Pruebas de regresión: inventario de activos, riesgos, planificación, SoA y flujo documental |
| `tests/e2e/` | Prueba E2E: cadena de riesgos del SGSI |
| `tests/unit/` | Pruebas unitarias de los helpers (`node:test` + `tsx`) |
| `mock-sgsi/` | Prototipo local (servidor Node sin dependencias) y ejecutor de pruebas |
| `postman/` | Colección de pruebas de API |
| `auth-mock/` | Sesiones del prototipo (se crea al ejecutar; las sesiones reales, si existen, quedan en `auth/` y no se tocan) |
| `global-setup.ts` | Login de 4 pasos con TOTP una vez por corrida; guarda la sesión por rol |

## 7. Alcance y límites

- El prototipo cubre las pantallas necesarias para las pruebas de humo (login de 4 pasos con 2FA, panel, gobierno, wizard y contexto/alcance) y para una selección de pruebas de regresión y E2E (inventario de activos, KPIs, gestión y tratamiento de riesgos, planificación, SoA y flujo documental). Las demás pruebas del trabajo completo (por ejemplo ciclo de vida de incidentes, completar la SoA y pruebas que describen defectos específicos del sistema) corren solo contra el ambiente real de la empresa y **no se publican**.
- Las pruebas pasan porque el prototipo se construyó para cumplir los mismos selectores: demuestran que el framework funciona (TOTP, fixtures, POM, esperas, reportes), no que el SGSI real esté libre de defectos.
- Las pruebas se reforzaron para verificar contenido y efecto (filas filtradas, formulario visible, estado "Publicado", ausencia de pantallas de error), pero parte de la suite sigue comprobando solo que cada pantalla cargue. Ver sección 4.1.
- Las aserciones reforzadas se validaron únicamente contra el prototipo.
- El token del prototipo dura 8 horas (el real, unos 120 segundos).

## 8. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `MODULE_NOT_FOUND` | Terminal fuera de `codigo-fuente/` | `cd codigo-fuente` y repetir |
| No encuentra Chrome | Chrome no instalado | Instalar Google Chrome; alternativa: definir `MOCK_BROWSER_CHANNEL` vacío y ejecutar `npx playwright install chromium` |
| Puerto 4173 ocupado (`EADDRINUSE`) | Hay otra instancia del prototipo abierta, por ejemplo `npm run mock:demo` mientras se ejecuta `npm run mock:all` | Detener la otra instancia con `Ctrl + C` y repetir. En Windows, si quedó un proceso abierto: `netstat -ano \| findstr :4173` para ver su PID y `taskkill /PID <PID> /F` para cerrarlo. También se puede usar otro puerto con `MOCK_PORT` |
| Fallos al instalar o ejecutar pruebas unitarias | Versión de Node inferior a 22 | Comprobar con `node --version` e instalar Node 22 o superior |
| Falla el segundo factor | El código está en el borde de su ventana de 30 s | El framework espera una ventana segura; repetir si persiste |

## 9. Cómo agregar un módulo nuevo

El patrón evita que un cambio en una pantalla obligue a modificar muchas pruebas. Para cubrir un módulo nuevo:

1. **Page Object** en `pages/NombreModuloPage.ts`, que extiende `BasePage`. Define ahí la ruta (`urls`), los selectores como propiedades `readonly` y las acciones del módulo (`gotoX`, `searchX`). Si el módulo tiene varias pantallas, exporta además una lista (por ejemplo `GOVERNANCE_MODULES`).
2. **Fixture** en `fixtures/auth.fixture.ts`: agregar el Page Object al tipo `PageObjects` y a la lista de fixtures, de modo que las pruebas lo reciban ya instanciado y autenticado.
3. **Especificación** en `tests/<capa>/nombre.spec.ts`, con la etiqueta de su capa (`@smoke`, `@regression` o `@e2e`).
4. **Convenciones:**
   - No usar `page.goto`, `page.locator` ni rutas escritas a mano en las pruebas: se usan los métodos y propiedades del Page Object (`openModule(url)` navega y verifica que la aplicación cargó).
   - No usar `waitForTimeout`: se espera una condición (`expect(...).toBeVisible()`, `expect.poll(...)`, `waitForLoadState`).
   - Una prueba debe verificar el efecto que anuncia su título (contenido, estado, número de filas), no solo la URL.
   - Las especificaciones no contienen selectores, rutas, lectura de archivos ni acceso directo a `page`: solo llaman a métodos del Page Object, verifican con `expect` y reciben los datos de `data/` y `helpers/`.
   - Cada módulo se verifica una sola vez por capa. Si una pantalla tiene contenido propio que comprobar, esa prueba ya implica que cargó y no se agrega otra de "carga"; las pantallas sin contenido propio se recorren con una prueba de carga por módulo, a partir de la lista exportada por su Page Object (por ejemplo `GOVERNANCE_LOAD_MODULES`).
   - La lógica que no depende del navegador (por ejemplo, que un código TOTP tenga 6 dígitos) se prueba en `tests/unit/`, no en las pruebas de humo.
5. Si el módulo existe en el prototipo, agregar un defecto asociado en `mock-sgsi/` y comprobarlo con `npm run mock:defects` (sección 4.1).
