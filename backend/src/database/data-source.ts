import { DataSource } from 'typeorm';
import { Cart } from '../cart/entities/cart.entity';
import { CartItem } from '../cart/entities/cart-item.entity';
import { Order } from '../order/entities/order.entity';
import { OrderItem } from '../order/entities/orderItem.entity';
import { PaymentAttempt } from '../payments/entities/payment-attempt.entity';
import { Product } from '../products/entities/product.entity';
import { Promotion } from '../products/entities/promotion.entity';
import { Profile } from '../profile/entities/profile.entity';
import { User } from '../user/entities/user.entity';

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const port = Number(requiredEnvironmentVariable('DATABASE_PORT'));
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DATABASE_PORT must be a valid TCP port');
}

const dataSource = new DataSource({
  type: 'postgres',
  host: requiredEnvironmentVariable('DATABASE_HOST'),
  port,
  username: requiredEnvironmentVariable('DATABASE_USERNAME'),
  password: process.env.DATABASE_PASSWORD ?? '',
  database: requiredEnvironmentVariable('DATABASE_DATABASE'),
  synchronize: false,
  entities: [
    Cart,
    CartItem,
    Order,
    OrderItem,
    PaymentAttempt,
    Product,
    Promotion,
    Profile,
    User,
  ],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
});

export default dataSource;
