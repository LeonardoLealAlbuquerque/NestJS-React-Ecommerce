import { Test, TestingModule } from '@nestjs/testing';
import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';

describe('ProductsController', () => {
  let controller: ProductsController;
  const productsService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: productsService }],
    })
      .overrideGuard(AuthTokenGuard)
      .useValue({ canActivate: jest.fn() })
      .compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('passes product search and pagination filters to the service', () => {
    const query = { search: 'headphones', page: 2, limit: 8 };

    controller.findAll(query);

    expect(productsService.findAll).toHaveBeenCalledWith(query);
  });

  it('passes the product identifier to the detail service', () => {
    const productId = '0fd7f5ad-98b1-4ab3-8a1d-8b8af8e3cfd4';

    controller.findOne(productId);

    expect(productsService.findOne).toHaveBeenCalledWith(productId);
  });
});
