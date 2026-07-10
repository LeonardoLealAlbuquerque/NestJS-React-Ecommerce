import { User } from "src/user/entities/user.entity";
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { OrderItem } from "./orderItem.entity";

export enum OrderStatus {
  PENDING = 'PENDING',    
  PAID = 'PAID',    
  PROCESSING = 'PROCESSING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

@Entity('orders')
export class Order{
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => User, {eager: true})
    @JoinColumn({name: 'userId'})
    user: User;

    @Column()
    userId: string;
    
    @Column({type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING})
    status: OrderStatus;

    @Column({ type: 'decimal', nullable: true })
    total: number;

    @Column({ type: 'jsonb', nullable: true})
    shippingAddress: Record<string, any>;

    @OneToMany(() => OrderItem, (item) => item.order, { cascade: true})
    items: OrderItem[];

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}