import 'reflect-metadata';
import { INestApplication, ExecutionContext } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import * as request from 'supertest';
import { REQUEST_TOKEN_PAYLOAD_KEY } from 'src/auth/auth.constants';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import {
  PaymentPreferenceResponseDto,
  PaymentStatus,
} from './dto/payment-status.dto';
import { PaymentsService } from './payments.service';
import { OrderPaymentController } from './order-payment.controller';

jest.setTimeout(30_000);

const orderId = 'c65a5bba-c597-4ab8-b31c-65dedec584fe';
const paymentResponse = {
  orderId,
  paymentStatus: PaymentStatus.PENDING,
  checkoutUrl: 'https://sandbox.example.test/checkout',
} satisfies PaymentPreferenceResponseDto;

describe('OrderPaymentController', () => {
  let app: INestApplication;
  let paymentsService: {
    createOrReusePreference: jest.Mock<
      (orderId: string, userId: string) => Promise<PaymentPreferenceResponseDto>
    >;
  };

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  async function createApp(authenticated: boolean): Promise<void> {
    paymentsService = {
      createOrReusePreference: jest
        .fn<
          (
            orderId: string,
            userId: string,
          ) => Promise<PaymentPreferenceResponseDto>
        >()
        .mockResolvedValue(paymentResponse),
    };
    const authGuard = {
      canActivate: jest.fn((context: ExecutionContext) => {
        if (authenticated) {
          const httpRequest = context.switchToHttp().getRequest();
          httpRequest[REQUEST_TOKEN_PAYLOAD_KEY] = { sub: 'user-123' };
        }
        return authenticated;
      }),
    };
    const testingModule: TestingModule = await Test.createTestingModule({
      controllers: [OrderPaymentController],
      providers: [{ provide: PaymentsService, useValue: paymentsService }],
    })
      .overrideGuard(AuthTokenGuard)
      .useValue(authGuard)
      .compile();

    app = testingModule.createNestApplication();
    await app.init();
  }

  it('creates or reuses the preference for the authenticated order owner', async () => {
    await createApp(true);

    await request(app.getHttpServer())
      .post(`/api/v1/orders/${orderId}/payment-preference`)
      .expect(200)
      .expect(paymentResponse);

    expect(paymentsService.createOrReusePreference).toHaveBeenCalledWith(
      orderId,
      'user-123',
    );
  });

  it('rejects requests when authentication fails', async () => {
    await createApp(false);

    await request(app.getHttpServer())
      .post(`/api/v1/orders/${orderId}/payment-preference`)
      .expect(403);

    expect(paymentsService.createOrReusePreference).not.toHaveBeenCalled();
  });

  it('rejects malformed order identifiers', async () => {
    await createApp(true);

    await request(app.getHttpServer())
      .post('/api/v1/orders/not-a-uuid/payment-preference')
      .expect(400);

    expect(paymentsService.createOrReusePreference).not.toHaveBeenCalled();
  });
});
