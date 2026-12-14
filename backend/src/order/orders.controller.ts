import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { PaginationDto } from 'src/common/dto/pagination.dto';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { UserRole } from 'src/user/entities/user.entity';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Controller('orders')
@UseGuards(AuthTokenGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @TokenPayloadParam() token: TokenPayloadDto,
    @Body() createOrderDto: CreateOrderDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const userId = token.sub;
      return this.ordersService.createFromCart(
        userId,
        createOrderDto,
        idempotencyKey,
      );
    
  }

  @Get()
  async findMyOrders(@TokenPayloadParam() token: TokenPayloadDto) {
    const userId = token.sub;
    return this.ordersService.findByUser(userId);
  }

  @Get('admin')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async findAllAdmin(@Query() pagination: PaginationDto) {
    return this.ordersService.findAllAdmin(pagination);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async updateStatus(
    @Param('id', ParseUUIDPipe) orderId: string,
    @Body() body: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(orderId, body.status);
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) orderId: string,
    @TokenPayloadParam() token: TokenPayloadDto,
  ) {
    const userId = token.sub;
    return this.ordersService.findOne(orderId, userId);
  }
}
