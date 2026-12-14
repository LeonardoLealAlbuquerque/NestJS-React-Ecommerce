import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { PaymentPreferenceResponseDto } from './dto/payment-status.dto';
import { PaymentsService } from './payments.service';

@ApiBearerAuth()
@UseGuards(AuthTokenGuard)
@Controller('api/v1/orders')
export class OrderPaymentController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post(':id/payment-preference')
  @HttpCode(HttpStatus.OK)
  createPaymentPreference(
    @Param('id', ParseUUIDPipe) orderId: string,
    @TokenPayloadParam() token: TokenPayloadDto,
  ): Promise<PaymentPreferenceResponseDto> {
    return this.paymentsService.createOrReusePreference(orderId, token.sub);
  }
}
