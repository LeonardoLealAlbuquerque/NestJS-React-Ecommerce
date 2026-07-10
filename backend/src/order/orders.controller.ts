import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards, Request } from "@nestjs/common";
import { OrdersService } from "./orders.service";
import { CreateOrderDto } from "./dto/create-order.dto";
import { AuthTokenGuard } from "src/auth/guards/auth-token.guard";
import { TokenPayloadDto } from "src/auth/dto/token-payload.dto";
import { TokenPayloadParam } from "src/auth/params/token-payload.param";

@Controller('orders')
@UseGuards(AuthTokenGuard)
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) { }

    // cria pedido a partir do carrinho do usuário logado
    @Post()
    @HttpCode(HttpStatus.CREATED)
    async create(@TokenPayloadParam() token: TokenPayloadDto, @Body() createOrderDto: CreateOrderDto) {
        const userId = token.sub; 
        return this.ordersService.createFromCart(userId, createOrderDto);
    }

    // lista os pedidos do usuário logado
    @Get()
    async findMyOrders(@TokenPayloadParam() token: TokenPayloadDto) {
        const userId = token.sub; 
        return this.ordersService.findByUser(userId);
    }

    // detalhe de um pedido (validar que pertence ao usuário!)
    @Get(':id')
    async findOne(@Param('id') orderId: string, @TokenPayloadParam() token: TokenPayloadDto) {
        const userId = token.sub;
        return this.ordersService.findOne(orderId, userId);
    }
}