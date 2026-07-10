import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { Promotion } from './entities/promotion.entity';
import { Repository } from 'typeorm';
import { makeCreateProductDto, makeFiles, makeProduct, makeUpdateProductDto } from '../../test/utils/product-mock';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import globalConfig from 'src/global-config/global.config';

const mockGlobalConfig = {
  apiPublicUrl: 'http://localhost:3000',
  database: {},
  environment: 'test',
};

describe('ProductsService', () => {
  let service: ProductsService;
  let repository: Repository<Product>;

  const repoToken = {
    save: jest.fn(),
    create: jest.fn(),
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
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw NotFoundException if user not found', () => {
    expect(() => service.throwNotFoundError()).toThrow(NotFoundException);
  });

  describe('create', ()=>{
    it('should create a new product', async ()=>{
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
      jest.spyOn(repository, 'create').mockReturnValue(mockProduct);
      jest.spyOn(repository, 'save').mockResolvedValue(mockProduct);

      const result = await service.create(createProductDto, mockFiles, tokenPayload);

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
    })

    it('should give error BadRequestException', async ()=>{
      const createProductDto = makeCreateProductDto();
      const mockProduct = makeProduct();
      const mockFiles = makeFiles({size: 0});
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


      expect(service.create(createProductDto, mockFiles, tokenPayload)).rejects.toThrow(BadRequestException);
    })
  })

  describe('findAll', () => {
    it('should return a list of products', async () => {
      const paginationMock = { limit: 10, offset: 0 };
      const productsMock: Product[] = [makeProduct()];
      jest.spyOn(repository, 'find').mockResolvedValue(productsMock);
      const result = await service.findAll(paginationMock);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(productsMock[0].id);
      expect(result[0].images).toEqual(productsMock[0].images);
    });
  });

  describe('findOne', () => {
    it('should return a product by id', async () => {
      const productFounded = makeProduct();

      jest.spyOn(repository, 'findOne').mockResolvedValue(productFounded);

      const result = await service.findOne(productFounded.id);

      expect(result.id).toBe(productFounded.id);
      expect(result.images).toEqual(productFounded.images);
    });
  });

  describe('update', () => {
    it('should update a product', async () => {
      const updatedProductDto = makeUpdateProductDto({ name: 'Updated Product' });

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
