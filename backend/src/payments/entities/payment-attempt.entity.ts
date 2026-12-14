import { Order } from 'src/order/entities/order.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('payment_attempts')
@Index('IDX_payment_attempts_order_id', ['orderId'])
@Index(
  'UQ_payment_attempts_order_generation',
  ['orderId', 'provider', 'generation'],
  {
    unique: true,
  },
)
@Index('UQ_payment_attempts_external_reference', ['externalReference'], {
  unique: true,
  where: '"externalReference" IS NOT NULL',
})
@Index(
  'UQ_payment_attempts_provider_preference',
  ['provider', 'preferenceId'],
  {
    unique: true,
    where: '"preferenceId" IS NOT NULL',
  },
)
@Index(
  'UQ_payment_attempts_provider_payment',
  ['provider', 'providerPaymentId'],
  {
    unique: true,
    where: '"providerPaymentId" IS NOT NULL',
  },
)
export class PaymentAttempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Order, (order) => order.paymentAttempts)
  @JoinColumn({ name: 'orderId' })
  order: Order;

  @Column({ type: 'uuid' })
  orderId: string;

  @Column({ type: 'varchar', length: 32, default: 'mercado_pago' })
  provider: string;

  @Column({ type: 'integer', default: 0 })
  generation: number;

  @Column({ type: 'varchar', length: 128, nullable: true })
  externalReference: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  preferenceId: string | null;

  @Column({ type: 'text', nullable: true })
  checkoutUrl: string | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  providerPaymentId: string | null;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
