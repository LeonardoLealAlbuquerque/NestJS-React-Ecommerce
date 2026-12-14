import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import * as request from 'supertest';
import { AppModule } from '../src/app/app.module';
import { Product } from '../src/products/entities/product.entity';
import { User } from '../src/user/entities/user.entity';
import { Order } from '../src/order/entities/order.entity';
import { CartItem } from '../src/cart/entities/cart-item.entity';
import {
  CreateMercadoPagoPreferenceInput,
  MercadoPagoClient,
  MercadoPagoPaymentResult,
  MercadoPagoPreferenceResult,
} from '../src/payments/mercado-pago.client';
import { WebhookSignatureValidator } from 'mercadopago';
import { jest } from '@jest/globals';

describe('MVP flow (e2e)', () => {
  jest.setTimeout(30_000);
  let app: INestApplication;
  let userRepository: Repository<User>;
  let productRepository: Repository<Product>;
  let orderRepository: Repository<Order>;
  let cartItemRepository: Repository<CartItem>;
  const originalPaymentEnvironment = {
    mode: process.env.MERCADO_PAGO_MODE,
    accessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN,
    webhookSecret: process.env.MERCADO_PAGO_WEBHOOK_SECRET,
  };
  const mercadoPagoClientMock = {
    createPreference: jest
      .fn<
        (
          input: CreateMercadoPagoPreferenceInput,
        ) => Promise<MercadoPagoPreferenceResult>
      >()
      .mockResolvedValue({
        preferenceId: 'preference-e2e',
        checkoutUrl: 'https://sandbox.example.test/checkout/e2e',
      }),
    getPayment: jest
      .fn<(paymentId: string) => Promise<MercadoPagoPaymentResult>>()
      .mockResolvedValue({
        id: '987',
        status: 'pending',
        statusDetail: null,
        externalReference: null,
        transactionAmount: null,
        currencyId: null,
        liveMode: null,
      }),
  };

  beforeAll(async () => {
    process.env.MERCADO_PAGO_MODE = 'sandbox';
    process.env.MERCADO_PAGO_ACCESS_TOKEN = 'TEST-e2e-access-token';
    process.env.MERCADO_PAGO_WEBHOOK_SECRET = 'e2e-webhook-secret';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DATABASE_HOST ?? 'localhost',
          port: Number(process.env.DATABASE_PORT ?? '5432'),
          username: process.env.DATABASE_USERNAME ?? 'postgres',
          password: process.env.DATABASE_PASSWORD ?? '',
          database: process.env.DATABASE_DATABASE ?? 'testing',
          dropSchema: true,
          synchronize: true,
          autoLoadEntities: true,
        }),
        AppModule,
      ],
    })
      .overrideProvider(MercadoPagoClient)
      .useValue(mercadoPagoClientMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    userRepository = moduleFixture.get(getRepositoryToken(User));
    productRepository = moduleFixture.get(getRepositoryToken(Product));
    orderRepository = moduleFixture.get(getRepositoryToken(Order));
    cartItemRepository = moduleFixture.get(getRepositoryToken(CartItem));
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (originalPaymentEnvironment.mode === undefined) {
      delete process.env.MERCADO_PAGO_MODE;
    } else {
      process.env.MERCADO_PAGO_MODE = originalPaymentEnvironment.mode;
    }
    if (originalPaymentEnvironment.accessToken === undefined) {
      delete process.env.MERCADO_PAGO_ACCESS_TOKEN;
    } else {
      process.env.MERCADO_PAGO_ACCESS_TOKEN =
        originalPaymentEnvironment.accessToken;
    }
    if (originalPaymentEnvironment.webhookSecret === undefined) {
      delete process.env.MERCADO_PAGO_WEBHOOK_SECRET;
    } else {
      process.env.MERCADO_PAGO_WEBHOOK_SECRET =
        originalPaymentEnvironment.webhookSecret;
    }
  });

  it('catalog -> cart -> checkout -> confirmation', async () => {
    const uniqueSuffix = Date.now();
    const userPayload = {
      name: 'MVP Customer',
      email: `mvp-${uniqueSuffix}@example.com`,
      password: 'secret123',
      isActive: true,
    };

    const userResponse = await request(app.getHttpServer())
      .post('/user')
      .send(userPayload)
      .expect(201);
    const userId = userResponse.body.id;

    const loginResponse = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: userPayload.email, password: userPayload.password })
      .expect(201);
    const accessToken = loginResponse.body.accessToken;

    const user = await userRepository.findOneByOrFail({ id: userId });
    const product = await productRepository.save(
      productRepository.create({
        name: 'Headphones E2E',
        description: 'Produto usado no fluxo completo',
        brand: 'Test',
        quantity: 10,
        price: 249.9,
        images: [],
        isActive: true,
        createdBy: user,
      }),
    );

    const catalogResponse = await request(app.getHttpServer())
      .get('/api/v1/products')
      .expect(200);
    expect(catalogResponse.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: product.id,
          name: 'Headphones E2E',
        }),
      ]),
    );

    await request(app.getHttpServer())
      .post('/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ productId: product.id, quantity: 2 })
      .expect(201);

    const cartResponse = await request(app.getHttpServer())
      .get('/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(cartResponse.body.totalItems).toBe(2);

    const idempotencyKey = `mvp-${uniqueSuffix}`;
    const checkoutResponse = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        shippingAddress: {
          cep: '12345-678',
          street: 'Rua das Flores',
          number: '100',
          district: 'Centro',
          city: 'São Paulo',
          state: 'SP',
        },
      })
      .expect(201);
    const orderId = checkoutResponse.body.id;

    const repeatedCheckout = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', idempotencyKey)
      .send({
        shippingAddress: {
          cep: '12345678',
          street: 'Rua das Flores',
          number: '100',
          district: 'Centro',
          city: 'São Paulo',
          state: 'SP',
        },
      })
      .expect(201);
    expect(repeatedCheckout.body.id).toBe(orderId);

    const confirmationResponse = await request(app.getHttpServer())
      .get(`/orders/${orderId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(confirmationResponse.body).toEqual(
      expect.objectContaining({
        id: orderId,
        status: 'PENDING',
        idempotencyKey,
        items: expect.arrayContaining([
          expect.objectContaining({
            productId: product.id,
            productName: 'Headphones E2E',
            quantity: 2,
          }),
        ]),
      }),
    );
  });

  it('pedido -> preferência mockada -> webhook aprovado -> pedido pago', async () => {
    jest
      .spyOn(WebhookSignatureValidator, 'validate')
      .mockImplementation(() => undefined);

    const uniqueSuffix = Date.now();
    const userPayload = {
      name: 'Payment Customer',
      email: `payment-${uniqueSuffix}@example.com`,
      password: 'secret123',
      isActive: true,
    };

    const userResponse = await request(app.getHttpServer())
      .post('/user')
      .send(userPayload)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: userPayload.email, password: userPayload.password })
      .expect(201);
    const accessToken = loginResponse.body.accessToken;

    const user = await userRepository.findOneByOrFail({
      id: userResponse.body.id,
    });
    const product = await productRepository.save(
      productRepository.create({
        name: 'Payment E2E',
        description: 'Produto usado no fluxo de pagamento',
        brand: 'Test',
        quantity: 10,
        price: 25,
        images: [],
        isActive: true,
        createdBy: user,
      }),
    );

    await request(app.getHttpServer())
      .post('/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ productId: product.id, quantity: 1 })
      .expect(201);

    const checkoutResponse = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', `payment-e2e-${uniqueSuffix}`)
      .send({
        shippingAddress: {
          cep: '12345-678',
          street: 'Rua das Flores',
          number: '100',
          district: 'Centro',
          city: 'São Paulo',
          state: 'SP',
        },
      })
      .expect(201);
    const orderId = checkoutResponse.body.id;

    const preferenceResponse = await request(app.getHttpServer())
      .post(`/api/v1/orders/${orderId}/payment-preference`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(preferenceResponse.body).toEqual(
      expect.objectContaining({
        orderId,
        paymentStatus: 'PENDING',
        checkoutUrl: 'https://sandbox.example.test/checkout/e2e',
      }),
    );

    mercadoPagoClientMock.getPayment.mockResolvedValue({
      id: '987',
      status: 'approved',
      statusDetail: 'accredited',
      externalReference: orderId,
      transactionAmount: 25,
      currencyId: 'BRL',
      liveMode: false,
    });

    const webhookPayload = {
      type: 'payment',
      data: { id: '987' },
    };
    const webhookHeaders = {
      'x-signature': 'ts=1234567890,v1=valid',
      'x-request-id': 'e2e-request-987',
    };

    await request(app.getHttpServer())
      .post('/api/v1/payments/mercado-pago/webhook?data.id=987')
      .set(webhookHeaders)
      .send(webhookPayload)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/payments/mercado-pago/webhook?data.id=987')
      .set(webhookHeaders)
      .send(webhookPayload)
      .expect(200);

    const paidOrderResponse = await request(app.getHttpServer())
      .get(`/orders/${orderId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(paidOrderResponse.body).toEqual(
      expect.objectContaining({
        id: orderId,
        status: 'PAID',
        paymentStatus: 'APPROVED',
      }),
    );
  });

  it('two concurrent checkouts create only one order for the last stock unit', async () => {
    const uniqueSuffix = Date.now();
    const createTestUser = async (name: string) => {
      const userPayload = {
        name,
        email: `${name.toLowerCase().replace(/\s/g, '-')}-${uniqueSuffix}@example.com`,
        password: 'secret123',
        isActive: true,
      };
      const userResponse = await request(app.getHttpServer())
        .post('/user')
        .send(userPayload)
        .expect(201);
      const loginResponse = await request(app.getHttpServer())
        .post('/auth')
        .send({ email: userPayload.email, password: userPayload.password })
        .expect(201);
      return {
        user: await userRepository.findOneByOrFail({
          id: userResponse.body.id,
        }),
        accessToken: loginResponse.body.accessToken,
      };
    };

    const first = await createTestUser('Concurrency First');
    const second = await createTestUser('Concurrency Second');
    const product = await productRepository.save(
      productRepository.create({
        name: 'Last Unit E2E',
        description: 'Produto com apenas uma unidade',
        brand: 'Test',
        quantity: 1,
        price: 50,
        images: [],
        isActive: true,
        createdBy: first.user,
      }),
    );

    await Promise.all([
      request(app.getHttpServer())
        .post('/cart')
        .set('Authorization', `Bearer ${first.accessToken}`)
        .send({ productId: product.id, quantity: 1 })
        .expect(201),
      request(app.getHttpServer())
        .post('/cart')
        .set('Authorization', `Bearer ${second.accessToken}`)
        .send({ productId: product.id, quantity: 1 })
        .expect(201),
    ]);

    const shippingAddress = {
      cep: '12345-678',
      street: 'Rua das Flores',
      number: '100',
      district: 'Centro',
      city: 'São Paulo',
      state: 'SP',
    };
    const ordersBefore = await orderRepository.count();

    const responses = await Promise.all([
      request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${first.accessToken}`)
        .set('Idempotency-Key', `concurrency-first-${uniqueSuffix}`)
        .send({ shippingAddress })
        .then((response) => response.status),
      request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${second.accessToken}`)
        .set('Idempotency-Key', `concurrency-second-${uniqueSuffix}`)
        .send({ shippingAddress })
        .then((response) => response.status),
    ]);

    expect(responses.sort()).toEqual([201, 400]);

    const savedProduct = await productRepository.findOneByOrFail({
      id: product.id,
    });
    expect(savedProduct.quantity).toBe(0);

    const ordersAfter = await orderRepository.count();
    expect(ordersAfter).toBe(ordersBefore + 1);
  });

  it('a multi-item checkout rolls back every stock decrease when a later item lacks stock', async () => {
    const uniqueSuffix = Date.now();
    const userPayload = {
      name: 'Rollback Customer',
      email: `rollback-${uniqueSuffix}@example.com`,
      password: 'secret123',
      isActive: true,
    };
    const userResponse = await request(app.getHttpServer())
      .post('/user')
      .send(userPayload)
      .expect(201);
    const loginResponse = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: userPayload.email, password: userPayload.password })
      .expect(201);
    const accessToken = loginResponse.body.accessToken;
    const user = await userRepository.findOneByOrFail({
      id: userResponse.body.id,
    });

    const sufficientProduct = await productRepository.save(
      productRepository.create({
        name: 'Rollback Sufficient',
        description: 'Produto com estoque suficiente',
        brand: 'Test',
        quantity: 5,
        price: 10,
        images: [],
        isActive: true,
        createdBy: user,
      }),
    );
    const insufficientProduct = await productRepository.save(
      productRepository.create({
        name: 'Rollback Insufficient',
        description: 'Produto sem estoque suficiente',
        brand: 'Test',
        quantity: 1,
        price: 20,
        images: [],
        isActive: true,
        createdBy: user,
      }),
    );

    await request(app.getHttpServer())
      .post('/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ productId: sufficientProduct.id, quantity: 2 })
      .expect(201);
    await request(app.getHttpServer())
      .post('/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ productId: insufficientProduct.id, quantity: 1 })
      .expect(201);

    const insufficientCartItem = await cartItemRepository.findOneOrFail({
      where: {
        cart: { user: { id: user.id } },
        product: { id: insufficientProduct.id },
      },
      relations: ['cart', 'cart.user', 'product'],
    });
    insufficientCartItem.quantity = 2;
    await cartItemRepository.save(insufficientCartItem);

    const ordersBefore = await orderRepository.count();
    const checkoutResponse = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${accessToken}`)
      .set('Idempotency-Key', `rollback-e2e-${uniqueSuffix}`)
      .send({
        shippingAddress: {
          cep: '12345-678',
          street: 'Rua das Flores',
          number: '100',
          district: 'Centro',
          city: 'São Paulo',
          state: 'SP',
        },
      })
      .expect(400);

    expect(checkoutResponse.body.message).toContain('Estoque insuficiente');

    const reloadedSufficient = await productRepository.findOneByOrFail({
      id: sufficientProduct.id,
    });
    const reloadedInsufficient = await productRepository.findOneByOrFail({
      id: insufficientProduct.id,
    });
    expect(reloadedSufficient.quantity).toBe(5);
    expect(reloadedInsufficient.quantity).toBe(1);
    expect(await orderRepository.count()).toBe(ordersBefore);

    const cartResponse = await request(app.getHttpServer())
      .get('/cart')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(cartResponse.body.totalItems).toBe(4);
  });
});
