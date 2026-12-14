import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { AddItemDto } from './dto/add-item.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Cart } from './entities/cart.entity';
import { Repository } from 'typeorm';
import { CartItem } from './entities/cart-item.entity';
import { Product } from 'src/products/entities/product.entity';
import { CartResponseDto } from './dto/responseCartItem.dto';
import globalConfig from 'src/global-config/global.config';
import { resolveImageUrl } from 'src/common/utils/resolve-image-url';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @Inject(globalConfig.KEY)
    private readonly globalCfg: ConfigType<typeof globalConfig>,
  ) {}

  private validateStock(requested: number, available: number) {
    if (!Number.isInteger(requested) || requested < 1) {
      throw new BadRequestException(
        'Quantidade deve ser um número inteiro maior ou igual a 1',
      );
    }
    if (!Number.isInteger(available) || available < 0) {
      throw new BadRequestException('Estoque do produto é inválido');
    }
    if (available < 1) {
      throw new BadRequestException('Produto sem estoque disponível');
    }
    if (requested > available) {
      throw new BadRequestException(
        'Quantidade solicitada excede o estoque disponível',
      );
    }
  }

  async addItem(userId: string, addItemDto: AddItemDto) {
    let [cart, product] = await Promise.all([
      this.cartRepository.findOne({
        where: { user: { id: userId } },
        relations: ['items', 'items.product'],
      }),
      this.productRepository.findOne({
        where: { id: addItemDto.productId },
      }),
    ]);

    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    if (!product.isActive) {
      throw new BadRequestException('Produto indisponível');
    }

    this.validateStock(addItemDto.quantity, product.quantity);

    if (!cart) {
      cart = this.cartRepository.create({
        user: { id: userId },
        items: [],
      });

      cart = await this.cartRepository.save(cart);
    }

    const existingItem = cart.items.find(
      (item) => item.product.id === addItemDto.productId,
    );

    if (existingItem) {
      const newQuantity = existingItem.quantity + addItemDto.quantity;

      this.validateStock(newQuantity, product.quantity);

      existingItem.quantity = newQuantity;
      await this.cartItemRepository.save(existingItem);
    } else {
      const cartItem = this.cartItemRepository.create({
        cart,
        product,
        quantity: addItemDto.quantity,
      });

      await this.cartItemRepository.save(cartItem);
    }

    return this.findUserCart(userId);
  }

  async findUserCart(userId: string): Promise<CartResponseDto> {
    const cart = await this.cartRepository.findOne({
      where: {
        user: { id: userId },
      },
      relations: ['items', 'items.product'],
    });

    if (!cart) {
      return {
        id: '',
        totalItems: 0,
        totalPrice: null,
        items: [],
      };
    }
    const totalPrice = cart.items.reduce(
      (sum, item) => sum + item.quantity * item.product.price,
      0,
    );
    return {
      id: cart.id,
      totalItems: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      totalPrice: totalPrice.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }),
      items: cart.items.map((item) => ({
        id: item.id,
        productId: item.product.id,
        productName: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        subtotal: item.quantity * item.product.price,
        image: resolveImageUrl(
          item.product.images?.[0] ?? '',
          this.globalCfg.apiPublicUrl,
        ),
        stock: item.product.quantity,
      })),
    };
  }

  async updateItem(userId: string, id: string, quantity: number) {
    const cartItem = await this.cartItemRepository.findOne({
      where: { id, cart: { user: { id: userId } } },
      relations: ['cart', 'product'],
    });

    if (!cartItem) {
      throw new NotFoundException('Item não encontrado');
    }

    this.validateStock(quantity, cartItem.product.quantity);
    cartItem.quantity = quantity;

    await this.cartItemRepository.save(cartItem);
    return this.findUserCart(userId);
  }

  async removeItem(userId: string, id: string) {
    const cartItem = await this.cartItemRepository.findOne({
      where: {
        id,
        cart: {
          user: {
            id: userId,
          },
        },
      },
      relations: ['cart'],
    });

    if (!cartItem) {
      throw new NotFoundException('Item não encontrado');
    }

    return await this.cartItemRepository.remove(cartItem);
  }

  async removeAllItems(userId: string): Promise<CartResponseDto> {
    const cart = await this.cartRepository.findOne({
      where: {
        user: {
          id: userId,
        },
      },
    });

    if (!cart) {
      throw new NotFoundException('Carrinho não encontrado');
    }

    await this.cartItemRepository
      .createQueryBuilder()
      .delete()
      .where('"cartId" = :cartId', { cartId: cart.id })
      .execute();

    return this.findUserCart(userId);
  }
}
