import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { User } from 'src/user/entities/user.entity';
import { ProductsService } from './products.service';
import { Promotion } from './entities/promotion.entity';
import { ConfigModule } from '@nestjs/config';
import globalConfig from 'src/global-config/global.config';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Promotion, User]),
    ConfigModule.forFeature(globalConfig),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
