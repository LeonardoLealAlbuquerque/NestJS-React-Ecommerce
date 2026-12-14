import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Body,
} from '@nestjs/common';
import { MercadoPagoWebhookReceipt, PaymentsService } from './payments.service';

@Controller('api/v1/payments/mercado-pago')
export class MercadoPagoWebhookController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  receiveWebhook(
    @Headers('x-signature') xSignature: string | string[] | undefined,
    @Headers('x-request-id') xRequestId: string | string[] | undefined,
    @Query('data.id') dataId: string | string[] | undefined,
    @Body() body: unknown,
  ): Promise<MercadoPagoWebhookReceipt> {
    return this.paymentsService.processWebhook({
      xSignature,
      xRequestId,
      dataId,
      body,
    });
  }
}
