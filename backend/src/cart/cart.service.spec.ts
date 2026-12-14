import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CartService } from './cart.service';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { Product } from 'src/products/entities/product.entity';
import globalConfig from 'src/global-config/global.config';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

describe('CartService', () => {
  let service: CartService;
  const cartRepository = {
    findOne: jest.fn<(options: unknown) => Promise<Cart | null>>(),
    create: jest.fn<(entity: unknown) => Cart>(),
    save: jest.fn<(cart: Cart) => Promise<Cart>>(),
  };
  const cartItemRepository = {
    findOne: jest.fn<(options: unknown) => Promise<unknown>>(),
    create: jest.fn<(entity: unknown) => CartItem>(),
    save: jest.fn<(item: CartItem) => Promise<CartItem>>(),
    remove: jest.fn<(item: CartItem) => Promise<CartItem>>(),
  };
  const productRepository = {
    findOne: jest.fn<(options: unknown) => Promise<unknown>>(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: getRepositoryToken(Cart), useValue: cartRepository },
        { provide: getRepositoryToken(CartItem), useValue: cartItemRepository },
        { provide: getRepositoryToken(Product), useValue: productRepository },
        {
          provide: globalConfig.KEY,
          useValue: { apiPublicUrl: 'https://api.example.test' },
        },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('returns persisted cart items with product images', async () => {
    cartRepository.findOne.mockResolvedValue({
      id: 'cart-id',
      items: [
        {
          id: 'cart-item-id',
          quantity: 2,
          product: {
            id: 'product-id',
            name: 'Headphones',
            price: 25,
            quantity: 5,
            images: ['headphones.jpg'],
          },
        },
      ],
    } as Cart);

    await expect(service.findUserCart('user-id')).resolves.toMatchObject({
      items: [
        {
          id: 'cart-item-id',
          productId: 'product-id',
          productName: 'Headphones',
          quantity: 2,
          image: 'https://api.example.test/pictures/headphones.jpg',
          stock: 5,
        },
      ],
    });
  });

  it('rejects quantities above available stock', async () => {
    const product = {
      id: '0fd7f5ad-98b1-4ab3-8a1d-8b8af8e3cfd4',
      name: 'Headphones',
      quantity: 2,
      isActive: true,
      price: 100,
    };
    cartRepository.findOne.mockResolvedValue(null);
    productRepository.findOne.mockResolvedValue(product);

    await expect(
      service.addItem('user-id', {
        productId: product.id,
        quantity: 3,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects zero quantity when updating a cart item', async () => {
    cartItemRepository.findOne.mockResolvedValue({
      id: 'cart-item-id',
      quantity: 1,
      product: {
        id: 'product-id',
        quantity: 5,
      },
    });

    await expect(
      service.updateItem('user-id', 'cart-item-id', 0),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects updates above available stock', async () => {
    cartItemRepository.findOne.mockResolvedValue({
      id: 'cart-item-id',
      quantity: 1,
      product: {
        id: 'product-id',
        quantity: 3,
      },
    });

    await expect(
      service.updateItem('user-id', 'cart-item-id', 4),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns not found for a cart item outside the user', async () => {
    cartItemRepository.findOne.mockResolvedValue(null);

    await expect(
      service.updateItem('user-id', 'missing-item', 1),
    ).rejects.toThrow(NotFoundException);
  });
});
