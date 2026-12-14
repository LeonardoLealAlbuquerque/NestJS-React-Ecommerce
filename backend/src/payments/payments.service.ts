import {
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { DataSource } from 'typeorm';
import {
  InvalidWebhookSignatureError,
  WebhookSignatureValidator,
} from 'mercadopago';
import { Order, OrderStatus } from 'src/order/entities/order.entity';
import { OrderItem } from 'src/order/entities/orderItem.entity';
import appConfig from 'src/global-config/global.config';
import {
  PaymentPreferenceResponseDto,
  PaymentStatus,
} from './dto/payment-status.dto';
import { PaymentAttempt } from './entities/payment-attempt.entity';
import { MercadoPagoClient } from './mercado-pago.client';
import { response } from 'express';

const MERCADO_PAGO_PROVIDER = 'mercado_pago';

export interface MercadoPagoWebhookInput {
  xSignature: string | string[] | undefined;
  xRequestId: string | string[] | undefined;
  dataId: string | string[] | undefined;
  body: unknown;
}

export interface MercadoPagoWebhookReceipt {
  received: true;
  paymentId: string | null;
  paymentStatus: string | null;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly mercadoPagoClient: MercadoPagoClient,
    @Inject(appConfig.KEY)
    private readonly globalConfig: ConfigType<typeof appConfig>,
  ) {}

  async createOrReusePreference(
    orderId: string,
    userId: string,
  ): Promise<PaymentPreferenceResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id: orderId, userId },
        lock: { mode: 'pessimistic_write' },
        loadEagerRelations: false,
      });

      if (!order) {
        throw new NotFoundException('Pedido não encontrado');
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new ConflictException(
          'Somente pedidos pendentes podem iniciar o pagamento',
        );
      }

      const existingAttempt = await manager.findOne(PaymentAttempt, {
        where: { orderId, provider: MERCADO_PAGO_PROVIDER },
        order: { generation: 'DESC' },
      });

      if (existingAttempt) {
        const expiresAt = existingAttempt.expiresAt
          ? new Date(existingAttempt.expiresAt)
          : null;

        if (!expiresAt || expiresAt.getTime() > Date.now()) {
          return this.mapExistingAttempt(orderId, existingAttempt);
        }

        if (!existingAttempt.externalReference) {
          throw new ConflictException(
            'Não é possível renovar uma preferência antiga sem rastreamento seguro. Verifique o pagamento no Mercado Pago antes de continuar.',
          );
        }

        const previousPaymentStatuses =
          await this.mercadoPagoClient.searchPaymentStatuses(
            existingAttempt.externalReference,
          );
        const onlyFinalFailures = previousPaymentStatuses.every((status) =>
          ['rejected', 'cancelled'].includes(status.toLowerCase()),
        );

        if (
          !onlyFinalFailures ||
          (existingAttempt.providerPaymentId &&
            previousPaymentStatuses.length === 0)
        ) {
          throw new ConflictException(
            'A tentativa anterior ainda pode resultar em cobrança. Aguarde a confirmação do Mercado Pago antes de gerar outro link.',
          );
        }
      }

      const items = await manager.find(OrderItem, {
        where: { orderId },
        order: { id: 'ASC' },
      });
      const itemSnapshots = this.validateOrderSnapshots(order, items);
      const paymentConfig = this.globalConfig.payments.mercadoPago;
      const generation = (existingAttempt?.generation ?? -1) + 1;
      const externalReference =
        generation === 0 ? order.id : `${order.id}:mp:${generation}`;
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);
      const preference = await this.mercadoPagoClient.createPreference({
        idempotencyKey:
          generation === 0
            ? `ecommerce-order-${order.id}`
            : `ecommerce-order-${order.id}-attempt-${generation}`,
        externalReference,
        notificationUrl: paymentConfig.webhookUrl,
        expiresAt,
        backUrls: {
          success: this.createOrderReturnUrl(order.id, 'success'),
          pending: this.createOrderReturnUrl(order.id, 'pending'),
          failure: this.createOrderReturnUrl(order.id, 'failure'),
        },
        items: itemSnapshots,
      });

      const attempt = manager.create(PaymentAttempt, {
        orderId: order.id,
        provider: MERCADO_PAGO_PROVIDER,
        generation,
        externalReference,
        expiresAt,
        preferenceId: preference.preferenceId,
        checkoutUrl: preference.checkoutUrl,
        providerPaymentId: null,
        status: 'pending',
      });
      await manager.save(attempt);

      return {
        orderId: order.id,
        paymentStatus: PaymentStatus.PENDING,
        checkoutUrl: preference.checkoutUrl,
      };
    });
  }

  async processWebhook(
    input: MercadoPagoWebhookInput,
  ): Promise<MercadoPagoWebhookReceipt> {
    const paymentConfig = this.globalConfig.payments.mercadoPago;
    if (!paymentConfig.webhookSecret) {
      throw new ServiceUnavailableException(
        'Mercado Pago webhook secret is not configured',
      );
    }

    const body = this.normalizeObject(input.body);
    const bodyData = this.normalizeObject(body?.data);
    const bodyPaymentId = this.normalizePaymentId(bodyData?.id);
    const queryPaymentId = this.normalizePaymentId(input.dataId);

    if (bodyPaymentId && queryPaymentId && bodyPaymentId !== queryPaymentId) {
      throw new BadRequestException(
        'Payment notification identifier is inconsistent',
      );
    }

    const paymentId = queryPaymentId ?? bodyPaymentId;
    try {
      WebhookSignatureValidator.validate({
        xSignature: input.xSignature,
        xRequestId: input.xRequestId,
        dataId: queryPaymentId ?? undefined,
        secret: paymentConfig.webhookSecret,
        toleranceSeconds: 300,
      });
    } catch (error) {
      if (error instanceof InvalidWebhookSignatureError) {
        const requestId = (error.requestId ?? 'missing')
          .replace(/[\r\n\t]/g, ' ')
          .slice(0, 128);
        const timestamp = (error.timestamp ?? 'missing')
          .replace(/[\r\n\t]/g, ' ')
          .slice(0, 32);
        this.logger.warn(
          `Mercado Pago webhook signature rejected: reason=${error.reason}; requestId=${requestId}; timestamp=${timestamp}`,
        );
        throw new UnauthorizedException(
          'Invalid Mercado Pago webhook signature',
        );
      }
      throw error;
    }

    if (!paymentId) {
      throw new BadRequestException(
        'Mercado Pago notification does not contain a payment identifier',
      );
    }

    const payment = await this.mercadoPagoClient.getPayment(paymentId);
    await this.persistValidatedPayment(payment);
    return {
      received: true,
      paymentId: payment.id,
      paymentStatus: payment.status,
    };
  }

  private async persistValidatedPayment(
    payment: Awaited<ReturnType<MercadoPagoClient['getPayment']>>,
  ): Promise<void> {
    if (!payment.externalReference) {
      throw new BadRequestException(
        'Mercado Pago payment does not contain an external reference',
      );
    }
    if (!payment.currencyId || payment.currencyId.toUpperCase() !== 'BRL') {
      throw new BadRequestException(
        'Mercado Pago payment currency must be BRL',
      );
    }
    if (payment.liveMode !== false) {
      this.logger.warn(
        `Mercado Pago webhook payment lookup returned live_mode=${String(payment.liveMode)}; sandbox requires false`,
      );
      throw new BadRequestException(
        'Mercado Pago payment must belong to sandbox mode',
      );
    }
    if (
      payment.transactionAmount === null ||
      !Number.isFinite(payment.transactionAmount) ||
      payment.transactionAmount < 0
    ) {
      throw new BadRequestException(
        'Mercado Pago payment has an invalid transaction amount',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const attempt = await manager.findOne(PaymentAttempt, {
        where: {
          externalReference: payment.externalReference,
          provider: MERCADO_PAGO_PROVIDER,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!attempt) {
        throw new BadRequestException(
          'Mercado Pago payment is not linked to a persisted preference',
        );
      }

      const order = await manager.findOne(Order, {
        where: { id: attempt.orderId },
        lock: { mode: 'pessimistic_write' },
        loadEagerRelations: false,
      });

      if (!order) {
        throw new NotFoundException('Pedido não encontrado');
      }

      if (attempt.orderId !== order.id) {
        throw new BadRequestException(
          'Mercado Pago payment is linked to inconsistent order data',
        );
      }

      if (
        attempt.providerPaymentId &&
        attempt.providerPaymentId !== payment.id
      ) {
        throw new ConflictException(
          'A tentativa já está vinculada a outro pagamento',
        );
      }

      const orderTotalCents = this.toCents(order.total, 'total do pedido');
      const paymentAmountCents = this.toCents(
        payment.transactionAmount,
        'valor do pagamento',
      );

      if (orderTotalCents !== paymentAmountCents) {
        throw new BadRequestException(
          'Mercado Pago payment amount does not match the persisted order total',
        );
      }

      const normalizedStatus = this.normalizeProviderPaymentStatus(
        payment.status,
      );

      attempt.providerPaymentId = payment.id;
      attempt.status = normalizedStatus;
      await manager.save(attempt);

      if (
        normalizedStatus === 'approved' &&
        order.status === OrderStatus.PENDING
      ) {
        order.status = OrderStatus.PAID;
        await manager.save(order);
      }
    });
  }

  private normalizeProviderPaymentStatus(status: string): string {
    switch (status.toLowerCase()) {
      case 'approved':
        return 'approved';
      case 'rejected':
        return 'rejected';
      case 'cancelled':
        return 'cancelled';
      default:
        return 'pending';
    }
  }

  private normalizeObject(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return null;
    }
    return value as Record<string, unknown>;
  }

  private normalizePaymentId(value: unknown): string | null {
    if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
      return String(value);
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (/^[A-Za-z0-9_-]{1,128}$/.test(trimmed)) {
        return trimmed;
      }
    }
    if (Array.isArray(value) && value.length > 0) {
      return this.normalizePaymentId(value[0]);
    }
    return null;
  }

  private validateOrderSnapshots(
    order: Order,
    items: OrderItem[],
  ): Array<{
    id: string;
    title: string;
    quantity: number;
    unitPriceInCents: number;
  }> {
    if (!items.length || order.total === null || order.total === undefined) {
      throw new InternalServerErrorException(
        'O pedido não possui dados válidos para iniciar o pagamento',
      );
    }

    let calculatedTotalCents = 0;
    const mappedItems = items.map((item) => {
      const title = item.productName?.trim();
      const quantity = item.quantity;
      const unitPriceInCents = this.toCents(
        item.priceAtPurchase,
        'preço do item',
      );
      const savedSubtotalInCents = this.toCents(
        item.subtotal,
        'subtotal do item',
      );

      if (
        !item.productId ||
        !title ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        savedSubtotalInCents !== unitPriceInCents * quantity
      ) {
        throw new InternalServerErrorException(
          'Os snapshots do pedido estão inconsistentes',
        );
      }

      calculatedTotalCents += unitPriceInCents * quantity;

      return {
        id: item.productId,
        title,
        quantity,
        unitPriceInCents,
      };
    });

    if (calculatedTotalCents !== this.toCents(order.total, 'total do pedido')) {
      throw new InternalServerErrorException(
        'O total do pedido não corresponde aos snapshots dos itens',
      );
    }

    return mappedItems;
  }

  private toCents(value: number | string, field: string): number {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new InternalServerErrorException(
        `Valor inválido no ${field} persistido`,
      );
    }

    return Math.round(amount * 100);
  }

  private createOrderReturnUrl(
    orderId: string,
    result: 'success' | 'pending' | 'failure',
  ): string {
    const orderPath = `/orders/${encodeURIComponent(orderId)}`;
    return new URL(
      `${orderPath}?payment=${result}`,
      this.globalConfig.payments.mercadoPago.clientPublicUrl,
    ).toString();
  }

  private mapExistingAttempt(
    orderId: string,
    attempt: PaymentAttempt,
  ): PaymentPreferenceResponseDto {
    if (!attempt.preferenceId || !attempt.checkoutUrl) {
      throw new InternalServerErrorException(
        'A tentativa de pagamento persistida está incompleta',
      );
    }

    return {
      orderId,
      paymentStatus: this.mapPaymentStatus(attempt.status),
      checkoutUrl: attempt.checkoutUrl,
    };
  }

  private mapPaymentStatus(status: string): PaymentStatus {
    switch (status.toLowerCase()) {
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
}
