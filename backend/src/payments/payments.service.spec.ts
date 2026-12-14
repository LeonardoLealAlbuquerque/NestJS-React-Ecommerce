import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import {
  Logger,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import {
  InvalidWebhookSignatureError,
  SignatureFailureReason,
  WebhookSignatureValidator,
} from 'mercadopago';
import { Order, OrderStatus } from 'src/order/entities/order.entity';
import { OrderItem } from 'src/order/entities/orderItem.entity';
import globalConfig from 'src/global-config/global.config';
import { PaymentAttempt } from './entities/payment-attempt.entity';
import {
  CreateMercadoPagoPreferenceInput,
  MercadoPagoClient,
  MercadoPagoPreferenceResult,
  MercadoPagoPaymentResult,
} from './mercado-pago.client';
import { PaymentsService } from './payments.service';

const order = {
  id: 'order-123',
  userId: 'user-123',
  status: OrderStatus.PENDING,
  total: 25,
};

const orderItems = [
  {
    id: 'item-123',
    productId: 'product-123',
    productName: '  Test product  ',
    priceAtPurchase: '12.50',
    quantity: 2,
    subtotal: '25.00',
  },
];

const paymentsConfig = {
  mode: 'sandbox' as const,
  accessToken: 'TEST-access-token',
  webhookSecret: 'webhook-secret',
  clientPublicUrl: 'https://shop.example.test',
  webhookUrl: 'https://api.example.test/api/v1/payments/mercado-pago/webhook',
};

async function createService(options?: {
  savedOrder?: typeof order | null;
  existingAttempt?: Partial<PaymentAttempt> | null;
  items?: typeof orderItems;
  persistedAttempt?: Partial<PaymentAttempt> | null;
  persistedPaymentOrder?: typeof order | null;
  payment?: MercadoPagoPaymentResult;
}) {
  const savedOrder =
    options?.savedOrder === undefined ? order : options.savedOrder;
  const items = options?.items ?? orderItems;
  const existingAttempt = options?.existingAttempt ?? null;
  const persistedAttempt =
    options?.persistedAttempt === undefined
      ? existingAttempt
      : options.persistedAttempt;
  const persistedPaymentOrder =
    options?.persistedPaymentOrder === undefined
      ? savedOrder
      : options.persistedPaymentOrder;
  const manager = {
    findOne: jest
      .fn<(target: unknown, options: unknown) => Promise<unknown>>()
      .mockImplementation(async (target: unknown) => {
        if (target === Order) {
          return persistedPaymentOrder;
        }
        if (target === PaymentAttempt) {
          return persistedAttempt;
        }
        return null;
      }),
    find: jest
      .fn<(target: unknown, options: unknown) => Promise<unknown>>()
      .mockResolvedValue(items),
    create: jest.fn((_entity: unknown, values: unknown) => values),
    save: jest
      .fn<(value: unknown) => Promise<unknown>>()
      .mockImplementation(async (value) => value),
  };
  const dataSource = {
    transaction: jest.fn(
      async (callback: (transactionManager: unknown) => Promise<unknown>) =>
        callback(manager),
    ),
  };
  const mercadoPagoClient = {
    createPreference: jest
      .fn<
        (
          input: CreateMercadoPagoPreferenceInput,
        ) => Promise<MercadoPagoPreferenceResult>
      >()
      .mockResolvedValue({
        preferenceId: 'preference-123',
        checkoutUrl: 'https://sandbox.example.test/checkout',
      }),
    searchPaymentStatuses: jest
      .fn<(externalReference: string) => Promise<string[]>>()
      .mockResolvedValue([]),
    getPayment: jest
      .fn<(paymentId: string) => Promise<MercadoPagoPaymentResult>>()
      .mockResolvedValue(
        options?.payment ?? {
          id: '987',
          status: 'approved',
          statusDetail: 'accredited',
          externalReference: 'order-123',
          transactionAmount: 25,
          currencyId: 'BRL',
          liveMode: false,
        },
      ),
  };
  const module: TestingModule = await Test.createTestingModule({
    providers: [
      PaymentsService,
      { provide: DataSource, useValue: dataSource },
      { provide: MercadoPagoClient, useValue: mercadoPagoClient },
      {
        provide: globalConfig.KEY,
        useValue: { payments: { mercadoPago: paymentsConfig } },
      },
    ],
  }).compile();

  return {
    service: module.get<PaymentsService>(PaymentsService),
    dataSource,
    manager,
    mercadoPagoClient,
    module,
  };
}

describe('PaymentsService preference creation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a preference using only persisted snapshots and saves its checkout URL', async () => {
    const { service, manager, mercadoPagoClient, module } =
      await createService();

    const result = await service.createOrReusePreference(
      'order-123',
      'user-123',
    );

    expect(result).toEqual({
      orderId: 'order-123',
      paymentStatus: 'PENDING',
      checkoutUrl: 'https://sandbox.example.test/checkout',
    });
    expect(manager.findOne).toHaveBeenNthCalledWith(
      1,
      Order,
      expect.objectContaining({
        where: { id: 'order-123', userId: 'user-123' },
        lock: { mode: 'pessimistic_write' },
      }),
    );
    expect(manager.find).toHaveBeenCalledWith(
      OrderItem,
      expect.objectContaining({ where: { orderId: 'order-123' } }),
    );
    expect(mercadoPagoClient.createPreference).toHaveBeenCalledWith({
      idempotencyKey: 'ecommerce-order-order-123',
      externalReference: 'order-123',
      notificationUrl: paymentsConfig.webhookUrl,
      expiresAt: expect.any(Date),
      backUrls: {
        success: 'https://shop.example.test/orders/order-123?payment=success',
        pending: 'https://shop.example.test/orders/order-123?payment=pending',
        failure: 'https://shop.example.test/orders/order-123?payment=failure',
      },
      items: [
        {
          id: 'product-123',
          title: 'Test product',
          quantity: 2,
          unitPriceInCents: 1250,
        },
      ],
    });
    expect(manager.create).toHaveBeenCalledWith(
      PaymentAttempt,
      expect.objectContaining({
        orderId: 'order-123',
        provider: 'mercado_pago',
        generation: 0,
        externalReference: 'order-123',
        expiresAt: expect.any(Date),
        preferenceId: 'preference-123',
        checkoutUrl: 'https://sandbox.example.test/checkout',
        status: 'pending',
      }),
    );

    await module.close();
  });

  it('reuses the persisted preference without another Mercado Pago request', async () => {
    const existingAttempt: Partial<PaymentAttempt> = {
      preferenceId: 'preference-existing',
      externalReference: 'order-123',
      expiresAt: new Date('2030-01-01T00:30:00.000Z'),
      checkoutUrl: 'https://sandbox.example.test/existing',
      status: 'pending',
    };
    const { service, manager, mercadoPagoClient, module } = await createService(
      {
        existingAttempt,
      },
    );

    const result = await service.createOrReusePreference(
      'order-123',
      'user-123',
    );

    expect(result).toEqual({
      orderId: 'order-123',
      paymentStatus: 'PENDING',
      checkoutUrl: 'https://sandbox.example.test/existing',
    });
    expect(mercadoPagoClient.createPreference).not.toHaveBeenCalled();
    expect(manager.find).not.toHaveBeenCalled();
    expect(manager.save).not.toHaveBeenCalled();

    await module.close();
  });

  it('renews an expired preference with a new reference after provider reconciliation', async () => {
    const existingAttempt: Partial<PaymentAttempt> = {
      generation: 0,
      externalReference: 'order-123',
      expiresAt: new Date('2020-01-01T00:00:00.000Z'),
      preferenceId: 'preference-expired',
      checkoutUrl: 'https://sandbox.example.test/expired',
      status: 'rejected',
    };
    const { service, mercadoPagoClient, module } = await createService({
      existingAttempt,
    });

    const result = await service.createOrReusePreference(
      'order-123',
      'user-123',
    );

    expect(result.checkoutUrl).toBe('https://sandbox.example.test/checkout');
    expect(mercadoPagoClient.searchPaymentStatuses).toHaveBeenCalledWith(
      'order-123',
    );
    expect(mercadoPagoClient.createPreference).toHaveBeenCalledWith(
      expect.objectContaining({
        externalReference: 'order-123:mp:1',
        idempotencyKey: 'ecommerce-order-order-123-attempt-1',
      }),
    );

    await module.close();
  });

  it('blocks renewal while Mercado Pago reports a payment that may still settle', async () => {
    const existingAttempt: Partial<PaymentAttempt> = {
      generation: 0,
      externalReference: 'order-123',
      expiresAt: new Date('2020-01-01T00:00:00.000Z'),
      preferenceId: 'preference-expired',
      checkoutUrl: 'https://sandbox.example.test/expired',
      status: 'pending',
    };
    const { service, mercadoPagoClient, module } = await createService({
      existingAttempt,
    });
    mercadoPagoClient.searchPaymentStatuses.mockResolvedValue(['in_process']);

    await expect(
      service.createOrReusePreference('order-123', 'user-123'),
    ).rejects.toThrow(ConflictException);
    expect(mercadoPagoClient.createPreference).not.toHaveBeenCalled();

    await module.close();
  });

  it('does not expose orders belonging to another user', async () => {
    const { service, mercadoPagoClient, module } = await createService({
      savedOrder: null,
    });

    await expect(
      service.createOrReusePreference('order-123', 'other-user'),
    ).rejects.toThrow(NotFoundException);
    expect(mercadoPagoClient.createPreference).not.toHaveBeenCalled();

    await module.close();
  });

  it('rejects inconsistent persisted totals before creating a preference', async () => {
    const { service, mercadoPagoClient, module } = await createService({
      savedOrder: { ...order, total: 25.01 },
    });

    await expect(
      service.createOrReusePreference('order-123', 'user-123'),
    ).rejects.toThrow(InternalServerErrorException);
    expect(mercadoPagoClient.createPreference).not.toHaveBeenCalled();

    await module.close();
  });
});

