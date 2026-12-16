import { generateSync } from 'otplib';

const TOTP_OPTIONS = {
  algorithm: 'sha1' as const,
  digits: 6,
  period: 30,
};

/**
 * Genera el código TOTP esperando hasta estar en una ventana "segura":
 *   - No en los últimos 4s (el código expiraría antes que el servidor responda)
 *   - No en los primeros 2s de una ventana nueva (posible desincronización de reloj)
 *
 * Esto también evita el "replay" si el código anterior fue usado
 * en la misma ventana de 30 segundos.
 */
export async function generateTOTPSafe(secret: string): Promise<string> {
  const period = TOTP_OPTIONS.period;

  async function waitForSafeWindow(): Promise<void> {
    const epochSeconds = Math.floor(Date.now() / 1000);
    const positionInWindow = epochSeconds % period;        // 0..29
    const remaining = period - positionInWindow;           // segundos que quedan

    // Evitar: últimos 4s (expiración) o primeros 2s (desincronización / replay)
    if (remaining < 4 || positionInWindow < 2) {
      const waitMs = remaining < 4
        ? (remaining + 3) * 1000   // esperar hasta el inicio de la próxima ventana + 2s
        : (2 - positionInWindow + 1) * 1000;
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }

  await waitForSafeWindow();
  return generateSync({ secret, ...TOTP_OPTIONS });
}

/**
 * Versión síncrona de generateTOTP (sin espera). Usar solo cuando
 * el contexto no permite async, e.g. en fixtures de datos.
 */
export function generateTOTP(secret: string): string {
  return generateSync({ secret, ...TOTP_OPTIONS });
}

/**
 * Verifica que un secreto TOTP sea válido antes de usarlo.
 * Útil en global-setup para detectar configuración incorrecta temprano.
 */
export function validateTOTPSecret(secret: string): void {
  if (!secret || secret.trim() === '') {
    throw new Error('TOTP_SECRET no está definido en las variables de entorno.');
  }
  try {
    generateSync({ secret, ...TOTP_OPTIONS });
  } catch {
    throw new Error(
      `TOTP_SECRET inválido: "${secret.slice(0, 6)}...". Verifica que sea un secreto Base32 correcto.`
    );
  }
}
