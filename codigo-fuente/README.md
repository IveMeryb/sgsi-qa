# Código fuente: suite de pruebas y prototipo local

Esta carpeta contiene todo lo necesario para ejecutar las pruebas de humo y las pruebas de API contra el **prototipo local** del SGSI. No requiere acceso al sistema real ni credenciales reales.

## 1. Requisitos

| Requisito | Cómo comprobarlo |
|---|---|
| Node.js 20 o superior (incluye npm) | `node --version` |
| Google Chrome instalado | Abrir Chrome una vez |
| Conexión a internet | Solo para `npm install` |

## 2. Instalación

Desde la raíz del repositorio:

```bash
cd codigo-fuente
npm install
```

Todos los comandos siguientes se ejecutan **dentro de `codigo-fuente/`**. Si aparece `MODULE_NOT_FOUND`, la terminal está en otra carpeta.

## 3. Ejecutar las pruebas de humo (47 pruebas)

```bash
npm run mock:smoke
```

Este único comando levanta el prototipo en `http://localhost:4173/esgsi/`, ejecuta las pruebas `@smoke` con Playwright y apaga el prototipo al terminar. Usa credenciales ficticias definidas en el propio ejecutor.

**Resultado esperado:** la última línea indica `47 passed`.

Para ver el reporte HTML:

```bash
npm run mock:report
```

## 4. Ejecutar las pruebas de API (Postman + Newman)

```bash
npm run mock:api
```

Levanta el prototipo, calcula el código TOTP y ejecuta la colección `postman/SGSI_API_maqueta.postman_collection.json` (10 solicitudes, 21 aserciones). **Resultado esperado:** `assertions 21, failed 0`. Los resultados quedan en `newman-report-mock/`. La colección también puede importarse en Postman, con el prototipo en ejecución.

## 5. Verificar los tipos (opcional)

```bash
npm run typecheck
```

## 6. Qué hay en cada carpeta

| Ruta | Descripción |
|---|---|
| `pages/` | Page Objects (uno por módulo, extienden `BasePage`) |
| `fixtures/` | Fixtures multirol de Playwright (administrador, revisor, aprobador, autor) |
| `helpers/` | Utilidades: TOTP (RFC 6238), datos de prueba, autenticación de API |
| `data/` | Datos de prueba centralizados (leen variables de entorno) |
| `tests/smoke/` | Pruebas de humo: login con 2FA, panel, gobierno, wizard y contexto/alcance |
| `mock-sgsi/` | Prototipo local (servidor Node sin dependencias) y ejecutor de pruebas |
| `postman/` | Colección de pruebas de API |
| `global-setup.ts` | Login de 4 pasos con TOTP una vez por corrida; guarda la sesión por rol |

## 7. Organización de la suite: humo, regresión y E2E

La suite completa se organiza en capas, de la más rápida a la más extensa. Cada capa se identifica con una etiqueta y se ejecuta por separado.

| Capa | Etiqueta | Pregunta que responde | Qué verifica | Cuándo se ejecuta |
|---|---|---|---|---|
| Humo | `@smoke` | ¿El sistema está en pie y se puede usar? | Acceso con segundo factor, carga sin errores de las pantallas principales y sus elementos básicos | Primero, tras cada cambio o despliegue |
| Regresión | `@regression` | ¿Lo que ya funcionaba sigue funcionando? | Operaciones por módulo, casos borde, defectos ya corregidos y flujos de aprobación | Con el humo aprobado, antes de liberar una versión |
| E2E | `@e2e` | ¿El proceso completo de negocio funciona? | Flujos de varios pasos y varios roles (incidentes, flujo documental, cadena de riesgos) | Al final, sobre la versión candidata |

**Orden y criterio de avance:** primero el humo; si falla, se detiene la corrida porque el resto fallaría por la misma causa. Con el humo aprobado se ejecuta la regresión y se clasifica cada fallo (defecto del producto, prueba frágil, datos o cambio de requerimiento). Por último se ejecutan las pruebas E2E.

**Qué incluye este repositorio:** solo la capa de **humo** (`tests/smoke/`), que se puede ejecutar completa sobre el prototipo local. Las capas de regresión y E2E corren contra el ambiente de la empresa y no se publican por confidencialidad.

Comandos de la suite completa (en el proyecto de la empresa): `npm run test:smoke`, `npm run test:regression`, `npm run test:e2e` y `npm run report`. En este repositorio público el comando equivalente para el humo es `npm run mock:smoke`.

## 8. Alcance y límites

- El prototipo cubre lo necesario para las pruebas de humo: login de 4 pasos con 2FA, panel, gobierno, wizard y contexto/alcance. Las pruebas de regresión y E2E del trabajo completo corren contra el ambiente real de la empresa y **no se publican**.
- Las pruebas pasan porque el prototipo se construyó para cumplir los mismos selectores: demuestran que el framework funciona (TOTP, fixtures, POM, esperas, reportes), no que el SGSI real esté libre de defectos.
- El token del prototipo dura 8 horas (el real, unos 120 segundos).

## 9. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `MODULE_NOT_FOUND` | Terminal fuera de `codigo-fuente/` | `cd codigo-fuente` y repetir |
| No encuentra Chrome | Chrome no instalado | Instalar Google Chrome; alternativa: definir `MOCK_BROWSER_CHANNEL` vacío y ejecutar `npx playwright install chromium` |
| Puerto 4173 ocupado | Otra instancia abierta | Cerrarla o definir otro puerto con `MOCK_PORT` |
| Falla el segundo factor | El código está en el borde de su ventana de 30 s | El framework espera una ventana segura; repetir si persiste |
