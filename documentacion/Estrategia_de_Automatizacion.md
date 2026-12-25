# Estrategia de automatización de pruebas del SGSI

Documento del Taller de Integración Profesional (TIP-INF-401). Autora: Ivette Mery Barraza, QA Analyst.

## 1. Qué se busca

El producto final de esta convalidación es **la suite de pruebas automatizadas**, no el sistema bajo prueba. El objetivo es que cualquier persona pueda verificar, de forma repetible y sin intervención manual, que el SGSI (ISO/IEC 27001) mantiene su comportamiento funcional después de cada cambio.

## 2. Por qué se automatiza

- Las revisiones manuales de cada módulo se repetían en cada versión y consumían el mismo tiempo cada vez.
- Un SGSI exige trazabilidad: una prueba escrita como código queda versionada, revisable y repetible.
- Las pruebas automáticas detectan regresiones (algo que funcionaba deja de funcionar) en minutos, antes de llegar a una revisión manual.

## 3. Cómo se construye la suite

| Decisión | Elección | Motivo |
|---|---|---|
| Herramienta | Playwright + TypeScript | Espera automática, soporte multi-navegador y tipado estático. |
| Patrón | Page Object Model (una clase por pantalla) | Si cambia un selector se corrige en un solo lugar. |
| Sesiones | Autenticación una vez (login de 4 pasos con 2FA/TOTP) y reutilización por rol | Evita repetir el login en cada prueba. |
| Datos | Centralizados en `data/` y credenciales por variables de entorno | Sin datos sensibles en el código. |
| Etiquetas | `@smoke`, `@regression`, `@e2e` | Permiten ejecutar cada capa por separado. |
| API | Colección Postman ejecutada con Newman | Valida el contrato del servicio sin pasar por la interfaz. |

## 4. Qué se automatiza primero y qué después

El orden responde a **costo bajo y valor alto primero**:

1. **Humo (`@smoke`)**: ¿el sistema arranca, se puede entrar y cargan las pantallas principales? Es la capa más rápida; si falla, no tiene sentido ejecutar las siguientes.
2. **Regresión (`@regression`)**: comportamiento de cada módulo (inventario de activos, riesgos, planificación, SoA, flujo documental). Se ejecuta tras el humo.
3. **E2E (`@e2e`)**: recorridos que cruzan módulos, por ejemplo la cadena activos, amenazas, riesgos, tratamiento y SoA. Son las más lentas y por eso van al final.
4. **API**: contrato de los servicios, independiente de la interfaz.

El mismo orden se usa al ejecutar: cada capa solo corre si la anterior pasó.

## 5. El problema de la confidencialidad y la solución: el prototipo

El código fuente del SGSI y del cliente, sus variables de entorno y sus datos son confidenciales y no pueden publicarse. Para poder mostrar el trabajo de forma realista se construyó un **prototipo (maqueta)**: un servidor local que reproduce la estructura de rutas, la pantalla de login con 2FA y los elementos que las pruebas necesitan, con datos ficticios y credenciales ficticias.

Las pruebas publicadas se ejecutan sobre ese prototipo. Esto implica lo siguiente:

- Demuestra que el **framework de pruebas funciona** (autenticación, POM, fixtures, esperas, reportes).
- **No** es evidencia de que el SGSI real esté libre de defectos. Todo resultado de este repositorio es una ejecución sobre el prototipo.
- Las pruebas que describen defectos específicos del sistema real, o que dependen de su comportamiento interno, no se publican.

## 6. Integración continua (GitHub Actions)

El archivo `.github/workflows/pruebas.yml` ejecuta la suite en cada `push` y `pull request` a `main`, en tres etapas: (1) humo y verificación de tipos, (2) regresión y E2E, que solo corre si el humo pasó, y (3) API. El reporte HTML de Playwright queda como artefacto descargable. No usa secretos: el prototipo trae sus propias credenciales ficticias.

## 7. Cómo ejecutarla

```bash
cd codigo-fuente
npm install
npm run mock:smoke        # 36 pruebas
npm run mock:regression   # 25 pruebas
npm run mock:e2e          # 2 pruebas
npm run mock:all          # 63 pruebas
npm run mock:api          # 10 solicitudes, 21 aserciones
```

Resultados verificados desde un clon limpio del repositorio (ejecución local sobre el prototipo): `63 passed` y `10 requests, 21 assertions, 0 failed`.

### Efectividad de la suite

Las pruebas están escritas como criterios de aceptación de alto nivel («Dado…, cuando…, entonces…») y llevan la etiqueta de su historia de usuario (`@US-001` a `@US-010`), de modo que la suite sigue el backlog; la tabla de trazabilidad está en `codigo-fuente/README.md`, sección 3.2. Una historia se ejecuta por separado con `npm run mock:story -- --tag=US-001`.

Que las pruebas pasen no demuestra por sí solo que detecten fallos. Por eso el prototipo puede reproducir 12 defectos conocidos, uno por vez (`npm run mock:defects`). Con las aserciones originales (medición del 22-12-2026) la suite detectaba solo 2 de los 12, porque varias aserciones eran siempre verdaderas o revisaban solo la URL. Tras reforzarlas (verificar filas filtradas, formulario visible, estado "Publicado", orden de la tabla, ausencia de pantallas de error) la suite detecta los 12, con la referencia sin defectos en `63 passed` (suite consolidada, sin pruebas duplicadas). La lista surgió de esa revisión, de modo que no es una medida independiente, y parte de la suite sigue comprobando solo que cada pantalla cargue. Detalle en `codigo-fuente/README.md`, sección 4.1.

## 8. Producto final

Un repositorio público con: la suite organizada por capas, el prototipo para ejecutarla, la colección de API, los diagramas de arquitectura, la documentación técnica y la ejecución automática en cada cambio.
