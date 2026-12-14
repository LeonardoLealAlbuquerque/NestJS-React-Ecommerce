import { User } from 'src/user/entities/user.entity';
import {
  Column,
  Check,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Promotion } from './promotion.entity';
@Entity()
@Check('CHK_product_quantity_non_negative', '"quantity" >= 0')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;
  @Column()
  name: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'createdby' })
  createdBy: User;
  @Column('int')
  quantity: number;
  @Column()
  brand: string;
  @OneToMany(() => Promotion, (promotion) => promotion.product)
  promotions: Promotion[];
  @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'updatedby' })
  updatedBy: User;
  @Column({ type: 'text', nullable: true })
  description: string;
  @Column('decimal', { precision: 10, scale: 2 })
  price: number;
  @Column({ type: 'jsonb', nullable: true })
  images: string[];
  @Column({ default: true })
  isActive: boolean;
  @CreateDateColumn()
  createdAt: Date;
  @UpdateDateColumn()
  updatedAt: Date;
}
