import { User } from "src/user/entities/user.entity";
import { Product } from "./product.entity";
import {
    Column,
    Entity,
    ManyToOne,
    PrimaryGeneratedColumn,
} from 'typeorm';

@Entity()
export class Promotion {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    title: string;

    @Column('decimal')
    discountPercentage: number;

    @Column({ type: 'timestamp' })
    startDate: Date;

    @Column({ type: 'timestamp' })
    endDate: Date;

    @Column({ default: true })
    isActive: boolean;

    @ManyToOne(() => Product, (product) => product.promotions, {
        onDelete: 'CASCADE',
    })
    product: Product;

    @ManyToOne(() => User, { nullable: true })
    createdBy: User;
}

