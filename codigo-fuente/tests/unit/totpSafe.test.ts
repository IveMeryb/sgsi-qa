import { test, describe, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { generateTOTPSafe } from '../../helpers/totp';

const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const at = (secondInWindow: number) => 1700000010000 - (1700000010 % 30) * 1000 + secondInWindow * 1000;

describe('generateTOTPSafe: espera de la ventana segura', () => {
  afterEach(() => mock.timers.reset());

  test('en mitad de la ventana entrega el código sin esperar', async () => {
    mock.timers.enable({ apis: ['Date', 'setTimeout'], now: at(15) });
    assert.match(await generateTOTPSafe(SECRET), /^\d{6}$/);
  });
  test('en los últimos segundos espera a la ventana siguiente', async () => {
    mock.timers.enable({ apis: ['Date', 'setTimeout'], now: at(28) });
    const p = generateTOTPSafe(SECRET);
    mock.timers.tick(5000);
    assert.match(await p, /^\d{6}$/);
  });
  test('en los primeros segundos de una ventana espera a que se estabilice', async () => {
    mock.timers.enable({ apis: ['Date', 'setTimeout'], now: at(0) });
    const p = generateTOTPSafe(SECRET);
    mock.timers.tick(3000);
    assert.match(await p, /^\d{6}$/);
  });
});
