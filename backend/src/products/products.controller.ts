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
import { ApiBearerAuth } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { CreateProductDto } from './dto/createProduct.dto';
import { UpdateProductDto } from './dto/updateProduct.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CreatePromotionDto } from './dto/createPromotion.dto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { UserRole } from 'src/user/entities/user.entity';

@Controller('api/v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @HttpCode(HttpStatus.OK)
  @Get()
  findAll(@Query() query: ProductQueryDto) {
    query.isActive = true;
    return this.productsService.findAll(query);
  }

  @Get('admin')
  @UseGuards(AuthTokenGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  findAllAdmin(@Query() query: ProductQueryDto) {
    return this.productsService.findAllForAdmin(query);
  }

  @Get('admin/:id')
  @UseGuards(AuthTokenGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  findOneAdmin(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findOneForAdmin(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productsService.findOne(id);
  }

  @UseInterceptors(FilesInterceptor('files', 6))
  @UseGuards(AuthTokenGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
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
  @UseGuards(AuthTokenGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
  ) {
    return this.productsService.update(id, updateProductDto, tokenPayload);
  }

  @Delete(':id')
  @UseGuards(AuthTokenGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.productsService.remove(id);
  }

  @Post(':id/promotion')
  @UseGuards(AuthTokenGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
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
