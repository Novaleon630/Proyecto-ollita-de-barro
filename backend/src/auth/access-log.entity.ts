import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum EventoAcceso {
  INGRESO = 'ingreso',
  SALIDA = 'salida',
}

@Entity('logs_acceso')
export class AccessLog {
  @PrimaryGeneratedColumn() id!: number;
  @Index() @Column() usuarioId!: number;
  @Column({ length: 150 }) correo!: string;
  @Column({ type: 'enum', enum: EventoAcceso }) evento!: EventoAcceso;
  @Column({ length: 45 }) ip!: string;
  @Column({ length: 255 }) navegador!: string;
  @CreateDateColumn() fecha!: Date;
}