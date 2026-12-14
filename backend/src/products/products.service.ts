import * as path from 'path';
import * as fs from 'fs/promises';
import { UpdateProductDto } from './dto/updateProduct.dto';
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  Scope,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/createProduct.dto';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import {
  PaginatedProductsResponseDto,
  ResponseProductDto,
} from './dto/responseProduct.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { CreatePromotionDto } from './dto/createPromotion.dto';
import { Promotion } from './entities/promotion.entity';
import { CreateProductResponseDto } from './dto/createProductResponse.dto';
import { ConfigType } from '@nestjs/config';
import globalConfig from 'src/global-config/global.config';
import { resolveImageUrl } from 'src/common/utils/resolve-image-url';

@Injectable({ scope: Scope.DEFAULT })
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
    @InjectRepository(Promotion)
    private promotionRepository: Repository<Promotion>,
    @Inject(globalConfig.KEY)
    private readonly globalCfg: ConfigType<typeof globalConfig>,
  ) {}

  throwNotFoundError() {
    throw new NotFoundException('Produto não encontrado');
  }

  private resolveOneImageUrl(raw: string): string {
    return resolveImageUrl(raw, this.globalCfg.apiPublicUrl);
  }

  private resolveImageUrls(images?: string[] | null): string[] {
    if (!images?.length) return [];
    return images.map((raw) => this.resolveOneImageUrl(raw));
  }

  private mapToCreateResponse(saved: Product): CreateProductResponseDto {
    return {
      id: saved.id,
      name: saved.name,
      price: saved.price,
      quantity: saved.quantity,
      brand: saved.brand,
      description: saved.description,
      images: this.resolveImageUrls(saved.images),
      isActive: saved.isActive,
      createdAt: saved.createdAt,
    };
  }

  private mapToResponse(product: Product): ResponseProductDto {
    const now = new Date();

    const activePromotion = product.promotions?.find(
      (p) =>
        p.isActive &&
        new Date(p.startDate) <= now &&
        new Date(p.endDate) >= now,
    );

    const hasPromotion = !!activePromotion;

    let currentPrice = product.price;

    if (hasPromotion) {
      currentPrice =
        product.price -
        (product.price * activePromotion.discountPercentage) / 100;
    }

    return {
      id: product.id,
      name: product.name,
      createdBy: {
        id: product.createdBy?.id,
        name: product.createdBy?.name,
      },
      quantity: product.quantity,
      brand: product.brand,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      updatedBy: product.updatedBy
        ? {
            id: product.updatedBy.id,
            name: product.updatedBy.name,
          }
        : undefined,
      description: product.description,

      price: Number(product.price),
      currentPrice: Number(currentPrice),

      discountPercentage: activePromotion
        ? Number(activePromotion.discountPercentage)
        : undefined,
      hasPromotion,

      images: this.resolveImageUrls(product.images),
      isActive: product.isActive,
    };
  }

  async create(
    createProductDto: CreateProductDto,
    files: Express.Multer.File[],
    tokenPayload: TokenPayloadDto,
  ): Promise<CreateProductResponseDto> {
    const imagesProduct = await this.uploadPictures(files, tokenPayload);

    const newProduct = {
      ...createProductDto,
      images: imagesProduct,
      quantity: createProductDto.quantity || 0,
      brand: createProductDto.brand,
      description: createProductDto.description || '',
      price: createProductDto.price,
      createdBy: { id: tokenPayload.sub },
      isActive: createProductDto.isActive,
      name: createProductDto.name,
    };
    const product = this.productsRepository.create(newProduct);
    const saved = await this.productsRepository.save(product);
    return this.mapToCreateResponse(saved);
  }

  async uploadPictures(
    files: Express.Multer.File[],
    tokenPayload: TokenPayloadDto,
  ): Promise<string[]> {
    const fileNames: string[] = [];

    for (const file of files) {
      if (file.size < 1024) {
        throw new BadRequestException(`File ${file.originalname} too small`);
      }

      const fileExtension = path
        .extname(file.originalname)
        .toLowerCase()
        .substring(1);

      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const fileName = `${tokenPayload.sub}-${uniqueSuffix}.${fileExtension}`;
      const fileFullPath = path.resolve(process.cwd(), 'pictures', fileName);

      await fs.writeFile(fileFullPath, file.buffer);
      fileNames.push(fileName);
    }

    return fileNames;
  }

  async findAll(
    paginationDto?: ProductQueryDto,
  ): Promise<PaginatedProductsResponseDto> {
    const limit = paginationDto?.limit ?? 12;
    const page =
      paginationDto?.page ??
      (paginationDto?.offset === undefined
        ? 1
        : Math.floor(paginationDto.offset / limit) + 1);
    const offset = paginationDto?.offset ?? (page - 1) * limit;
    const search = paginationDto?.search?.trim();
    const isActive = paginationDto?.isActive ?? true;
    let where: FindOptionsWhere<Product> | FindOptionsWhere<Product>[] = {
      isActive,
    };
    if (search) {
      const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      where = [
        { isActive, name: ILike(term) },
        { isActive, brand: ILike(term) },
        { isActive, description: ILike(term) },
      ];
    }

    const [products, totalItems] = await this.productsRepository.findAndCount({
      where,
      relations: ['promotions', 'createdBy', 'updatedBy'],
      order: {
        createdAt: 'DESC',
        id: 'ASC',
      },
      take: limit,
      skip: offset,
    });

    const items = products.map((p) => this.mapToResponse(p));
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return {
      items,
      page,
      limit,
      totalItems,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  async findOne(id: string): Promise<ResponseProductDto> {
    const product = await this.productsRepository.findOne({
      where: { id, isActive: true },
      relations: ['promotions', 'createdBy', 'updatedBy'],
    });

    if (!product) {
      this.throwNotFoundError();
    }

    return this.mapToResponse(product);
  }

  async findAllForAdmin(
    paginationDto?: ProductQueryDto,
  ): Promise<PaginatedProductsResponseDto> {
    const limit = paginationDto?.limit ?? 12;
    const page =
      paginationDto?.page ??
      (paginationDto?.offset === undefined
        ? 1
        : Math.floor(paginationDto.offset / limit) + 1);
    const offset = paginationDto?.offset ?? (page - 1) * limit;
    const search = paginationDto?.search?.trim();
    let where: FindOptionsWhere<Product> | FindOptionsWhere<Product>[] = {};
    if (search) {
      const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      where = [
        { name: ILike(term) },
        { brand: ILike(term) },
        { description: ILike(term) },
      ];
    }
    if (paginationDto?.isActive !== undefined) {
      where = Array.isArray(where)
        ? where.map((item) => ({ ...item, isActive: paginationDto.isActive }))
        : { ...where, isActive: paginationDto.isActive };
    }
    const [products, totalItems] =
      await this.productsRepository.findAndCount({
        where,
        relations: ['promotions', 'createdBy', 'updatedBy'],
        order: { createdAt: 'DESC', id: 'ASC' },
        take: limit,
        skip: offset,
      });
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return {
      items: products.map((product) => this.mapToResponse(product)),
      page,
      limit,
      totalItems,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }

  async findOneForAdmin(id: string): Promise<ResponseProductDto> {
    const product = await this.productsRepository.findOne({
      where: { id },
      relations: ['promotions', 'createdBy', 'updatedBy'],
    });
    if (!product) this.throwNotFoundError();
    return this.mapToResponse(product);
  }

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
    tokenPayload: TokenPayloadDto,
  ): Promise<CreateProductResponseDto> {
    const product = await this.productsRepository.preload({
      id,
      ...updateProductDto,
      updatedBy: { id: tokenPayload.sub },
    });

    if (!product) {
      this.throwNotFoundError();
    }

    const saved = await this.productsRepository.save(product);
    return this.mapToCreateResponse(saved);
  }

  async remove(id: string): Promise<ResponseProductDto> {
    const product = await this.findOne(id);
    if (!product) this.throwNotFoundError();
    await this.productsRepository.delete(product.id);
    return product;
  }

  async createPromotion(
    productId: string,
    dto: CreatePromotionDto,
    tokenPayload: TokenPayloadDto,
  ) {
    const product = await this.productsRepository.findOneBy({ id: productId });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const promotion = this.promotionRepository.create({
      ...dto,
      product,
      createdBy: { id: tokenPayload.sub },
    });

    return this.promotionRepository.save(promotion);
  }
}
