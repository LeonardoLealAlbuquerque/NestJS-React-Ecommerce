import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { Promotion } from './entities/promotion.entity';
import { ILike, Repository } from 'typeorm';
import {
  makeCreateProductDto,
  makeFiles,
  makeProduct,
  makeUpdateProductDto,
} from '../../test/utils/product-mock';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import globalConfig from 'src/global-config/global.config';

const mockGlobalConfig = {
  apiPublicUrl: 'http://localhost:3000',
  database: {},
  environment: 'test',
};

describe('ProductsService', () => {
  let service: ProductsService;
  let repository: Repository<Product>;
  let promotionRepository: Repository<Promotion>;

  const repoToken = {
    save: jest.fn(),
    create: jest.fn(),
    findAndCount: jest.fn(),
    findOneBy: jest.fn(),
    findOne: jest.fn(),
    preload: jest.fn(),
    update: jest.fn(),
    find: jest.fn(),
    remove: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getRepositoryToken(Product),
          useValue: repoToken,
        },
        {
          provide: getRepositoryToken(Promotion),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: globalConfig.KEY,
          useValue: mockGlobalConfig,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    repository = module.get<Repository<Product>>(getRepositoryToken(Product));
    promotionRepository = module.get<Repository<Promotion>>(
      getRepositoryToken(Promotion),
    );
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw NotFoundException if user not found', () => {
    expect(() => service.throwNotFoundError()).toThrow(NotFoundException);
  });

  describe('create', () => {
    it('should create a new product', async () => {
      const createProductDto = makeCreateProductDto();
      const mockProduct = makeProduct();
      const mockFiles = makeFiles();
      const tokenPayload = {
        sub: mockProduct.id,
        email: '',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };
      jest
        .spyOn(service, 'uploadPictures')
        .mockResolvedValue(mockProduct.images);
      jest.spyOn(repository, 'create').mockReturnValue(mockProduct);
      jest.spyOn(repository, 'save').mockResolvedValue(mockProduct);

      const result = await service.create(
        createProductDto,
        mockFiles,
        tokenPayload,
      );

      expect(repository.save).toHaveBeenCalledWith(mockProduct);
      expect(result).toEqual({
        id: mockProduct.id,
        name: mockProduct.name,
        price: mockProduct.price,
        quantity: mockProduct.quantity,
        brand: mockProduct.brand,
        description: mockProduct.description,
        images: mockProduct.images,
        isActive: mockProduct.isActive,
        createdAt: mockProduct.createdAt,
      });
    });

    it('should give error BadRequestException', async () => {
      const createProductDto = makeCreateProductDto();
      const mockProduct = makeProduct();
      const mockFiles = makeFiles({ size: 0 });
      const tokenPayload = {
        sub: mockProduct.id,
        email: '',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };
      jest.spyOn(repository, 'create').mockReturnValue(mockProduct);
      jest.spyOn(repository, 'save').mockResolvedValue(mockProduct);

      expect(
        service.create(createProductDto, mockFiles, tokenPayload),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('filters active products by search and returns paginated results', async () => {
      const product = makeProduct();
      jest.spyOn(repository, 'findAndCount').mockResolvedValue([[product], 1]);

      const result = await service.findAll({
        search: '  sample  ',
        limit: 10,
        page: 2,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: [
            { isActive: true, name: ILike('%sample%') },
            { isActive: true, brand: ILike('%sample%') },
            { isActive: true, description: ILike('%sample%') },
          ],
          take: 10,
          skip: 10,
        }),
      );
      expect(result).toEqual(
        expect.objectContaining({
          items: [expect.objectContaining({ id: product.id })],
          page: 2,
          limit: 10,
          totalItems: 1,
          totalPages: 1,
          hasNext: false,
          hasPrev: true,
        }),
      );
    });

    it('supports selecting inactive products and derives the page from offset', async () => {
      jest.spyOn(repository, 'findAndCount').mockResolvedValue([[], 0]);

      const result = await service.findAll({
        isActive: false,
        limit: 5,
        offset: 10,
      });

      expect(repository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: false },
          take: 5,
          skip: 10,
        }),
      );
      expect(result.page).toBe(3);
    });
  });

  describe('findOne', () => {
    it('should return a product by id', async () => {
      const productFounded = makeProduct();

      jest.spyOn(repository, 'findOne').mockResolvedValue(productFounded);

      const result = await service.findOne(productFounded.id);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { id: productFounded.id, isActive: true },
        relations: ['promotions', 'createdBy', 'updatedBy'],
      });
      expect(result.id).toBe(productFounded.id);
      expect(result.images).toEqual(productFounded.images);
    });

    it('should calculate the active promotion price', async () => {
      const product = makeProduct({ price: 100 });
      product.promotions = [
        {
          id: 'promotion-1',
          title: 'Sale',
          discountPercentage: 20,
          startDate: new Date('2020-01-01T00:00:00.000Z'),
          endDate: new Date('2999-01-01T00:00:00.000Z'),
          isActive: true,
          product,
          createdBy: product.createdBy,
        },
      ];
      jest.spyOn(repository, 'findOne').mockResolvedValue(product);

      const result = await service.findOne(product.id);

      expect(result.price).toBe(100);
      expect(result.currentPrice).toBe(80);
      expect(result.discountPercentage).toBe(20);
      expect(result.hasPromotion).toBe(true);
    });

    it('should throw NotFoundException when an active product does not exist', async () => {
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);

      await expect(service.findOne('missing-product')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a product', async () => {
      const updatedProductDto = makeUpdateProductDto({
        name: 'Updated Product',
      });

      const mockProduct = makeProduct();
      const tokenPayload = {
        sub: 'uuid-editor',
        email: '',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };
      jest.spyOn(repository, 'preload').mockResolvedValue(mockProduct);
      jest.spyOn(repository, 'save').mockResolvedValue(mockProduct);
      const result = await service.update(
        mockProduct.id,
        updatedProductDto,
        tokenPayload,
      );
      expect(result).toEqual({
        id: mockProduct.id,
        name: mockProduct.name,
        price: mockProduct.price,
        quantity: mockProduct.quantity,
        brand: mockProduct.brand,
        description: mockProduct.description,
        images: mockProduct.images,
        isActive: mockProduct.isActive,
        createdAt: mockProduct.createdAt,
      });
      expect(repository.preload).toHaveBeenCalledWith({
        id: mockProduct.id,
        ...updatedProductDto,
        updatedBy: { id: tokenPayload.sub },
      });
      expect(repository.save).toHaveBeenCalledWith(mockProduct);
    });

    it('should throw NotFoundError if product not found', async () => {
      const productId = 'uuid-123';
      const updateProductDto = makeUpdateProductDto();
      const tokenPayload = {
        sub: 'uuid',
        email: '',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      };
      jest.spyOn(repository, 'preload').mockResolvedValue(null);
      await expect(
        service.update(productId, updateProductDto, tokenPayload),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('createPromotion', () => {
    it('should create a promotion for an existing product', async () => {
      const product = makeProduct();
      const dto = {
        title: 'Launch sale',
        discountPercentage: 15,
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T00:00:00.000Z'),
      };
      const promotion = {
        id: 'promotion-1',
        ...dto,
        isActive: true,
        product,
        createdBy: product.createdBy,
      };

      jest.spyOn(repository, 'findOneBy').mockResolvedValue(product);
      jest.spyOn(promotionRepository, 'create').mockReturnValue(promotion);
      jest.spyOn(promotionRepository, 'save').mockResolvedValue(promotion);

      const result = await service.createPromotion(product.id, dto, {
        sub: product.createdBy.id,
        email: '',
        iat: 0,
        exp: 0,
        aud: '',
        iss: '',
      });

      expect(promotionRepository.create).toHaveBeenCalledWith({
        ...dto,
        product,
        createdBy: { id: product.createdBy.id },
      });
      expect(promotionRepository.save).toHaveBeenCalledWith(promotion);
      expect(result).toBe(promotion);
    });

    it('should throw NotFoundException for an unknown product', async () => {
      jest.spyOn(repository, 'findOneBy').mockResolvedValue(null);

      await expect(
        service.createPromotion(
          'missing-product',
          {
            title: 'Sale',
            discountPercentage: 10,
            startDate: new Date(),
            endDate: new Date(),
          },
          {
            sub: 'uuid-admin',
            email: '',
            iat: 0,
            exp: 0,
            aud: '',
            iss: '',
          },
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    const productMock = makeProduct();

    beforeEach(() => {
      jest.spyOn(repository, 'findOne').mockResolvedValue(productMock);
    });

    it('should remove a product', async () => {
      const result = await service.remove(productMock.id);

      expect(repository.findOne).toHaveBeenCalled();
      expect(repository.delete).toHaveBeenCalledWith(productMock.id);
      expect(result.id).toBe(productMock.id);
    });

    it('should throw throwNotFoundError if product not found', async () => {
      jest.spyOn(repository, 'findOne').mockResolvedValue(null);
      await expect(service.remove(productMock.id)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
