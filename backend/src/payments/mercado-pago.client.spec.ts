import 'reflect-metadata';
import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { Payment, Preference } from 'mercadopago';
import { ConfigType } from '@nestjs/config';
import globalConfig from 'src/global-config/global.config';
import { MercadoPagoClient } from './mercado-pago.client';

type MercadoPagoConfiguration = ConfigType<
  typeof globalConfig
>['payments']['mercadoPago'];

const preferenceInput = {
  idempotencyKey: 'order-123-payment',
  externalReference: 'order-123',
  notificationUrl:
    'https://api.example.test/api/v1/payments/mercado-pago/webhook',
  expiresAt: new Date('2030-01-01T00:30:00.000Z'),
  backUrls: {
    success: 'https://shop.example.test/orders/order-123?payment=success',
    pending: 'https://shop.example.test/orders/order-123?payment=pending',
    failure: 'https://shop.example.test/orders/order-123?payment=failure',
  },
  payerEmail: 'customer@example.test',
  items: [
    {
      id: 'product-1',
      title: 'Test product',
      quantity: 2,
      unitPriceInCents: 1250,
    },
  ],
};

function createClient(accessToken?: string): MercadoPagoClient {
  const config: MercadoPagoConfiguration = {
    mode: 'sandbox',
    accessToken,
    webhookSecret: 'webhook-secret',
    clientPublicUrl: 'https://shop.example.test',
    webhookUrl: 'https://api.example.test/api/v1/payments/mercado-pago/webhook',
  };
  return new MercadoPagoClient(config);
}

describe('MercadoPagoClient', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a test preference and uses its init_point with server-provided items and idempotency', async () => {
    const createPreference = jest
      .spyOn(Preference.prototype, 'create')
      .mockResolvedValue({
        api_response: {
          status: 201,
          headers: ['content-type', ['application/json']],
        },
        id: 'preference-123',
        sandbox_init_point: 'https://sandbox.example.test/checkout',
        init_point: 'https://checkout.example.test/checkout',
      });

    const result =
      await createClient('TEST-access-token').createPreference(preferenceInput);

    expect(result).toEqual({
      preferenceId: 'preference-123',
      checkoutUrl: 'https://checkout.example.test/checkout',
    });
    expect(createPreference).toHaveBeenCalledWith({
      body: {
        items: [
          {
            id: 'product-1',
            title: 'Test product',
            quantity: 2,
            currency_id: 'BRL',
            unit_price: 12.5,
          },
        ],
        external_reference: 'order-123',
        expires: true,
        expiration_date_from: expect.any(String),
        expiration_date_to: preferenceInput.expiresAt.toISOString(),
        notification_url: preferenceInput.notificationUrl,
        back_urls: {
          success: preferenceInput.backUrls.success,
          pending: preferenceInput.backUrls.pending,
          failure: preferenceInput.backUrls.failure,
        },
        auto_return: 'approved',
        payer: { email: 'customer@example.test' },
      },
      requestOptions: { idempotencyKey: 'order-123-payment' },
    });
  });

  it('searches every payment for an attempt reference before renewal', async () => {
    const searchAll = jest
      .spyOn(Payment.prototype, 'searchAll')
      .mockReturnValue(
        (async function* () {
          yield { id: '987', status: 'rejected' };
          yield { id: '988', status: 'cancelled' };
        })(),
      );

    const statuses =
      await createClient('TEST-access-token').searchPaymentStatuses(
        'order-123:mp:1',
      );

    expect(statuses).toEqual(['rejected', 'cancelled']);
    expect(searchAll).toHaveBeenCalledWith({
      options: { external_reference: 'order-123:mp:1' },
    });
  });

  it('rejects a preference without init_point even if sandbox_init_point exists', async () => {
    jest.spyOn(Preference.prototype, 'create').mockResolvedValue({
      api_response: {
        status: 201,
        headers: ['content-type', ['application/json']],
      },
      id: 'preference-123',
      sandbox_init_point: 'https://sandbox.example.test/checkout',
    });

    await expect(
      createClient('TEST-access-token').createPreference(preferenceInput),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('rejects provider calls when no access token is configured', async () => {
    await expect(
      createClient().createPreference(preferenceInput),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('normalizes payment details without returning provider-only sensitive fields', async () => {
    const getPayment = jest.spyOn(Payment.prototype, 'get').mockResolvedValue({
      api_response: {
        status: 200,
        headers: ['content-type', ['application/json']],
      },
      id: 987,
      status: 'approved',
      status_detail: 'accredited',
      external_reference: 'order-123',
      transaction_amount: 25,
      currency_id: 'BRL',
      live_mode: false,
      payer: { email: 'private@example.test' },
    });

    const result = await createClient('TEST-access-token').getPayment('987');

    expect(result).toEqual({
      id: '987',
      status: 'approved',
      statusDetail: 'accredited',
      externalReference: 'order-123',
      transactionAmount: 25,
      currencyId: 'BRL',
      liveMode: false,
    });
    expect(getPayment).toHaveBeenCalledWith({ id: '987' });
  });
});
