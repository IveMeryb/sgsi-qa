# Pruebas de API (US-009 / RF-009) sobre la maqueta

**No es el SGSI real.** La colección Postman prueba la API de la maqueta. Los nombres de ruta
(`/apiesgsi/person/getListByCustomerId`, `/document-flow/process`, `/executive-summary/`) vienen del
front real; las respuestas y datos son ficticios, y el contrato real del SGSI no está verificado.

## Instalar (una vez, en la raíz del proyecto)
    npm install --save-dev newman

## Ejecutar
    node maqueta_sgsi/run-mock-api.js

Levanta la maqueta, calcula el código TOTP, ejecuta 10 solicitudes con 21 aserciones y deja los
resultados en `newman-report-mock/` (JUnit y JSON). Salida esperada: `assertions 21, failed 0`.

## Qué cubre
Login (válido e inválido), 2FA (válido e inválido), selección de empresa y token, ruta protegida
sin token (401), personas, procesos del flujo documental, resumen ejecutivo y token manipulado (401).

## Archivos
- `mock-sgsi/server.js`  (REEMPLAZA el anterior: agrega 3 recursos de ejemplo)
- `run-mock-api.js`
- `postman/SGSI_API_maqueta.postman_collection.json` (también importable en Postman)
