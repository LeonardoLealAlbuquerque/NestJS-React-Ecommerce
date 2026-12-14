import { Module } from '@nestjs/common';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { Product } from 'src/products/entities/product.entity';
import { ConfigModule } from '@nestjs/config';
import globalConfig from 'src/global-config/global.config';

@Module({
  imports: [
    TypeOrmModule.forFeature([Cart, CartItem, Product]),
    ConfigModule.forFeature(globalConfig),
  ],
  providers: [CartService],
  controllers: [CartController]
})
export class CartModule { }
