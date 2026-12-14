import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  MinLength,
} from 'class-validator';
import { Profile } from 'src/profile/entities/profile.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';

export enum UserRole {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
  SELLER = 'seller',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @OneToOne(() => Profile, { onDelete: 'CASCADE' })
  @IsOptional()
  @JoinColumn({ name: 'profileId' })
  profile: string;

  @IsEmail()
  @Column({ unique: true })
  @Column()
  email: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  avatarKey: string | null;

  @MinLength(6)
  @Column()
  password: string;

  @IsEnum(UserRole)
  @Column({ type: 'enum', enum: UserRole, default: UserRole.CUSTOMER })
  role: UserRole;

  @IsBoolean()
  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'timestamp' })
  @CreateDateColumn()
  createdAt: Date;

  @Column({ nullable: true })
  createdBy: string;

  @Column({ nullable: true })
  updatedBy?: string;

  @Column({ type: 'timestamp', nullable: true })
  @UpdateDateColumn()
  updatedAt?: Date;
}
