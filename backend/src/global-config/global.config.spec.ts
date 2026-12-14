import { afterEach, describe, expect, it } from '@jest/globals';
import globalConfig from './global.config';

const environmentKeys = [
  'API_PUBLIC_URL',
  'CLIENT_PUBLIC_URL',
  'MERCADO_PAGO_ACCESS_TOKEN',
  'MERCADO_PAGO_MODE',
  'MERCADO_PAGO_WEBHOOK_SECRET',
  'PORT',
];

const originalEnvironment = Object.fromEntries(
  environmentKeys.map((key) => [key, process.env[key]]),
);

function clearPaymentEnvironment(): void {
  for (const key of environmentKeys) {
    delete process.env[key];
  }
}

describe('global configuration for Mercado Pago', () => {
  afterEach(() => {
    clearPaymentEnvironment();
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value !== undefined) {
        process.env[key] = value;
      }
    }
  });

  it('defaults to sandbox and derives the webhook URL from API_PUBLIC_URL', () => {
    clearPaymentEnvironment();
    process.env.API_PUBLIC_URL = 'https://api.example.test/';

    const config = globalConfig();

    expect(config.payments.mercadoPago).toEqual({
      mode: 'sandbox',
      accessToken: undefined,
      webhookSecret: undefined,
      clientPublicUrl: 'http://localhost:5173',
      webhookUrl:
        'https://api.example.test/api/v1/payments/mercado-pago/webhook',
    });
  });

  it('accepts test credentials and normalizes the frontend origin', () => {
    clearPaymentEnvironment();
    process.env.MERCADO_PAGO_MODE = 'sandbox';
    process.env.MERCADO_PAGO_ACCESS_TOKEN = ' TEST-token ';
    process.env.MERCADO_PAGO_WEBHOOK_SECRET = ' webhook-secret ';
    process.env.CLIENT_PUBLIC_URL = 'https://shop.example.test/';

    const config = globalConfig();

    expect(config.payments.mercadoPago.accessToken).toBe('TEST-token');
    expect(config.payments.mercadoPago.webhookSecret).toBe('webhook-secret');
    expect(config.payments.mercadoPago.clientPublicUrl).toBe(
      'https://shop.example.test',
    );
  });

  it('accepts current test credentials with the APP_USR prefix', () => {
    clearPaymentEnvironment();
    process.env.MERCADO_PAGO_MODE = 'sandbox';
    process.env.MERCADO_PAGO_ACCESS_TOKEN = ' APP_USR-test-token ';

    const config = globalConfig();

    expect(config.payments.mercadoPago.accessToken).toBe('APP_USR-test-token');
  });

  it.each([
    ['MERCADO_PAGO_MODE', 'production'],
    ['MERCADO_PAGO_MODE', '   '],
    ['MERCADO_PAGO_ACCESS_TOKEN', 'live-token'],
    ['MERCADO_PAGO_WEBHOOK_SECRET', '   '],
    ['CLIENT_PUBLIC_URL', 'not-an-absolute-url'],
    ['CLIENT_PUBLIC_URL', 'https://shop.example.test/path'],
  ])('rejects invalid %s configuration', (key, value) => {
    clearPaymentEnvironment();
    process.env[key] = value;

    expect(() => globalConfig()).toThrow();
  });
});
