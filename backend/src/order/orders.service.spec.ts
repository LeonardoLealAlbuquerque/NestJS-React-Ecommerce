import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { plainToInstance } from 'class-transformer';
import { OrdersService } from './orders.service';
import { Order, OrderStatus } from './entities/order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { PaymentStatus } from 'src/payments/dto/payment-status.dto';

describe('OrdersService transactional checkout', () => {
  let service: OrdersService;

  const orderRepository = {
    find: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn<(options?: unknown) => Promise<unknown>>(),
    count: jest.fn(),
    save: jest.fn(),
  };

  const createDto = plainToInstance(CreateOrderDto, {
    shippingAddress: {
      cep: '12345678',
      street: 'Rua das Flores',
      number: '100',
      district: 'Centro',
      city: 'São Paulo',
      state: 'SP',
    },
  });

  beforeEach(async () => {
    jest.clearAllMocks();
  });

  function buildService(
    transaction: (
      callback: (manager: unknown) => Promise<unknown>,
    ) => Promise<unknown>,
  ) {
    return Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getRepositoryToken(Order),
          useValue: orderRepository,
        },
        {
          provide: DataSource,
          useValue: { transaction },
        },
      ],
    }).compile();
  }

  it('rejects an empty cart', async () => {
    const transaction = async (
      callback: (manager: unknown) => Promise<unknown>,
    ) => {
      const manager = {
        findOne: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValue({ items: [] }),
      };
      return callback(manager);
    };
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await expect(service.createFromCart('user-id', createDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('returns the existing order for a repeated idempotency key', async () => {
    const existingOrder = {
      id: 'order-id',
      userId: 'user-id',
      idempotencyKey: 'checkout-123',
      status: 'PENDING',
      total: 160,
      shippingAddress: createDto.shippingAddress,
      items: [],
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    };
    const findOne = jest
      .fn<(target: unknown, options: unknown) => Promise<unknown>>()
      .mockResolvedValue(existingOrder);
    const transaction = async (
      callback: (manager: unknown) => Promise<unknown>,
    ) => callback({ findOne });
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    const result = await service.createFromCart(
      'user-id',
      createDto,
      'checkout-123',
    );

    expect(result.id).toBe('order-id');
    expect(result.idempotencyKey).toBe('checkout-123');
    expect(findOne).toHaveBeenCalledTimes(1);
  });

  it('rejects an invalid idempotency key', async () => {
    const transaction = async (
      callback: (manager: unknown) => Promise<unknown>,
    ) => callback({});
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await expect(
      service.createFromCart('user-id', createDto, 'invalid key with spaces'),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects an unknown product during checkout', async () => {
    const transaction = async (
      callback: (manager: unknown) => Promise<unknown>,
    ) => {
      const manager = {
        findOne: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValueOnce({
            items: [
              {
                product: { id: 'missing-product', name: 'Missing' },
                quantity: 1,
              },
            ],
          })
          .mockResolvedValueOnce(null),
      };
      return callback(manager);
    };
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await expect(service.createFromCart('user-id', createDto)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('rejects an inactive product', async () => {
    const transaction = async (
      callback: (manager: unknown) => Promise<unknown>,
    ) => {
      const manager = {
        findOne: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValueOnce({
            items: [
              { product: { id: 'product-id', name: 'Inactive' }, quantity: 1 },
            ],
          })
          .mockResolvedValueOnce({
            id: 'product-id',
            name: 'Inactive',
            quantity: 10,
            isActive: false,
            price: 100,
            promotions: [],
          }),
        find: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValue([]),
      };
      return callback(manager);
    };
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await expect(service.createFromCart('user-id', createDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects quantities above available stock', async () => {
    const transaction = async (
      callback: (manager: unknown) => Promise<unknown>,
    ) => {
      const manager = {
        findOne: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValueOnce({
            items: [
              {
                product: { id: 'product-id', name: 'Headphones' },
                quantity: 4,
              },
            ],
          })
          .mockResolvedValueOnce({
            id: 'product-id',
            name: 'Headphones',
            quantity: 2,
            isActive: true,
            price: 100,
            promotions: [],
          }),
        find: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValue([]),
      };
      return callback(manager);
    };
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await expect(service.createFromCart('user-id', createDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it.each([0, -1, 1.5])(
    'rejects invalid cart quantity %s',
    async (quantity) => {
      const transaction = async (
        callback: (manager: unknown) => Promise<unknown>,
      ) => {
        const manager = {
          findOne: jest
            .fn<(target: unknown, options: unknown) => Promise<unknown>>()
            .mockResolvedValueOnce({
              items: [
                {
                  product: { id: 'product-id', name: 'Headphones' },
                  quantity,
                },
              ],
            })
            .mockResolvedValueOnce({
              id: 'product-id',
              name: 'Headphones',
              quantity: 5,
              isActive: true,
              price: 100,
              promotions: [],
            }),
          find: jest
            .fn<(target: unknown, options: unknown) => Promise<unknown>>()
            .mockResolvedValue([]),
        };
        return callback(manager);
      };
      const module: TestingModule = await buildService(transaction);
      service = module.get<OrdersService>(OrdersService);

      await expect(
        service.createFromCart('user-id', createDto),
      ).rejects.toThrow(BadRequestException);
    },
  );

  it('rejects an invalid active promotion discount', async () => {
    const transaction = async (
      callback: (manager: unknown) => Promise<unknown>,
    ) => {
      const manager = {
        findOne: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValueOnce({
            items: [
              {
                product: { id: 'product-id', name: 'Headphones' },
                quantity: 1,
              },
            ],
          })
          .mockResolvedValueOnce({
            id: 'product-id',
            name: 'Headphones',
            quantity: 5,
            isActive: true,
            price: 100,
            promotions: [
              {
                isActive: true,
                discountPercentage: 120,
                startDate: new Date('2020-01-01'),
                endDate: new Date('2999-01-01'),
              },
            ],
          }),
        find: jest
          .fn<(target: unknown, options: unknown) => Promise<unknown>>()
          .mockResolvedValue([
            {
              isActive: true,
              discountPercentage: 120,
              startDate: new Date('2020-01-01'),
              endDate: new Date('2999-01-01'),
            },
          ]),
      };
      return callback(manager);
    };
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await expect(service.createFromCart('user-id', createDto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('calculates total and snapshots the final price in cents', async () => {
    const manager = {
      findOne: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockResolvedValueOnce({
          id: 'cart-id',
          items: [
            { product: { id: 'product-id', name: 'Headphones' }, quantity: 2 },
          ],
        })
        .mockResolvedValueOnce({
          id: 'product-id',
          name: 'Headphones',
          quantity: 5,
          isActive: true,
          price: 100,
          promotions: [
            {
              isActive: true,
              discountPercentage: 20,
              startDate: new Date('2020-01-01'),
              endDate: new Date('2999-01-01'),
            },
          ],
        }),
      find: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockResolvedValue([
          {
            isActive: true,
            discountPercentage: 20,
            startDate: new Date('2020-01-01'),
            endDate: new Date('2999-01-01'),
          },
        ]),
      create: jest.fn((entity: unknown, values: unknown) => {
        const record = Object(values);
        return entity === Order
          ? Object.assign({ id: 'order-id' }, record)
          : Object.assign({ id: 'item-id' }, record);
      }),
      save: jest.fn((entity: unknown) => Promise.resolve(entity)),
      remove: jest.fn(),
    };
    const transaction = async (
      callback: (transactionManager: unknown) => Promise<unknown>,
    ) => callback(manager);
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    const result = await service.createFromCart('user-id', createDto);

    expect(result.total).toBe(160);
    expect(result.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          productName: 'Headphones',
          priceAtPurchase: 80,
          quantity: 2,
          subtotal: 160,
        }),
      ]),
    );
  });

  it('acquires product locks in ascending product ID order', async () => {
    const lockedProductIds: string[] = [];
    const manager = {
      findOne: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockImplementation(async (target: unknown, options: unknown) => {
          if ((options as { where?: { user?: unknown } })?.where?.user) {
            return {
              id: 'cart-id',
              items: [
                {
                  product: { id: 'product-b', name: 'Product B' },
                  quantity: 1,
                },
                {
                  product: { id: 'product-a', name: 'Product A' },
                  quantity: 1,
                },
              ],
            };
          }

          const productId = (options as { where?: { id?: string } })?.where?.id;
          lockedProductIds.push(productId ?? '');
          return {
            id: productId,
            name: productId,
            quantity: 5,
            isActive: true,
            price: 10,
            promotions: [],
          };
        }),
      find: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockResolvedValue([]),
      create: jest.fn((entity: unknown, values: unknown) => {
        const record = Object(values);
        return entity === Order
          ? Object.assign({ id: 'order-id' }, record)
          : Object.assign({ id: 'item-id' }, record);
      }),
      save: jest.fn((entity: unknown) => Promise.resolve(entity)),
      remove: jest.fn(),
    };
    const transaction = async (
      callback: (transactionManager: unknown) => Promise<unknown>,
    ) => callback(manager);
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await service.createFromCart('user-id', createDto);

    expect(lockedProductIds).toEqual(['product-a', 'product-b']);

    await module.close();
  });

  it('does not write any stock or order before every cart item passes stock validation', async () => {
    const manager = {
      findOne: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockImplementation(async (target: unknown, options: unknown) => {
          if ((options as { where?: { user?: unknown } })?.where?.user) {
            return {
              id: 'cart-id',
              items: [
                {
                  product: { id: 'product-a', name: 'Product A' },
                  quantity: 1,
                },
                {
                  product: { id: 'product-b', name: 'Product B' },
                  quantity: 2,
                },
              ],
            };
          }

          const productId = (options as { where?: { id?: string } })?.where?.id;
          if (productId === 'product-a') {
            return {
              id: 'product-a',
              name: 'Product A',
              quantity: 5,
              isActive: true,
              price: 10,
              promotions: [],
            };
          }
          return {
            id: 'product-b',
            name: 'Product B',
            quantity: 1,
            isActive: true,
            price: 20,
            promotions: [],
          };
        }),
      find: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockResolvedValue([]),
      create: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
    };
    const transaction = async (
      callback: (transactionManager: unknown) => Promise<unknown>,
    ) => callback(manager);
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await expect(service.createFromCart('user-id', createDto)).rejects.toThrow(
      BadRequestException,
    );

    expect(manager.save).not.toHaveBeenCalled();
    expect(manager.create).not.toHaveBeenCalled();
    expect(manager.remove).not.toHaveBeenCalled();

    await module.close();
  });

  it('aggregates duplicate cart quantities before stock validation', async () => {
    const lockedProductIds: string[] = [];
    const manager = {
      findOne: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockImplementation(async (target: unknown, options: unknown) => {
          if ((options as { where?: { user?: unknown } })?.where?.user) {
            return {
              id: 'cart-id',
              items: [
                {
                  product: { id: 'product-a', name: 'Product A' },
                  quantity: 1,
                },
                {
                  product: { id: 'product-a', name: 'Product A' },
                  quantity: 2,
                },
              ],
            };
          }

          const productId = (options as { where?: { id?: string } })?.where?.id;
          lockedProductIds.push(productId ?? '');
          return {
            id: productId,
            name: 'Product A',
            quantity: 3,
            isActive: true,
            price: 10,
            promotions: [],
          };
        }),
      find: jest
        .fn<(target: unknown, options: unknown) => Promise<unknown>>()
        .mockResolvedValue([]),
      create: jest.fn((entity: unknown, values: unknown) => {
        const record = Object(values);
        return entity === Order
          ? Object.assign({ id: 'order-id' }, record)
          : Object.assign({ id: 'item-id' }, record);
      }),
      save: jest.fn((entity: unknown) => Promise.resolve(entity)),
      remove: jest.fn(),
    };
    const transaction = async (
      callback: (transactionManager: unknown) => Promise<unknown>,
    ) => callback(manager);
    const module: TestingModule = await buildService(transaction);
    service = module.get<OrdersService>(OrdersService);

    await service.createFromCart('user-id', createDto);

    expect(lockedProductIds).toEqual(['product-a']);
    expect(manager.save).toHaveBeenCalledTimes(3);

    await module.close();
  });

  it('returns approved payment status only from the latest persisted attempt', async () => {
    orderRepository.findOne.mockResolvedValue({
      id: 'order-id',
      userId: 'user-id',
      idempotencyKey: null,
      status: 'PAID',
      total: 160,
      shippingAddress: null,
      items: [],
      paymentAttempts: [
        {
          status: 'pending',
          createdAt: new Date('2026-01-01'),
        },
        {
          status: 'approved',
          createdAt: new Date('2026-01-02'),
        },
      ],
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-02'),
    });
    const module: TestingModule = await buildService(
      async (callback: (manager: unknown) => Promise<unknown>) => callback({}),
    );
    service = module.get<OrdersService>(OrdersService);

    const result = await service.findOne('order-id', 'user-id');

    expect(result.paymentStatus).toBe(PaymentStatus.APPROVED);
    expect(orderRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'order-id', userId: 'user-id' },
        relations: ['items', 'paymentAttempts'],
      }),
    );
  });

  it('defaults payment status to pending when no attempt exists', async () => {
    orderRepository.findOne.mockResolvedValue({
      id: 'order-id',
      userId: 'user-id',
      idempotencyKey: null,
      status: 'PENDING',
      total: 160,
      shippingAddress: null,
      items: [],
      paymentAttempts: [],
      createdAt: new Date('2026-01-01'),
      updatedAt: new Date('2026-01-01'),
    });
    const module: TestingModule = await buildService(
      async (callback: (manager: unknown) => Promise<unknown>) => callback({}),
    );
    service = module.get<OrdersService>(OrdersService);

    const result = await service.findOne('order-id', 'user-id');

    expect(result.paymentStatus).toBe(PaymentStatus.PENDING);
  });

  it('allows a permitted administrative status transition', async () => {
    const order = {
      id: 'order-id',
      userId: 'user-id',
      idempotencyKey: null,
      status: OrderStatus.PENDING,
      total: 100,
      shippingAddress: null,
      items: [],
      paymentAttempts: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    orderRepository.findOne.mockResolvedValue(order);
    orderRepository.save.mockImplementation(async (value: unknown) =>
      value as never,
    );
    const module: TestingModule = await buildService(
      async (callback: (manager: unknown) => Promise<unknown>) => callback({}),
    );
    service = module.get<OrdersService>(OrdersService);

    const result = await service.updateStatus(
      'order-id',
      OrderStatus.PAID,
    );

    expect(result.status).toBe(OrderStatus.PAID);
  });

  it('rejects an invalid administrative status transition', async () => {
    orderRepository.findOne.mockResolvedValue({
      id: 'order-id',
      userId: 'user-id',
      idempotencyKey: null,
      status: OrderStatus.DELIVERED,
      total: 100,
      shippingAddress: null,
      items: [],
      paymentAttempts: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const module: TestingModule = await buildService(
      async (callback: (manager: unknown) => Promise<unknown>) => callback({}),
    );
    service = module.get<OrdersService>(OrdersService);

    await expect(
      service.updateStatus('order-id', OrderStatus.PAID),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns a paginated administrative order list', async () => {
    orderRepository.findAndCount.mockResolvedValue([[], 0] as never);
    const module: TestingModule = await buildService(
      async (callback: (manager: unknown) => Promise<unknown>) => callback({}),
    );
    service = module.get<OrdersService>(OrdersService);

    const result = await service.findAllAdmin({ page: 2, limit: 10 });

    expect(result).toEqual(
      expect.objectContaining({
        items: [],
        page: 2,
        limit: 10,
        totalItems: 0,
        totalPages: 1,
      }),
    );
  });
});
