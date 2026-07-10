import { User } from 'src/user/entities/user.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Address } from './address.entity';
import { EmergencyContact } from './emergencyContact';

@Entity('profile')
export class Profile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, (user) => user.profile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({nullable:false})
  name: string;

  @Column({ nullable: false, unique: true })
  cpf: string;

  @Column({ type: 'date', nullable: false })
  birthDate: Date;

  @Column({ nullable: false })
  phone: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @Column()
  createdBy: string;

  @Column(() => EmergencyContact)
  emergencyContact?: EmergencyContact;

  @Column(() => Address)
  address?: Address;

  @Column({ nullable: true })
  updatedBy?: string;

  @Column({ type: 'timestamp', nullable: true })
  @UpdateDateColumn()
  updatedAt?: Date;
}
