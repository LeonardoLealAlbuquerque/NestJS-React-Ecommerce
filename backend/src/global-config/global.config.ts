import { registerAs } from '@nestjs/config';

function readBooleanEnvironmentVariable(name: string): boolean {
  const value = process.env[name];
  if (value === undefined) {
    return false;
  }

  if (value === '1' || value.toLowerCase() === 'true') {
    return true;
  }

  if (value === '0' || value.toLowerCase() === 'false') {
    return false;
  }

  throw new Error(`${name} must be set to true, false, 1, or 0`);
}

function readMercadoPagoMode(): 'sandbox' {
  const configuredMode = process.env.MERCADO_PAGO_MODE;
  const mode = configuredMode === undefined ? 'sandbox' : configuredMode.trim();
  if (mode !== 'sandbox') {
    throw new Error('MERCADO_PAGO_MODE must be set to sandbox');
  }

  return mode;
}

function readOptionalEnvironmentSecret(name: string): string | undefined {
  const rawValue = process.env[name];
  if (rawValue === undefined) {
    return undefined;
  }

  const value = rawValue.trim();
  if (!value) {
    throw new Error(`${name} must not be empty`);
  }

  return value;
}

function readMercadoPagoAccessToken(): string | undefined {
  const accessToken = readOptionalEnvironmentSecret(
    'MERCADO_PAGO_ACCESS_TOKEN',
  );
  if (
    accessToken &&
    !accessToken.startsWith('APP_USR-')
  ) {
    throw new Error(
      'MERCADO_PAGO_ACCESS_TOKEN must start with TEST- or APP_USR-; APP_USR- credentials must be copied from the Test environment',
    );
  }

  return accessToken;
}

function readClientPublicUrl(): string {
  const configuredUrl = process.env.CLIENT_PUBLIC_URL;
  if (configuredUrl === undefined) {
    return 'http://localhost:5173';
  }

  const value = configuredUrl.trim();
  if (!value) {
    throw new Error('CLIENT_PUBLIC_URL must not be empty');
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('CLIENT_PUBLIC_URL must be an absolute URL');
  }

  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'CLIENT_PUBLIC_URL must be an HTTP(S) origin without credentials, path, query, or fragment',
    );
  }

  return url.origin;
}

export default registerAs('globalConfig', () => {
  const apiPublicUrl =
    (process.env.API_PUBLIC_URL || '').replace(/\/$/, '') ||
    `http://localhost:${process.env.PORT ?? '3000'}`;

  return {
    apiPublicUrl,
    payments: {
      mercadoPago: {
        mode: readMercadoPagoMode(),
        accessToken: readMercadoPagoAccessToken(),
        webhookSecret: readOptionalEnvironmentSecret(
          'MERCADO_PAGO_WEBHOOK_SECRET',
        ),
        clientPublicUrl: readClientPublicUrl(),
        webhookUrl: `${apiPublicUrl}/api/v1/payments/mercado-pago/webhook`,
      },
    },
    database: {
      type: process.env.DATABASE_TYPE as 'postgres',
      host: process.env.DATABASE_HOST,
      port: +process.env.DATABASE_PORT,
      username: process.env.DATABASE_USERNAME,
      database: process.env.DATABASE_DATABASE,
      password: process.env.DATABASE_PASSWORD,
      autoLoadEntities: readBooleanEnvironmentVariable(
        'DATABASE_AUTOLOADENTITIES',
      ),
      synchronize: readBooleanEnvironmentVariable('DATABASE_SYNCHRONIZE'),
    },
    environment: process.env.NODE_ENV || 'development',
  };
});