describe('PaymentsService webhook processing', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('validates the signature and consults the payment by notification id', async () => {
    const validateSignature = jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const paymentAttempt: Partial<PaymentAttempt> = {
      orderId: 'order-123',
      provider: 'mercado_pago',
      preferenceId: 'preference-123',
      providerPaymentId: null,
      status: 'pending',
    };
    const { service, mercadoPagoClient, module } = await createService({
      persistedPaymentOrder: { ...order, status: OrderStatus.PENDING },
      persistedAttempt: paymentAttempt,
    });

    const result = await service.processWebhook({
      xSignature: 'ts=1234567890,v1=valid',
      xRequestId: 'request-123',
      dataId: '987',
      body: { type: 'payment', data: { id: '987' } },
    });

    expect(validateSignature).toHaveBeenCalledWith(
      expect.objectContaining({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
        secret: 'webhook-secret',
        toleranceSeconds: 300,
      }),
    );
    expect(mercadoPagoClient.getPayment).toHaveBeenCalledWith('987');
    expect(result).toEqual({
      received: true,
      paymentId: '987',
      paymentStatus: 'approved',
    });

    await module.close();
  });

  it('uses only the query data.id in the signature manifest and falls back to the body for lookup', async () => {
    const validateSignature = jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const paymentAttempt: Partial<PaymentAttempt> = {
      orderId: 'order-123',
      provider: 'mercado_pago',
      preferenceId: 'preference-123',
      providerPaymentId: null,
      status: 'pending',
    };
    const { service, mercadoPagoClient, module } = await createService({
      persistedPaymentOrder: { ...order, status: OrderStatus.PENDING },
      persistedAttempt: paymentAttempt,
    });

    await service.processWebhook({
      xSignature: 'ts=1234567890,v1=valid',
      xRequestId: 'request-123',
      dataId: undefined,
      body: { type: 'payment', data: { id: '987' } },
    });

    expect(validateSignature).toHaveBeenCalledWith(
      expect.objectContaining({ dataId: undefined }),
    );
    expect(mercadoPagoClient.getPayment).toHaveBeenCalledWith('987');

    await module.close();
  });

  it('rejects an invalid webhook signature before provider consultation', async () => {
    const logger = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    jest.spyOn(WebhookSignatureValidator, 'validate').mockImplementation(() => {
      throw new InvalidWebhookSignatureError(
        SignatureFailureReason.SignatureMismatch,
        'request-123',
        '1234567890',
      );
    });
    const { service, mercadoPagoClient, module } = await createService();

    await expect(
      service.processWebhook({
        xSignature: 'ts=1234567890,v1=invalid',
        xRequestId: 'request-123',
        dataId: '987',
        body: { type: 'payment', data: { id: '987' } },
      }),
    ).rejects.toThrow(UnauthorizedException);
    expect(mercadoPagoClient.getPayment).not.toHaveBeenCalled();
    expect(logger).toHaveBeenCalledWith(
      'Mercado Pago webhook signature rejected: reason=SignatureMismatch; requestId=request-123; timestamp=1234567890',
    );

    await module.close();
  });

  it('rejects inconsistent query and body payment identifiers', async () => {
    const validateSignature = jest.spyOn(WebhookSignatureValidator, 'validate');
    const { service, mercadoPagoClient, module } = await createService();

    await expect(
      service.processWebhook({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
        body: { type: 'payment', data: { id: '988' } },
      }),
    ).rejects.toThrow(BadRequestException);
    expect(validateSignature).not.toHaveBeenCalled();
    expect(mercadoPagoClient.getPayment).not.toHaveBeenCalled();

    await module.close();
  });

  it('persists an approved payment and marks only the matching pending order as paid', async () => {
    jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const paymentOrder = { ...order, status: OrderStatus.PENDING };
    const paymentAttempt: Partial<PaymentAttempt> = {
      orderId: 'order-123',
      provider: 'mercado_pago',
      preferenceId: 'preference-123',
      providerPaymentId: null,
      status: 'pending',
    };
    const { service, manager, module } = await createService({
      persistedPaymentOrder: paymentOrder,
      persistedAttempt: paymentAttempt,
    });

    const result = await service.processWebhook({
      xSignature: 'ts=1234567890,v1=valid',
      xRequestId: 'request-123',
      dataId: '987',
      body: { type: 'payment', data: { id: '987' } },
    });

    expect(paymentAttempt.status).toBe('approved');
    expect(paymentAttempt.providerPaymentId).toBe('987');
    expect(paymentOrder.status).toBe(OrderStatus.PAID);
    expect(manager.save).toHaveBeenCalledWith(paymentAttempt);
    expect(manager.save).toHaveBeenCalledWith(paymentOrder);
    expect(result.paymentStatus).toBe('approved');

    await module.close();
  });

  it('persists a rejected payment without marking the order paid', async () => {
    jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const paymentOrder = { ...order, status: OrderStatus.PENDING };
    const paymentAttempt: Partial<PaymentAttempt> = {
      orderId: 'order-123',
      provider: 'mercado_pago',
      preferenceId: 'preference-123',
      status: 'pending',
      providerPaymentId: null,
    };
    const { service, module } = await createService({
      persistedPaymentOrder: paymentOrder,
      persistedAttempt: paymentAttempt,
      payment: {
        id: '988',
        status: 'rejected',
        statusDetail: 'cc_rejected',
        externalReference: 'order-123',
        transactionAmount: 25,
        currencyId: 'BRL',
        liveMode: false,
      },
    });

    await service.processWebhook({
      xSignature: 'ts=1234567890,v1=valid',
      xRequestId: 'request-123',
      dataId: '988',
      body: { type: 'payment', data: { id: '988' } },
    });

    expect(paymentAttempt.status).toBe('rejected');
    expect(paymentAttempt.providerPaymentId).toBe('988');
    expect(paymentOrder.status).toBe(OrderStatus.PENDING);

    await module.close();
  });

  it.each([
    ['currency', 'BRL', 'USD'],
    ['amount', 25, 24],
  ])(
    'rejects a provider payment with mismatched %s',
    async (_field, _originalValue, divergentValue) => {
      jest
        .spyOn(WebhookSignatureValidator, 'validate')
        .mockImplementation(() => undefined);
      const paymentOrder = { ...order, status: OrderStatus.PENDING };
      const paymentAttempt: Partial<PaymentAttempt> = {
        orderId: 'order-123',
        provider: 'mercado_pago',
        preferenceId: 'preference-123',
        status: 'pending',
        providerPaymentId: null,
      };
      const basePayment: MercadoPagoPaymentResult =
        _field === 'currency'
          ? {
              id: '987',
              status: 'approved',
              statusDetail: 'accredited',
              externalReference: 'order-123',
              transactionAmount: 25,
              currencyId: String(divergentValue),
              liveMode: false,
            }
          : {
              id: '987',
              status: 'approved',
              statusDetail: 'accredited',
              externalReference: 'order-123',
              transactionAmount: Number(divergentValue),
              currencyId: 'BRL',
              liveMode: false,
            };
      const { service, manager, module } = await createService({
        persistedPaymentOrder: paymentOrder,
        persistedAttempt: paymentAttempt,
        payment: basePayment,
      });

      await expect(
        service.processWebhook({
          xSignature: 'ts=1234567890,v1=valid',
          xRequestId: 'request-123',
          dataId: '987',
          body: { type: 'payment', data: { id: '987' } },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(manager.save).not.toHaveBeenCalled();

      await module.close();
    },
  );

  it('does not let a late event replace an approved payment idempotently', async () => {
    jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const paymentOrder = { ...order, status: OrderStatus.PAID };
    const paymentAttempt: Partial<PaymentAttempt> = {
      orderId: 'order-123',
      provider: 'mercado_pago',
      preferenceId: 'preference-123',
      status: 'approved',
      providerPaymentId: '987',
    };
    const { service, module } = await createService({
      persistedPaymentOrder: paymentOrder,
      persistedAttempt: paymentAttempt,
    });

    await expect(
      service.processWebhook({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
        body: { type: 'payment', data: { id: '987' } },
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        received: true,
        paymentId: '987',
        paymentStatus: 'approved',
      }),
    );
    expect(paymentOrder.status).toBe(OrderStatus.PAID);
    expect(paymentAttempt.status).toBe('approved');

    await module.close();
  });

  it('rejects a conflicting payment id for an existing attempt', async () => {
    jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const paymentAttempt: Partial<PaymentAttempt> = {
      orderId: 'order-123',
      provider: 'mercado_pago',
      preferenceId: 'preference-123',
      status: 'approved',
      providerPaymentId: '986',
    };
    const { service, module } = await createService({
      persistedPaymentOrder: { ...order, status: OrderStatus.PAID },
      persistedAttempt: paymentAttempt,
    });

    await expect(
      service.processWebhook({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
        body: { type: 'payment', data: { id: '987' } },
      }),
    ).rejects.toThrow(ConflictException);

    await module.close();
  });

  it('rejects a payment without external reference', async () => {
    jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const { service, module } = await createService({
      persistedPaymentOrder: { ...order, status: OrderStatus.PENDING },
      persistedAttempt: {
        orderId: 'order-123',
        provider: 'mercado_pago',
        preferenceId: 'preference-123',
        providerPaymentId: null,
        status: 'pending',
      },
      payment: {
        id: '987',
        status: 'approved',
        statusDetail: 'accredited',
        externalReference: null,
        transactionAmount: 25,
        currencyId: 'BRL',
        liveMode: false,
      },
    });

    await expect(
      service.processWebhook({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
        body: { type: 'payment', data: { id: '987' } },
      }),
    ).rejects.toThrow(BadRequestException);

    await module.close();
  });

  it('rejects a payment made outside sandbox mode', async () => {
    const logger = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);
    const { service, module } = await createService({
      persistedPaymentOrder: { ...order, status: OrderStatus.PENDING },
      persistedAttempt: {
        orderId: 'order-123',
        provider: 'mercado_pago',
        preferenceId: 'preference-123',
        providerPaymentId: null,
        status: 'pending',
      },
      payment: {
        id: '987',
        status: 'approved',
        statusDetail: 'accredited',
        externalReference: 'order-123',
        transactionAmount: 25,
        currencyId: 'BRL',
        liveMode: true,
      },
    });

    await expect(
      service.processWebhook({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
        body: { type: 'payment', data: { id: '987' } },
      }),
    ).rejects.toThrow(BadRequestException);
    expect(logger).toHaveBeenCalledWith(
      'Mercado Pago webhook payment lookup returned live_mode=true; sandbox requires false',
    );

    await module.close();
  });

  it.each([
    ['pending', 'pending', OrderStatus.PENDING],
    ['cancelled', 'cancelled', OrderStatus.PENDING],
  ])(
    'persists %s payment status without marking the order paid',
    async (_label, providerStatus, expectedOrderStatus) => {
      jest
        .spyOn(WebhookSignatureValidator, 'validate')
        .mockImplementation(() => undefined);
      const paymentOrder = {
        ...order,
        status: OrderStatus.PENDING,
      };
      const paymentAttempt: Partial<PaymentAttempt> = {
        orderId: 'order-123',
        provider: 'mercado_pago',
        preferenceId: 'preference-123',
        providerPaymentId: null,
        status: 'pending',
      };
      const { service, module } = await createService({
        persistedPaymentOrder: paymentOrder,
        persistedAttempt: paymentAttempt,
        payment: {
          id: '989',
          status: providerStatus,
          statusDetail: providerStatus,
          externalReference: 'order-123',
          transactionAmount: 25,
          currencyId: 'BRL',
          liveMode: false,
        },
      });

      await service.processWebhook({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '989',
        body: { type: 'payment', data: { id: '989' } },
      });

      expect(paymentAttempt.status).toBe(providerStatus);
      expect(paymentAttempt.providerPaymentId).toBe('989');
      expect(paymentOrder.status).toBe(expectedOrderStatus);

      await module.close();
    },
  );

  it('rejects webhook processing when the webhook secret is missing', async () => {
    const { service, module } = await createService();
    const config = module.get(globalConfig.KEY) as {
      payments: {
        mercadoPago: typeof paymentsConfig & { webhookSecret?: string };
      };
    };
    config.payments.mercadoPago.webhookSecret = undefined;

    await expect(
      service.processWebhook({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
        body: { type: 'payment', data: { id: '987' } },
      }),
    ).rejects.toThrow(ServiceUnavailableException);

    await module.close();
  });
});
