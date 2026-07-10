import { BadRequestException, Injectable, NotFoundException, Scope } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Order, OrderStatus } from "./entities/order.entity";
import { DataSource, Repository } from "typeorm";
import { OrderItem } from "./entities/orderItem.entity";
import { Cart } from "src/cart/entities/cart.entity";
import { Product } from "src/products/entities/product.entity";
import { User } from "src/user/entities/user.entity";
import { CreateOrderDto } from "./dto/create-order.dto";

@Injectable()
export class OrdersService {
    constructor(
        private readonly dataSource: DataSource,
        @InjectRepository(Order)
        private ordersRepository: Repository<Order>,
    ) { }

    throwNotFoundError() {
        {
            throw new NotFoundException('Order não encontrado');
        }
    }

    async createFromCart(userId: string, createOrderDto: CreateOrderDto) {
        return this.dataSource.transaction(async (manager) => {
            // 1. Buscar o carrinho do usuário com itens carregados
            const cart = await manager.findOne(Cart, {
                where: { user: { id: userId } },
                relations: ['items', 'items.product'],
            });

            if (!cart || cart.items.length === 0) {
                throw new BadRequestException('Carrinho vazio');
            }

            // 2. Validar estoque e montar os OrderItems com snapshot de preço
            const orderItems: OrderItem[] = [];
            let total = 0;

            for (const cartItem of cart.items) {
                const product = await manager.findOne(Product, {
                    where: { id: cartItem.product.id },
                    relations: ['promotions'],
                });

                if (!product) {
                    throw new NotFoundException(
                        `Produto ${cartItem.product.name} não encontrado`,
                    );
                }

                // Validar estoque
                if (product.quantity < cartItem.quantity) {
                    throw new BadRequestException(
                        `Estoque insuficiente para ${product.name}. Disponível: ${product.quantity}, Solicitado: ${cartItem.quantity}`,
                    );
                }

                // Calcular preço final (considerando promoção ativa)
                let finalPrice = product.price;
                const now = new Date();

                if (product.promotions && product.promotions.length > 0) {
                    const activePromotion = product.promotions.find(
                        (promo) =>
                            promo.isActive &&
                            promo.startDate <= now &&
                            promo.endDate >= now,
                    );

                    if (activePromotion) {
                        const discount = (product.price * activePromotion.discountPercentage) / 100;
                        finalPrice = product.price - discount;
                    }
                }

                const subtotal = finalPrice * cartItem.quantity;
                total += subtotal;

                // Baixar estoque dentro da transação (usando o manager)
                product.quantity -= cartItem.quantity;
                await manager.save(product);

                // Criar OrderItem com snapshots (nome e preço congelados)
                const orderItem = manager.create(OrderItem, {
                    productId: product.id,
                    productName: product.name,
                    priceAtPurchase: finalPrice,
                    quantity: cartItem.quantity,
                    subtotal,
                });
                orderItems.push(orderItem);
            }

            // 3. Buscar usuário para pegar endereço (se houver)
            const user = await manager.findOne(User, {
                where: { id: userId },
                relations: ['profile'],
            });

            // 4. Criar o Order
            const order = manager.create(Order, {
                userId,
                status: OrderStatus.PENDING,
                total,
                items: orderItems,
                // shippingAddress será preenchido do DTO ou do perfil do usuário
                shippingAddress: createOrderDto.shippingAddress || null,
            });

            const savedOrder = await manager.save(order);

            // 5. Limpar o carrinho (remover todos os items)
            await manager.remove(cart.items);
            await manager.save(cart); // salvar o carrinho vazio

            return savedOrder;
        });
    }

    async findByUser(userId: string) {
        return this.ordersRepository.find({
            where: { userId },
            relations: ['items'],
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Buscar um pedido específico por ID
     * Valida que o pedido pertence ao usuário antes de retornar (segurança)
     */
    async findOne(orderId: string, userId: string) {
        const order = await this.ordersRepository.findOne({
            where: { id: orderId, userId }, // IMPORTANTE: filtrar por userId
            relations: ['items'],
        });

        if (!order) {
            throw new NotFoundException('Pedido não encontrado');
        }

        return order;
    }

    /**
     * Atualizar status do pedido (apenas admin)
     */
    async updateStatus(orderId: string, newStatus: OrderStatus, userId: string) {
        const order = await this.findOne(orderId, userId);

        order.status = newStatus;
        return this.ordersRepository.save(order);
    }

    /**
     * Listar todos os pedidos (apenas para admin)
     */
    async findAll(skip = 0, take = 10) {
        return this.ordersRepository.find({
            relations: ['items', 'user'],
            order: { createdAt: 'DESC' },
            skip,
            take,
        });
    }

    /**
     * Contar total de pedidos
     */
    async countAll() {
        return this.ordersRepository.count();
    }
}