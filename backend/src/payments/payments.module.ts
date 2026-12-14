import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import globalConfig from 'src/global-config/global.config';
import { PaymentAttempt } from './entities/payment-attempt.entity';
import { MercadoPagoClient } from './mercado-pago.client';
import { Order } from 'src/order/entities/order.entity';
import { OrderItem } from 'src/order/entities/orderItem.entity';
import { PaymentsService } from './payments.service';
import { OrderPaymentController } from './order-payment.controller';
import { MercadoPagoWebhookController } from './mercado-pago-webhook.controller';

@Module({
  imports: [
    ConfigModule.forFeature(globalConfig),
    TypeOrmModule.forFeature([PaymentAttempt, Order, OrderItem]),
  ],
  providers: [
    {
      provide: MercadoPagoClient,
      useFactory: (config: ConfigType<typeof globalConfig>) =>
        new MercadoPagoClient(config.payments.mercadoPago),
      inject: [globalConfig.KEY],
    },
    PaymentsService,
  ],
  controllers: [OrderPaymentController, MercadoPagoWebhookController],
  exports: [MercadoPagoClient, PaymentsService],
})
export class PaymentsModule {}
