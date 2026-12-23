import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Body,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { MercadoPagoWebhookReceipt, PaymentsService } from './payments.service';

@Controller('api/v1/payments/mercado-pago')
export class MercadoPagoWebhookController {
  constructor(private readonly paymentsService: PaymentsService) { }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  receiveWebhook(
    @Req() req: Request,
    @Headers('x-signature') xSignature: string | string[] | undefined,
    @Headers('x-request-id') xRequestId: string | string[] | undefined,
    @Query('data.id') dataId: string | string[] | undefined,
    @Body() body: unknown,
  ): Promise<MercadoPagoWebhookReceipt> {
    console.log('WEBHOOK DEBUG:', {
      originalUrl: req.originalUrl,
      query: req.query,
      dataId,
      xSignatureReceived: Boolean(xSignature),
      xRequestId,
    });

    return this.paymentsService.processWebhook({
      xSignature,
      xRequestId,
      dataId,
      body,
    });
  }
}
