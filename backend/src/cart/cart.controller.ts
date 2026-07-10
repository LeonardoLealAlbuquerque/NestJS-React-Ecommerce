import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { CartService } from './cart.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { AddItemDto } from './dto/add-item.dto';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@ApiBearerAuth()
@UseGuards(AuthTokenGuard)
@Controller('cart')
export class CartController {
    constructor(private readonly cartService: CartService) { }

    @Post()
    addItemToCart(@TokenPayloadParam() token: TokenPayloadDto, @Body() addItemDto: AddItemDto) {
        const userId = token.sub;
        return this.cartService.addItem(userId, addItemDto);
    }

    @Get()
    findUserCart(@TokenPayloadParam() token: TokenPayloadDto) {
        const userId = token.sub;
        return this.cartService.findUserCart(userId);
    }

    @Patch(':id')
    update(@TokenPayloadParam() token: TokenPayloadDto, @Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateCartItemDto) {
        const userId = token.sub;

        return this.cartService.updateItem(userId, id, body.quantity);
    }

    @Delete(':id')
    remove(@TokenPayloadParam() token: TokenPayloadDto, @Param('id', ParseUUIDPipe) id: string) {
        const userId = token.sub;

        return this.cartService.removeItem(userId, id);
    }

    @Delete()
    removeAll(@TokenPayloadParam() token: TokenPayloadDto) {
        const userId = token.sub;

        return this.cartService.removeAllItems(userId);
    }
}
