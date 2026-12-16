import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { generateTOTP, validateTOTPSecret } from '../../helpers/totp';

const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'; // secreto ficticio del prototipo

describe('totp: segundo factor del acceso', () => {
  test('generateTOTP entrega un código de 6 dígitos', () => {
    assert.match(generateTOTP(SECRET), /^\d{6}$/);
  });
  test('es determinista dentro de una misma ventana de 30 s', () => {
    const t = Math.floor(Date.now() / 1000);
    if (30 - (t % 30) < 2) return; // evita cruzar el borde de la ventana
    assert.equal(generateTOTP(SECRET), generateTOTP(SECRET));
  });
  test('validateTOTPSecret acepta un secreto Base32 válido', () => {
    assert.doesNotThrow(() => validateTOTPSecret(SECRET));
  });
  test('validateTOTPSecret rechaza un secreto vacío', () => {
    assert.throws(() => validateTOTPSecret(''), /no está definido/);
  });
  test('validateTOTPSecret rechaza un secreto con solo espacios', () => {
    assert.throws(() => validateTOTPSecret('   '), /no está definido/);
  });
  test('validateTOTPSecret rechaza un secreto que no es Base32', () => {
    assert.throws(() => validateTOTPSecret('!!!no-es-base32!!!'), /inválido/);
  });
});
