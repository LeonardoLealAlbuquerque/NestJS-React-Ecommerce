import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import * as request from 'supertest';
import { MercadoPagoWebhookController } from './mercado-pago-webhook.controller';
import {
  MercadoPagoWebhookInput,
  MercadoPagoWebhookReceipt,
  PaymentsService,
} from './payments.service';

jest.setTimeout(30_000);

describe('MercadoPagoWebhookController', () => {
  let app: INestApplication;
  type ProcessWebhookMock = jest.Mock<
    (input: MercadoPagoWebhookInput) => Promise<MercadoPagoWebhookReceipt>
  >;

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  async function createApp(processWebhook: ProcessWebhookMock): Promise<void> {
    const testingModule: TestingModule = await Test.createTestingModule({
      controllers: [MercadoPagoWebhookController],
      providers: [{ provide: PaymentsService, useValue: { processWebhook } }],
    }).compile();

    app = testingModule.createNestApplication();
    await app.init();
  }

  it('acknowledges a signed webhook notification', async () => {
    const processWebhook = jest
      .fn<
        (input: MercadoPagoWebhookInput) => Promise<MercadoPagoWebhookReceipt>
      >()
      .mockResolvedValue({
        received: true,
        paymentId: '987',
        paymentStatus: 'approved',
      });
    await createApp(processWebhook);

    await request(app.getHttpServer())
      .post('/api/v1/payments/mercado-pago/webhook?data.id=987')
      .set('x-signature', 'ts=1234567890,v1=valid')
      .set('x-request-id', 'request-123')
      .send({ type: 'payment', data: { id: '987' } })
      .expect(200)
      .expect({
        received: true,
        paymentId: '987',
        paymentStatus: 'approved',
      });

    expect(processWebhook).toHaveBeenCalledWith(
      expect.objectContaining({
        xSignature: 'ts=1234567890,v1=valid',
        xRequestId: 'request-123',
        dataId: '987',
      }),
    );
  });

  it('does not require authentication or an authorization header', async () => {
    const processWebhook = jest
      .fn<
        (input: MercadoPagoWebhookInput) => Promise<MercadoPagoWebhookReceipt>
      >()
      .mockResolvedValue({
        received: true,
        paymentId: null,
        paymentStatus: null,
      });
    await createApp(processWebhook);

    await request(app.getHttpServer())
      .post('/api/v1/payments/mercado-pago/webhook')
      .send({ type: 'merchant_order', data: { id: '123' } })
      .expect(200);
  });
});
