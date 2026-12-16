# SGSI QA Automation: suite de pruebas y prototipo local

Proyecto del **Taller de Integración Profesional (TIP-INF-401)**, Instituto Profesional San Sebastián, modalidad convalidación por experiencia profesional.
**Autora:** Ivette Mery Barraza, analista QA en Polite SpA.

Este repositorio contiene una **suite de automatización de pruebas** (Playwright + TypeScript, patrón Page Object Model) para la validación de calidad del SGSI *Corvus ESGSI* (ISO/IEC 27001), junto con un **prototipo local** que permite ejecutarla en cualquier computador.

## Aviso de confidencialidad

El SGSI real pertenece a Polite SpA y **no forma parte de este repositorio**: no se incluye su código fuente, sus datos, sus credenciales ni su dirección. Para que cualquier persona pueda revisar y ejecutar el trabajo se desarrolló un **prototipo (maqueta)** que imita el comportamiento mínimo del sistema con **datos y credenciales ficticios**. Cada pantalla del prototipo muestra el banner "MAQUETA DE PRUEBAS". **Los resultados obtenidos contra el prototipo no son evidencia del SGSI real.**

## Estructura

| Carpeta | Contenido |
|---|---|
| `codigo-fuente/` | Suite de pruebas, prototipo local, colección Postman y README de instalación y ejecución |
| `diagramas/` | Arquitectura (C4 niveles 1 a 3), módulos del SGSI, modelo entidad-relación, capas y pirámide de pruebas |
| `documentacion/` | Informe ejecutivo (2 páginas), manual de usuario y documentación de la API de pruebas |
| `presentacion/` | Enlace al video de la defensa |

## Instalación y ejecución rápida

Requisitos: **Node.js 20 o superior**, **npm** y **Google Chrome** instalado. Se prueba en Windows, macOS o Linux.

```bash
cd codigo-fuente
npm install
npm run mock:smoke
```

Resultado esperado al final de la terminal: `47 passed`. Para regresión y E2E sobre el prototipo: `npm run mock:all` (`86 passed`). El procedimiento completo, con pruebas de API y solución de problemas, está en [`codigo-fuente/README.md`](codigo-fuente/README.md).

## Documentación

- Manual de usuario: `documentacion/Manual_de_Usuario_EA3.docx`
- Informe ejecutivo: `documentacion/Informe_Ejecutivo_EA3.docx`
- Video de la defensa: ver `presentacion/README.md`

## Estrategia de automatización

Qué se busca, por qué se automatiza, el orden de las capas, el rol del prototipo y la integración continua están explicados en [`documentacion/Estrategia_de_Automatizacion.md`](documentacion/Estrategia_de_Automatizacion.md). La ejecución automática en cada cambio está definida en `.github/workflows/pruebas.yml`.
