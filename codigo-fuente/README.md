# Código fuente: suite de pruebas y prototipo local

Esta carpeta contiene todo lo necesario para ejecutar las pruebas de humo y las pruebas de API contra el **prototipo local** del SGSI. No requiere acceso al sistema real ni credenciales reales.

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

### 3.1 Pruebas de regresión y E2E sobre el prototipo

```bash
npm run mock:regression   # 29 pruebas @regression (inventario de activos, riesgos, planificación, SoA, flujo documental)
npm run mock:e2e          # 10 pruebas @e2e (cadena de riesgos del SGSI)
npm run mock:all          # humo + regresión + E2E (86 pruebas)
```

**Resultado esperado de `mock:all`:** `86 passed`. Ejecución sobre el prototipo; no es evidencia del SGSI real.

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

Cubren la lógica pura de los helpers del framework en cinco archivos: `totp.test.ts` (9), `testData.test.ts` (4), `incidentTestData.test.ts` (12: datos de incidentes, valores límite y roles), `soaTestData.test.ts` (10) y `defectMatrix.test.ts` (8). Resultado esperado: `43 pass` y una cobertura total de líneas de 99,24 % en los 12 archivos que reporta Node (7 helpers y 5 archivos de prueba). No es cobertura del SGSI ni de toda la suite.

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

## 7. Alcance y límites

- El prototipo cubre las pantallas necesarias para las pruebas de humo (login de 4 pasos con 2FA, panel, gobierno, wizard y contexto/alcance) y para una selección de pruebas de regresión y E2E (inventario de activos, KPIs, gestión y tratamiento de riesgos, planificación, SoA y flujo documental). Las demás pruebas del trabajo completo (por ejemplo ciclo de vida de incidentes, completar la SoA y pruebas que describen defectos específicos del sistema) corren solo contra el ambiente real de la empresa y **no se publican**.
- Las pruebas pasan porque el prototipo se construyó para cumplir los mismos selectores: demuestran que el framework funciona (TOTP, fixtures, POM, esperas, reportes), no que el SGSI real esté libre de defectos.
- El token del prototipo dura 8 horas (el real, unos 120 segundos).

## 8. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `MODULE_NOT_FOUND` | Terminal fuera de `codigo-fuente/` | `cd codigo-fuente` y repetir |
| No encuentra Chrome | Chrome no instalado | Instalar Google Chrome; alternativa: definir `MOCK_BROWSER_CHANNEL` vacío y ejecutar `npx playwright install chromium` |
| Puerto 4173 ocupado (`EADDRINUSE`) | Hay otra instancia del prototipo abierta, por ejemplo `npm run mock:demo` mientras se ejecuta `npm run mock:all` | Detener la otra instancia con `Ctrl + C` y repetir. En Windows, si quedó un proceso abierto: `netstat -ano \| findstr :4173` para ver su PID y `taskkill /PID <PID> /F` para cerrarlo. También se puede usar otro puerto con `MOCK_PORT` |
| Fallos al instalar o ejecutar pruebas unitarias | Versión de Node inferior a 22 | Comprobar con `node --version` e instalar Node 22 o superior |
| Falla el segundo factor | El código está en el borde de su ventana de 30 s | El framework espera una ventana segura; repetir si persiste |
