import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseFilePipeBuilder,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { CreateProductDto } from './dto/createProduct.dto';
import { UpdateProductDto } from './dto/updateProduct.dto';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CreatePromotionDto } from './dto/createPromotion.dto';

@UseGuards(AuthTokenGuard)
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) { }
  @HttpCode(HttpStatus.OK)
  @Get()
  findAll(@Query() pagination: PaginationDto) {
    const limit = pagination.limit ?? 12;
    const page = pagination.page ?? 1;
    const offset = pagination.offset ?? (page - 1) * limit;
    return this.productsService.findAll({ limit, offset, page });
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findOne(id);
  }

  @UseInterceptors(FilesInterceptor('files', 6))
  @Post()
  create(
    @Body() createProductDto: CreateProductDto,
    @UploadedFiles(
      new ParseFilePipeBuilder()
        .addFileTypeValidator({
          fileType: /jpeg|jpg|png/g,
        })
        .addMaxSizeValidator({
          maxSize: 10 * (1024 * 1024),
        })
        .build({
          errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        }),
    )
    files: Express.Multer.File[],
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
  ) {
    return this.productsService.create(createProductDto, files, tokenPayload);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
  ) {
    return this.productsService.update(id, updateProductDto, tokenPayload);
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.productsService.remove(id);
  }

  @Post(':id/promotion')
  createPromotion(
    @Param('id', ParseUUIDPipe) productId: string,
    @Body() createPromotionDto: CreatePromotionDto,
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
  ) {
    return this.productsService.createPromotion(
      productId,
      createPromotionDto,
      tokenPayload,
    );
  }
}
