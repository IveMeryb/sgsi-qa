/** Datos límite y borde para casos CP / INC del módulo Eventos e Incidentes */

export const LONG_TEXT_500 = 'QA-'.concat('x'.repeat(497));
export const LONG_TEXT_2000 = 'QA-'.concat('y'.repeat(1997));
export const LONG_SEARCH_500 = 'B'.repeat(500);
export const WHITESPACE_ONLY = '     ';

export const HTML_INJECTION = "<script>alert('x')</script>";
export const EMOJI_TEXT = '🚨🔥⚠️ Incidente QA con emojis';
export const SPECIAL_CHARS = 'áéíóú ñ <> & " \' \\ / @ # $ % ^ * ( ) — causa raíz';

/** Mínimo típico en formularios SGSI (ajustar si la UI muestra otro límite) */
export const RCA_MIN_TEXT = 'x';
export const RCA_MAX_TEXT = 'R'.repeat(5000);

export const EVE_CODE_PATTERN = /EVE-\d{4}-\d{3,}/i;
export const INC_CODE_PATTERN = /INC-\d{4}-\d{3,}/i;
