import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { MercadoPagoConfig, Payment, Preference } from 'mercadopago';
import globalConfig from 'src/global-config/global.config';

export interface CreateMercadoPagoPreferenceInput {
  idempotencyKey: string;
  externalReference: string;
  notificationUrl: string;
  expiresAt: Date;
  backUrls: {
    success: string;
    pending: string;
    failure: string;
  };
  payerEmail?: string;
  items: Array<{
    id: string;
    title: string;
    quantity: number;
    unitPriceInCents: number;
  }>;
}

export interface MercadoPagoPreferenceResult {
  preferenceId: string;
  checkoutUrl: string;
}

export interface MercadoPagoPaymentResult {
  id: string;
  status: string;
  statusDetail: string | null;
  externalReference: string | null;
  transactionAmount: number | null;
  currencyId: string | null;
  liveMode: boolean | null;
}

@Injectable()
export class MercadoPagoClient {
  constructor(
    @Inject(globalConfig.KEY)
    private readonly mercadoPagoConfig: ConfigType<
      typeof globalConfig
    >['payments']['mercadoPago'],
  ) { }

  async createPreference(
    input: CreateMercadoPagoPreferenceInput,
  ): Promise<MercadoPagoPreferenceResult> {
    const preference = new Preference(this.createSdkConfig());
    const response = await preference.create({
      body: {
        items: input.items.map((item) => ({
          id: item.id,
          title: item.title,
          quantity: item.quantity,
          currency_id: 'BRL',
          unit_price: item.unitPriceInCents / 100,
        })),
        external_reference: input.externalReference,
        expires: true,
        expiration_date_from: new Date().toISOString(),
        expiration_date_to: input.expiresAt.toISOString(),
        back_urls: {
          success: input.backUrls.success,
          pending: input.backUrls.pending,
          failure: input.backUrls.failure,
        },
        auto_return: 'approved',
        ...(input.payerEmail ? { payer: { email: input.payerEmail } } : {}),
      },
      requestOptions: { idempotencyKey: input.idempotencyKey },
    });
    if (!response.id || !response.init_point) {
      throw new ServiceUnavailableException(
        'Mercado Pago did not return a valid checkout preference',
      );
    }

    return {
      preferenceId: response.id,
      checkoutUrl: response.init_point,
    };
  }

  async searchPaymentStatuses(externalReference: string): Promise<string[]> {
    const payment = new Payment(this.createSdkConfig());
    const statuses: string[] = [];

    for await (const result of payment.searchAll({
      options: { external_reference: externalReference },
    })) {
      statuses.push(result.status ?? 'unknown');
    }

    return statuses;
  }

  async getPayment(paymentId: string): Promise<MercadoPagoPaymentResult> {
    const response = await new Payment(this.createSdkConfig()).get({
      id: paymentId,
    });

    if (response.id === undefined || !response.status) {
      throw new ServiceUnavailableException(
        'Mercado Pago returned an incomplete payment response',
      );
    }

    return {
      id: String(response.id),
      status: response.status,
      statusDetail: response.status_detail ?? null,
      externalReference: response.external_reference ?? null,
      transactionAmount: response.transaction_amount ?? null,
      currencyId: response.currency_id ?? null,
      liveMode: response.live_mode ?? null,
    };
  }

  private createSdkConfig(): MercadoPagoConfig {
    const accessToken = this.mercadoPagoConfig.accessToken;
    console.log({
      mercadoPagoMode: this.mercadoPagoConfig.mode,
      tokenConfigured: Boolean(accessToken),
      tokenType: accessToken?.startsWith('TEST-')
        ? 'TEST'
        : accessToken?.startsWith('APP_USR-')
          ? 'PRODUCTION'
          : 'UNKNOWN',
    });
    if (!accessToken) {
      throw new ServiceUnavailableException(
        'Mercado Pago access token is not configured',
      );
    }

    return new MercadoPagoConfig({ accessToken });
  }
}
