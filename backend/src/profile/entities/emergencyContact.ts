import { Column } from 'typeorm';

export class EmergencyContact {
  @Column({ nullable: true })
  name?: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({ nullable: true })
  relationship?: string;
}