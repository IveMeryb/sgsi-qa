import { test, describe, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { generateTOTP, generateTOTPSafe, validateTOTPSecret } from '../../helpers/totp';

const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'; // secreto ficticio del prototipo
const at = (secondInWindow: number) => 1700000010000 - (1700000010 % 30) * 1000 + secondInWindow * 1000;

describe('totp: segundo factor del acceso', () => {
  afterEach(() => mock.timers.reset());

  test('UT-TOTP-01 generateTOTP entrega un código de 6 dígitos', () => {
    assert.match(generateTOTP(SECRET), /^\d{6}$/);
  });
  test('UT-TOTP-02 es determinista dentro de una misma ventana de 30 s', () => {
    mock.timers.enable({ apis: ['Date'], now: at(10) });
    assert.equal(generateTOTP(SECRET), generateTOTP(SECRET));
  });
  test('UT-TOTP-03 validateTOTPSecret acepta un secreto Base32 válido', () => {
    assert.doesNotThrow(() => validateTOTPSecret(SECRET));
  });
  test('UT-TOTP-04 validateTOTPSecret rechaza un secreto vacío', () => {
    assert.throws(() => validateTOTPSecret(''), /no está definido/);
  });
  test('UT-TOTP-05 validateTOTPSecret rechaza un secreto con solo espacios', () => {
    assert.throws(() => validateTOTPSecret('   '), /no está definido/);
  });
  test('UT-TOTP-06 validateTOTPSecret rechaza un secreto que no es Base32', () => {
    assert.throws(() => validateTOTPSecret('!!!no-es-base32!!!'), /inválido/);
  });
  test('UT-TOTP-07 validateTOTPSecret rechaza un secreto de menos de 16 bytes', () => {
    assert.throws(() => validateTOTPSecret('JBSWY3DPEHPK3PXP'), /inválido/);
  });
  test('UT-TOTP-08 generateTOTPSafe entrega el código sin esperar fuera del último tramo', async () => {
    mock.timers.enable({ apis: ['Date', 'setTimeout'], now: at(15) });
    assert.match(await generateTOTPSafe(SECRET), /^\d{6}$/);
  });
  test('UT-TOTP-09 generateTOTPSafe espera la ventana siguiente en los últimos segundos', async () => {
    mock.timers.enable({ apis: ['Date', 'setTimeout'], now: at(28) });
    const p = generateTOTPSafe(SECRET);
    mock.timers.tick(5000);
    assert.match(await p, /^\d{6}$/);
  });
});
