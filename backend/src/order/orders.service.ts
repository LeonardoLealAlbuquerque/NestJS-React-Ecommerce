import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Order, OrderStatus } from './entities/order.entity';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { OrderItem } from './entities/orderItem.entity';
import { Cart } from 'src/cart/entities/cart.entity';
import { Product } from 'src/products/entities/product.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderDto } from './dto/order.dto';
import { Promotion } from 'src/products/entities/promotion.entity';
import { PaymentAttempt } from 'src/payments/entities/payment-attempt.entity';
import { PaymentStatus } from 'src/payments/dto/payment-status.dto';

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Order)
    private ordersRepository: Repository<Order>,
  ) {}

  throwNotFoundError() {
    {
      throw new NotFoundException('Order não encontrado');
    }
  }

  private validateCartQuantity(quantity: number, productName: string): void {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException(`Quantidade inválida para ${productName}`);
    }
  }

  private decimalToCents(value: number | string): number {
    const normalized = Number(value);
    if (!Number.isFinite(normalized) || normalized < 0) {
      throw new BadRequestException('Preço de produto inválido');
    }
    return Math.round(normalized * 100);
  }

  private validateIdempotencyKey(
    idempotencyKey: string | undefined,
  ): string | null {
    if (idempotencyKey === undefined) {
      return null;
    }

    const normalizedKey = idempotencyKey.trim();
    if (!/^[-A-Za-z0-9_.]{1,128}$/.test(normalizedKey)) {
      throw new BadRequestException(
        'Idempotency-Key deve ter até 128 caracteres alfanuméricos, pontos, hífens ou sublinhados',
      );
    }

    return normalizedKey;
  }

  private resolveFinalPriceCents(product: Product, now: Date): number {
    const originalPriceCents = this.decimalToCents(product.price);
    const activePromotion = product.promotions?.find(
      (promotion) =>
        promotion.isActive &&
        new Date(promotion.startDate) <= now &&
        new Date(promotion.endDate) >= now,
    );

    if (!activePromotion) {
      return originalPriceCents;
    }

    const discountPercentage = Number(activePromotion.discountPercentage);
    if (
      !Number.isFinite(discountPercentage) ||
      discountPercentage < 0 ||
      discountPercentage > 100
    ) {
      throw new BadRequestException(`Promoção inválida para ${product.name}`);
    }

    return Math.max(
      0,
      Math.round(originalPriceCents * (1 - discountPercentage / 100)),
    );
  }

  private createOrderItemSnapshot(
    manager: EntityManager,
    product: Product,
    quantity: number,
    priceAtPurchaseCents: number,
  ): OrderItem {
    const subtotalCents = priceAtPurchaseCents * quantity;
    const productName = product.name.trim();

    if (!productName) {
      throw new BadRequestException(
        'Nome do produto inválido para criar o pedido',
      );
    }

    return manager.create(OrderItem, {
      productId: product.id,
      productName,
      priceAtPurchase: priceAtPurchaseCents / 100,
      quantity,
      subtotal: subtotalCents / 100,
    });
  }

  async createFromCart(
    userId: string,
    createOrderDto: CreateOrderDto,
    idempotencyKeyHeader?: string,
  ): Promise<OrderDto> {
    const idempotencyKey = this.validateIdempotencyKey(idempotencyKeyHeader);

    return this.dataSource.transaction(async (manager) => {
      if (idempotencyKey !== null) {
        const existingOrder = await manager.findOne(Order, {
          where: { userId, idempotencyKey },
          relations: ['items'],
        });

        if (existingOrder) {
          return this.mapToOrderDto(existingOrder);
        }
      }

      const cart = await manager.findOne(Cart, {
        where: { user: { id: userId } },
        relations: ['items', 'items.product'],
      });

      if (!cart || cart.items.length === 0) {
        throw new BadRequestException('Carrinho vazio');
      }

      const orderItems: OrderItem[] = [];
      let totalCents = 0;

      const requestedByProduct = new Map<
        string,
        { productId: string; productName: string; quantity: number }
      >();

      for (const cartItem of cart.items) {
        const productId = cartItem.product.id;
        const existing = requestedByProduct.get(productId);
        const quantity = existing
          ? existing.quantity + cartItem.quantity
          : cartItem.quantity;
        requestedByProduct.set(productId, {
          productId,
          productName: cartItem.product.name,
          quantity,
        });
      }

      const requestedProducts = [...requestedByProduct.values()].sort(
        (left, right) => left.productId.localeCompare(right.productId),
      );

      const reservedProducts: Array<{
        product: Product;
        quantity: number;
        finalPriceCents: number;
      }> = [];

      for (const requested of requestedProducts) {
        const product = await manager.findOne(Product, {
          where: { id: requested.productId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!product) {
          throw new NotFoundException(
            `Produto ${requested.productName} não encontrado`,
          );
        }

        product.promotions = await manager.find(Promotion, {
          where: {
            product: { id: product.id },
          },
        });

        if (!product.isActive) {
          throw new BadRequestException(
            `Produto ${product.name} está indisponível`,
          );
        }

        this.validateCartQuantity(requested.quantity, product.name);

        if (
          !Number.isInteger(product.quantity) ||
          product.quantity < requested.quantity
        ) {
          throw new BadRequestException(
            `Estoque insuficiente para ${product.name}. Disponível: ${product.quantity}, Solicitado: ${requested.quantity}`,
          );
        }

        const now = new Date();
        const finalPriceCents = this.resolveFinalPriceCents(product, now);
        const subtotalCents = finalPriceCents * requested.quantity;
        totalCents += subtotalCents;

        reservedProducts.push({
          product,
          quantity: requested.quantity,
          finalPriceCents,
        });
      }

      for (const reserved of reservedProducts) {
        reserved.product.quantity -= reserved.quantity;
        await manager.save(reserved.product);

        orderItems.push(
          this.createOrderItemSnapshot(
            manager,
            reserved.product,
            reserved.quantity,
            reserved.finalPriceCents,
          ),
        );
      }

      const order = manager.create(Order, {
        userId,
        idempotencyKey,
        status: OrderStatus.PENDING,
        total: totalCents / 100,
        items: orderItems,
        shippingAddress: createOrderDto.shippingAddress,
      });

      const savedOrder = await manager.save(order);

      await manager.remove(cart.items);
      await manager.save(cart);

      return this.mapToOrderDto(savedOrder);
    });
  }

  async findByUser(userId: string): Promise<OrderDto[]> {
    const orders = await this.ordersRepository.find({
      where: { userId },
      relations: ['items', 'paymentAttempts'],
      order: { createdAt: 'DESC' },
    });
    return orders.map((order) => this.mapToOrderDto(order));
  }

  /**
   * Buscar um pedido específico por ID
   * Valida que o pedido pertence ao usuário antes de retornar (segurança)
   */
  async findOne(orderId: string, userId: string): Promise<OrderDto> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId, userId }, // IMPORTANTE: filtrar por userId
      relations: ['items', 'paymentAttempts'],
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado');
    }

    return this.mapToOrderDto(order);
  }

  private mapToOrderDto(order: Order): OrderDto {
    const paymentAttempts = (order.paymentAttempts ?? []).sort(
      (left: PaymentAttempt, right: PaymentAttempt) =>
        new Date(right.createdAt).getTime() -
        new Date(left.createdAt).getTime(),
    );
    const latestAttempt = paymentAttempts[0];

    return {
      id: order.id,
      userId: order.userId,
      idempotencyKey: order.idempotencyKey ?? null,
      status: order.status,
      total: order.total === null ? null : Number(order.total),
      shippingAddress: order.shippingAddress,
      paymentStatus: this.mapPaymentStatus(latestAttempt?.status),
      items: (order.items ?? []).map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        priceAtPurchase: Number(item.priceAtPurchase),
        quantity: item.quantity,
        subtotal: Number(item.subtotal),
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  private mapPaymentStatus(status?: string): PaymentStatus {
    switch (status?.toLowerCase()) {
      case 'approved':
        return PaymentStatus.APPROVED;
      case 'rejected':
        return PaymentStatus.REJECTED;
      case 'cancelled':
        return PaymentStatus.CANCELLED;
      default:
        return PaymentStatus.PENDING;
    }
  }

  /**
   * Atualizar status do pedido (apenas admin)
   */
  async updateStatus(
    orderId: string,
    newStatus: OrderStatus,
  ): Promise<OrderDto> {
    const order = await this.ordersRepository.findOne({
      where: { id: orderId },
      relations: ['items', 'paymentAttempts'],
    });

    if (!order) {
      throw new NotFoundException('Pedido não encontrado');
    }

    const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.PAID, OrderStatus.CANCELLED],
      [OrderStatus.PAID]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
      [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
      [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [],
      [OrderStatus.CANCELLED]: [],
    };

    if (!allowedTransitions[order.status].includes(newStatus)) {
      throw new BadRequestException(
        `Transição de status ${order.status} -> ${newStatus} não permitida`,
      );
    }

    order.status = newStatus;
    return this.mapToOrderDto(await this.ordersRepository.save(order));
  }

  /**
   * Listar todos os pedidos (apenas para admin)
   */
  async findAll(skip = 0, take = 10): Promise<OrderDto[]> {
    const orders = await this.ordersRepository.find({
      relations: ['items', 'paymentAttempts'],
      order: { createdAt: 'DESC' },
      skip,
      take,
    });
    return orders.map((order) => this.mapToOrderDto(order));
  }

  /**
   * Contar total de pedidos
   */
  async countAll() {
    return this.ordersRepository.count();
  }

  async findAllAdmin(pagination: { page?: number; limit?: number; offset?: number }) {
    const limit = pagination.limit ?? 10;
    const page =
      pagination.page ??
      (pagination.offset === undefined
        ? 1
        : Math.floor(pagination.offset / limit) + 1);
    const offset = pagination.offset ?? (page - 1) * limit;
    const [orders, totalItems] = await this.ordersRepository.findAndCount({
      relations: ['items', 'paymentAttempts'],
      order: { createdAt: 'DESC' },
      skip: offset,
      take: limit,
    });
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return {
      items: orders.map((order) => this.mapToOrderDto(order)),
      page,
      limit,
      totalItems,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };
  }
}
